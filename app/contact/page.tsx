import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/orders/ContactForm";
import { getCatalogState } from "@/lib/catalog/store";
import { resolveSocialLinks } from "@/lib/data";
import { serverLang } from "@/lib/lang-server";

export const metadata: Metadata = {
  title: "اتصل بنا",
  description:
    "كلّمنا على واتساب أو الإيميل، أو ابعتلنا رسالة من هنا — بنرد على كل رسالة.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const lang = await serverLang();
  const ar = lang === "ar";
  const state = await getCatalogState();
  const social = resolveSocialLinks(state.settings);

  return (
    <section className="relative overflow-hidden pb-24 pt-[120px] md:pt-[136px]">
      <div className="wrap relative max-w-3xl">
        <p className="eyebrow">TARVO</p>
        <h1 className="display mt-2 text-[clamp(1.9rem,4vw,2.7rem)]">
          {ar ? "اتصل بنا" : "Contact us"}
        </h1>
        <p className="lead mt-4 max-w-xl">
          {ar
            ? "كلّمنا على واتساب، أو ابعتلنا إيميل، أو اكتب رسالتك هنا — بنرد على كل رسالة، من حد من الفريق مش روبوت."
            : "Message us on WhatsApp, send an email, or write to us here — a person from the studio replies to every message, not a bot."}
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <a
            href={social.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-3 rounded-[3px] border border-[#25D366]/45 px-4 py-3.5 text-[12px] text-[#8fe6b0] transition hover:bg-[#25D366] hover:text-white"
          >
            <span>{ar ? "واتساب" : "WhatsApp"}</span>
            <span aria-hidden>←</span>
          </a>
          <a
            href="mailto:tarvo.eg@gmail.com"
            className="flex items-center justify-between gap-3 rounded-[3px] border border-bone/20 px-4 py-3.5 text-[12px] text-bone/80 transition hover:border-sand hover:text-sand"
          >
            <span dir="ltr">tarvo.eg@gmail.com</span>
            <span aria-hidden>←</span>
          </a>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-bone/60">
          {ar
            ? "بنرد من 9 صباحًا لـ 12 بالليل، كل يوم."
            : "We reply 9am to midnight, every day."}
        </p>

        <div className="mt-10 border-t border-bone/10 pt-8">
          <ContactForm />
        </div>

        <p className="mt-8 text-[11px] text-bone/55">
          <Link href="/faq" className="underline decoration-bone/20 underline-offset-4 hover:text-sand">
            {ar ? "الأسئلة الشائعة" : "Frequently asked questions"}
          </Link>
        </p>
      </div>
    </section>
  );
}
