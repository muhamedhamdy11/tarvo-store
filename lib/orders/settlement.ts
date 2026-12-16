import type { Order } from "./types";

/**
 * COD settlement reconciliation — compare a courier statement (CSV / TSV /
 * pasted table) against our own delivered COD orders.
 *
 * Pure parsing + matching lives here so it can be unit-tested and reused by
 * the admin API. Applying collections (treasury entry + order flag) happens
 * in the admin route.
 */

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

function toLatinDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
}

function normalizeCell(value: string): string {
  return toLatinDigits(value)
    .replace(/\u00a0/g, " ")
    .replace(/[٬،]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseAmount(value: string): number | null {
  const raw = toLatinDigits(value)
    .replace(/[٬,\s]/g, "")
    .replace(/[^\d.\-]/g, "");
  if (!raw || raw === "-" || raw === ".") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

function looksLikeDate(value: string): boolean {
  const v = value.trim();
  return (
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(v) ||
    /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(v) ||
    /^\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(v)
  );
}

function splitCsvLine(line: string, delimiter: string): string[] {
  if (delimiter === " ") {
    return line.trim().split(/\s+/).filter(Boolean);
  }
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === delimiter) {
      cells.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells.map((c) => c.trim());
}

function delimiterOf(line: string): string {
  if (line.includes("\t")) return "\t";
  if (line.includes(",")) return ",";
  if (line.includes(";")) return ";";
  return " ";
}

type HeaderKind = "id" | "tracking" | "collected" | "net" | "amount" | "fee" | "date";

function classifyHeader(cell: string): HeaderKind | null {
  const s = normalizeCell(cell).toLowerCase();
  if (!s) return null;
  if (
    /tracking|awb|waybill|shipment|بوليصة|بوليصه|تتبع|شحنة|شحنه/.test(s) &&
    !/order\s*(id|no|number|#)|رقم الطلب|رقم الاوردر|رقم الأوردر/.test(s)
  ) {
    return "tracking";
  }
  if (
    /order|reference|\bref\b|merchant|invoice|الاوردر|الأوردر|اوردر|أوردر|الطلب|رقم الطلب|طلب/.test(s) &&
    !/date|تاريخ/.test(s)
  ) {
    return "id";
  }
  if (/fee|fees|shipping|commission|رسوم|عمولة|عموله|شحن/.test(s)) return "fee";
  if (/collected|collection|cod|cash|تحصيل|المحصل|محصل|كاش|نقد/.test(s)) return "collected";
  if (/net|\bremit|transfer|صافي|صافى|محول|المحول|مستحق/.test(s)) return "net";
  if (/amount|total|value|price|due|قيمة|قيمه|مبلغ|اجمالي|إجمالي|الإجمالي/.test(s)) return "amount";
  if (/date|day|time|تاريخ|يوم/.test(s)) return "date";
  return null;
}

const ORDER_ID_RE = /TRV-[A-Z0-9]{6,}/i;

export type StatementRow = {
  line: number;
  identifier: string;
  cells: string[];
  amount: number | null;
  raw: string;
};

export type ParsedStatement = {
  rows: StatementRow[];
  usedHeader: boolean;
  skipped: number;
};

/**
 * Parse a pasted/uploaded statement. With a header row (recommended) the
 * order/tracking and collected amount columns are picked by name; without
 * one, the order id (TRV-…) is found anywhere on the line and the largest
 * plausible amount is taken.
 */
export function parseStatement(text: string): ParsedStatement {
  const cleaned = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const rawLines = cleaned.split("\n");
  const lines: Array<{ line: number; raw: string; trimmed: string }> = [];
  rawLines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    lines.push({ line: idx + 1, raw, trimmed });
  });
  if (lines.length === 0) return { rows: [], usedHeader: false, skipped: 0 };

  // Find a header row among the first 3 non-empty lines.
  let headerIndex = -1;
  let headerCells: string[] = [];
  let headerDelim = ",";
  let headerKinds: Array<HeaderKind | null> = [];
  for (let i = 0; i < Math.min(lines.length, 3); i += 1) {
    const delim = delimiterOf(lines[i].trimmed);
    const cells = splitCsvLine(lines[i].trimmed, delim).map(normalizeCell);
    const kinds = cells.map(classifyHeader);
    const hasId = kinds.some((k) => k === "id" || k === "tracking");
    const hasMoney = kinds.some(
      (k) => k === "collected" || k === "net" || k === "amount"
    );
    if (hasId && hasMoney) {
      headerIndex = i;
      headerCells = cells;
      headerDelim = delim;
      headerKinds = kinds;
      break;
    }
  }

  const rows: StatementRow[] = [];
  let skipped = 0;

  if (headerIndex >= 0) {
    const idCol = headerKinds.findIndex((k) => k === "id");
    const trackingCol = headerKinds.findIndex((k) => k === "tracking");
    const collectedCol = headerKinds.findIndex((k) => k === "collected");
    const netCol = headerKinds.findIndex((k) => k === "net");
    const amountCol = headerKinds.findIndex((k) => k === "amount");
    const feeCol = headerKinds.findIndex((k) => k === "fee");
    const amountIsNetOnly =
      collectedCol < 0 && amountCol < 0 && netCol >= 0;

    for (let i = headerIndex + 1; i < lines.length; i += 1) {
      const { line, raw, trimmed } = lines[i];
      const delim = trimmed.includes(headerDelim) ? headerDelim : delimiterOf(trimmed);
      const cells = splitCsvLine(trimmed, delim).map(normalizeCell);
      if (cells.every((c) => !c)) continue;
      // Skip repeated header lines (page breaks in printed statements).
      if (cells.map(classifyHeader).filter(Boolean).length >= 2) continue;

      const idCell = idCol >= 0 ? cells[idCol] ?? "" : "";
      const trackingCell = trackingCol >= 0 ? cells[trackingCol] ?? "" : "";
      const idMatch = `${idCell} ${cells.join(" ")}`.match(ORDER_ID_RE);
      const identifier =
        (idMatch ? idMatch[0].toUpperCase() : idCell.trim()) ||
        trackingCell.trim() ||
        cells.find((c) => c) ||
        "";
      if (!identifier) {
        skipped += 1;
        continue;
      }

      let amount: number | null = null;
      const collected = collectedCol >= 0 ? parseAmount(cells[collectedCol] ?? "") : null;
      const total = amountCol >= 0 ? parseAmount(cells[amountCol] ?? "") : null;
      const net = netCol >= 0 ? parseAmount(cells[netCol] ?? "") : null;
      const fee = feeCol >= 0 ? parseAmount(cells[feeCol] ?? "") : null;
      if (collected !== null) {
        amount = collected;
      } else if (total !== null) {
        amount = total;
      } else if (net !== null) {
        amount =
          amountIsNetOnly && fee !== null && fee >= 0
            ? Math.round((net + fee) * 100) / 100
            : net;
      } else if (netCol < 0 && feeCol < 0) {
        // Header had no recognised money value in this row.
        amount = null;
      }

      const cellsForMatch = [...cells];
      if (trackingCell) cellsForMatch.push(trackingCell);
      rows.push({
        line,
        identifier,
        cells: cellsForMatch.filter(Boolean),
        amount,
        raw: raw.slice(0, 500),
      });
    }
    return { rows, usedHeader: true, skipped };
  }

  // Headerless: find order IDs anywhere, else treat the first cell as the id.
  for (const { line, raw, trimmed } of lines) {
    const delim = delimiterOf(trimmed);
    const cells = splitCsvLine(trimmed, delim).map(normalizeCell).filter(Boolean);
    if (cells.length === 0) continue;
    const idMatch = trimmed.match(ORDER_ID_RE);
    if (!idMatch) {
      // Statements without a single TRV-… id might list our tracking codes
      // only; keep the row if it has at least one plausible amount.
      const hasAmount = cells.some((c) => {
        const n = parseAmount(c);
        return n !== null && n > 0 && !looksLikeDate(c) && !/^\d{11,}$/.test(c);
      });
      if (!hasAmount) {
        skipped += 1;
        continue;
      }
    }
    const identifier = idMatch
      ? idMatch[0].toUpperCase()
      : cells[0] ?? "";
    if (!identifier) {
      skipped += 1;
      continue;
    }
    const candidates: number[] = [];
    for (const cell of cells) {
      if (cell === identifier) continue;
      if (looksLikeDate(cell)) continue;
      if (identifier.toUpperCase() === cell.toUpperCase()) continue;
      if (/^\d{11,}$/.test(cell.replace(/\s/g, ""))) continue; // tracking numbers
      const n = parseAmount(cell);
      if (n !== null && n > 0) candidates.push(n);
    }
    const amount = candidates.length > 0 ? Math.max(...candidates) : null;
    rows.push({ line, identifier, cells, amount, raw: raw.slice(0, 500) });
  }
  return { rows, usedHeader: false, skipped };
}

export type SettlementLineStatus =
  | "match"
  | "difference"
  | "already_collected"
  | "not_cod"
  | "not_delivered"
  | "not_found"
  | "no_amount";

export type SettlementLine = {
  line: number;
  identifier: string;
  amount: number | null;
  status: SettlementLineStatus;
  orderId?: string;
  expected?: number;
  difference?: number;
  collectable: boolean;
  customer?: string;
  orderStatus?: string;
  payment?: string;
};

export type OutstandingOrder = {
  id: string;
  customer: string;
  phone: string;
  total: number;
  deliveredAt?: string;
  daysWaiting: number;
};

export type Reconciliation = {
  usedHeader: boolean;
  skippedRows: number;
  lines: SettlementLine[];
  summary: {
    rows: number;
    matched: number;
    collectableCount: number;
    collectableTotal: number;
    differences: number;
    differenceTotal: number;
    alreadyCollected: number;
    notCod: number;
    notDelivered: number;
    notFound: number;
    notFoundTotal: number;
    noAmount: number;
    statementTotal: number;
  };
  outstanding: OutstandingOrder[];
  outstandingTotal: number;
};

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function reconcileStatement(
  text: string,
  orders: Order[],
  now: Date = new Date()
): Reconciliation {
  const parsed = parseStatement(text);
  const byId = new Map<string, Order>();
  const byTracking = new Map<string, Order>();
  for (const order of orders) {
    if (order.mode === "demo") continue;
    byId.set(order.id.toUpperCase(), order);
    const tracking = order.shipment?.trackingNumber?.trim();
    if (tracking) byTracking.set(tracking.toUpperCase(), order);
  }

  const lines: SettlementLine[] = [];
  const seenOrderIds = new Set<string>();

  for (const row of parsed.rows) {
    const cellsUpper = row.cells.map((c) => c.trim().toUpperCase());
    let order: Order | undefined;
    if (row.identifier) {
      order =
        byId.get(row.identifier.toUpperCase()) ??
        byTracking.get(row.identifier.toUpperCase());
    }
    if (!order) {
      // A row may contain the order id / tracking code in any cell.
      for (const cell of cellsUpper) {
        const idInCell = cell.match(ORDER_ID_RE);
        if (idInCell && byId.has(idInCell[0])) {
          order = byId.get(idInCell[0]);
          break;
        }
        if (byTracking.has(cell)) {
          order = byTracking.get(cell);
          break;
        }
      }
    }

    if (!order) {
      lines.push({
        line: row.line,
        identifier: row.identifier,
        amount: row.amount,
        status: "not_found",
        collectable: false,
      });
      continue;
    }

    seenOrderIds.add(order.id);
    const expected = order.total;
    const customer = `${order.customer.first} ${order.customer.last}`.trim();
    const base = {
      line: row.line,
      identifier: row.identifier,
      amount: row.amount,
      orderId: order.id,
      expected,
      customer,
      orderStatus: order.status,
      payment: order.payment,
    };

    if (order.payment !== "cod") {
      lines.push({ ...base, status: "not_cod", collectable: false });
      continue;
    }
    if (row.amount === null) {
      lines.push({ ...base, status: "no_amount", collectable: false });
      continue;
    }
    if (order.collectedAt) {
      lines.push({
        ...base,
        status: "already_collected",
        difference: round2(row.amount - expected),
        collectable: false,
      });
      continue;
    }
    if (order.status !== "delivered") {
      lines.push({ ...base, status: "not_delivered", collectable: false });
      continue;
    }
    const difference = round2(row.amount - expected);
    if (Math.abs(difference) > 0.01) {
      lines.push({
        ...base,
        status: "difference",
        difference,
        collectable: false,
      });
      continue;
    }
    lines.push({
      ...base,
      status: "match",
      difference: 0,
      collectable: true,
    });
  }

  const outstanding: OutstandingOrder[] = orders
    .filter(
      (o) =>
        o.mode !== "demo" &&
        o.payment === "cod" &&
        o.status === "delivered" &&
        !o.collectedAt &&
        !seenOrderIds.has(o.id)
    )
    .map((o) => {
      const deliveredAt = [...(o.statusHistory ?? [])]
        .reverse()
        .find((e) => e.status === "delivered")?.at;
      const when = deliveredAt ?? o.updatedAt ?? o.createdAt;
      const daysWaiting = Math.max(
        0,
        Math.floor((now.getTime() - new Date(when).getTime()) / DAY_MS)
      );
      return {
        id: o.id,
        customer: `${o.customer.first} ${o.customer.last}`.trim(),
        phone: o.customer.phone,
        total: o.total,
        ...(deliveredAt ? { deliveredAt } : {}),
        daysWaiting,
      };
    })
    .sort((a, b) => b.daysWaiting - a.daysWaiting);

  const collectableLines = lines.filter((l) => l.collectable);
  const summary = {
    rows: parsed.rows.length,
    matched: lines.filter(
      (l) => l.status === "match" || l.status === "difference" || l.status === "already_collected"
    ).length,
    collectableCount: collectableLines.length,
    collectableTotal: round2(collectableLines.reduce((n, l) => n + (l.amount ?? 0), 0)),
    differences: lines.filter((l) => l.status === "difference").length,
    differenceTotal: round2(
      lines
        .filter((l) => l.status === "difference")
        .reduce((n, l) => n + (l.difference ?? 0), 0)
    ),
    alreadyCollected: lines.filter((l) => l.status === "already_collected").length,
    notCod: lines.filter((l) => l.status === "not_cod").length,
    notDelivered: lines.filter((l) => l.status === "not_delivered").length,
    notFound: lines.filter((l) => l.status === "not_found").length,
    notFoundTotal: round2(
      lines
        .filter((l) => l.status === "not_found")
        .reduce((n, l) => n + (l.amount ?? 0), 0)
    ),
    noAmount: lines.filter((l) => l.status === "no_amount").length,
    statementTotal: round2(lines.reduce((n, l) => n + (l.amount ?? 0), 0)),
  };

  return {
    usedHeader: parsed.usedHeader,
    skippedRows: parsed.skipped,
    lines,
    summary,
    outstanding,
    outstandingTotal: round2(outstanding.reduce((n, o) => n + o.total, 0)),
  };
}
