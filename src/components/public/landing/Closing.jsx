"use client";

import { firstName } from "@/lib/text";
import { longDay } from "../days";
import { usePublicPage } from "../PublicPageProvider";
import { useSoonest } from "../use-soonest";
import { Paused } from "./Paused";

export function Closing() {
  const { view, open, book } = usePublicPage();
  const soonest = useSoonest();
  return (
    <section id="close" className="close">
      <div className="w">
        <h2 className="voice">Ready to talk to {firstName(view.name)}?</h2>
        {open && view.offer && (
          <p className="ofr">
            {view.offer.percent}% off every session until {longDay(view.offer.ends)}
          </p>
        )}
        <div className="act">
          {open ? (
            <>
              <button
                type="button"
                className="btn"
                onClick={() => book({ serviceId: view.services[0].id, choose: true })}
              >
                Book a session
              </button>
              {soonest && (
                <button type="button" className="nf" onClick={soonest.pick}>
                  Next free
                  <br />
                  <b>{soonest.label}</b>
                </button>
              )}
            </>
          ) : (
            <Paused />
          )}
        </div>
      </div>
    </section>
  );
}
