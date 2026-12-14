import type { Metadata } from "next";
import { cookies } from "next/headers";
import { OrderLookup } from "@/components/orders/OrderLookup";
import { ContactForm } from "@/components/orders/ContactForm";

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  return {
    title: ar ? "تابع طلبك — TARVO" : "Track your order — TARVO",
    description: ar
      ? "تابع طلبك برقم الطلب ورقم الموبايل أو الإيميل اللي استخدمته وقت الشراء — أو من طلباتك على الجهاز ده."
      : "Track your order with your order number and the mobile or email used at checkout — or from your orders on this device.",
    robots: { index: false, follow: false },
  };
}

export default function OrdersPage() {
  return (
    <section className="relative overflow-hidden pb-24 pt-[120px] md:pt-[136px]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 start-1/2 h-[480px] w-[480px] -translate-x-1/2 rounded-full opacity-[0.12] blur-[100px] rtl:translate-x-1/2"
        style={{
          background: "radial-gradient(circle, #c9ad8b 0%, transparent 65%)",
        }}
      />
      <div className="wrap relative">
        <OrderLookup />
        <ContactForm />
      </div>
    </section>
  );
}
