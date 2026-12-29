"use client";

import { useRef } from "react";
import { useDashboard } from "../../DashboardProvider";
import { PanelTop } from "../../parts/PanelTop";

/** One receipt from Falcoon, ready to print or save. */
export function ReceiptPanel({ no }) {
  const { slug } = useDashboard();
  const paper = useRef(null);
  return (
    <>
      <PanelTop title={no === "example" ? "Example receipt" : `Receipt ${no}`} />
      <div className="paper">
        <iframe ref={paper} title="Receipt" src={`/${slug}/receipt/${no}?embed=1`} />
      </div>
      <button
        type="button"
        className="btn main full"
        onClick={() => paper.current?.contentWindow?.print()}
      >
        Save as PDF or print
      </button>
    </>
  );
}
