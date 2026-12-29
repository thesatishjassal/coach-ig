import { COMPANY, PLAN } from "@/lib/company";
import { CYCLES } from "@/lib/domain/billing";
import { formatDay } from "@/lib/text";
import styles from "./InvoicePaper.module.css";
import { PrintButton } from "./PrintButton";

const VAT_RATE = 20;
const date = (day) => formatDay(day, { day: "numeric", month: "long", year: "numeric" });
const money = (amount) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(amount);

/** A receipt from Falcoon to a coach. VAT shows once Falcoon has a VAT number. */
export function ReceiptPaper({ receipt, details, embedded }) {
  const vat = COMPANY.vatNo
    ? Math.round(((receipt.total * VAT_RATE) / (100 + VAT_RATE)) * 100) / 100
    : 0;
  return (
    <main
      className={`${styles.paper} ${embedded ? styles.embedded : ""}`}
      style={{ "--brand": "#241f1c" }}
    >
      <div className={styles.top}>
        <div>
          <h1>Receipt</h1>
          <p>{receipt.example ? "Example only. Nothing was paid." : receipt.no}</p>
        </div>
        <div>
          <small>Date paid</small>
          {date(receipt.at)}
        </div>
      </div>
      <div className={styles.who}>
        <div>
          <small>From</small>
          <b>{COMPANY.legalName || COMPANY.name}</b>
          {COMPANY.address && <div className={styles.address}>{COMPANY.address}</div>}
          {COMPANY.number && <div>Company number {COMPANY.number}</div>}
          {COMPANY.vatNo && <div>VAT number {COMPANY.vatNo}</div>}
          {COMPANY.email && <div>{COMPANY.email}</div>}
        </div>
        <div>
          <small>To</small>
          <b>{details.name}</b>
          {details.address && <div className={styles.address}>{details.address}</div>}
          {details.email && <div>{details.email}</div>}
          {details.vatNo && <div>VAT number {details.vatNo}</div>}
        </div>
      </div>
      <table className={styles.lines}>
        <tbody>
          <tr>
            <td>
              <b>
                {PLAN.name}, {CYCLES[receipt.cycle].name.toLowerCase()} plan
              </b>
              <small>
                {date(receipt.at)} to {date(receipt.to)}
              </small>
            </td>
            <td>{money(receipt.total - vat)}</td>
          </tr>
          <tr>
            <td>{vat ? `VAT at ${VAT_RATE}%` : "VAT"}</td>
            <td>{vat ? money(vat) : "None charged"}</td>
          </tr>
          <tr className={styles.total}>
            <td>Total</td>
            <td>{money(receipt.total)}</td>
          </tr>
        </tbody>
      </table>
      <p className={styles.paid}>
        {receipt.example ? "Would show: paid by" : "Paid by"} {receipt.paidBy}
      </p>
      {!embedded && <PrintButton className={styles.print} />}
    </main>
  );
}
