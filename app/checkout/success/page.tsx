import type { Metadata } from "next";
import { SuccessClient } from "@/components/checkout/SuccessClient";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false, follow: false },
};

export default function SuccessPage() {
  return <SuccessClient />;
}
