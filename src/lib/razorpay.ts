import { env } from "./config";
import { hmac, safeEqual } from "./crypto";
import { AppError } from "./errors";
import { logError } from "./monitor";

export interface GatewayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method?: string;
  error_description?: string | null;
  amount_refunded?: number;
}

export interface Gateway {
  createOrder(input: { amount: number; receipt: string; notes: Record<string, string> }): Promise<{ id: string; amount: number }>;
  fetchPayment(id: string): Promise<GatewayPayment>;
  capture(id: string, amount: number): Promise<GatewayPayment>;
  orderPayments(orderId: string): Promise<GatewayPayment[]>;
  refund(paymentId: string, amount: number, receipt: string): Promise<{ id: string; status: string }>;
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${env("RAZORPAY_KEY_ID")}:${env("RAZORPAY_KEY_SECRET")}`).toString("base64");
  let res: Response;
  try {
    res = await fetch(`https://api.razorpay.com/v1${path}`, {
      method,
      headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
  } catch (err) {
    await logError("razorpay", err);
    throw new AppError("The payment gateway is not responding. Please try again shortly.", 502);
  }
  const data = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) {
    await logError("razorpay", `${method} ${path} -> ${res.status}: ${data?.error?.description ?? "unknown error"}`);
    throw new AppError(data?.error?.description ? `Payment gateway: ${data.error.description}` : "The payment gateway rejected the request.", 502);
  }
  return data as T;
}

const enc = encodeURIComponent;
export const razorpay: Gateway = {
  createOrder: (i) => call("POST", "/orders", { amount: i.amount, currency: "INR", receipt: i.receipt, notes: i.notes }),
  fetchPayment: (id) => call("GET", `/payments/${enc(id)}`),
  capture: (id, amount) => call("POST", `/payments/${enc(id)}/capture`, { amount, currency: "INR" }),
  orderPayments: async (id) => (await call<{ items: GatewayPayment[] }>("GET", `/orders/${enc(id)}/payments`)).items,
  refund: (id, amount, receipt) => call("POST", `/payments/${enc(id)}/refund`, { amount, receipt, speed: "normal" }),
};

let override: Gateway | null = null;
/** Test seam for automated tests only. */
export function setGatewayForTests(g: Gateway | null) {
  if (!process.env.VITEST) throw new Error("Only available in tests");
  override = g;
}
export const gateway = () => override ?? razorpay;
export const gatewayReady = () => !!override || Boolean(env("RAZORPAY_KEY_ID") && env("RAZORPAY_KEY_SECRET"));

export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  const secret = env("RAZORPAY_KEY_SECRET");
  return !!secret && safeEqual(hmac(secret, `${orderId}|${paymentId}`), signature);
}

export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = env("RAZORPAY_WEBHOOK_SECRET");
  return !!secret && !!signature && safeEqual(hmac(secret, rawBody), signature);
}
