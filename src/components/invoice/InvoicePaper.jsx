import { dayOf } from "@/lib/domain/booking";
import { formatDay } from "@/lib/text";
import styles from "./InvoicePaper.module.css";
import { PrintButton } from "./PrintButton";

function Party({ label, name, children }) {
  return (
    <div>
      <small>{label}</small>
      <b>{name}</b>
      {children}
    </div>
  );
}

/** An invoice or credit note. Its details were copied in when it was made, so an old one never changes. */
export function InvoicePaper({ booking, credit, brand, timezone, embedded }) {
  const { invoice } = booking;
  const { from, to, tax } = invoice;
  const date = (at) =>
    formatDay(dayOf(Date.parse(at), timezone), { day: "numeric", month: "long", year: "numeric" });
  const money = (amount) =>
    (credit && amount ? "−" : "") +
    new Intl.NumberFormat("en-GB", { style: "currency", currency: invoice.currency }).format(
      amount,
    );
  const net = invoice.total - (tax?.amount ?? 0);
  const colour = /^#[0-9a-f]{6}$/i.test(brand) ? brand : "#241f1c";

  return (
    <main
      className={`${styles.paper} ${embedded ? styles.embedded : ""}`}
      style={{ "--brand": colour }}
    >
      <div className={styles.top}>
        <div>
          <h1>{credit ? "Credit note" : "Invoice"}</h1>
          <p>{credit ? credit.no : invoice.no}</p>
          {credit && <small>For invoice {invoice.no}</small>}
        </div>
        <div>
          <small>Date</small>
          {date(credit ? credit.at : invoice.at)}
          <small>Session date</small>
          {date(booking.start)}
        </div>
      </div>

      <div className={styles.who}>
        <Party label="From" name={from.name}>
          {from.trading && <div>Trading as {from.trading}</div>}
          {from.address && <div className={styles.address}>{from.address}</div>}
          {from.company && (
            <div>
              Registered in {from.company.place}, number {from.company.number}
            </div>
          )}
          {from.email && <div>{from.email}</div>}
          {tax && (
            <div>
              {tax.name} number {tax.no}
            </div>
          )}
        </Party>
        <Party label="To" name={to.name}>
          {to.email && <div>{to.email}</div>}
        </Party>
      </div>

      <table className={styles.lines}>
        <tbody>
          <tr>
            <td>
              <b>{booking.service}</b>
              <small>
                {booking.minutes} minutes, {booking.group ? "group session" : "one to one"}
                {tax && ". Quantity 1"}
              </small>
            </td>
            <td>{money(net)}</td>
          </tr>
          {tax && (
            <>
              <tr>
                <td>Total before {tax.name}</td>
                <td>{money(net)}</td>
              </tr>
              <tr>
                <td>
                  {tax.name} at {tax.rate}%
                </td>
                <td>{money(tax.amount)}</td>
              </tr>
            </>
          )}
          <tr className={styles.total}>
            <td>Total</td>
            <td>{money(invoice.total)}</td>
          </tr>
        </tbody>
      </table>
      <p className={styles.paid}>
        {credit
          ? `Refunded on ${date(credit.at)}`
          : `Paid on ${date(booking.paidAt || invoice.at)}`}
      </p>
      {!embedded && <PrintButton className={styles.print} />}
    </main>
  );
}
