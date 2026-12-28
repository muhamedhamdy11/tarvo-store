import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyView } from "@/components/policies/PolicyView";
import {
  applyPolicyOverrides,
  buildPolicies,
  POLICY_SLUGS,
  type PolicySlug,
} from "@/lib/policies";
import { getCatalogState } from "@/lib/catalog/store";
import { DEFAULT_SETTINGS } from "@/lib/data";
import { maxZoneRate, minZoneRate } from "@/lib/shipping";
import { DEFAULT_OG, breadcrumbLd, jsonLdHtml } from "@/lib/seo";
import { serverLang } from "@/lib/lang-server";

async function resolvePolicy(slug: PolicySlug) {
  const state = await getCatalogState();
  const policies = applyPolicyOverrides(
    buildPolicies({
      codFee: state.settings.codFee,
      exchangeFee: state.settings.exchangeFee,
      shippingFrom: minZoneRate(state.settings),
      shippingTo: maxZoneRate(state.settings),
      freeShippingThreshold: state.settings.freeShippingThreshold ?? DEFAULT_SETTINGS.freeShippingThreshold,
    }),
    state.settings.policies
  );
  return policies.find((p) => p.slug === slug);
}

type Params = { params: Promise<{ slug: string }> };

/** Unknown slugs must answer 404, not a 200 that renders the not-found page. */
export const dynamicParams = false;

export function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const policy = await resolvePolicy(slug as PolicySlug);
  if (!policy) return {};

  const lang = await serverLang();
  const title = policy.title[lang].replace(/[.。]$/, "");

  return {
    title,
    description: `${policy.intro[lang]} — TARVO${lang === "ar" ? " (تارفو)" : ""}.`,
    alternates: { canonical: `/policies/${policy.slug}` },
    openGraph: {
      ...DEFAULT_OG,
      title: `${lang === "ar" ? "TARVO تارفو" : "TARVO"} — ${title}`,
      description: policy.intro[lang],
      url: `/policies/${policy.slug}`,
      type: "article",
    },
  };
}

export default async function PolicyPage({ params }: Params) {
  const { slug } = await params;
  const policy = await resolvePolicy(slug as PolicySlug);
  if (!policy) notFound();

  const title = policy.title.ar.replace(/[.。]$/, "");
  const breadcrumb = breadcrumbLd([
    { name: "الرئيسية", path: "/" },
    { name: "السياسات", path: "/policies" },
    { name: title, path: `/policies/${policy.slug}` },
  ]);

  return (
    <>
      <PolicyView policy={policy} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumb) }}
      />
    </>
  );
}
