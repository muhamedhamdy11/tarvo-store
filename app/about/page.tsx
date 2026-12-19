import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getCatalogState } from "@/lib/catalog/store";
import { BRAND, resolveSocialLinks } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  return {
    title: ar ? "حكايتنا" : "Our story",
    description: ar
      ? "TARVO — ملابس كل يوم مصنوعة في مصر بعناية: خامات تقيلة، تشطيب نضيف، ومقاسات صادقة."
      : "TARVO — everyday clothes made in Egypt with care: heavy fabrics, clean finishing, honest sizing.",
  };
}

const AR_PILLARS = [
  {
    n: "01",
    title: "الوزن اللي يتحس",
    copy:
      "فليس قطني مدبّر ٣٢٠ و٣٠٠ جرام — تقيل في الإيد، بيلين مع الغسيل، وبيحافظ على شكله بدل ما يبوظ بعد أول مرة.",
  },
  {
    n: "02",
    title: "التشطيب الأول",
    copy:
      "ريـب مضلّع مابتلتويش، سحّابة معدن، دروستربج بأطراف معدن، وتطريز نضيف — التفاصيل الصغيرة هي الفرق.",
  },
  {
    n: "03",
    title: "مقاسات صادقة",
    copy:
      "جدول مقاسات حقيقي بطول الموديل، واستبدال ١٤ يوم (الأول مجاني). لو المقاس مش مظبوط، بنظبطه معاك.",
  },
  {
    n: "04",
    title: "خدمة شخصية",
    copy:
      "بتتكلم معانا على واتساب مش مع بوت. بنرد على أسئلتك عن المقاس والطلب والتحويل بنفسنا.",
  },
];

const EN_PILLARS = [
  {
    n: "01",
    title: "Weight you can feel",
    copy:
      "Brushed cotton fleece at 320 and 300 gsm — heavy in the hand, softer with every wash, and it keeps its shape instead of collapsing after the first one.",
  },
  {
    n: "02",
    title: "Finish first",
    copy:
      "Rib that doesn't twist, a metal zip, drawcords with metal tips, clean embroidery. The small details are the difference.",
  },
  {
    n: "03",
    title: "Honest sizing",
    copy:
      "A real size chart with model heights, and 14-day exchanges (the first one free). If the size isn't right, we fix it with you.",
  },
  {
    n: "04",
    title: "A real person",
    copy:
      "You talk to us on WhatsApp, not a bot. We answer questions about size, orders and transfers ourselves.",
  },
];

const AR_MATERIALS = [
  { name: "فليس قطن مدبّر", spec: "٣٢٠ جرام", hex: "#121214" },
  { name: "فليس قطن مدبّر", spec: "٣٠٠ جرام", hex: "#b7b5b0" },
  { name: "ريـب ٢×٢", spec: "أكمام ووسط", hex: "#e8e1d3" },
  { name: "سحّابة معدن", spec: "نص زيب", hex: "#7f7064" },
];

const EN_MATERIALS = [
  { name: "Brushed cotton fleece", spec: "320 gsm", hex: "#121214" },
  { name: "Brushed cotton fleece", spec: "300 gsm", hex: "#b7b5b0" },
  { name: "2×2 rib", spec: "cuffs & hem", hex: "#e8e1d3" },
  { name: "Metal zip", spec: "half-zip", hex: "#7f7064" },
];

export default async function AboutPage() {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  const state = await getCatalogState();
  const socialLinks = resolveSocialLinks(state.settings);
  const pillars = ar ? AR_PILLARS : EN_PILLARS;
  const materials = ar ? AR_MATERIALS : EN_MATERIALS;

  return (
    <>
      <section className="pb-14 pt-[124px] md:pt-[148px]">
        <div className="wrap">
          <p className="eyebrow">
            <span className="dot-live" />
            {ar ? "حكايتنا" : "Our story"}
          </p>
          <h1 className="display mt-4 whitespace-pre-line text-[clamp(2.4rem,7vw,5rem)]">
            {ar ? "ملابس كل يوم،\nمن مصر." : "Everyday clothes,\nfrom Egypt."}
          </h1>
          <p className="mt-5 max-w-xl text-[13.5px] leading-relaxed text-bone/65">
            {ar
              ? "TARVO بدأت من فكرة بسيطة: قطعة واحدة تنفع كل يوم، تلبسها وتغسلها وتفضل زي ما هي. مبنعملش مواسم كتير ولا قطع كتير — بنعمل شوية حاجات ونعملهم صح."
              : "TARVO started from a simple idea: one piece you can wear every day, wash, and still trust. We don't chase seasons or make dozens of pieces — we make a few things and make them right."}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/shop" className="btn btn-bone">
              <span>{ar ? "شوف التشكيلة" : "Shop the collection"}</span>
              <svg viewBox="0 0 24 24" className="arrow h-3.5 w-3.5 rtl:rotate-180" fill="none">
                <path
                  d="M5 12h14m-6-6 6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            <a
              href={socialLinks.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="link-line text-bone/60"
            >
              {ar ? "كلّمنا على واتساب" : "Message us on WhatsApp"}
            </a>
          </div>
        </div>
      </section>

      <section className="border-y border-bone/10">
        <div className="wrap grid grid-cols-2 gap-x-6 gap-y-8 py-9 md:grid-cols-4">
          {(ar
            ? [
                ["٤", "قطع في التشكيلة"],
                ["١٤", "يوم استبدال"],
                ["٣–٥", "أيام توصيل"],
                ["القاهرة", "صناعة مصرية"],
              ]
            : [
                ["4", "pieces in the collection"],
                ["14", "day exchanges"],
                ["3–5", "day delivery"],
                ["Cairo", "made in Egypt"],
              ]
          ).map(([big, small]) => (
            <div key={small}>
              <p className="display text-[clamp(1.6rem,3vw,2.2rem)] leading-none">{big}</p>
              <p className="mt-2 text-[9px] tracking-[0.16em] text-bone/60 uppercase">{small}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section-bone relative overflow-hidden">
        <div className="wrap">
          <p className="eyebrow mb-5">{ar ? "ليه TARVO؟" : "Why TARVO?"}</p>
          <h2 className="display whitespace-pre-line text-h2">
            {ar ? "أقل، بس أحسن." : "Fewer, better\nthings."}
          </h2>
          <p className="lead mt-6 max-w-xl">
            {ar
              ? "كل حاجة بنعملها بتعدي على نفس المعيار: هل تستاهل مكانها في دولابك؟ لو الجواب لا، مبتنزلش."
              : "Everything we make passes one test: does it earn its place in your wardrobe? If the answer is no, it doesn't ship."}
          </p>

          <div className="mt-12 grid gap-0 border-t border-ink/15 md:grid-cols-2">
            {pillars.map((p, i) => (
              <div
                key={p.n}
                className={`border-b border-ink/15 py-7 md:py-9 ${
                  i % 2 === 0 ? "md:pe-10" : "md:border-s md:ps-10"
                }`}
              >
                <div className="flex items-baseline gap-3">
                  <span className="num text-[11px] text-ink/60">{p.n}</span>
                  <h3 className="display text-[22px]">{p.title}</h3>
                </div>
                <p className="mt-2.5 max-w-md text-[12.5px] leading-relaxed text-ink/65">
                  {p.copy}
                </p>
              </div>
            ))}
          </div>

          <div id="materials" className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5 border-t border-ink/15 pt-6">
            <span className="text-[8.5px] tracking-[0.22em] text-ink/65 uppercase">
              {ar ? "فهرس الخامات" : "Material index"}
            </span>
            {materials.map((m) => (
              <div key={m.spec} className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full ring-1 ring-ink/20 ring-offset-2 ring-offset-paper"
                  style={{ background: m.hex }}
                />
                <span className="text-[10.5px] text-ink/65">{m.name}</span>
                <span className="num text-[9px] text-ink/60">{m.spec}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
