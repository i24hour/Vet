"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { ActionError, callAction, toast } from "@/components/form";
import { Alert } from "@/components/ui";
import { money, rupees, validity } from "@/lib/format";

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}
interface RazorpayFail {
  error?: { description?: string; reason?: string };
}
interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpaySuccess) => void;
  modal?: { ondismiss?: () => void };
}
interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", handler: (response: RazorpayFail) => void) => void;
}

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Could not load the payment form.")));
      return;
    }
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment form."));
    document.body.appendChild(s);
  });
}

export function CheckoutForm(props: {
  courseId: string;
  slug: string;
  title: string;
  pricePaise: number;
  validityDays: number | null;
  student: { name: string; email: string; mobile: string };
}) {
  const router = useRouter();
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number; total: number } | null>(null);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const total = applied?.total ?? props.pricePaise;
  const discount = applied?.discount ?? 0;

  async function applyCoupon() {
    setError("");
    try {
      const r = await callAction<{ code: string; discount: number; total: number }>("checkout.coupon", { courseId: props.courseId, coupon });
      setApplied(r);
      toast(`Coupon ${r.code} applied.`);
    } catch (err) {
      setApplied(null);
      setError((err as ActionError).message);
    }
  }

  async function go(orderId: string) {
    router.push(`/dashboard/payments/${orderId}`);
    router.refresh();
  }

  async function pay() {
    if (!terms || busy) return;
    setBusy(true);
    setError("");
    try {
      const started = await callAction<{ kind: "enrolled" | "gateway"; orderId: string; gatewayOrderId?: string; amount?: number; keyId?: string; courseTitle?: string }>(
        "checkout.start",
        { courseId: props.courseId, coupon: applied?.code ?? "" },
      );
      switch (started.kind) {
        case "enrolled":
          await go(started.orderId);
          return;
        case "gateway": {
          if (!started.gatewayOrderId || started.amount == null || !started.keyId) throw new ActionError("The payment gateway did not return a valid order.");
          await loadCheckout();
          if (!window.Razorpay) throw new ActionError("The payment form could not be loaded.");
          const orderId = started.orderId;
          const rzp = new window.Razorpay({
            key: started.keyId,
            amount: started.amount,
            currency: "INR",
            order_id: started.gatewayOrderId,
            name: "TOPICALLY Academy",
            description: started.courseTitle ?? props.title,
            prefill: { name: props.student.name, email: props.student.email, contact: props.student.mobile },
            theme: { color: "#147D80" },
            handler: async (response) => {
              try {
                await callAction("checkout.confirm", { orderId, paymentId: response.razorpay_payment_id, signature: response.razorpay_signature });
              } catch (err) {
                toast((err as Error).message, "error");
              }
              await go(orderId);
            },
            modal: {
              ondismiss: async () => {
                try { await callAction("checkout.cancel", { orderId }); } catch { /* status page will show the true state */ }
                await go(orderId);
              },
            },
          });
          rzp.on("payment.failed", async () => {
            try { await callAction("checkout.check", { orderId }); } catch { /* webhook or re-check will settle it */ }
            await go(orderId);
          });
          rzp.open();
          setBusy(false);
          return;
        }
        default: {
          const exhaustive: never = started.kind;
          throw new ActionError(String(exhaustive));
        }
      }
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <dl className="space-y-3 text-sm">
        <div className="flex justify-between gap-4"><dt className="text-muted">Course</dt><dd className="font-medium text-navy">{props.title}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-muted">Validity</dt><dd>{validity(props.validityDays)}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-muted">Fee</dt><dd>{rupees(props.pricePaise)}</dd></div>
        {discount > 0 && <div className="flex justify-between gap-4 text-teal-dark"><dt>Coupon {applied?.code}</dt><dd>− {money(discount)}</dd></div>}
        <div className="flex justify-between gap-4 border-t border-line pt-3 text-base font-semibold text-navy"><dt>Total</dt><dd>{rupees(total)}</dd></div>
      </dl>

      {props.pricePaise > 0 && (
        <div>
          <label htmlFor="coupon" className="label">Coupon code</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="coupon" className="input" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Enter a code" />
            <button type="button" className="btn btn-outline" onClick={applyCoupon} disabled={!coupon.trim()}>Apply</button>
          </div>
        </div>
      )}

      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" className="check" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
        <span>I agree to the <a href="/terms" className="link">terms of enrolment</a> and <a href="/refund-policy" className="link">refund policy</a>.</span>
      </label>

      {error && <Alert tone="error">{error}</Alert>}

      <button type="button" className="btn btn-primary w-full" disabled={!terms || busy} onClick={pay}>
        {busy && <Loader2 className="size-4 animate-spin" />}
        {total === 0 ? "Enrol for free" : `Pay ${rupees(total)}`}
      </button>
      <p className="text-xs text-muted">Payments are processed by Razorpay. TOPICALLY never stores your card details.</p>
    </div>
  );
}
