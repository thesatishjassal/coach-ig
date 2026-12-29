const HEADING = [
  "Invoice",
  "Paid on",
  "Client",
  "Email",
  "Session",
  "Session date",
  "Payment",
  "Before tax",
  "Tax",
  "Total",
  "Credit note",
  "Refunded on",
];

/** The payments as rows of a spreadsheet, for the coach's accountant. */
export const paymentsTable = (bookings, view) => [
  HEADING,
  ...bookings.map((b) => {
    const client = view.client(b.clientId);
    const tax = b.invoice?.tax?.amount ?? 0;
    return [
      b.invoice?.no,
      b.paidAt ? view.day(b.paidAt) : "",
      client.name,
      client.email,
      b.service,
      `${view.day(b.start)} ${view.time(b.start)}`,
      b.payment,
      (b.price - tax).toFixed(2),
      tax.toFixed(2),
      b.price.toFixed(2),
      b.credit?.no,
      b.refundedAt ? view.day(b.refundedAt) : "",
    ];
  }),
];
