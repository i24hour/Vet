import { Legal, contactLine } from "@/components/site/legal";
import { meta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const metadata = meta("Refund and Cancellation Policy", "How cancellations and refunds work for TOPICALLY courses.", "/refund-policy");

export default async function Refund() {
  const s = await getSettings();
  const days = Number(s.refund_window_days) || 0;
  return <Legal title="Refund and Cancellation Policy" body={`## Delivery of service
Our courses are delivered online. Access is activated in your student dashboard as soon as your payment is verified. No physical goods are shipped.

## Cancellation and refunds
${days > 0 ? `You may request cancellation and a refund within **${days} days** of purchase. Open **Payments** in your dashboard, select the payment and choose **Request refund**.` : "To request cancellation or a refund, please contact support."} We review each request and inform you of the decision by email.

## Duplicate or failed payments
If you were charged twice for the same course, or money was debited but enrolment was not activated, contact us with the transaction reference. Verified duplicate charges are refunded in full. Amounts debited for failed transactions are normally reversed automatically by your bank.

## Course cancelled by us
If we cancel a course you have paid for, you will receive a full refund.

## How refunds are paid
Approved refunds are returned to the original payment method through Razorpay. Banks usually take 5–7 working days to credit the amount. Access to the course ends when the refund is processed.
${s.refund_policy_extra ? `\n## Additional terms\n${s.refund_policy_extra}\n` : ""}
## Contact
For help with a payment or refund, ${contactLine(s)}.`} />;
}
