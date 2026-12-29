"use client";

import { Icon } from "@/components/ui/Icon";
import { Picture } from "@/components/ui/Picture";
import { useDashboard } from "../DashboardProvider";

export function SessionTiles() {
  const { state, view, openPanel } = useDashboard();
  return (
    <div className="tiles">
      {state.services.map((service) => (
        <button
          key={service.id}
          type="button"
          className={`tile ${service.on ? "" : "off"}`}
          onClick={() => openPanel({ kind: "session", id: service.id })}
        >
          <span className="pic">
            {service.image ? (
              <Picture src={service.image} alt="" />
            ) : (
              <b className="num">
                {service.minutes}
                <small>min</small>
              </b>
            )}
            {!service.on && <i>Hidden</i>}
          </span>
          <b>{service.name}</b>
          <span className="mute num">
            {service.price ? view.money(service.price) : "Free"}, {service.minutes} min
          </span>
        </button>
      ))}
      <button type="button" className="tile add" onClick={() => openPanel({ kind: "session" })}>
        <span className="pic">
          <Icon name="plus" />
        </span>
        <b>New session</b>
      </button>
    </div>
  );
}
