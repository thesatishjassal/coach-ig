"use client";

import { ApproveButton } from "../parts/ApproveButton";
import { DeclineButton } from "../parts/DeclineButton";
import { OnOffSwitch } from "../parts/OnOffSwitch";

export function Decision({ coach }) {
  switch (coach.status) {
    case "new":
      return (
        <>
          <ApproveButton id={coach.id} />
          <DeclineButton id={coach.id} />
        </>
      );
    case "declined":
      return <ApproveButton id={coach.id}>Approve after all</ApproveButton>;
    case "live":
    case "off":
      return <OnOffSwitch coach={coach} label={<b>Page and bookings</b>} />;
    default:
      return null;
  }
}
