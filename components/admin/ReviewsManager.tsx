"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminLang } from "@/lib/admin-copy";
import { ADMIN_COPY } from "@/lib/admin-copy";

type Review = {
  id: string;
  productId: string;
  name: string;
  rating: number;
  text: string;
  verified: boolean;
  approved: boolean;
  createdAt: string;
};

export function ReviewsManager({ lang }: { lang: AdminLang }) {
  const c = ADMIN_COPY[lang];
  const router = useRouter();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [error, setError] = useState(false);
  const [busyId, setBusyId] = useState("");

  const load = async () => {
    try {
      const res = await fetch("/api/admin/reviews");
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        reviews?: Review[];
      } | null;
      if (!res.ok || !data?.ok || !data.reviews) throw new Error("load failed");
      setReviews(data.reviews);
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const act = async (id: string, action: "approve" | "unapprove" | "delete") => {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        reviews?: Review[];
      } | null;
      if (res.ok && data?.ok && data.reviews) {
        setReviews(data.reviews);
        router.refresh();
      }
    } catch {
      /* keep list */
    }
    setBusyId("");
  };

  if (error) {
    return <p className="mt-10 text-[12px] text-[#e0a08c]">{c.saveFailed}</p>;
  }
  if (!reviews) {
    return <p className="mt-10 text-[12px] text-bone/65">{c.saving}</p>;
  }
  if (reviews.length === 0) {
    return <p className="mt-10 text-[12px] text-bone/65">{c.reviewsEmpty}</p>;
  }

  const pending = reviews.filter((r) => !r.approved);
  const published = reviews.filter((r) => r.approved);

  const Row = ({ r }: { r: Review }) => (
    <li className="border border-bone/12 bg-[#0b0b0e] p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-[12.5px] text-bone/85">{r.name}</span>
        <span className="num text-[11px] tabular-nums text-sand">{r.rating}/5</span>
        <span className="num text-[10px] tabular-nums text-bone/60">{r.productId}</span>
        {r.verified && (
          <span className="rounded-full border border-sand/40 px-2 py-0.5 text-[8.5px] tracking-[0.1em] text-sand uppercase">
            {c.reviewsVerified}
          </span>
        )}
        <span className="text-[10px] text-bone/55" dir="ltr">
          {r.createdAt.slice(0, 10)}
        </span>
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-bone/65">{r.text}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {r.approved ? (
          <button
            type="button"
            disabled={busyId === r.id}
            onClick={() => void act(r.id, "unapprove")}
            className="rounded-full border border-bone/20 px-3.5 py-1.5 text-[9.5px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.reviewsUnpublish}
          </button>
        ) : (
          <button
            type="button"
            disabled={busyId === r.id}
            onClick={() => void act(r.id, "approve")}
            className="rounded-full border border-sand/50 px-3.5 py-1.5 text-[9.5px] tracking-[0.12em] text-sand uppercase transition hover:bg-sand hover:text-ink"
          >
            {c.reviewsApprove}
          </button>
        )}
        <button
          type="button"
          disabled={busyId === r.id}
          onClick={() => void act(r.id, "delete")}
          className="rounded-full border border-bone/20 px-3.5 py-1.5 text-[9.5px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c]"
        >
          {c.reviewsDelete}
        </button>
      </div>
    </li>
  );

  return (
    <div className="mt-8 space-y-10">
      {pending.length > 0 && (
        <section>
          <h2 className="display text-[20px]">
            {c.reviewsPending} ({pending.length})
          </h2>
          <ul className="mt-4 space-y-3">
            {pending.map((r) => (
              <Row key={r.id} r={r} />
            ))}
          </ul>
        </section>
      )}
      {published.length > 0 && (
        <section>
          <h2 className="display text-[20px]">
            {c.reviewsPublished} ({published.length})
          </h2>
          <ul className="mt-4 space-y-3">
            {published.map((r) => (
              <Row key={r.id} r={r} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
