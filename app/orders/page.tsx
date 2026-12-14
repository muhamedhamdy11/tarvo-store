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
      ? "دوّر على طلبك برقم الطلب والإيميل اللي استخدمته وقت الشراء."
      : "Find your order with your order number and the email used at checkout.",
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
