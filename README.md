# Falcoon

Booking pages and a dashboard for coaches in the UK who work one to one. One Next.js project holds all of it: Falcoon's website, each coach's public page, the coach's dashboard, the founder's dashboard, and the API behind them.

- [Run it](#run-it)
- [Make a component live](#make-a-component-live)
- [Where the code is](#where-the-code-is)
- [Tests and the pipeline](#tests-and-the-pipeline)
- [Your own backend](#your-own-backend)
- [Growing](#growing)
- [Where everything is on the site](#where-everything-is-on-the-site)
- [Connect buttons](#connect-buttons-falcoon-sets-these-up-once)
- [Putting it online](#putting-it-online)

## Run it
Needs Node 22.13 or newer and npm.

    npm install
    Copy-Item .env.example .env
    npm run dev

The whole app runs at `http://localhost:3000`: pages, API and background jobs in one Next.js process. For a local demo, set `FALCOON_DEMO=1` in `.env`.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build, then run it |
| `npm test` | Quick tests: the rules, the API file and the components |
| `npm run test:app` | Uses the built app like a person would. Run `npm run build` first |
| `npm run check` | Every check the pipeline runs, one after another |
| `npm run lint`, `npm run format` | Find mistakes, tidy the code |
| `npm run seed:empty` | Clear the sample people |
| `npm run seed` | Put fresh sample records back, dated around today |
| `npm run invite -- hannah@example.com k1` | Print a login link for a coach who was here before accounts existed |

Stop the server before seeding. Both seed commands replace the first coach and Falcoon's list in `data/`. Coaches who registered keep their own files.

## Make a component live
Every call to a server is a named function in one file, `src/api/index.js`. Any component can use one.

**1. Add the call** to `src/api/index.js`:

```js
services: {
  list: (slug) => http.get(`/${slug}/api/services`),
  add: (slug, service) => http.post(`/${slug}/api/services`, service),
},
```

**2. Show it** in a component:

```jsx
"use client";

import { api, useApi } from "@/api";

export function ServiceList({ slug }) {
  const { data, loading, error } = useApi(() => api.services.list(slug), [slug]);
  if (loading) return <p>Loading</p>;
  if (error) return <p role="alert">{error.message}</p>;
  return (
    <ul>
      {data.map((service) => (
        <li key={service.id}>{service.name}</li>
      ))}
    </ul>
  );
}
```

**3. Save something** from a form or a button:

```jsx
"use client";

import { api, useSend } from "@/api";

export function AddService({ slug, onAdded }) {
  const { send, busy, error } = useSend(api.services.add);
  async function add() {
    if (await send(slug, { name: "First session" })) onAdded();
  }
  return (
    <>
      <button type="button" disabled={busy} onClick={add}>
        Add
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
```

`useApi` also gives you `reload()`, to ask again, and `change(save)`, which saves and shows whatever comes back. Its options go last: `{ every: 10_000 }` asks again every 10 seconds while the tab is in view, and `{ initial }` starts from what the page already has.

You get these without writing them:

- Two components asking the same thing at the same time share one request.
- When nothing has changed, the server sends an empty answer instead of everything again.
- Reading is tried three times if the server is busy. Saving is only ever sent once, so nobody is booked or charged twice.
- When something fails, `error` is a sentence you can show.

**In the dashboard you rarely need a new call.** `useDashboard()` already has the coach's records (`state`), figures ready to show (`view`), and `act("saveProfile", profile)` to change something. Actions are listed in `src/lib/domain/booking.js`. `useAdmin()`, `useAccount()` and `usePublicPage()` do the same for the founder, for setup and connections, and for the public page.

## Where the code is
A standard Next.js App Router project in JavaScript: `.jsx` files hold components, `.js` files everything else. **One component to a file, and the file has its name**, so `TodayList` is in `TodayList.jsx`.

| Path | What it holds |
|---|---|
| `src/api/` | `index.js` lists every call. `http.js` sends them. `use-api.js` holds `useApi` and `useSend` |
| `src/components/dashboard/` | The coach's dashboard. `screens/` has one file for each screen, put together from `home/`, `money/`, `meetings/`, `messages/`, `my-page/` and `parts/`. `panels/` has the forms that slide in |
| `src/components/public/` | The coach's public page: `landing/`, `session/`, `booking/` (the booking window), `frame/` (header and footer), `parts/` |
| `src/components/admin/` | The founder's dashboard, laid out the same way |
| `src/components/account/`, `auth/`, `site/`, `invoice/` | Setup and connections, log in and sign up, Falcoon's website, invoices |
| `src/components/ui/` | Shared pieces: icons, fields, panels, charts |
| `src/app/(site)/`, `(auth)/`, `(dashboard)/`, `(account)/`, `(public)/`, `(admin)/`, `(invoice)/` | One short `page.jsx` for each address. It loads the first records and shows a screen |
| `src/app/**/route.js` | The API, sign-in and webhooks |
| `src/lib/domain/` | The rules, with no server or browser code: bookings, automations, invoices, admin, page wording |
| `src/lib/` | Small helpers. Falcoon's price, wording and company details are in `company.js` |
| `src/server/` | Server-only code: files in `data/`, sessions, logins, payments, integrations, sample data |
| `src/test/`, `tests/` | Helpers for the tests, and the test that uses the whole app |
| `src/instrumentation.js`, `src/proxy.js` | Start the background jobs, and send visitors at a coach's bare address to their public page |
| `src/styles/`, `src/fonts/`, `public/logos/` | Styles, fonts and brand logos |

Each area has its own root layout and stylesheet, so moving between, say, the dashboard and the public page is a full page load.

## Tests and the pipeline
Tests sit next to the code they check: `ReviewForm.test.jsx` is beside `ReviewForm.jsx`. Files ending in `.test.js` run in Node, and `.test.jsx` in a pretend browser. To test a component that uses the API, answer its calls with `fakeServer` from `src/test/fake-server.js`.

`tests/app.test.js` starts the built app with an empty folder of its own, never `data/`. It signs up a coach, sets up their page, approves it as the founder, books a session as a client, and checks the booking in the dashboard.

**On GitHub** (`.github/workflows/`):

| File | When it runs | What it does |
|---|---|---|
| `checks.yml` | Every push to `main` and every pull request | Two jobs side by side. **Code and components**: formatting, lint and quick tests. **Build and use the app**: the build, then the whole-app test |
| `live.yml` | After Vercel puts a new version online, or by hand | Opens the main pages of the live site. If one is broken, the run shows in red under Actions on GitHub. Change `SITE` in it when you have your own domain |

**Make Vercel wait for the checks (once).** Vercel puts every push to `main` online by itself, even a broken one. To hold it back, let the checks run once, then open the project in Vercel, go to Settings, then Build and Deployment, then Deployment Checks. Choose Add Checks, then GitHub, and pick `Code and components` and `Build and use the app`. If you rename a job in `checks.yml`, pick it again there.

## Your own backend
There are two ways. The first is less work. Every endpoint and its parameters are in [docs/API.md](docs/API.md).

**Keep this API and change where records are kept.** Components, pages and addresses stay the same. Records are read and written in `src/server/runtime.js`, and logins in `src/server/accounts.js`. The rules in `src/lib/domain/` take a coach's records and return new ones, so they stay too. Files answer at once and a database takes a moment, so `read`, `look`, `write` and `change` become `async` and whatever calls them needs `await`.

**Use a separate server.**

1. Set `NEXT_PUBLIC_API_URL` in `.env`, such as `https://api.example.com`, and build again. Every call in `src/api/index.js` now goes there.
2. Answer the same addresses with the same JSON. Each `route.js` in `src/app/` shows what one answers. When you refuse something, send a 4xx status and `{ "error": "A sentence to show" }`.
3. Let this site in: allow its exact address with credentials, allow the headers `Content-Type` and `If-None-Match`, and expose `ETag` and `Date`.
4. Pages get their first records on this server, before the browser asks for anything. Load them from your server instead in `loadDashboard` (`src/server/dashboard.js`), `loadPublicPage` (`src/server/public-page.js`), `accountView` (`src/server/setup.js`) and the founder's layout (`src/app/(admin)/admin/layout.jsx`).
5. Who is signed in is checked in `src/server/session.js`, so both servers need to accept the same sign-in.

If only some calls go elsewhere, add their area to `ELSEWHERE` in `src/api/index.test.js`. That test fails when a call has no address in this app.

## Growing
| What | When a crowd arrives |
|---|---|
| Falcoon's website | Made once, while building. Vercel hands out copies from near the visitor |
| Coaches' pages | One copy is kept for a minute and given to everyone, so a busy page is drawn about once a minute. A copy older than that refreshes itself in the browser |
| Dashboards | Ask every 10 seconds while in view, and get an empty answer when nothing is new |
| Booking and paying | Always checked again on the server. Two people can't get the same time |

**The limit today is where records are kept: files, on one server.** That suits the first coaches. Before there are many, or before running a second copy of the server:

1. Move the records and logins to a database, as described above. Make "is this time still free?" and "save the booking" one step in it (a transaction).
2. Share what one server keeps in memory: how many requests each visitor sent (`allowRequest`) and visit counts (`count`), both in `src/server/runtime.js`.
3. Run the background jobs (`startJobs`, same file) in one place only, or clients get each reminder twice.
4. Keep photos in file storage instead of inside the records.
5. Then test it with more visitors than you expect, before they come.

## Where everything is on the site
| Address | Who | What |
|---|---|---|
| `/`, `/pricing`, `/help`, `/terms`, `/privacy` | Everyone | Falcoon's website |
| `/login`, `/register`, `/forgot`, `/reset` | Coach | Sign in, create an account (or use Google), or reset a password |
| `/their-name/setup` | Coach | Five short steps: what you do, about you, first session, get paid, meet clients |
| `/their-name` | Coach | Home. Anyone else is sent to the public page |
| `/their-name/calendar`, `clients`, `business`, `profile`, `settings` | Coach | Calendar, Clients, Money, My page and Settings |
| `/their-name/meetings`, `payments`, `automations`, `plan` | Coach | Opened from Settings: where you meet, getting paid, client messages, plan and billing |
| `/their-name/notifications` | Coach | What happened, newest first |
| `/their-name/page` | Everyone | Their public page. `/their-name/page/first-consultation` is one session |
| `/their-name/review/…` | A client | A private link to leave one review |
| `/admin/login`, `/admin` | Falcoon | The founder's dashboard |

A new coach registers, does the four steps, and shows up under Approvals. Their page opens to visitors when you put them live. Until then visitors read that it's opening soon.

**A login for a coach who was here before:** `npm run invite -- hannah@example.com k1` prints a link to send them. `k1` is the first coach.

## Connect buttons (Falcoon sets these up once)
Coaches never see a key. Falcoon registers one app with each company and puts its keys in `.env` (copy `.env.example`). Until they're filled in, a coach who taps Connect reads that it can't be connected yet. Replace `https://your-site` with your address.

| | What Falcoon does | Return address to add there |
|---|---|---|
| Google | In Google Cloud, switch on the Calendar and Gmail APIs and make a Web application client with the scopes `calendar.events` and `gmail.send`. Then send it to Google to be verified. Until then only test users you add can connect, and they sign in again every 7 days | `https://your-site/auth/google/back` and `https://your-site/connect/google/back` |
| Stripe | Turn on Connect, then OAuth in its onboarding options, and copy the client ID. Add a webhook for connected accounts to `https://your-site/api/stripe/coaches` with `payment_intent.succeeded` and `account.application.deauthorized` | `https://your-site/connect/stripe/back` |
| PayPal | Sandbox works with a developer account. For real payments PayPal has to approve Falcoon as a partner first | None. It's sent each time |
| Zoom | Make a General app, user-managed, with scopes to create, update and delete a meeting. Zoom reviews it before people outside your account can use it | `https://your-site/connect/zoom/back` |
| Email | An address and app password for Falcoon. Replies go to the coach | None |
| WhatsApp | One Falcoon number for every coach, with a permanent access token. Meta charges Falcoon for these messages | None |

Payments go straight into the coach's own Stripe or PayPal account. Falcoon takes no cut of them.

**Changed from before:** the Stripe keys in `.env` are now Falcoon's own and only work together with a coach's connected account. `COACH_PASSWORD` isn't used any more. Anyone who pasted their own keys earlier stays connected.

## The founder's dashboard
Open `http://localhost:3000/admin`. This one is for Falcoon, not the coach.

- **Home**: who is waiting, money this month and over 12 months, what needs a look, top coaches.
- **Approvals**: approve or decline new coaches, and the four steps before a page goes live.
- **Coaches**: search, open a full profile, and switch a page on or off.
- **Clients** and **Payments**: everyone and everything across all coaches, with a CSV download of payments. Coaches' private notes about clients are never shown here.
- **Falcoon fees**: one is added each month for every live coach. Nothing is charged automatically; mark it paid when the money arrives.
- **Activity**: what was done, and when.
- Switching a coach off closes their page and stops new bookings. Sessions already booked still go ahead, and the coach can still sign in.

Set `ADMIN_PASSWORD` in `.env`. While building, `FALCOON_OPEN_LOGIN=1` skips every password on your own computer; the app refuses to start with it on a public address. Without a password, `/admin` stays closed (except with `FALCOON_DEMO=1`).

Coaches who register are real: their switches open and close their page. The other sample coaches are only records in `data/admin.json`. The rules are in `src/lib/domain/admin.js`.

## The coach's public page
Each coach has their own, such as `http://localhost:3000/hannah-whitlock/page`. This is the link the coach shares. (`/page` still opens the first coach's.) It needs no password and shows no client details.

- A change shows straight away to the coach. To visitors it can take up to a minute.
- The first section is plain white with the coach's photo in an ordinary frame. Any phone photo works. With no photo it shows only the words.
- Booking comes first: who the coach is, the price and a Book button, then the sessions, each with its own Book button. After that: how the client feels, what they'll work on, about the coach, reviews, how it works, questions, and a last call to book. Coaches who arranged their own order keep it.
- Each session has its own page, made from its name. Send these links straight to clients or use them in ads: each has its own title, picture and text when shared. If the coach renames a session, the old link still works.
- The coach edits everything in My page. Sessions: tap one. Landing page: tap a part to change it, use the arrows to move it, or switch it off.
- The header menu lists only the parts that are switched on. The footer shows links and contact details; fill them in under My page, Landing page, Header and footer. Empty ones stay hidden. UK online sellers need to show a business name, address and email.
- Tapping a time goes straight to the client's details, then payment. Only name and email are needed.
- The WhatsApp question link is off until the coach turns it on under Landing page, After they book. It uses the phone number in Settings, Contact details.
- Starters (occupation, colour, all the wording) for each type of coach are in `src/lib/domain/page-content.js`.
- After booking, the visitor gets the time, a calendar file and the video link. The coach gets a notification. The booking shows as not paid until it is marked paid.

**The urgency on the page is real, which UK law and ad rules need**
- Offer countdown: runs to midnight UK time on the last day. The server charges the offer price until then and the normal price after.
- 10-minute timer: picking a time really keeps it, and nobody else can take it until the timer ends.

**Reviews**
- Open My page, Reviews, Ask a client. The client gets a private link that works once.
- The coach can hide a client's words, not change them. The stars always count towards the rating.

## The automatic funnel
Everything is switched on in the dashboard. No code.

| Connect | What it does | What the coach needs |
|---|---|---|
| Stripe | Card payment in the booking window, one-tap refunds | Log in to Stripe, or make an account there |
| PayPal | A PayPal button beside the card, one-tap refunds | Log in to PayPal with a business account |
| Google | A new Meet link per booking, calendar events, emails from their Gmail | Log in to Google |
| Zoom | A new Zoom link per booking | Log in to Zoom |
| Email | Sends the emails from Falcoon's address, if they don't connect Google | One tap |
| WhatsApp | Sends the confirmation and both reminders to clients who tick the box when booking. The three messages are sent to Meta for approval by itself | One tap |
| Another payment link | For any other provider. Shown after booking when Stripe and PayPal aren't connected | A link |
| Make.com | Receives `booked`, `paid`, `moved`, `cancelled`, `refunded` and `finished`, with the client and session | A Custom webhook address (Zapier works too) |

Then it runs like this: visit, pick a time, pay, private meeting link, confirmation with invoice and calendar file, reminders a day and an hour before, thank-you and review request an hour after. Each step can be switched off or reworded in Settings, Client messages. Everything sent is listed there, and anything that fails is tried again.

- The server checks every 30 seconds, so it has to stay running.
- Nobody is emailed about old bookings when an email account is first connected. Reminders for sessions coming up do start.
- Start with test keys: Stripe's test card is 4242 4242 4242 4242, any future date, any three digits. PayPal has sandbox accounts.
- Apple Pay and Google Pay show in the Stripe form on devices that have them, once the site is on HTTPS.
- WhatsApp messages leave out the session name on purpose. Meta charges for some messages; check its prices.
- Keys are kept in `data/secrets.json` on the server and never sent to the browser. Don't share, upload or copy that file. Lock down the server it's on.
- Prices are worked out on the server. If a time is taken while someone is paying, they're refunded in full.

## Invoices and the business report
- Every payment gets the next invoice number by itself. Every refund gets a credit note. The details are copied in when it's made, so old invoices never change.
- Tax is off. A coach registered for VAT or GST switches it on in Settings, Invoices and tax, and adds their number and rate. Prices already include it.
- UK VAT invoices over £250 also need the client's address, which isn't collected yet. Have an accountant check the invoice before using it for tax.
- Visits are counted on your own server. No cookies, and nothing about the person is kept.
- Download for your accountant gives a CSV with invoice numbers and tax.

## Bookings from other tools
The public page needs none of this. Use it for Make.com or a payment webhook. Each one changes the data and adds a notification. Set `EVENTS_KEY` in `.env`.

    POST /their-name/api/events     headers: x-key: your-long-key, Content-Type: application/json
    { "type": "booking", "client": { "name": "", "email": "", "phone": "" }, "serviceId": "s1", "start": "2027-01-05T10:00:00Z", "paid": true }
    { "type": "payment", "bookingId": "b12" }
    { "type": "move",    "bookingId": "b12", "start": "2027-01-06T10:00:00Z" }
    { "type": "cancel",  "bookingId": "b12" }

Send it from a server, never from the public page itself, or visitors could read the key. A time that is already taken is refused with status 400. Working hours and notice are not checked here.

"Starts in 10 minutes" is added by the server while the dashboard is open.

## The data
| File | What it holds |
|---|---|
| `account.json` | Plan and billing (never a full card number), qualifications and insurance, name, business, contact details, video call link, payment link, time zone, which notifications show a card |
| `services.json` | Sessions: name, minutes, price, on sale or not |
| `hours.json` | Working hours, gap, notice, how far ahead, time off, blocked times |
| `clients.json` | Name, email, phone, private note |
| `bookings.json` | Session, start (UTC), price, `status` (booked, cancelled, no-show), `payment` (unpaid, paid, refunded) |
| `page.json` | The public page: type of coach, photo, the order of its parts, and any wording the coach changed |
| `auto.json` | Automation settings and wording, what was sent, invoice settings, daily visit counts |
| `notifications.json` | What happened, when, read or not |
| `admin.json` | Falcoon's list of coaches, approvals, monthly fees and activity |
| `secrets.json` | What a coach allowed when they connected. Made by the server. Keep it private |
| `accounts.json` | Logins. Passwords are stored scrambled, never as typed. Keep it private |
| `coaches/` | One folder for each coach who registered, with these same files. The first coach uses `data/` itself |

Income, comparisons, the chart, client totals and the to-do list are worked out from `bookings.json`. No figure is typed in by hand.

## The preview on Vercel
Vercel has no disk that lasts, so whatever it builds is a preview, not the real thing:

- It shows the website, the sample coach's page and the sample dashboard. Log in and Sign up both offer the sample account.
- Nothing is kept (the sample starts afresh at least every hour), no emails are sent and no money is taken, whatever keys you add there.
- The founder dashboard stays closed until you add `ADMIN_PASSWORD` in Vercel, under Settings, Environment Variables, and redeploy.

`vercel.json` tells Vercel this is a Next.js project. `src/lib/showcase.js` is the switch the code looks at.

## Putting it online
- Don't upload `data/` with real clients to GitHub, Vercel or any public host. Anyone could open those files.
- Fill in `SITE_URL` (starting with https://) and `ADMIN_PASSWORD` in `.env`, and put the server behind HTTPS. It won't start on a public address without the HTTPS URL and admin password.
- It has to keep running and needs a disk that lasts, so use a VPS, not Vercel. Run one copy only: bookings are kept in files, and two copies would overwrite each other.
- Back up the whole `data/` folder. It's the only copy of everyone's bookings and logins.
- Fill in the company details in `src/lib/company.js`, and `vatNo` once you are VAT registered.
- Take real payments from coaches. The Plan and billing screens are ready but charge nobody. Swap the fields in
  `src/components/dashboard/panels/billing/` for Stripe's own, have your server add each payment to
  `account.billing.receipts` and set `renews`, then set `PLAN.charging` to `true` in `src/lib/company.js`.

## Look
Light, Dark or Match device is in Settings, and is remembered on each device. All colours and shadows are at the top of `src/styles/dashboard.css`.
