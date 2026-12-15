import type { AccountingState } from "./store";

/**
 * Minimal .xlsx writer (STORE-method zip + inline-string sheets).
 * No external dependencies: builds a real Excel workbook in the browser
 * and triggers a download. Sheets: overview/profit, per-product profit,
 * customers, suppliers, purchases, treasury balances and entries.
 */

export type ExcelReport = {
  customers: Array<{
    name: string; phone: string; email: string; governorate: string;
    ordersCount: number; totalSpent: number; lastOrderAt: string;
  }>;
  profit: {
    revenue: number; cogs: number; shippingCharged: number;
    shippingCost?: number; codFees?: number; estProfit: number;
    marginPct: number; ordersCount: number; excludedDemoCount: number;
    missingCost: Array<{ id: string; name: { en: string; ar: string } }>;
  };
  monthly?: MonthlyReport | null;
  perProduct: Array<{
    id: string; name: { en: string; ar: string }; qty: number;
    revenue: number; cogs: number; profit: number; costKnown: boolean;
  }>;
  payables: Array<{ supplierId: string; name: string; payable: number }>;
  balances: Array<{ accountId: string; name: string; balance: number }>;
};

export type MonthlyReport = {
  ordersTotal: number; cancelledCount: number; cancelledValue: number;
  deliveredCount: number; demoCount: number; complaints: number; exchanges: number;
  returns: number;
  collectionsCount: number; collectionsTotal: number; treasuryOut: number;
  purchasesTotal: number; codFees: number;
};

type Row = Array<string | number>;
type Lang = "ar" | "en";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function colName(n: number): string {
  let s = "";
  let x = n + 1;
  while (x > 0) {
    const m = (x - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    x = Math.floor((x - 1) / 26);
  }
  return s;
}

function sheetXml(rows: Row[]): string {
  const maxCols = Math.max(1, ...rows.map((r) => r.length));
  let xml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<dimension ref="A1:${colName(maxCols - 1)}${Math.max(1, rows.length)}"/>` +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    "<sheetData>";
  rows.forEach((row, ri) => {
    xml += `<row r="${ri + 1}">`;
    row.forEach((cell, ci) => {
      const ref = `${colName(ci)}${ri + 1}`;
      if (typeof cell === "number" && Number.isFinite(cell)) {
        xml += `<c r="${ref}"><v>${cell}</v></c>`;
      } else {
        xml += `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(String(cell ?? ""))}</t></is></c>`;
      }
    });
    xml += "</row>";
  });
  xml += "</sheetData></worksheet>";
  return xml;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function zipStore(files: Array<{ name: string; content: string }>): Uint8Array {
  const enc = new TextEncoder();
  const dosTime = 0;
  const dosDate = ((2024 - 1980) << 9) | (1 << 5) | 1;
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const f of files) {
    const data = enc.encode(f.content);
    const nameBytes = enc.encode(f.name);
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 filename flag
    local.setUint16(8, 0, true); // STORE
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    const localBytes = new Uint8Array(local.buffer);
    chunks.push(localBytes, nameBytes, data);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true);
    cen.setUint16(12, dosTime, true);
    cen.setUint16(14, dosDate, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, data.length, true);
    cen.setUint32(24, data.length, true);
    cen.setUint16(28, nameBytes.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nameBytes);

    offset += localBytes.length + nameBytes.length + data.length;
  }

  const centralBytes = central.reduce((n, c) => n + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralBytes, true);
  end.setUint32(16, offset, true);

  const all = [...chunks, ...central, new Uint8Array(end.buffer)];
  const total = all.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of all) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

function sheetName(name: string): string {
  return name.replace(/[\\/?*[\]:]/g, "-").slice(0, 31) || "Sheet";
}

export function accountingWorkbook(
  state: AccountingState,
  report: ExcelReport,
  lang: Lang
): Uint8Array {
  const ar = lang === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const supplierName = (id: string) => state.suppliers.find((s) => s.id === id)?.name ?? "—";
  const accountName = (id: string) => state.accounts.find((a) => a.id === id)?.name ?? "—";
  const payOf = (id: string) => report.payables.find((p) => p.supplierId === id)?.payable ?? 0;

  const sheets: Array<{ name: string; rows: Row[] }> = [
    {
      name: L("نظرة عامة", "Overview"),
      rows: [
        [L("إيرادات المبيعات (ج.م)", "Sales revenue (EGP)"), report.profit.revenue],
        [L("تكلفة البضاعة المباعة (ج.م)", "Cost of goods sold (EGP)"), report.profit.cogs],
        [L("الشحن المحصّل من العملاء (ج.م)", "Shipping charged to customers (EGP)"), report.profit.shippingCharged],
        [L("تكلفة الشحن لشركات الشحن (ج.م)", "Courier shipping cost (EGP)"), report.profit.shippingCost ?? report.profit.shippingCharged],
        [L("رسوم التحصيل عند الاستلام — ممرّرة لشركة الشحن (ج.م)", "COD fees — pass-through to courier (EGP)"), report.profit.codFees ?? 0],
        [L("الربح التقديري (ج.م)", "Estimated profit (EGP)"), report.profit.estProfit],
        [L("هامش الربح %", "Margin %"), report.profit.marginPct],
        [L("أوردرات محسوبة", "Orders counted"), report.profit.ordersCount],
        [L("أوردرات تجريبية مستبعدة", "Demo orders excluded"), report.profit.excludedDemoCount],
        [L("إجمالي الخزنة والحسابات (ج.م)", "Total treasury & accounts (EGP)"), report.balances.reduce((n, b) => n + b.balance, 0)],
        [L("إجمالي مستحقات الموردين (ج.م)", "Total supplier payables (EGP)"), report.payables.reduce((n, p) => n + p.payable, 0)],
        [L("منتجات بلا سعر تكلفة", "Products without cost price"), report.profit.missingCost.map((m) => (ar ? m.name.ar : m.name.en)).join("، ")],
        [L("ملحوظة", "Note"), L("الربح = (المجموع بعد الخصم) − تكلفة البضاعة − تكلفة الشحن الفعلية لشركة الشحن (المدخلة لكل أوردر؛ ولو مش مدخلة بيتستخدم الشحن المحصّل تقديريًا). رسوم التحصيل ممرّرة لشركة الشحن. الأوردرات الملغاة والتجريبية مستبعدة.", "Profit = (subtotal after discount) − COGS − actual courier cost (entered per order; falls back to shipping charged as estimate). COD fees pass through to the courier. Cancelled and demo orders are excluded.")],
      ],
    },
    {
      name: L("ربح المنتجات", "Product profit"),
      rows: [
        [L("المنتج", "Product"), L("المباع", "Sold"), L("الإيرادات (ج.م)", "Revenue (EGP)"), L("التكلفة (ج.م)", "Cost (EGP)"), L("الربح (ج.م)", "Profit (EGP)"), L("التكلفة معلومة؟", "Cost known?")],
        ...report.perProduct.map((p) => [
          ar ? p.name.ar : p.name.en,
          p.qty,
          p.revenue,
          p.cogs,
          p.profit,
          p.costKnown ? L("نعم", "Yes") : L("لا", "No"),
        ]),
      ],
    },
    {
      name: L("العملاء", "Customers"),
      rows: [
        [L("الاسم", "Name"), L("الهاتف", "Phone"), L("البريد الإلكتروني", "Email"), L("المحافظة", "Governorate"), L("عدد الطلبات", "Orders"), L("إجمالي المشتريات (ج.م)", "Total spent (EGP)"), L("آخر طلب (UTC)", "Last order (UTC)")],
        ...report.customers.map((cu) => [
          cu.name, cu.phone, cu.email, cu.governorate, cu.ordersCount, cu.totalSpent,
          cu.lastOrderAt ? cu.lastOrderAt.slice(0, 16).replace("T", " ") : "",
        ]),
      ],
    },
    {
      name: L("الموردون", "Suppliers"),
      rows: [
        [L("الاسم", "Name"), L("الهاتف", "Phone"), L("البريد الإلكتروني", "Email"), L("الرصيد الافتتاحي المستحق (ج.م)", "Opening payable (EGP)"), L("المستحق الحالي (ج.م)", "Current payable (EGP)"), L("ملاحظات", "Notes")],
        ...state.suppliers.map((s) => [s.name, s.phone ?? "", s.email ?? "", s.openingBalance, payOf(s.id), s.notes ?? ""]),
      ],
    },
    {
      name: L("المشتريات", "Purchases"),
      rows: [
        [L("التاريخ", "Date"), L("المورد", "Supplier"), L("الأصناف", "Items"), L("الشحن (ج.م)", "Shipping (EGP)"), L("الإجمالي (ج.م)", "Total (EGP)"), L("المدفوع (ج.م)", "Paid (EGP)"), L("المتبقي (ج.م)", "Remaining (EGP)")],
        ...[...state.purchases]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((p) => {
            const lines = p.lines.reduce((n, l) => n + l.qty * l.unitCost, 0);
            const total = Math.round((lines + p.shippingCost) * 100) / 100;
            return [
              p.date,
              supplierName(p.supplierId),
              p.lines.map((l) => `${l.desc} ×${l.qty}`).join("، "),
              p.shippingCost,
              total,
              p.paidAmount,
              Math.round((total - p.paidAmount) * 100) / 100,
            ];
          }),
      ],
    },
    {
      name: L("الخزنة", "Treasury"),
      rows: [
        [L("الحساب", "Account"), L("الرصيد (ج.م)", "Balance (EGP)")],
        ...report.balances.map((b) => [b.name, b.balance]),
      ],
    },
    {
      name: L("مصروفات متكررة", "Recurring expenses"),
      rows: [
        [L("البند", "Label"), L("المبلغ (ج.م)", "Amount (EGP)"), L("الحساب", "Account"), L("البند المحاسبي", "Category"), L("يوم الاستحقاق", "Due day"), L("نشط؟", "Active"), L("آخر تشغيل", "Last run")],
        ...state.recurring.map((r) => [
          r.label,
          r.amount,
          accountName(r.accountId),
          r.category,
          r.dayOfMonth,
          r.active ? L("نعم", "Yes") : L("لا", "No"),
          r.lastRun ?? "",
        ]),
      ],
    },
    {
      name: L("حركات الخزنة", "Treasury entries"),
      rows: [
        [L("التاريخ", "Date"), L("الحساب", "Account"), L("النوع", "Type"), L("البند", "Category"), L("المبلغ (ج.م)", "Amount (EGP)"), L("ملاحظات", "Notes")],
        ...[...state.entries]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((e) => [
            e.date,
            accountName(e.accountId),
            e.direction === "in" ? L("وارد", "In") : L("منصرف", "Out"),
            e.category,
            e.direction === "in" ? e.amount : -e.amount,
            e.note ?? "",
          ]),
      ],
    },
    ...(report.monthly
      ? [
          {
            name: L("التقرير الشهري", "Monthly report"),
            rows: [
              [L("البند", "Item"), L("القيمة", "Value")],
              [L("إجمالي الأوردرات", "Total orders"), report.monthly.ordersTotal],
              [L("أوردرات تم تسليمها", "Delivered orders"), report.monthly.deliveredCount],
              [L("أوردرات ملغاة", "Cancelled orders"), report.monthly.cancelledCount],
              [L("قيمة الأوردرات الملغاة (ج.م)", "Cancelled value (EGP)"), report.monthly.cancelledValue],
              [L("أوردرات تجريبية", "Demo orders"), report.monthly.demoCount],
              [L("شكاوى ورسائل العملاء", "Customer complaints & messages"), report.monthly.complaints],
              [L("طلبات الاستبدال", "Exchange requests"), report.monthly.exchanges],
              [L("طلبات الإرجاع", "Return requests"), report.monthly.returns],
              [L("كاش اتحصّل واتضاف للخزنة (ج.م)", "Cash collected to treasury (EGP)"), report.monthly.collectionsTotal],
              [L("عدد مرات التحصيل", "Collections count"), report.monthly.collectionsCount],
              [L("مصروفات خارجة من الخزنة (ج.م)", "Treasury money out (EGP)"), report.monthly.treasuryOut],
              [L("مشتريات الفترة (ج.م)", "Purchases in period (EGP)"), report.monthly.purchasesTotal],
              [L("رسوم التحصيل عند الاستلام (ج.م)", "COD fees (EGP)"), report.monthly.codFees],
              [L("ملحوظة", "Note"), L("الشكاوى والاستبدالات والإرجاعات من سجل الإشعارات (آخر ٢٠٠ إشعار).", "Complaints, exchanges and returns come from the notifications feed (latest 200).")],
            ] as Row[],
          },
        ]
      : []),
  ];

  const sheetNames = sheets.map((s) => sheetName(s.name));
  const overrides = sheetNames
    .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
    .join("");
  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    overrides +
    "</Types>";
  const rels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    "</Relationships>";
  const wbRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    sheetNames
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join("") +
    "</Relationships>";
  const workbook =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    "<sheets>" +
    sheetNames.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("") +
    "</sheets></workbook>";

  return zipStore([
    { name: "[Content_Types].xml", content: contentTypes },
    { name: "_rels/.rels", content: rels },
    { name: "xl/workbook.xml", content: workbook },
    { name: "xl/_rels/workbook.xml.rels", content: wbRels },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, content: sheetXml(s.rows) })),
  ]);
}

export function downloadSimpleXlsx(rows: Row[], sheetTitle: string, filename: string) {
  const name = sheetName(sheetTitle);
  const overrides = `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    overrides +
    "</Types>";
  const rels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    "</Relationships>";
  const wbRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    "</Relationships>";
  const workbook =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets><sheet name="${esc(name)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const bytes = zipStore([
    { name: "[Content_Types].xml", content: contentTypes },
    { name: "_rels/.rels", content: rels },
    { name: "xl/workbook.xml", content: workbook },
    { name: "xl/_rels/workbook.xml.rels", content: wbRels },
    { name: "xl/worksheets/sheet1.xml", content: sheetXml(rows) },
  ]);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadAccountingExcel(state: AccountingState, report: ExcelReport, lang: Lang) {
  const bytes = accountingWorkbook(state, report, lang);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tarvo-accounts-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
