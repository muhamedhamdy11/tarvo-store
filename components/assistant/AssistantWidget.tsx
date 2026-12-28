"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";
import { useCatalog, useCatalogMeta } from "@/lib/catalog/context";
import { useCart } from "@/lib/cart";
import { BRAND, recommendedSize, type Product } from "@/lib/data";
import { manualWallet } from "@/lib/manual-wallet";
import { maxZoneRate, minZoneRate } from "@/lib/shipping";
import { cx, formatEGP } from "@/lib/format";
import { Mark } from "@/components/Logo";
import { track } from "@/lib/analytics";
import {
  answerQuestion,
  formatOrderSummary,
  greeting,
  parseOrderId,
  trackAskIdentifier,
  trackBadId,
  trackLookupError,
  trackNotFound,
  type AssistantReply,
  type AssistantState,
} from "@/lib/assistant/brain";

type TaviPrefs = {
  size?: string;
  style?: "calm" | "bold";
  gender?: "men" | "women";
  colorEn?: string;
};

type Msg = {
  role: "user" | "assistant";
  text: string;
  links?: AssistantReply["links"];
  suggestions?: string[];
  products?: Product[];
  addAll?: boolean;
};

const WELCOME_KEY = "tarvo_tavi_welcomed";

export function AssistantWidget() {
  const { lang } = useLang();
  const pathname = usePathname();
  const products = useCatalog();
  const { promos = [], categories, settings, payment } = useCatalogMeta();
  const paused = settings?.orderingPaused === true;
  const { add, addMany, items: cartItems } = useCart();
  const cartCount = cartItems.reduce((s, i) => s + i.line.qty, 0);

  const [open, setOpen] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [aState, setAState] = useState<AssistantState>({ flow: "idle" });
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const [sessionId] = useState(() => {
    try {
      let sid = window.sessionStorage.getItem("tarvo_tavi_sid");
      if (!sid) {
        sid = `tvi-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
        window.sessionStorage.setItem("tarvo_tavi_sid", sid);
      }
      return sid;
    } catch {
      return `tvi-${Date.now().toString(36)}`;
    }
  });
  const [prefs, setPrefs] = useState<TaviPrefs>(() => {
    try {
      const raw = window.localStorage.getItem("tarvo_tavi_prefs");
      return raw ? (JSON.parse(raw) as TaviPrefs) : {};
    } catch {
      return {};
    }
  });
  const updatePrefs = (patch: Partial<TaviPrefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      try {
        window.localStorage.setItem("tarvo_tavi_prefs", JSON.stringify(next));
      } catch {
        /* private mode — memory just won't persist */
      }
      return next;
    });
  };
  const [confirmClear, setConfirmClear] = useState(false);

  const clearPrefs = () => {
    setPrefs({});
    try {
      window.localStorage.removeItem("tarvo_tavi_prefs");
    } catch {
      /* ignore */
    }
  };

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const seeded = useRef(false);
  const farewellShownFor = useRef(0);

  const hidden = pathname.startsWith("/admin") || pathname.startsWith("/checkout");
  const clearMobileCta = pathname.startsWith("/product/");
  const ar = lang === "ar";

  // One soft welcome teaser per session (spec: welcome + floating chat).
  useEffect(() => {
    if (hidden) return;
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(WELCOME_KEY) === "1";
    } catch {
      /* storage unavailable — teaser still fine */
    }
    if (seen) return;
    const id = window.setTimeout(() => {
      setTeaser(true);
      markWelcomed();
    }, 1200);
    return () => window.clearTimeout(id);
  }, [hidden]);

  // On a phone the on-screen keyboard shrinks the visible viewport without
  // resizing the layout. Follow visualViewport so the sheet never runs under
  // the keyboard or the browser chrome.
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const apply = () => {
      // Space from the top of the visible viewport down to where the sheet is
      // anchored, so the sheet's own top never runs off the screen.
      const anchor = Math.max(
        0,
        Math.round(window.innerHeight - (vv.height + vv.offsetTop))
      );
      const visible = Math.max(220, Math.round(vv.height - anchor - 16));
      document.documentElement.style.setProperty("--tavi-visible", `${visible}px`);
    };
    apply();
    vv.addEventListener("resize", apply);
    vv.addEventListener("scroll", apply);
    return () => {
      vv.removeEventListener("resize", apply);
      vv.removeEventListener("scroll", apply);
      document.documentElement.style.removeProperty("--tavi-visible");
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The welcome nudge is only a short hello — it bows out on its own so it
  // never sits over the product photography.
  useEffect(() => {
    if (!teaser) return;
    const id = window.setTimeout(() => {
      setTeaser(false);
      try {
        window.sessionStorage.setItem(WELCOME_KEY, "1");
      } catch {
        /* ignore */
      }
    }, 9000);
    return () => window.clearTimeout(id);
  }, [teaser]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, typing, open]);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 180);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const markWelcomed = () => {
    try {
      window.sessionStorage.setItem(WELCOME_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  const pushAssistant = (r: AssistantReply) =>
    setMessages((m) => [
      ...m,
      {
        role: "assistant",
        text: r.text,
        links: r.links,
        suggestions: r.suggestions,
        products: r.products,
        addAll: r.addAll,
      },
    ]);

  // Fire-and-forget conversation logging for the studio dashboard.
  // The order-tracking identifier turn is never logged (see send()).
  const logTurn = (userText: string, assistantText: string) => {
    void fetch("/api/assistant/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        lang,
        path: pathname,
        user: userText,
        assistant: assistantText,
      }),
      keepalive: true,
    }).catch(() => {});
  };

  const detectPrefs = (raw: string, wasStyleFlow: boolean): Partial<TaviPrefs> => {
    const out: Partial<TaviPrefs> = {};
    const sizeM =
      raw.match(/(?:مقاسي|أنا مقاس|انا مقاس)\s*(XXL|XL|XS|S|M|L)\b/i) ||
      raw.match(/\bmy size is\s+(XXL|XL|XS|S|M|L)\b/i);
    if (sizeM) out.size = sizeM[1].toUpperCase();
    if (wasStyleFlow) {
      if (/(جريء|جريئ|يلفت|ملفت|bold|standout)/i.test(raw)) out.style = "bold";
      else if (/(هادي|هادئ|بسيط|minimal|calm)/i.test(raw)) out.style = "calm";
    }
    if (/(رجالي|للرجال|\bfor men\b|\bmen'?s\b)/i.test(raw)) out.gender = "men";
    else if (/(نسائي|نسائية|للسيدات|\bfor women\b|\bwomen'?s\b)/i.test(raw)) out.gender = "women";
    if (/(بحب|أحب|احب|أفضل|افضل|يعجبني|like|prefer|love)/i.test(raw)) {
      const color = products
        .flatMap((p) => p.colors)
        .find((c) => raw.includes(c.name.ar) || raw.toLowerCase().includes(c.name.en.toLowerCase()));
      if (color) out.colorEn = color.name.en;
    }
    return out;
  };

  const sayFarewellIfNeeded = () => {
    const userCount = messages.filter((m) => m.role === "user").length;
    if (userCount === 0) return;
    const last = messages[messages.length - 1];
    if (
      last?.role === "assistant" &&
      (last.text.includes("أشوفك على خير") || last.text.includes("See you soon"))
    )
      return;
    if (farewellShownFor.current === messages.length) return;
    farewellShownFor.current = messages.length;
    pushAssistant({
      text: ar
        ? "شكرًا لوقتك — أنا هنا دايمًا لما تحتاجني. أشوفك على خير!"
        : "Thanks for your time — I'm always here when you need me. See you soon!",
    });
  };

  const openPanel = () => {
    setOpen(true);
    setTeaser(false);
    markWelcomed();
    if (!seeded.current) {
      seeded.current = true;
      const g = greeting(lang);
      let text = g.text;
      let suggestions = g.suggestions;
      // Contextual opener: on a product page, lead with size/price help for
      // that piece; with items in the bag, offer to complete the set.
      const slug = pathname?.startsWith("/product/") ? pathname.split("/")[2] : null;
      const ctxProduct = slug ? products.find((p) => p.slug === slug) : undefined;
      if (ctxProduct) {
        const name = lang === "ar" ? ctxProduct.name.ar : ctxProduct.name.en;
        text =
          lang === "ar"
            ? `أهلًا بيك! شايفك في صفحة ${name} — تحب أساعدك في اختيار المقاس، ولا تعرف السعر والتفاصيل؟`
            : `Hey! I see you're viewing ${name} — want help picking your size, or the price and details?`;
        suggestions =
          lang === "ar"
            ? ["مقاسي كام؟", `بكام ${name}؟`, "الشحن بكام؟"]
            : ["What size am I?", `How much is ${name}?`, "Shipping cost?"];
      } else if (cartCount > 0) {
        text =
          g.text +
          (lang === "ar"
            ? "\nشايف إن في سلتك قطع — تحب أكمّل معاك الطقم، ولا أساعدك تكمل الطلب؟"
            : "\nI see you have items in your bag — want me to complete the set, or help you finish the order?");
        suggestions =
          lang === "ar"
            ? ["ساعدني أختار طقم", "الشحن بكام؟", "عايز أتابع طلبي"]
            : ["Help me choose an outfit", "Shipping cost?", "Track my order"];
      }
      setMessages([{ role: "assistant", text, suggestions }]);
    }
  };

  // External presets (e.g. the PDP "ask TAVI about your size" button):
  // open the panel and send the preset question once.
  function openWithPreset(preset: string) {
    openPanel();
    window.setTimeout(() => send(preset), 350);
  }

  useEffect(() => {
    const consume = () => {
      let preset: string | null = null;
      try {
        preset = window.sessionStorage.getItem("tarvo_tavi_preset");
        if (preset) window.sessionStorage.removeItem("tarvo_tavi_preset");
      } catch {
        /* ignore */
      }
      if (preset) openWithPreset(preset);
    };
    const onPreset = (e: Event) => {
      const text = (e as CustomEvent<{ text?: string }>).detail?.text;
      if (text) {
        try {
          window.sessionStorage.setItem("tarvo_tavi_preset", text);
        } catch {
          /* ignore */
        }
      }
      consume();
    };
    const onOpen = () => openPanel();
    window.addEventListener("tarvo:tavi-preset", onPreset);
    window.addEventListener("tarvo:open-tavi", onOpen);
    consume();
    return () => {
      window.removeEventListener("tarvo:tavi-preset", onPreset);
      window.removeEventListener("tarvo:open-tavi", onOpen);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = (rawText: string) => {
    const text = rawText.trim();
    if (!text || typing) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    const detected = detectPrefs(text, aState.flow === "style_pref");
    if (Object.keys(detected).length) updatePrefs(detected);

    if (aState.flow === "track_order") {
      const id = parseOrderId(text);
      setTyping(true);
      window.setTimeout(() => {
        setTyping(false);
        if (id) {
          setAState({ flow: "track_id", orderId: id });
          const replyText = trackAskIdentifier(lang);
          pushAssistant({ text: replyText });
          logTurn(text, replyText);
        } else {
          const replyText = trackBadId(lang);
          pushAssistant({ text: replyText });
          logTurn(text, replyText);
        }
      }, 450);
      return;
    }

    if (aState.flow === "track_id") {
      const orderId = aState.orderId;
      setAState({ flow: "idle" });
      setTyping(true);
      void (async () => {
        try {
          const ident = text.trim();
          const isEmail = ident.includes("@");
          const res = await fetch("/api/orders/lookup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(
              isEmail ? { order: orderId, email: ident } : { order: orderId, phone: ident }
            ),
          });
          const data = (await res.json().catch(() => null)) as
            | { ok?: boolean; order?: Parameters<typeof formatOrderSummary>[0] }
            | null;
          setTyping(false);
          if (res.ok && data?.ok && data.order) {
            pushAssistant(formatOrderSummary(data.order, lang));
          } else {
            pushAssistant({ text: trackNotFound(lang) });
          }
        } catch {
          setTyping(false);
          pushAssistant({ text: trackLookupError(lang) });
        }
      })();
      return;
    }

    setTyping(true);
    window.setTimeout(() => {
      const rawAns = answerQuestion(
        text,
        {
          lang,
          products,
          promos,
          categories,
          fees: {
            freeShippingThreshold: settings?.freeShippingThreshold ?? 0,
            shippingFrom: minZoneRate(settings),
            shippingTo: maxZoneRate(settings),
            codFee: settings?.codFee ?? BRAND.codFee,
            exchangeFee: settings?.exchangeFee ?? BRAND.exchangeFee,
          },
          onlinePayments: payment?.onlineWallet === true,
          manualWallet: manualWallet(settings).active,
          walletNumber: manualWallet(settings).number,
          walletName: manualWallet(settings).name,
          orderingPaused: paused,
          whatsapp: settings?.whatsapp,
          prefs,
        },
        aState
      );
      // While orders are paused, say so up front on every answer so nothing
      // TAVI suggests (add to bag, checkout…) reads as live ordering.
      const ans = paused
        ? {
            ...rawAns,
            reply: {
              ...rawAns.reply,
              text:
                (lang === "ar"
                  ? "ملحوظة: استقبال الأوردرات الجديدة متوقف مؤقتًا دلوقتي. "
                  : "Note: new orders are paused for now. ") + rawAns.reply.text,
            },
          }
        : rawAns;
      setTyping(false);
      setAState(ans.nextState);
      pushAssistant(ans.reply);
      logTurn(text, ans.reply.text);
      const recMatch = ans.reply.text.match(
        /(?:الأقرب ليك مقاس|closest size is)\s*([A-Z0-9]+)/i
      );
      if (recMatch) updatePrefs({ size: recMatch[1].toUpperCase() });
    }, 550);
  };

  const flagAdded = (ids: string[]) => {
    setAdded((prev) => {
      const next = { ...prev };
      for (const id of ids) next[id] = true;
      return next;
    });
    window.setTimeout(() => {
      setAdded((prev) => {
        const next = { ...prev };
        for (const id of ids) next[id] = false;
        return next;
      });
    }, 1800);
  };

  const quickAdd = (p: Product) => {
    add(p.id, recommendedSize(p), p.colors[0]?.name.en ?? "", 1);
    track("add_to_cart", {
      items: [{ id: p.id, name: p.name.en, price: p.price, qty: 1 }],
    });
    flagAdded([p.id]);
  };

  const quickAddAll = (set: Product[]) => {
    addMany(
      set.map((p) => ({
        id: p.id,
        size: recommendedSize(p),
        color: p.colors[0]?.name.en ?? "",
      }))
    );
    track("add_to_cart", {
      items: set.map((p) => ({ id: p.id, name: p.name.en, price: p.price, qty: 1 })),
    });
    flagAdded(set.map((p) => p.id));
  };

  const memoryParts = [
    prefs.size ? (ar ? `مقاسك ${prefs.size}` : `size ${prefs.size}`) : null,
    prefs.style
      ? prefs.style === "calm"
        ? ar
          ? "ستايل هادي"
          : "calm style"
        : ar
          ? "ستايل جريء"
          : "bold style"
      : null,
    prefs.gender
      ? prefs.gender === "men"
        ? ar
          ? "رجالي"
          : "men"
        : ar
          ? "نسائي"
          : "women"
      : null,
    prefs.colorEn
      ? (() => {
          const c = products
            .flatMap((p) => p.colors)
            .find((x) => x.name.en === prefs.colorEn);
          return c ? (ar ? c.name.ar : c.name.en) : prefs.colorEn;
        })()
      : null,
  ].filter(Boolean) as string[];

  if (hidden) return null;

  const lastSuggestions =
    [...messages].reverse().find((m) => m.role === "assistant" && m.suggestions)?.suggestions ??
    greeting(lang).suggestions ??
    [];

  return (
    <div
      className={cx(
        "floating-dock fixed end-4 z-[215] flex flex-col items-end gap-3 md:end-7",
        "max-md:bottom-[calc(var(--page-bar-h,0px)+var(--dock-bar-h,0px)+12px)]",
        clearMobileCta ? "dock-raised md:bottom-24" : "md:bottom-7"
      )}
    >
      {/* Chat panel */}
      {open && (
        <div
          aria-hidden
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-0 bg-transparent"
        />
      )}
      {open && (
        <div
          role="dialog"
          aria-label={ar ? "محادثة TAVI" : "Chat with TAVI"}
          style={{ maxHeight: "var(--tavi-visible, min(66vh, 540px))" }}
          data-tavi-panel
          className="relative z-10 flex h-[min(66vh,540px)] w-[min(92vw,360px)] flex-col overflow-hidden rounded-[6px] border border-bone/15 bg-[#0b0b0e] shadow-[0_30px_70px_-20px_rgba(0,0,0,0.75)]"
        >
          <div className="flex items-center gap-3 border-b border-bone/10 bg-ink px-4 py-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-sand/40 bg-bone/[0.06]">
              <Mark className="h-5 w-5 text-sand" strokeWidth={2.6} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="num text-[13px] font-semibold tracking-[0.22em] text-bone" dir="ltr">
                TAVI
              </p>
              <p className="flex items-center gap-1.5 text-[10px] text-bone/60">
                <span className="dot-live" />
                {ar ? "متصل · مساعد TARVO الذكي" : "Online · TARVO AI"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                sayFarewellIfNeeded();
                setOpen(false);
              }}
              aria-label={ar ? "إغلاق المحادثة" : "Close chat"}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-bone/20 text-bone/70 transition hover:border-bone/60 hover:text-bone"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div ref={scrollRef} className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
            {messages.map((msg, i) => (
              <div key={i} className="flex flex-col gap-2">
                <div
                  className={cx(
                    "max-w-[88%] whitespace-pre-line px-3.5 py-2.5 text-[12.5px] leading-relaxed",
                    msg.role === "user"
                      ? "self-end rounded-[14px] rounded-ee-[4px] bg-sand font-medium text-ink"
                      : "self-start rounded-[14px] rounded-se-[4px] border border-bone/10 bg-bone/[0.07] text-bone/90"
                  )}
                >
                  {msg.text}
                </div>

                {msg.products && msg.products.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {msg.products.map((p) => (
                      <div
                        key={p.id}
                        className="w-[132px] shrink-0 overflow-hidden rounded-[4px] border border-bone/12 bg-bone/[0.04]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.image}
                          alt={ar ? p.name.ar : p.name.en}
                          loading="lazy"
                          className="h-24 w-full object-cover"
                        />
                        <div className="p-2">
                          <p className="line-clamp-2 min-h-[28px] text-[10.5px] leading-snug text-bone/85">
                            {ar ? p.name.ar : p.name.en}
                          </p>
                          <p className="num mt-1 text-[11px] font-medium text-sand">
                            {formatEGP(p.price, lang)}
                          </p>
                          <div className="mt-2 flex gap-1.5">
                            <Link
                              href={`/product/${p.slug}`}
                              onClick={() => setOpen(false)}
                              className="flex-1 rounded-full border border-bone/25 px-2 py-1.5 text-center text-[10px] font-medium text-bone/85 transition hover:border-bone hover:text-bone"
                            >
                              {ar ? "عرض" : "View"}
                            </Link>
                            {!paused && (
                              <button
                                type="button"
                                onClick={() => quickAdd(p)}
                                disabled={Boolean(added[p.id])}
                                className={cx(
                                  "flex-1 rounded-full px-2 py-1.5 text-[10px] font-semibold transition",
                                  added[p.id]
                                    ? "bg-sand/25 text-sand"
                                    : "bg-sand text-ink hover:bg-paper"
                                )}
                              >
                                {added[p.id] ? (ar ? "اتضافت ✓" : "Added ✓") : ar ? "ضيف" : "Add"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!paused && msg.addAll && msg.products && msg.products.length > 1 && (
                  <button
                    type="button"
                    onClick={() => quickAddAll(msg.products ?? [])}
                    className="btn btn-bone w-fit px-5 text-[11px]"
                  >
                    <span>{ar ? "ضيف الطقم كله للسلة" : "Add the whole set to bag"}</span>
                  </button>
                )}

                {msg.links && msg.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {msg.links.map((l) =>
                      l.href.startsWith("/") ? (
                        <Link
                          key={l.href + l.label}
                          href={l.href}
                          onClick={() => setOpen(false)}
                          className="rounded-full border border-sand/45 px-3 py-1.5 text-[10.5px] font-medium text-sand transition hover:bg-sand hover:text-ink"
                        >
                          {l.label}
                        </Link>
                      ) : (
                        <a
                          key={l.href + l.label}
                          href={l.href}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-sand/45 px-3 py-1.5 text-[10.5px] font-medium text-sand transition hover:bg-sand hover:text-ink"
                        >
                          {l.label}
                        </a>
                      )
                    )}
                  </div>
                )}
              </div>
            ))}

            {typing && (
              <div className="flex items-center gap-2 self-start rounded-[14px] rounded-se-[4px] border border-bone/10 bg-bone/[0.07] px-3.5 py-2.5 text-[11.5px] text-bone/60">
                <span className="dot-live" />
                {ar ? "TAVI بيكتب…" : "TAVI is typing…"}
              </div>
            )}
          </div>

          {lastSuggestions.length > 0 && (
            <div className="-mb-1 flex gap-1.5 overflow-x-auto px-4 pb-2">
              {lastSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  disabled={typing}
                  className="shrink-0 rounded-full border border-bone/20 px-3 py-1.5 text-[11px] text-bone/80 transition hover:border-sand hover:text-sand disabled:opacity-40"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-bone/10 p-3"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={ar ? "اسأل TAVI أي حاجة…" : "Ask TAVI anything…"}
              aria-label={ar ? "اكتب رسالتك" : "Type your message"}
              className="field min-w-0 flex-1"
              autoComplete="off"
            />
            <button
              type="submit"
              disabled={typing || !input.trim()}
              aria-label={ar ? "إرسال" : "Send"}
              className="btn btn-bone h-11 shrink-0 px-4 disabled:opacity-40"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 rtl:rotate-180" fill="none" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>

          {memoryParts.length > 0 && (
            <div className="flex items-center justify-center gap-2 px-4 pb-1.5 text-[9.5px] text-bone/55">
              <span>
                {ar ? "TAVI متذكر: " : "TAVI remembers: "}
                {memoryParts.join(" · ")}
              </span>
              {confirmClear ? (
                <span className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearPrefs();
                      setConfirmClear(false);
                    }}
                    className="rounded-full bg-bone px-2 py-1 text-[9.5px] text-ink"
                  >
                    {ar ? "أيوه امسح" : "Yes, forget"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-1 py-1 underline underline-offset-2"
                  >
                    {ar ? "سيبها" : "Keep"}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="shrink-0 px-1 py-1 underline underline-offset-2 transition hover:text-sand"
                >
                  {ar ? "امسح الذاكرة" : "Forget"}
                </button>
              )}
            </div>
          )}
          <p className="pb-2.5 text-center text-[9px] tracking-[0.08em] text-bone/55">
            {ar ? "مساعدة صغيرة… ستايل أحلى" : "A little help. A better style."}
          </p>
        </div>
      )}

    </div>
  );
}
