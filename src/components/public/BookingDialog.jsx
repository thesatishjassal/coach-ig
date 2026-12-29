"use client";

/** The booking window: pick a time, leave your details, pay. */
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import * as Store from "@/lib/domain/booking";
import { serverTime } from "@/lib/server-clock";
import { SHOWCASE } from "@/lib/showcase";
import { downloadFile, firstName, formatDay, timeThere } from "@/lib/text";
import { PaymentStep } from "./PaymentStep";
import { Face } from "./pieces";
import {
  daysOf,
  longDay,
  mondayOf,
  shortDay,
  usePublicPage,
  visitorToken,
} from "./PublicPageProvider";

const STEP_NUMBER = { time: 1, you: 2, pay: 3, done: 3 };
/** Someone else got there first, so the visitor picks again. */
export const isTaken = (message) => /just gone|was taken/.test(message);
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

function Heading({ step, children, onClose }) {
  const number = STEP_NUMBER[step];
  return (
    <div className="bh">
      <h2 id="booking-title" tabIndex={-1}>
        {children}
      </h2>
      <button type="button" className="x" aria-label="Close" onClick={onClose}>
        <Icon name="x" />
      </button>
      <p className="way" role="img" aria-label={`Step ${number} of 3`}>
        {[1, 2, 3].map((n) => (
          <i key={n} className={n <= number ? "on" : ""} />
        ))}
      </p>
    </div>
  );
}

const ErrorLine = ({ children }) =>
  children ? (
    <p className="er" role="alert">
      {children}
    </p>
  ) : null;

/** Counts down the ten minutes a picked time is kept. */
function HoldTimer({ until, paused, onEnd }) {
  const [left, setLeft] = useState(600);
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.min(600, Math.ceil((until - serverTime()) / 1000)));
      setLeft(seconds);
      if (seconds > 0) return;
      clearInterval(timer);
      onEnd();
    }, 1000);
    return () => clearInterval(timer);
  }, [until, paused, onEnd]);
  return (
    <b className="n" role="timer" aria-live="off">
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </b>
  );
}

function TimeStep({ service, choose, day, error, busy, onService, onDay, onTime }) {
  const { view, money } = usePublicPage();
  const free = daysOf(view, service);
  const days = Object.keys(free).sort();
  const [shift, setShift] = useState(0);
  const start = Store.addDays(mondayOf(day || view.today), shift * 7);
  const week = [0, 1, 2, 3, 4, 5, 6].map((i) => Store.addDays(start, i));
  const [monthA, monthZ] = [week[0], week[6]].map((d) => formatDay(d, { month: "long" }));
  const visible = week.includes(day) && !!free[day];
  const abroad =
    visible &&
    free[day].some((time) => timeThere(Store.toTs(day, time, view.timezone), view.timezone));

  function move(by) {
    const next = week.map((d) => Store.addDays(d, by * 7)).find((d) => free[d]);
    if (next) {
      setShift(0);
      onDay(next);
    } else setShift(shift + by);
  }

  return (
    <>
      {choose && view.services.length > 1 ? (
        <div className="opts" role="radiogroup" aria-label="Session">
          {view.services.map((option) => (
            <label key={option.id}>
              <input
                type="radio"
                name="service"
                checked={option.id === service.id}
                onChange={() => {
                  setShift(0);
                  onService(option.id);
                }}
              />
              <span>
                <b>{option.name}</b>
                <span className="n">
                  {money(option.price)}, {option.minutes} min
                </span>
              </span>
            </label>
          ))}
        </div>
      ) : (
        <p className="chosen n">
          <b>{service.name}</b>, {money(service.price)}, {service.minutes} min
        </p>
      )}
      <ErrorLine>{error}</ErrorLine>
      {days.length ? (
        <>
          <div className="mo">
            <span>{monthA === monthZ ? monthA : `${monthA} to ${monthZ}`}</span>
            <div>
              <button
                type="button"
                aria-label="Week before"
                disabled={start <= mondayOf(days[0])}
                onClick={() => move(-1)}
              >
                <Icon name="left" />
              </button>
              <button
                type="button"
                aria-label="Week after"
                disabled={week[6] >= days[days.length - 1]}
                onClick={() => move(1)}
              >
                <Icon name="right" />
              </button>
            </div>
          </div>
          <div className="wk n">
            {week.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={d === day}
                aria-label={longDay(d) + (free[d] ? "" : ", no free times")}
                disabled={!free[d]}
                onClick={() => {
                  setShift(0);
                  onDay(d);
                }}
              >
                {formatDay(d, { weekday: "short" })}
                <b>{+d.slice(8)}</b>
              </button>
            ))}
          </div>
          <p className="dh">{visible ? longDay(day) : "No free times this week"}</p>
          {visible && (
            <>
              <div className="tm n">
                {free[day].map((time) => {
                  const there = timeThere(Store.toTs(day, time, view.timezone), view.timezone);
                  return (
                    <button
                      key={time}
                      type="button"
                      disabled={busy}
                      aria-label={there ? `${time} UK time, ${there} your time` : undefined}
                      onClick={() => onTime(time)}
                    >
                      {time}
                      {there && <small>{there}</small>}
                    </button>
                  );
                })}
              </div>
              <p className="sm uk">
                {abroad ? "UK time in bold. Your local time is underneath." : "UK time"}
              </p>
            </>
          )}
        </>
      ) : (
        <p style={{ marginTop: 24 }}>
          There are no free times at the moment. Please check back soon.
        </p>
      )}
    </>
  );
}

function DetailsStep({ details, button, busy, onChange, onSubmit, onBack }) {
  const { view } = usePublicPage();
  const field = (name) => ({
    name,
    maxLength: 100,
    value: details[name],
    onChange: (event) => onChange({ ...details, [name]: event.target.value }),
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="fl">
        <span>Full name</span>
        <input {...field("name")} autoComplete="name" required autoFocus />
      </label>
      <label className="fl">
        <span>Email</span>
        <input {...field("email")} type="email" autoComplete="email" required />
      </label>
      <label className="fl">
        <span>Mobile (optional)</span>
        <input {...field("phone")} type="tel" autoComplete="tel" />
      </label>
      {view.wa && (
        <label className="yes2">
          <input
            type="checkbox"
            checked={details.wa}
            onChange={(event) => onChange({ ...details, wa: event.target.checked })}
          />
          <span>Send my booking and reminders on WhatsApp too</span>
        </label>
      )}
      {SHOWCASE && (
        <p className="sm">
          This is a sample page that anyone can open, so please use a made-up name and email. No
          real booking is made.
        </p>
      )}
      <div className="sumy">
        <button className="btn" disabled={busy}>
          {button}
        </button>
      </div>
      <button type="button" className="lnk" onClick={onBack}>
        Pick another time
      </button>
    </form>
  );
}

/** One session as a calendar file, for any calendar app. */
function downloadCalendarFile(result, coach) {
  const start = Date.parse(result.start);
  const stamp = (at) => new Date(at).toISOString().replace(/[-:]|\.\d+/g, "");
  const safe = (text) => text.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Falcoon//EN",
    "BEGIN:VEVENT",
    `UID:${result.bookingId}-${start}@falcoon`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(start + result.minutes * Store.MIN)}`,
    `SUMMARY:${safe(`${result.service} with ${coach}`)}`,
    `LOCATION:${safe(result.meetingLink || "")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  downloadFile("session.ics", lines.join("\r\n"), "text/calendar");
}

function DoneStep({ result, details, onClose }) {
  const { view, money } = usePublicPage();
  const start = Date.parse(result.start);
  const end = start + result.minutes * Store.MIN;
  const day = Store.dayOf(start, view.timezone);
  const times = `${Store.timeOf(start, view.timezone)} to ${Store.timeOf(end, view.timezone)}`;
  const there = timeThere(start, view.timezone);
  const name = firstName(details.name);
  const link = result.meetingLink && (
    <a href={result.meetingLink} target="_blank" rel="noopener noreferrer">
      {result.meetingLink.replace("https://", "")}
    </a>
  );

  const addToCalendar = () => downloadCalendarFile(result, view.name);

  if (result.paid) {
    return (
      <div className="bye">
        <button type="button" className="x" aria-label="Close" onClick={onClose}>
          <Icon name="x" />
        </button>
        <div className="faces">
          <Face />
          <i>
            <Icon name="tick" />
          </i>
        </div>
        <h2 id="booking-title" tabIndex={-1}>
          Thank you{name && `, ${name}`}
        </h2>
        <p className="say2">{view.page.thanks}</p>
        <div className="tk">
          <div className="dt">
            <span>{formatDay(day, { month: "short" })}</span>
            <b className="n">{+day.slice(8)}</b>
            <span>{formatDay(day, { weekday: "short" })}</span>
          </div>
          <div>
            <b>{result.service}</b>
            <span className="n">{times}, UK time</span>
            {there && <span className="n mute">Starts {there} your time</span>}
            <span className="ok">
              <Icon name="tick" />
              {money(result.price)} paid
            </span>
          </div>
        </div>
        <button type="button" className="btn full" onClick={addToCalendar}>
          Add to my calendar
        </button>
        {link && (
          <p className="jn">
            Join on the day at
            <br />
            {link}
          </p>
        )}
        {view.stripe && details.email && (
          <p className="sm">Your receipt will go to {details.email}.</p>
        )}
      </div>
    );
  }

  return (
    <div className="done">
      <Heading step="done" onClose={onClose}>
        You’re booked in{name && `, ${name}`}
      </Heading>
      <div className="yes">
        <Face />
        <p>{view.page.thanks}</p>
      </div>
      <div className="hold">
        <span>
          <b>
            {longDay(day)}
            <br />
            {times}
            {there && ", UK time"}
          </b>
          {there && (
            <>
              <br />
              <span className="mute n">Starts {there} your time</span>
            </>
          )}
          <br />
          <span className="mute">
            {result.service} with {view.name}
          </span>
        </span>
      </div>
      <ol className="todo">
        {result.price > 0 &&
          (result.paymentLink ? (
            <li>
              <span>
                <b>Pay {money(result.price)}</b>, to finish your booking
              </span>
              <a
                className="btn"
                href={result.paymentLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                Pay now
              </a>
            </li>
          ) : (
            <li>
              <span>
                {view.name} will be in touch about the {money(result.price)} payment
              </span>
            </li>
          ))}
        <li>
          <span>
            <b>Save the date</b> in your calendar
          </span>
          <button type="button" className="btn line" onClick={addToCalendar}>
            Add
          </button>
        </li>
        {link && (
          <li>
            <span>
              <b>Join online</b> on the day
              <br />
              {link}
            </span>
          </li>
        )}
      </ol>
    </div>
  );
}

const TITLES = { time: "When suits you?", you: "Your details", pay: "Payment" };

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
  const online = !preview && !!(view.stripe || view.paypal);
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
