"use client";

import { Icon } from "@/components/ui/Icon";
import * as Time from "@/lib/domain/time";
import { downloadFile, firstName, formatDay, timeThere } from "@/lib/text";
import { Face } from "../parts/Face";
import { longDay } from "../days";
import { usePublicPage } from "../PublicPageProvider";
import { Heading } from "./Heading";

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
    `DTEND:${stamp(start + result.minutes * Time.MIN)}`,
    `SUMMARY:${safe(`${result.service} with ${coach}`)}`,
    `LOCATION:${safe(result.meetingLink || "")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  downloadFile("session.ics", lines.join("\r\n"), "text/calendar");
}

export function DoneStep({ result, details, onClose }) {
  const { view, money } = usePublicPage();
  const start = Date.parse(result.start);
  const end = start + result.minutes * Time.MIN;
  const day = Time.dayOf(start, view.timezone);
  const times = `${Time.timeOf(start, view.timezone)} to ${Time.timeOf(end, view.timezone)}`;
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
