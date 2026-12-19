"use client";

/** Soft route transition: each new page fades in instead of popping. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
