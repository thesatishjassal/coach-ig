"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { WORK } from "@/lib/account";
import { copyText } from "@/lib/api";
import { errorText, useAccount } from "./AccountProvider";
import { ConnectionRows } from "./ConnectionRows";
import { PhotoBox } from "./PhotoBox";

const LENGTHS = [15, 20, 30, 45, 60, 75, 90, 120];

function Input({ label, ...input }) {
  return (
    <label className="f">
      <span>{label}</span>
      <input {...input} />
    </label>
  );
}

function BackButton({ onBack }) {
  return (
    <button type="button" className="link" onClick={onBack}>
      Back
    </button>
  );
}

/** Saves one step's answers, then moves on. */
function StepForm({ action, onNext, onBack, children, ...form }) {
  const { save } = useAccount();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const answers = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await save({ ...answers, do: action });
      onNext();
    } catch (reason) {
      setError(errorText(reason));
      setBusy(false);
    }
  }
  return (
    <form {...form} onSubmit={submit} noValidate>
      {children}
      <p className="err" role="alert">
        {error}
      </p>
      <div className="next">
        <button className="btn" disabled={busy}>
          Next
        </button>
        {onBack && <BackButton onBack={onBack} />}
      </div>
    </form>
  );
}

function AboutStep({ onNext }) {
  const { account } = useAccount();
  return (
    <>
      <h1>About you</h1>
      <StepForm action="about" onNext={onNext}>
        <div className="two">
          <PhotoBox slot="me" source={account.page.photo} label="You" main />
          <div style={{ display: "grid", gap: 14 }}>
            <Input
              label="Your name"
              name="name"
              defaultValue={account.name}
              autoComplete="name"
              maxLength={80}
            />
            <Input
              label="Business name, if you have one"
              name="business"
              defaultValue={account.business}
              autoComplete="organization"
              maxLength={80}
            />
            <Input
              label="Where you work"
              name="place"
              defaultValue={account.page.place}
              placeholder="Leeds, and online"
              maxLength={80}
            />
          </div>
        </div>
        <fieldset className="pick">
          <legend>What do you do?</legend>
          {WORK.map(([type, label]) => (
            <label key={type}>
              <input
                type="radio"
                name="type"
                value={type}
                defaultChecked={account.page.type === type}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </StepForm>
    </>
  );
}

function SessionStep({ onNext, onBack }) {
  const service = useAccount().account.services[0];
  const lengths = LENGTHS.includes(service.minutes)
    ? LENGTHS
    : [...LENGTHS, service.minutes].sort((a, b) => a - b);
  return (
    <>
      <h1>Your first session</h1>
      <p className="lead">What can people book? You can add more later.</p>
      <StepForm action="session" onNext={onNext} onBack={onBack} style={{ marginTop: 22 }}>
        <Input label="Session name" name="name" defaultValue={service.name} maxLength={60} />
        <div className="pair">
          <label className="f">
            <span>How long</span>
            <select name="minutes" defaultValue={service.minutes}>
              {lengths.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} minutes
                </option>
              ))}
            </select>
          </label>
          <Input label="Price in £" name="price" defaultValue={service.price} inputMode="decimal" />
        </div>
      </StepForm>
    </>
  );
}

function PaidStep({ onNext, onBack }) {
  const { links } = useAccount().account;
  return (
    <>
      <h1>Get paid</h1>
      <p className="lead">Money goes straight to your own account. Press Connect and log in.</p>
      <ConnectionRows names={["stripe", "paypal"]} />
      <div className="next">
        <button type="button" className="btn" onClick={onNext}>
          {links.stripe.on || links.paypal.on ? "Next" : "Do this later"}
        </button>
        <BackButton onBack={onBack} />
      </div>
    </>
  );
}

function MeetStep({ onNext, onBack }) {
  const { account, save, tell } = useAccount();
  const [busy, setBusy] = useState(false);
  const { google, zoom } = account.links;
  async function finish() {
    setBusy(true);
    try {
      await save({ do: "finish" });
      onNext();
    } catch (error) {
      tell(errorText(error));
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Meet your clients</h1>
      <p className="lead">Every booking gets its own private link. Choose one.</p>
      <ConnectionRows names={["google", "zoom"]} />
      <div className="next">
        <button type="button" className="btn" disabled={busy} onClick={finish}>
          {google.on || zoom.on ? "Finish" : "Finish, and do this later"}
        </button>
        <BackButton onBack={onBack} />
      </div>
    </>
  );
}

function DoneStep() {
  const { account, tell } = useAccount();
  const live = account.status === "live";
  return (
    <>
      <h1>{live ? "Your page is live" : "You’re all set"}</h1>
      <p className="lead">
        {live
          ? "Share this link with clients, or put it in your Instagram bio."
          : "Falcoon will check your page and switch it on. This will be your link:"}
      </p>
      <p className="share">
        <span>{account.address.replace(/^https?:\/\//, "")}</span>
        <button
          type="button"
          className="btn quiet small"
          onClick={() => copyText(account.address, tell)}
        >
          Copy
        </button>
      </p>
      <div className="next">
        <Link className="btn" href={`/${account.slug}`}>
          Go to my dashboard
        </Link>
        <Link className="btn quiet" href={`/${account.slug}/page`}>
          See my page
        </Link>
      </div>
    </>
  );
}

const STEPS = [AboutStep, SessionStep, PaidStep, MeetStep, DoneStep];

/** Four short steps, then a link to share. */
export function SetupScreen({ initialStep }) {
  const [step, setStep] = useState(initialStep);
  const box = useRef(null);
  const moved = useRef(false);
  const Step = STEPS[step];

  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    box.current?.focus();
  }, [step]);
  function go(by) {
    moved.current = true;
    setStep((current) => current + by);
  }

  return (
    <div ref={box} tabIndex={-1} style={{ outline: 0 }}>
      {step < 4 && (
        <div className="steps" role="img" aria-label={`Step ${step + 1} of 4`}>
          {[0, 1, 2, 3].map((index) => (
            <i key={index} className={index <= step ? "on" : undefined} />
          ))}
        </div>
      )}
      <Step key={step} onNext={() => go(1)} onBack={() => go(-1)} />
    </div>
  );
}
