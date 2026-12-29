"use client";

export function PaymentTag({ booking }) {
  const { payment, status, price } = booking;
  if (payment === "refunded") return <span className="tag">Refunded</span>;
  if (payment === "paid") {
    return status === "cancelled" ? (
      <span className="tag bad">Refund due</span>
    ) : (
      <span className="tag good">Paid</span>
    );
  }
  if (!price) return <span className="tag">Free</span>;
  return status === "cancelled" ? (
    <span className="tag">Not charged</span>
  ) : (
    <span className="tag wait">Not paid</span>
  );
}
