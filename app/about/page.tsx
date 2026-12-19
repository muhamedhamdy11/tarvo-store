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
      ? "TARVO — ملابس كل يوم بسيطة بتصميم مصري: خامات مختارة بعناية، وتشطيب نضيف، ومقاسات واضحة."
      : "TARVO — everyday essentials, simply designed in Egypt: considered fabrics, clean finishing and clear sizing.",
  };
}

const AR_PILLARS = [
  {
    n: "01",
    title: "خامة تتلبس كل يوم",
    copy:
      "فليس غني بالقطن، ناعم ومريح — خامة مختارة بعناية تتلبس وتتغسل وتفضل مريحة. المواصفات التفصيلية لكل قطعة موجودة في صفحتها.",
  },
  {
    n: "02",
    title: "التشطيب الأول",
    copy:
      "ريـب نضيف، وسحّابة، ودروستربج، وتفاصيل TARVO — التفاصيل الصغيرة هي الفرق.",
  },
  {
    n: "03",
    title: "مقاسات صادقة",
    copy:
      "جدول مقاسات حقيقي بالسنتيمتر، واستبدال خلال ١٤ يوم (الأول مجاني). لو المقاس مش مظبوط، بنظبطه معاك.",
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
    title: "Made for every day",
    copy:
      "Cotton-rich fleece, soft and comfortable — a fabric picked to be worn, washed and still feel right. Each piece's detailed specs live on its product page.",
  },
  {
    n: "02",
    title: "Finish first",
    copy:
      "Clean rib, a zip, a drawcord and TARVO details. The small details are the difference.",
  },
  {
    n: "03",
    title: "Honest sizing",
    copy:
      "A real size chart in centimetres, and 14-day exchanges (the first one free). If the size isn't right, we fix it with you.",
  },
  {
    n: "04",
    title: "A real person",
    copy:
      "You talk to us on WhatsApp, not a bot. We answer questions about size, orders and transfers ourselves.",
  },
];

const AR_MATERIALS = [
  { name: "فليس غني بالقطن", spec: "الخامة الأساسية", hex: "#121214" },
  { name: "ريـب", spec: "ياقة وأكمام ووسط", hex: "#e8e1d3" },
];

const EN_MATERIALS = [
  { name: "Cotton-rich fleece", spec: "main fabric", hex: "#121214" },
  { name: "Rib", spec: "collar, cuffs & hem", hex: "#e8e1d3" },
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
                ["مصر", "تصميم وتشغيل"],
              ]
            : [
                ["4", "pieces in the collection"],
                ["14", "day exchanges"],
                ["3–5", "day delivery"],
                ["Egypt", "designed & run"],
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
