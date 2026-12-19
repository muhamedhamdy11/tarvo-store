import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { PolicyView } from "@/components/policies/PolicyView";
import {
  applyPolicyOverrides,
  buildPolicies,
  POLICY_SLUGS,
  type PolicySlug,
} from "@/lib/policies";
import { getCatalogState } from "@/lib/catalog/store";

async function resolvePolicy(slug: PolicySlug) {
  const state = await getCatalogState();
  const policies = applyPolicyOverrides(
    buildPolicies({
      shippingFlat: state.settings.shippingFlat,
      codFee: state.settings.codFee,
      exchangeFee: state.settings.exchangeFee,
    }),
    state.settings.policies
  );
  return policies.find((p) => p.slug === slug);
}

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const policy = await resolvePolicy(slug as PolicySlug);
  if (!policy) return {};

  const store = await cookies();
  const lang = store.get("tarvo_lang")?.value === "en" ? "en" : "ar";
  const title = policy.title[lang].replace(/[.。]$/, "");

  return {
    title,
    description: policy.intro[lang],
    alternates: { canonical: `/policies/${policy.slug}` },
    openGraph: {
      title: `TARVO — ${title}`,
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

  return <PolicyView policy={policy} />;
}
