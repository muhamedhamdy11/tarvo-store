"use client";

export type ConsentChoice = "all" | "essential";

const CONSENT_KEY = "tarvo_consent_v1";
export const CONSENT_EVENT = "tarvo:consent";
export const OPEN_CONSENT_EVENT = "tarvo:open-consent";

export type AnalyticsItem = {
  id: string;
  name: string;
  price: number;
  qty: number;
};

type EventArgs = {
  items?: AnalyticsItem[];
  value?: number;
  orderId?: string;
};

type EventName =
  | "view_item"
  | "add_to_cart"
  | "begin_checkout"
  | "purchase"
  | "newsletter_signup";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[] };
    _fbq?: unknown;
  }
}

let queue: Array<{ event: EventName; args: EventArgs }> = [];

export function analyticsConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_GA_ID || process.env.NEXT_PUBLIC_META_PIXEL_ID
  );
}

export function getConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { choice?: string } | string;
    const choice = typeof parsed === "string" ? parsed : parsed.choice;
    return choice === "all" || choice === "essential" ? choice : null;
  } catch {
    return null;
  }
}

export function writeConsent(choice: ConsentChoice) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ choice, at: new Date().toISOString() })
    );
  } catch {
    /* storage can fail in private mode; the session still works */
  }
  window.dispatchEvent(
    new CustomEvent<ConsentChoice>(CONSENT_EVENT, { detail: choice })
  );
}

export function openConsentManager() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
  // On phones the notice sits in the flow at the top of the page, so opening it
  // from the footer has to take the visitor to it.
  if (window.innerWidth < 640) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

export function hasAnalyticsConsent() {
  return getConsent() === "all";
}

export function loadAnalytics() {
  if (typeof window === "undefined") return;
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;

  if (gaId && !document.getElementById("tarvo-ga")) {
    const script = document.createElement("script");
    script.id = "tarvo-ga";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);

    const inline = document.createElement("script");
    inline.id = "tarvo-ga-init";
    inline.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{anonymize_ip:true,send_page_view:false,transport_type:'beacon'});`;
    document.head.appendChild(inline);
  }

  if (pixelId && !document.getElementById("tarvo-pixel")) {
    const inline = document.createElement("script");
    inline.id = "tarvo-pixel";
    inline.text = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');`;
    document.head.appendChild(inline);
  }
}

export function pageview(pathname: string) {
  if (!hasAnalyticsConsent()) return;
  const path = pathname || "/";
  window.gtag?.("event", "page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
  window.fbq?.("track", "PageView");
}

export function track(event: EventName, args: EventArgs = {}) {
  if (!hasAnalyticsConsent()) {
    if (queue.length < 25) queue.push({ event, args });
    return;
  }
  send(event, args);
}

export function flushQueue() {
  if (!hasAnalyticsConsent() || queue.length === 0) return;
  const pending = queue;
  queue = [];
  for (const entry of pending) send(entry.event, entry.args);
}

function send(event: EventName, args: EventArgs = {}) {
  const { items = [], value, orderId } = args;
  const total =
    value ?? items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const gaItems = items.map((item) => ({
    item_id: item.id,
    item_name: item.name,
    price: item.price,
    quantity: item.qty,
  }));

  const gaParams: Record<string, unknown> = {
    currency: "EGP",
    value: total,
    items: gaItems,
  };
  if (orderId) gaParams.transaction_id = orderId;

  window.gtag?.("event", event, gaParams);

  const metaName =
    event === "view_item"
      ? "ViewContent"
      : event === "add_to_cart"
        ? "AddToCart"
        : event === "begin_checkout"
          ? "InitiateCheckout"
          : event === "purchase"
            ? "Purchase"
            : "Lead";

  const metaParams: Record<string, unknown> = {
    content_type: "product",
    content_ids: items.map((item) => item.id),
    contents: items.map((item) => ({
      id: item.id,
      quantity: item.qty,
      item_price: item.price,
    })),
    currency: "EGP",
    value: total,
  };
  if (orderId) metaParams.order_id = orderId;

  if (event === "newsletter_signup") {
    delete metaParams.content_type;
    delete metaParams.content_ids;
    delete metaParams.contents;
    metaParams.content_name = "newsletter";
  }

  window.fbq?.("track", metaName, metaParams);
}
