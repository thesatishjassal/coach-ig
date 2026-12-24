# Falcoon coach dashboard

For a coach who sells 1:1 consultations. Every screen reads from the files in `data/`, and every change is saved back to them.

## Run it
Needs Node 18 or newer. Nothing to install.

    node server.js             then open http://localhost:4000
    node seed.js --empty       clear the sample people, ready for a real coach
    node seed.js               put fresh sample records back, dated around today

Both seed commands replace what is in `data/`.

## Falcoon admin dashboard
Open `http://localhost:4000/admin`. This one is for Falcoon, not the coach.

- **Home**: who is waiting for approval, money this month and over 12 months, what needs a look, top coaches.
- **Coaches**: search, open a full profile, and switch a page on or off. New coaches go Waiting for approval, Setting up (four steps), Live.
- **Clients** and **Payments**: everyone and everything across all coaches, with a CSV download of payments. Coaches' private notes about clients are never shown here.
- **Falcoon fees**: one is added each month for every live coach. Nothing is charged automatically; mark it paid when the money arrives.
- Switching a coach off closes their page and stops new bookings. Sessions already booked still go ahead, and the coach can still sign in.

Set `ADMIN_PASSWORD` as well as `COACH_PASSWORD` when it's online, and make them different. Without it, `/admin` stays closed.

This copy still runs one real coach (Hannah, in the sample data). The other coaches are records in `data/admin.json`, so their switches change the list but no real page until the shared database is built. The rules are in `assets/coach/adm.js`.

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
| `secrets.json` | The keys for connected accounts. Made by the server. Keep it private |
| `notifications.json` | What happened, when, read or not |

Income, comparisons, the chart, client totals and the to-do list are worked out from `bookings.json`. No figure is typed in by hand.

## The coach's landing page
Open `http://localhost:4000/page`. This is the link the coach shares. It needs no password and shows no client details.

- `/page` is one long sales page: the hook, how the client feels, who the coach is, what they'll work on, sessions, how it works, reviews, questions, and a last call to book.
- `/page/first-consultation` is one session's own page, made from its name. Add a session and its page exists. Send these links straight to clients or use them in ads: each has its own title, picture and text when shared. If the coach renames a session, the old link still works.
- On plain hosting without `server.js`, the session address is `page.html#first-consultation`.
- The coach edits everything on the Profile screen. Sessions: tap one. Landing page: tap a part to change it, use the arrows to move it, or switch it off.
- The header menu lists only the parts that are switched on. The footer shows sessions, links and contact details; fill them in under Profile, Landing page, Header and footer. Empty ones stay hidden. UK online sellers need to show a business name, address and email.
- Tapping a time goes straight to the client's details, then payment. Only name and email are needed.
- The WhatsApp question link is off until the coach turns it on in After they book. It uses the phone number in Settings.
- Starters (occupation, colour, all the wording) for each type of coach are in `assets/coach/types.js`.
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
| Stripe | Card payment in the booking window, one-tap refunds. Its webhook is set up for you when the site is on HTTPS | Publishable and secret key |
| PayPal | A PayPal button beside the card, one-tap refunds | Client ID and secret |
| Google | A new Meet link per booking, calendar events, emails from their Gmail | One sign-in (see below) |
| Zoom | A new Zoom link per booking | A Server-to-Server OAuth app with scopes to create, update and delete a meeting |
| Gmail or other email | Sends the emails | Email address and an app password. Port 465 |
| WhatsApp | Sends the confirmation and both reminders to clients who tick the box when booking. The three messages are sent to Meta for approval by itself | Phone number ID, WhatsApp Business account ID and a permanent access token |
| Another payment link | For any other provider. Shown after booking when Stripe and PayPal aren't connected | A link |
| Make.com | Receives `booked`, `paid`, `moved`, `cancelled`, `refunded` and `finished`, with the client and session | A Custom webhook address (Zapier works too) |

Then it runs like this: visit, pick a time, pay, private meeting link, confirmation with invoice and calendar file, reminders a day and an hour before, thank-you and review request an hour after. Each step can be switched off or reworded in Automations. Everything sent is listed there, and anything that fails is tried again.

- The server checks every 30 seconds, so it has to stay running.
- Nobody is emailed about old bookings when an email account is first connected. Reminders for sessions coming up do start.
- Start with test keys: Stripe's test card is 4242 4242 4242 4242, any future date, any three digits. PayPal has sandbox accounts.
- Apple Pay and Google Pay show in the Stripe form on devices that have them, once the site is on HTTPS.
- WhatsApp messages leave out the session name on purpose. Meta charges for some messages; check its prices.
- Keys are kept in `data/secrets.json` on the server and never sent to the browser. Don't share, upload or copy that file. Lock down the server it's on.
- Set `SITE_URL=https://your-site` so links in emails are right.
- Prices are worked out on the server. If a time is taken while someone is paying, they're refunded in full.

**Connect Google (you do this once for all coaches)**
1. In Google Cloud, make a project, switch on the Google Calendar API and Gmail API, and make an OAuth client of type Web application.
2. Add `https://your-site/connect/google/back` as an authorised redirect address.
3. Add the scopes `calendar.events` and `gmail.send`, then start the server with `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. While the app is in Testing, only the test users you add can connect, and they have to sign in again every 7 days. Send it to Google for verification before real coaches use it.

## Invoices and the business report
- Every payment gets the next invoice number by itself. Every refund gets a credit note. The details are copied in when it's made, so old invoices never change.
- Tax is off. A coach registered for VAT or GST switches it on in Settings, Invoices and tax, and adds their number and rate. Prices already include it.
- UK VAT invoices over £250 also need the client's address, which isn't collected yet. Have an accountant check the invoice before using it for tax.
- Visits are counted on your own server. No cookies, and nothing about the person is kept.
- Download for your accountant gives a CSV with invoice numbers and tax.

## Bookings from other tools
The landing page above needs none of this. Use it for Make.com or a payment webhook. Each one changes the data and adds a notification. Start the server with `EVENTS_KEY=your-long-key node server.js`.

    POST /api/events     headers: x-key: your-long-key, Content-Type: application/json
    { "type": "booking", "client": { "name": "", "email": "", "phone": "" }, "serviceId": "s1", "start": "2027-01-05T10:00:00Z", "paid": true }
    { "type": "payment", "bookingId": "b12" }
    { "type": "move",    "bookingId": "b12", "start": "2027-01-06T10:00:00Z" }
    { "type": "cancel",  "bookingId": "b12" }

Send it from a server, never from the public page itself, or visitors could read the key. A time that is already taken is refused with status 400. Working hours and notice are not checked here.

"Starts in 10 minutes" is added by the server while the dashboard is open.

## Putting it online
- Don't upload `data/` with real clients to Vercel or any public host. Anyone could open those files.
- `server.js` keeps `data/` private and won't run on a public address without a password: `COACH_PASSWORD=... HOST=0.0.0.0 node server.js`. Put it behind HTTPS.
- It holds one coach. Many coaches need the database and logins.

## Look
Light, Dark or Match device is in Settings, and is remembered on each device. All colours and shadows are at the top of `assets/coach/app.css`.

## Moving to your API
The screens only talk to `assets/coach/api.js` (`load` and `send`). Point those at your API. The rules for each action are in `assets/coach/store.js`, the automatic emails, invoices and report in `assets/coach/auto.js`, and the calls to Stripe, PayPal, Google, Zoom, email and Make.com in `connect.js`.
