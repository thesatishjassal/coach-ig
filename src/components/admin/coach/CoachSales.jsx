"use client";

import { BarChart } from "@/components/ui/BarChart";
import { formatDay, formatMoney } from "@/lib/text";
import { useAdmin } from "../AdminProvider";
import { CHART_STYLE } from "../parts/chart-style";

export function CoachSales({ coach }) {
  const { view } = useAdmin();
  const pace = view.pace("sales", coach.id);
  const clients = view.clientsOf(coach.id);
  return (
    <section className="block wide">
      <div className="chead">
        <h2>Sales in {formatDay(view.today, { month: "long" })}</h2>
      </div>
      <p className="big num">{formatMoney(pace.now)}</p>
      <p className="mute">{pace.words}</p>
      <BarChart bars={view.bars("sales", "year", coach.id)} style={CHART_STYLE} tipTop={30} />
      <div className="facts3" style={{ paddingTop: 14 }}>
        <div>
          <b className="num">{formatMoney(view.received("sales", 0, Infinity, coach.id))}</b>
          <span className="mute">since the start</span>
        </div>
        <div>
          <b className="num">{clients.length}</b>
          <span className="mute">clients</span>
        </div>
        <div>
          <b className="num">{clients.filter((client) => client.sessions > 1).length}</b>
          <span className="mute">came back</span>
        </div>
      </div>
    </section>
  );
}
