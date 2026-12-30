import type { Order } from "@/lib/payments";

export function orderHeadline(status: Order["status"]): string {
  switch (status) {
    case "pending":
      return "Payment pending";
    case "successful":
      return "Payment successful";
    case "failed":
      return "Payment failed";
    case "cancelled":
      return "Payment cancelled";
    case "refunded":
      return "Payment refunded";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

export function orderDetail(status: Order["status"]): string {
  switch (status) {
    case "pending":
      return "We have not received confirmation from the bank yet. If you completed the payment, re-check the status in a moment.";
    case "successful":
      return "Your enrolment is active. You can start learning now and download the receipt for your records.";
    case "failed":
      return "This payment did not go through. If money was debited, your bank normally reverses it automatically.";
    case "cancelled":
      return "This checkout was cancelled before payment was completed. You can try again whenever you are ready.";
    case "refunded":
      return "This payment was refunded and access to the course has ended.";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

export function refundLabel(status: Order["refund_status"]): string {
  switch (status) {
    case "none":
      return "No refund requested";
    case "requested":
      return "Refund requested";
    case "processing":
      return "Refund processing";
    case "processed":
      return "Refund processed";
    case "rejected":
      return "Refund declined";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

export function availabilityCopy(state: "upcoming" | "open" | "closed"): string {
  switch (state) {
    case "upcoming":
      return "Opens soon";
    case "open":
      return "Open now";
    case "closed":
      return "Closed";
    default: {
      const exhaustive: never = state;
      return exhaustive;
    }
  }
}
