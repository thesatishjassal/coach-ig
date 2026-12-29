"use client";

import Link from "next/link";
import { useState } from "react";
import { Picture } from "@/components/ui/Picture";
import { plural } from "@/lib/text";
import { Stars } from "../parts/Stars";
import { usePublicPage } from "../PublicPageProvider";
import { useSoonest } from "../use-soonest";
import { Paused } from "./Paused";

export function Hero() {
  const { slug, view, open, money, book } = usePublicPage();
  const soonest = useSoonest();
  const { page, rating } = view;
  /* a photo link can stop working: then it's just the words */
  const [broken, setBroken] = useState("");
  const photo = page.photo !== broken ? page.photo : "";
  const invite = !page.photo && view.mine;
  /* their story has its own section further down; without it, it goes here */
  const story = page.sections.includes("about") ? "" : page.about;
  const allOne = view.services.every((service) => service.format !== "group");
  const prices = view.services.map((service) => service.price);
  const from = money(Math.min(...prices));
  const price = new Set(prices).size > 1 ? `from ${from}` : from;

  return (
    <section
      id="hero"
      className={`ft ${photo || invite ? "" : "solo"}`}
      style={{ "--ft": "var(--deep)" }}
    >
      <div>
        <div className="ft-who">
          {photo && <Picture className="ft-dot" src={photo} alt="" />}
          <div>
            <h1>{view.name}</h1>
            <span>{page.role}</span>
          </div>
        </div>
        <p className="ft-hook">{page.line}</p>
        {story && <p className="ft-about">{story}</p>}
        {open && (
          <p className="ft-about n">
            {allOne ? "One to one, online" : "Online"}.{" "}
            {prices.includes(0) && prices.some(Boolean)
              ? "Free and paid sessions"
              : `Sessions ${price}`}
            .
          </p>
        )}
        <div className="ft-do">
          {open ? (
            <>
              <button
                type="button"
                className="ft-main"
                onClick={() => book({ serviceId: view.services[0].id, choose: true })}
              >
                Book a session
              </button>
              {soonest && (
                <button type="button" className="ft-free" onClick={soonest.pick}>
                  <i>Next free</i>
                  {soonest.label}
                </button>
              )}
            </>
          ) : (
            <Paused />
          )}
        </div>
        {open && <p className="ft-easy">Takes about a minute. No account needed.</p>}
        {(rating || page.experience || page.place) && (
          <div className="ft-facts">
            {rating && (
              <p className="stats n">
                <Stars value={rating.average} />
                <b>{rating.average.toFixed(1)}</b>
                <span className="vh">out of 5</span> from {plural(rating.count, "review")}
              </p>
            )}
            {page.experience && <span>{page.experience}</span>}
            {page.place && <span>{page.place}</span>}
          </div>
        )}
      </div>
      {photo && (
        <Picture className="ft-pic" src={photo} alt={view.name} onError={() => setBroken(photo)} />
      )}
      {invite && (
        <Link className="ft-pic ft-add" href={`/${slug}/profile`} target="_top">
          Add your photo
          <small>Only you can see this box</small>
        </Link>
      )}
    </section>
  );
}
