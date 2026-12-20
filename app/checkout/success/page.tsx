import type { Metadata } from "next";
import { SuccessClient } from "@/components/checkout/SuccessClient";

export const metadata: Metadata = {
  title: "تم تأكيد الطلب",
  description: "تم استلام طلبك — هنراجع التفاصيل ونتواصل معاك على واتساب.",
  alternates: { canonical: "/checkout/success" },
  robots: { index: false, follow: false },
};

export default function SuccessPage() {
  return <SuccessClient />;
}
