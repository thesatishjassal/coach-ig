# Falcoon coach dashboard

For a coach who sells 1:1 consultations. Every screen reads from the files in `data/`, and every change is saved back to them.

## Run it
Needs Node 20.9 or newer and npm.

    npm install
    Copy-Item .env.example .env
    npm run dev

The whole app runs at `http://localhost:3000`: pages, API and background jobs in one Next.js process. For a local demo, set `FALCOON_DEMO=1` in `.env`. For production, run `npm run build` and then `npm start`.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build, then run it |
| `npm test`, `npm run lint` | Checks to run before shipping |
| `npm run format` | Tidy the code with Prettier |
| `npm run seed:empty` | Clear the sample people |
| `npm run seed` | Put fresh sample records back, dated around today |
| `npm run invite -- hannah@example.com k1` | Print a login link for a coach who was here before accounts existed |

Stop the server before seeding. Both seed commands replace the first coach and Falcoon's list in `data/`. Coaches who registered keep their own files.

## Project structure
A standard Next.js App Router project in JavaScript: `.jsx` files hold components, `.js` files everything else.

| Path | What it holds |
|---|---|
| `src/app/(site)/` | Falcoon's own website: home, pricing, help, terms, privacy. Wording, price and company details are in `src/lib/company.js` |
| `src/app/(auth)/` | Log in, register, forgot, reset, admin log in |
| `src/app/(dashboard)/[slug]/` | The coach's dashboard, one page for each screen |
| `src/app/(account)/[slug]/` | Setup, for a new coach |
| `src/app/(public)/[slug]/` | The landing page and each session's own page |
| `src/app/(invoice)/`, `src/app/(admin)/` | Printable invoices, and Falcoon's admin |
| `src/app/**/route.js` | The API, sign-in and webhooks |
| `src/components/` | React components, in the same groups, with shared ones in `ui/` |
| `src/lib/domain/` | The rules, with no server or browser code: bookings, automations, invoices, admin, page wording |
| `src/server/` | Server-only code: files in `data/`, sessions, logins, payments, integrations, sample data |
| `src/instrumentation.js` | Starts the background jobs with the server |
| `src/proxy.js` | Sends visitors at a coach's bare address to their public page |
| `src/styles/`, `src/fonts/`, `public/logos/` | Styles, fonts and brand logos |
| `scripts/` | The seed and invite commands |

Each route group has its own root layout and stylesheet, so moving between, say, the dashboard and the public page is a full page load.

## Where everything is
| Address | Who | What |
|---|---|---|
| `/register` | New coach | Name, email, password, or Sign up with Google |
| `/login`, `/register`, `/forgot`, `/reset` | Coach | Sign in, create an account, or securely reset a password |
| `/their-name/setup` | Coach | Four short steps: about you, first session, get paid, meet clients |
| `/their-name` | Coach | Their dashboard. Anyone else is sent to the landing page |
| `/their-name/calendar`, `clients`, `business`, `automations`, `connect`, `notifications`, `profile`, `settings` | Coach | The dashboard's other screens |
| `/their-name/page` | Everyone | Their landing page |
| `/admin/login`, `/admin` | Falcoon | Sign in to your own dashboard |

A new coach registers, does the four steps, and shows up in the admin list as waiting for approval. Their page opens to visitors when you put them live. Until then only they can see it.

**A login for a coach who was here before:** `npm run invite -- hannah@example.com k1` prints a link to send them. `k1` is the first coach.

## Connect buttons (Falcoon sets these up once)
Coaches never see a key. Falcoon registers one app with each company and puts its keys in `.env` (copy `.env.example`). Until one is filled in, coaches see Coming soon next to it. Replace `https://your-site` with your address.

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

## Falcoon admin dashboard
Open `http://localhost:3000/admin`. This one is for Falcoon, not the coach.

- **Home**: who is waiting for approval, money this month and over 12 months, what needs a look, top coaches.
- **Coaches**: search, open a full profile, and switch a page on or off. New coaches go Waiting for approval, Setting up (four steps), Live.
- **Clients** and **Payments**: everyone and everything across all coaches, with a CSV download of payments. Coaches' private notes about clients are never shown here.
- **Falcoon fees**: one is added each month for every live coach. Nothing is charged automatically; mark it paid when the money arrives.
- Switching a coach off closes their page and stops new bookings. Sessions already booked still go ahead, and the coach can still sign in.

Set `ADMIN_PASSWORD` in `.env`. While building, `FALCOON_OPEN_LOGIN=1` skips every password on your own computer; the app refuses to start with it on a public address. Without it, `/admin` stays closed (except with `FALCOON_DEMO=1`).

Coaches who register are real: their switches open and close their page. The other sample coaches are only records in `data/admin.json`. The rules are in `src/lib/domain/admin.js`.

## The data
| File | What it holds |
|---|---|
| `account.json` | Name, business, contact details, video call link, payment link, time zone, which notifications show a card |
| `services.json` | Sessions: name, minutes, price, on sale or not |
| `hours.json` | Working hours, gap, notice, how far ahead, time off, blocked times |
| `clients.json` | Name, email, phone, private note |
| `bookings.json` | Session, start (UTC), price, `status` (booked, cancelled, no-show), `payment` (unpaid, paid, refunded) |
| `page.json` | The landing page: type of coach, photo, the order of its parts, and any wording the coach changed |
| `auto.json` | Automation settings and wording, what was sent, invoice settings, daily visit counts |
| `admin.json` | Falcoon's list of coaches, approvals, monthly fees and activity |
| `secrets.json` | What a coach allowed when they connected. Made by the server. Keep it private |
| `accounts.json` | Logins. Passwords are stored scrambled, never as typed. Keep it private |
| `coaches/` | One folder for each coach who registered, with these same files. The first coach uses `data/` itself |
| `notifications.json` | What happened, when, read or not |

Income, comparisons, the chart, client totals and the to-do list are worked out from `bookings.json`. No figure is typed in by hand.

## The coach's landing page
Each coach has their own, such as `http://localhost:3000/hannah-whitlock/page`. This is the link the coach shares. (`/page` still opens the first coach’s.) It needs no password and shows no client details.

- The first section is plain white with the coach’s photo in an ordinary frame. Any phone photo works. With no photo it shows only the words.
- `/page` puts booking first: who the coach is, the price and a Book button, then the sessions, each with its own Book button. After that: how the client feels, what they'll work on, about the coach, reviews, how it works, questions, and a last call to book. Coaches who arranged their own order keep it.
- `/page/first-consultation` is one session's own page, made from its name. Add a session and its page exists. Send these links straight to clients or use them in ads: each has its own title, picture and text when shared. If the coach renames a session, the old link still works.
- The coach edits everything on the Profile screen. Sessions: tap one. Landing page: tap a part to change it, use the arrows to move it, or switch it off.
- The header menu lists only the parts that are switched on. The footer shows links and contact details; fill them in under Profile, Landing page, Header and footer. Empty ones stay hidden. UK online sellers need to show a business name, address and email.
- Tapping a time goes straight to the client's details, then payment. Only name and email are needed.
- The WhatsApp question link is off until the coach turns it on in After they book. It uses the phone number in Settings.
- Starters (occupation, colour, all the wording) for each type of coach are in `src/lib/domain/page-content.js`.
- After booking, the visitor gets the time, a calendar file and the video link. The coach gets a notification. The booking shows as not paid until it is marked paid.
- A new coach's page stays closed until the live switch on Profile is on.

**The urgency on the page is real, which UK law and ad rules need**
- Offer countdown: runs to midnight UK time on the last day. The server charges the offer price until then and the normal price after.
- 10-minute timer: picking a time really keeps it, and nobody else can take it until the timer ends.

**Reviews**
- Tap +, then Review request, and pick the client. The client gets a private link that works once.
- The coach can hide a client's words, not change them. The stars always count towards the rating.

## The automatic funnel
Everything is switched on in the dashboard. No code.

| Connect | What it does | What the coach needs |
|---|---|---|
| Stripe | Card payment in the booking window, one-tap refunds | Log in to Stripe, or make an account there |
| PayPal | A PayPal button beside the card, one-tap refunds | Log in to PayPal with a business account |
| Google | A new Meet link per booking, calendar events, emails from their Gmail | Log in to Google |
| Zoom | A new Zoom link per booking | Log in to Zoom |
| Email | Sends the emails from Falcoon’s address, if they don’t connect Google | One tap |
| WhatsApp | Sends the confirmation and both reminders to clients who tick the box when booking. The three messages are sent to Meta for approval by itself | One tap |
| Another payment link | For any other provider. Shown after booking when Stripe and PayPal aren't connected | A link |
| Make.com | Receives `booked`, `paid`, `moved`, `cancelled`, `refunded` and `finished`, with the client and session | A Custom webhook address (Zapier works too) |

Then it runs like this: visit, pick a time, pay, private meeting link, confirmation with invoice and calendar file, reminders a day and an hour before, thank-you and review request an hour after. Each step can be switched off or reworded in Automations. Everything sent is listed there, and anything that fails is tried again.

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
The landing page above needs none of this. Use it for Make.com or a payment webhook. Each one changes the data and adds a notification. Set `EVENTS_KEY` in `.env`.

    POST /their-name/api/events     headers: x-key: your-long-key, Content-Type: application/json
    { "type": "booking", "client": { "name": "", "email": "", "phone": "" }, "serviceId": "s1", "start": "2027-01-05T10:00:00Z", "paid": true }
    { "type": "payment", "bookingId": "b12" }
    { "type": "move",    "bookingId": "b12", "start": "2027-01-06T10:00:00Z" }
    { "type": "cancel",  "bookingId": "b12" }

Send it from a server, never from the public page itself, or visitors could read the key. A time that is already taken is refused with status 400. Working hours and notice are not checked here.

"Starts in 10 minutes" is added by the server while the dashboard is open.

## The preview on Vercel
Vercel has no disk that lasts, so whatever it builds is a preview, not the real thing:

- It shows the website, the sample coach's page and the sample dashboard. Log in and Sign up both offer the sample account.
- Nothing is kept (the sample starts afresh at least every hour), no emails are sent and no money is taken, whatever keys you add there.
- The founder dashboard stays closed until you add `ADMIN_PASSWORD` in Vercel, under Settings, Environment Variables, and redeploy.

`vercel.json` tells Vercel this is a Next.js project. `src/lib/showcase.js` is the switch the code looks at.

## Putting it online
- Don't upload `data/` with real clients to Vercel or any public host. Anyone could open those files.
- Fill in `SITE_URL` (starting with https://) and `ADMIN_PASSWORD` in `.env`, and put the server behind HTTPS. It won't start on a public address without the HTTPS URL and admin password.
- It has to keep running and needs a disk that lasts, so use a VPS, not Vercel. Run one copy only: bookings are kept in files, and two copies would overwrite each other.
- Back up the whole `data/` folder. It's the only copy of everyone's bookings and logins.
- Files are fine for the first coaches. Move to a database before there are many.

## Look
Light, Dark or Match device is in Settings, and is remembered on each device. All colours and shadows are at the top of `src/styles/dashboard.css`.

## Moving to a database
Records are read and written in one place, `src/server/runtime.js`. The rules in `src/lib/domain/` take a coach's records and return new ones, so they stay the same. The calls to Stripe, PayPal, Google, Zoom, email, WhatsApp and Make.com are in `src/server/integrations.js`.
