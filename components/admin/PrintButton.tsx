"use client";

/** Triggers window.print() — paired with a `hidden print:block` section
 *  (packing slip / receipt) and the global print CSS in globals.css. */
export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-outline">
      <span>{label}</span>
    </button>
  );
}
