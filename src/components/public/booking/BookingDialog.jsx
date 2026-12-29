"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { messageOf } from "@/lib/domain/errors";
import { daysOf, shortDay } from "../days";
import { usePublicPage } from "../PublicPageProvider";
import { visitorToken } from "../visitor";
import { ErrorLine } from "./ErrorLine";
import { Heading } from "./Heading";
import { DetailsStep } from "./DetailsStep";
import { DoneStep } from "./DoneStep";
import { HoldTimer } from "./HoldTimer";
import { isTaken } from "./is-taken";
import { PaymentStep } from "./PaymentStep";
import { TimeStep } from "./TimeStep";

const TITLES = { time: "When suits you?", you: "Your details", pay: "Payment" };

/**
 * The booking window: pick a time, leave your details, pay. The time is held for ten minutes while
 * they fill it in. start says which session, and maybe which time, was tapped to open it.
 */
export function BookingDialog({ start, onClose }) {
  const { view, preview, money, send, refresh } = usePublicPage();
  const dialog = useRef(null);
  const [step, setStep] = useState(start.result ? "done" : "time");
  const [serviceId, setServiceId] = useState(start.serviceId);
  const [pickedDay, setDay] = useState(start.day ?? "");
  const [time, setTime] = useState(start.time ?? "");
  const [until, setUntil] = useState(0);
  const [details, setDetails] = useState({ name: "", email: "", phone: "", wa: false });
  const [error, setError] = useState(start.error ?? "");
  const [busy, setBusy] = useState(!!start.time);
  const [result, setResult] = useState(start.result);

  const service = view.services.find((s) => s.id === serviceId) ?? view.services[0];
  const free = service ? daysOf(view, service) : {};
  const day = step !== "time" || free[pickedDay] ? pickedDay : (Object.keys(free).sort()[0] ?? "");

  useEffect(() => dialog.current?.showModal(), []);
  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    box.scrollTop = 0;
    if (step !== "you") box.querySelector("#booking-title")?.focus({ preventScroll: true });
  }, [step]);

  /** Back to the first step, with fresh times and the reason. */
  const pickAgain = useCallback(
    async (reason) => {
      setError(reason);
      setTime("");
      setStep("time");
      await refresh();
      setBusy(false);
    },
    [refresh],
  );
  const hold = useCallback(
    async (id, onDay, at) => {
      try {
        const held = await send("hold", {
          serviceId: id,
          day: onDay,
          time: at,
          token: visitorToken(),
        });
        setUntil(held.until);
        setStep("you");
        setBusy(false);
      } catch (reason) {
        await pickAgain(messageOf(reason));
      }
    },
    [send, pickAgain],
  );
  /* a time tapped on the page itself is held straight away */
  const { serviceId: firstService, day: firstDay, time: firstTime } = start;
  useEffect(() => {
    if (!firstDay || !firstTime) return;
    const timer = setTimeout(() => void hold(firstService, firstDay, firstTime), 0);
    return () => clearTimeout(timer);
  }, [firstService, firstDay, firstTime, hold]);

  const expired = useCallback(
    () =>
      void pickAgain("We couldn’t keep that time any longer. Pick it again, or choose another."),
    [pickAgain],
  );

  if (!service) return null;
  const online = !preview && service.pay !== "offline" && !!(view.stripe || view.paypal);
  const order = {
    serviceId: service.id,
    day,
    time,
    token: visitorToken(),
    client: details,
  };

  async function submitDetails() {
    if (details.wa && details.phone.replace(/\D/g, "").length < 9) {
      setError("Add your mobile number, or untick WhatsApp");
      return;
    }
    setError("");
    if (service.price && online) {
      setStep("pay");
      return;
    }
    setBusy(true);
    try {
      finish(await send("book", order));
    } catch (reason) {
      const message = messageOf(reason);
      if (isTaken(message)) return pickAgain(message);
      setError(message);
      setBusy(false);
    }
  }
  function finish(booked) {
    setResult(booked);
    setError("");
    setBusy(false);
    setStep("done");
    void refresh();
  }

  let button = "Book my session";
  if (service.price)
    button = online ? "Continue to payment" : `Book, then pay ${money(service.price)}`;

  return (
    <dialog
      ref={dialog}
      className="md"
      aria-labelledby="booking-title"
      onClose={onClose}
      onClick={(event) => {
        /* a stray tap outside never loses what they typed */
        if (event.target === dialog.current && (step === "time" || step === "done")) onClose();
      }}
    >
      <div className="bk">
        {step === "done" && result ? (
          <DoneStep result={result} details={details} onClose={onClose} />
        ) : (
          step !== "done" && (
            <Heading step={step} onClose={onClose}>
              {TITLES[step]}
            </Heading>
          )
        )}
        {(step === "you" || step === "pay") && (
          <>
            <div className="hold">
              <span>
                <b>
                  {shortDay(day)}, {time}
                </b>
                <br />
                <span className="mute n">
                  {service.name}, {money(service.price)}
                </span>
              </span>
              <span className="hh">
                Held for you
                <HoldTimer until={until} paused={busy} onEnd={expired} />
              </span>
            </div>
            <ErrorLine>{error}</ErrorLine>
          </>
        )}
        {step === "time" && (
          <TimeStep
            service={service}
            choose={!!start.choose}
            day={day}
            error={error}
            busy={busy}
            onService={(id) => {
              setServiceId(id);
              setError("");
            }}
            onDay={(next) => {
              setDay(next);
              setError("");
            }}
            onTime={(next) => {
              setDay(day);
              setTime(next);
              setError("");
              setBusy(true);
              void hold(service.id, day, next);
            }}
          />
        )}
        {step === "you" && (
          <DetailsStep
            details={details}
            button={button}
            busy={busy}
            onChange={setDetails}
            onSubmit={submitDetails}
            onBack={() => void pickAgain("")}
          />
        )}
        {step === "pay" && (
          <PaymentStep
            /* a changed price needs a new card form */
            key={service.price}
            service={service}
            order={order}
            details={details}
            busy={busy}
            onBusy={setBusy}
            onError={setError}
            onHeld={setUntil}
            onTaken={pickAgain}
            onPaid={finish}
          />
        )}
      </div>
    </dialog>
  );
}
