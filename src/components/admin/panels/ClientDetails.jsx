"use client";

import { formatMoney } from "@/lib/text";
import { Facts } from "../parts/Facts";
import { PaidTag } from "../parts/PaidTag";
import { useAdmin } from "../AdminProvider";

export function ClientDetails({ client }) {
  const { state, view } = useAdmin();
  const emails = new Map(state.sales.map((sale) => [sale.id, sale.email]));
  const payments = view
    .saleRows(client.coachId)
    .filter((row) =>
      client.email ? emails.get(row.id) === client.email : row.client === client.name,
    );
  return (
    <>
      <Facts
        style={{ marginTop: 0 }}
        list={[
          ["Coach", view.coachName(client.coachId)],
          ["Email", client.email && <a href={`mailto:${client.email}`}>{client.email}</a>],
          ["Phone", client.phone],
          ["Client since", view.date(client.since)],
          ["Sessions", client.sessions],
          ["Paid", formatMoney(client.spent)],
        ]}
      />
      <h2>Payments</h2>
      <ul className="feed">
        {payments.slice(0, 20).map((payment) => (
          <li key={payment.id}>
            <div className="tap">
              <span>
                <b>{payment.what}</b>
                <span className="mute">
                  {view.date(payment.at)}, {formatMoney(payment.amount)}
                </span>
              </span>
              <PaidTag status={payment.status} />
            </div>
          </li>
        ))}
      </ul>
      {payments.length > 20 && (
        <p className="mute small">Showing the latest 20 of {payments.length}</p>
      )}
    </>
  );
}
