# Falcoon API

Every endpoint the front end calls, with its parameters and answers. Build these addresses in any language and the screens work without changes. In the code, the calls are listed in `src/api/index.js` and the rules behind them are in `src/lib/domain/`.

`:slug` is the coach's address, such as `hannah-whitlock`. `?` after a field means it can be left out.

## Build in this order

| Step | Endpoints                                                                       | What works after it               |
| ---- | ------------------------------------------------------------------------------- | --------------------------------- |
| 1    | `/auth/register`, `/auth/login`, `/auth/logout`, `GET` and `POST /:slug/api/me` | Sign up and setup                 |
| 2    | `GET /:slug/api/state`, `POST /:slug/api/action`                                | The whole dashboard               |
| 3    | `GET /:slug/api/page`, `/hold`, `/book`, `/stat`                                | Clients can book                  |
| 4    | `GET /admin/api/state`, `POST /admin/api/action`, `/auth/admin`                 | Approve coaches and put them live |
| 5    | `/connect`, `/checkout`, `/paid`, `/pporder`, `/pppaid`, `/refund`, webhooks    | Online payment                    |
| 6    | `/auth/forgot`, `/reset`, `/password`, Google login, `/review`, `/retry`        | Everything else                   |

## Rules for every endpoint

- **Format:** send and answer JSON, with `Content-Type: application/json`. Send `{}` when a POST has no parameters. The largest body is 6 MB.
- **Login:** an `HttpOnly`, `SameSite=Lax` cookie set by `/auth/*`. It is `__Host-falcoon` on HTTPS and `falcoon` on localhost, and lasts 30 days. The founder's cookie has `-admin` on the end and lasts 1 day.
- **Errors:** a 4xx or 5xx status and `{ "error": "A sentence to show the person" }`. The screen shows that sentence as it is.
- **Money:** pounds in every record (`75`, `7.5`). Pence only in `amount` from `/checkout` and `/pporder`.
- **Dates:** `start` and other moments are ISO UTC (`2027-01-05T10:00:00Z`). `day` (`2027-01-05`) and `time` (`10:00`) are in the coach's time zone, `Europe/London`.
- **Pictures:** an `https://` link, or a `data:image/jpeg;base64,…` address (JPG, PNG or WebP). Send `""` to remove one.

| Status | When                                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------ |
| 400    | A rule refused it, such as a taken time or a missing name                                              |
| 401    | Not logged in, or logged in as someone else                                                            |
| 404    | No such coach or address                                                                               |
| 413    | The body is too big                                                                                    |
| 415    | The body isn't JSON                                                                                    |
| 429    | One visitor sent over 200 public requests to a coach in an hour, or everyone together sent over 20,000 |
| 502    | Stripe, PayPal, Google or Zoom isn't answering                                                         |

**Who can call it:** `Anyone`, `Coach` (logged in, and `:slug` is their own) or `Founder`.

## 1. Login

All are `POST`. `go` is the address the browser opens next.

| Endpoint            | Who     | Parameters                                                         | Answer                                          |
| ------------------- | ------- | ------------------------------------------------------------------ | ----------------------------------------------- |
| `/auth/register`    | Anyone  | `name` (2 to 80), `email`, `password` (8 to 200)                   | `{ go }`, logged in                             |
| `/auth/login`       | Anyone  | `email`, `password`                                                | `{ go }`, logged in                             |
| `/auth/logout`      | Anyone  | none                                                               | `{ go }`                                        |
| `/auth/forgot`      | Anyone  | `email`                                                            | `{ sent: true }`, even if there is no account   |
| `/auth/reset`       | Anyone  | `token` (from the email link, works once, for an hour), `password` | `{ go }`, logged in                             |
| `/auth/password`    | Coach   | `current`, `password`                                              | `{ changed: true }`, logged out everywhere else |
| `/auth/admin`       | Anyone  | `password`                                                         | `{ go }`, logged in as founder                  |
| `/auth/adminlogout` | Founder | none                                                               | `{ go }`                                        |

Eight wrong passwords for one email in 15 minutes means a 15 minute wait. `/auth/sample` and `/auth/open` are only for the demo and your own computer, so skip them.

```http
POST /auth/register
{ "name": "Remy Vale", "email": "remy@example.com", "password": "a long password" }
```

```json
{ "go": "/remy-vale/setup" }
```

**Google login** uses normal browser links, not JSON:

| Endpoint                             | What it does                                 |
| ------------------------------------ | -------------------------------------------- |
| `GET /auth/google`                   | Sends the person to Google                   |
| `GET /auth/google/back?code=&state=` | Google returns here. Logs in, then redirects |

## 2. Setup

| Endpoint             | Who   | Parameters                 |
| -------------------- | ----- | -------------------------- |
| `GET /:slug/api/me`  | Coach | none                       |
| `POST /:slug/api/me` | Coach | `do`, and the fields below |

| `do`      | Parameters                                                                       |
| --------- | -------------------------------------------------------------------------------- |
| `work`    | `type`, `role`, see [Kinds of work](#kinds-of-work)                              |
| `about`   | `name`, `business?`, `place?`                                                    |
| `session` | `name`, `minutes` (10 to 240), `price` (0 to 5000), `format?` (`one` or `group`) |
| `photo`   | `slot` (`me` or a session id), `data` (a `data:image` address, or `""`)          |
| `paylink` | `url` (`https://…`, or `""`)                                                     |
| `finish`  | none. Marks the page as finished                                                 |

```http
POST /:slug/api/me
{ "do": "session", "name": "First session", "minutes": 60, "price": 50, "format": "one" }
```

Both answer with the same thing:

```json
{
  "slug": "remy-vale",
  "name": "Remy Vale",
  "business": "",
  "paymentLink": "",
  "page": {
    "type": "yoga",
    "role": "Pilates teacher",
    "place": "",
    "photo": "",
    "published": false
  },
  "services": [
    {
      "id": "s1",
      "name": "First session",
      "minutes": 60,
      "price": 50,
      "format": "one",
      "image": ""
    }
  ],
  "links": { "stripe": { "on": false, "wait": false, "note": "" } },
  "ready": {
    "stripe": true,
    "paypal": false,
    "google": true,
    "zoom": false,
    "mail": true,
    "whatsapp": false
  },
  "status": "new",
  "address": "https://example.com/remy-vale/page",
  "demo": false
}
```

`links` has one entry for each of `stripe`, `paypal`, `google`, `zoom`, `mail`, `whatsapp` and `make`. `ready` says which ones Falcoon has keys for. `status` is `new`, `setup`, `live`, `off` or `declined`.

## 3. Coach dashboard

| Endpoint                 | Who   | Parameters                                     | Answer                      |
| ------------------------ | ----- | ---------------------------------------------- | --------------------------- |
| `GET /:slug/api/state`   | Coach | none                                           | All the [records](#records) |
| `POST /:slug/api/action` | Coach | `action`, `payload`                            | `{ state, result }`         |
| `POST /:slug/api/refund` | Coach | `id` (booking)                                 | `{ state }`                 |
| `POST /:slug/api/retry`  | Coach | `key` (from `auto.log`, a message that failed) | `{ state }`                 |

The dashboard asks for `state` every 10 seconds. Send an `ETag`, and answer `304` with no body when `If-None-Match` matches.

`state` in an answer is always the full, new set of records.

```http
POST /:slug/api/action
{ "action": "addBooking", "payload": { "client": { "name": "Sam Lee", "email": "sam@example.com" }, "serviceId": "s1", "start": "2027-06-01T10:00:00Z" } }
```

### Bookings

| `action`        | `payload`                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| `addBooking`    | `serviceId`, `start`, `paid?`, and `clientId` or `client: { name, email?, phone? }`. Result: `{ bookingId }` |
| `moveBooking`   | `id`, `start`                                                                                                |
| `cancelBooking` | `id`                                                                                                         |
| `noShow`        | `id`, `on` (true or false)                                                                                   |
| `markPaid`      | `id`                                                                                                         |
| `markRefunded`  | `id`. Only marks it. To send the money back, call `/refund`                                                  |
| `makeInvoice`   | `id` of a paid booking                                                                                       |
| `reviewLink`    | `id`. Result: `{ key }`                                                                                      |
| `stopWhatsapp`  | `id`                                                                                                         |

### Calendar

| `action`        | `payload`                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------- |
| `block`         | `start`, `end`                                                                                       |
| `unblock`       | `id`                                                                                                 |
| `addTimeOff`    | `from`, `to` (days), `label?`                                                                        |
| `removeTimeOff` | `id`                                                                                                 |
| `saveHours`     | `week`, `gap` (0 to 120 minutes), `noticeHours` (0 to 336), `aheadDays` (1 to 365), `takingBookings` |

`week` has the keys `mon` to `sun`, each a list of start and finish times: `{ "mon": [["09:00", "12:30"], ["14:00", "17:00"]], "tue": [] }`.

### Sessions and page

These replace what was there, so send every field, not just the changed one.

| `action`       | `payload`                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| `saveServices` | `services`: the full list. A session left out is deleted                                                   |
| `savePage`     | `name`, and every field of [Page](#page)                                                                   |
| `saveProfile`  | `name`, `business`, `email`, `phone`, `meetingLink`, `paymentLink`                                         |
| `savePayLink`  | `url`                                                                                                      |
| `savePro`      | `qualification`, `body`, `member`, `insurer`, `insuredUntil`, `firstAidUntil`, `dbs` (days), `ico`, `show` |

### Clients, messages and settings

| `action`      | `payload`                                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `saveNote`    | `id` (client), `note` (up to 4000)                                                                                                    |
| `read`        | `id` (notification), or `all: true`                                                                                                   |
| `saveRule`    | `k`, `on?`, `subject?`, `body?`. `k` is `meet`, `confirm`, `unpaid`, `day`, `hour`, `thanks`, `moved`, `cancelled` or `refunded`      |
| `saveMeetBy`  | `by` (`google` or `zoom`)                                                                                                             |
| `saveCards`   | `cards: { booking, payment, moved, cancelled, soon, review }`, each true or false                                                     |
| `saveInvoice` | `on`, `kind` (`sole` or `limited`), `legal`, `companyNo`, `registered`, `address`, `tax` (`none` or `VAT`), `taxNo`, `rate`, `prefix` |

### The coach's Falcoon plan

No money is taken by these yet. Never send or store a full card or bank number.

| `action`             | `payload`                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `savePlan`           | `cycle` (`month` or `year`)                                                                                              |
| `cancelPlan`         | none                                                                                                                     |
| `savePayMethod`      | `kind: "card"`, `brand`, `last4`, `expires` (`08/29`), or `kind: "debit"`, `name`, `last4`, or `kind: "paypal"`, `email` |
| `removePayMethod`    | none                                                                                                                     |
| `saveBillingDetails` | `name`, `email`, `address?`, `vatNo?`                                                                                    |

## 4. Public page and booking

Anyone can call these, so check everything again on the server. The price always comes from the server, never from the browser.

| Endpoint                 | Parameters                                                                 | Answer                                                     |
| ------------------------ | -------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `GET /:slug/api/page?t=` | `t?`: the visitor's token                                                  | What the page shows, below                                 |
| `POST /:slug/api/stat`   | none                                                                       | `{ mine }`, true for the coach or founder. Counts a visit  |
| `POST /:slug/api/hold`   | `serviceId`, `day`, `time`, `token`                                        | `{ until }` in milliseconds. Keeps the time for 10 minutes |
| `POST /:slug/api/book`   | The booking, below                                                         | The confirmation, below                                    |
| `POST /:slug/api/review` | `key` (from the review link), `name`, `stars` (1 to 5), `words?`, `video?` | `{}`                                                       |

`token` is a random string the browser makes, 12 to 40 characters. It lets a visitor see the time they are holding as still free.

**Booking**, the same for `/book`, `/checkout` and `/pporder`:

```http
POST /:slug/api/book
{
  "serviceId": "s1",
  "day": "2027-01-05",
  "time": "10:00",
  "token": "k3J9x0Qm2LsT7vBn",
  "client": { "name": "Sam Lee", "email": "sam@example.com", "phone": "07700 900123", "wa": true }
}
```

`phone` is only needed when `wa` is true, which means yes to WhatsApp reminders.

**Confirmation:**

```json
{
  "bookingId": "b12",
  "service": "First session",
  "start": "2027-01-05T10:00:00.000Z",
  "minutes": 60,
  "price": 50,
  "paid": false,
  "paymentLink": "",
  "meetingLink": "https://meet.google.com/abc-defg-hij"
}
```

**The page answer:**

| Field                                                 | What it is                                                                                                                                                             |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `closed`                                              | `true` when the page isn't open. Then only `now`, `name`, `page.brand` and an empty `services` come with it                                                            |
| `name`, `business`, `company`, `pro`                  | Who the coach is. `pro` is a list of lines to show                                                                                                                     |
| `services`                                            | Sessions on sale: `id`, `slug`, `old`, `name`, `minutes`, `price`, `was`, `summary`, `detail`, `includes`, `faqs`, `image`, `video`, `rating`, `format`, `pay`, `tags` |
| `slots`                                               | Free times by length, then day: `{ "60": { "2027-01-05": ["10:00", "10:15"] } }`                                                                                       |
| `takingBookings`, `left`, `today`, `now`              | `left` is how many places are free in the next 7 days                                                                                                                  |
| `rating`                                              | `{ average, count }` or `null`                                                                                                                                         |
| `offer`                                               | `{ percent, ends, until }` or `null`. Prices already include it                                                                                                        |
| `where`, `wa`, `whatsapp`                             | Where they meet, if WhatsApp reminders are on, and the chat number                                                                                                     |
| `stripe`, `stripeAccount`, `paypal`, `paypalMerchant` | Public payment keys, only when connected                                                                                                                               |
| `mine`, `notice`                                      | For the coach and founder only                                                                                                                                         |
| `page`                                                | Wording, colours and reviews, see [Page](#page)                                                                                                                        |

Never put client names, emails or notes in this answer.

## 5. Payments

| Endpoint                   | Who    | Parameters          | Answer                                       |
| -------------------------- | ------ | ------------------- | -------------------------------------------- |
| `POST /:slug/api/checkout` | Anyone | The booking above   | `{ clientSecret, until, amount }` for Stripe |
| `POST /:slug/api/paid`     | Anyone | `id` (`pi_…`)       | The confirmation                             |
| `POST /:slug/api/pporder`  | Anyone | The booking above   | `{ id, until, amount }` for PayPal           |
| `POST /:slug/api/pppaid`   | Anyone | `id` (PayPal order) | The confirmation                             |

1. `/checkout` checks the booking, keeps the time and opens the payment.
2. The client pays in the browser.
3. `/paid` asks Stripe if the money arrived, then books. The webhook does the same if the browser closes early.
4. The same payment must never book twice. If the time has gone, refund in full.

Free sessions, and sessions with `pay: "offline"`, use `/book`.

### Connections

| Endpoint                     | Who   | Parameters             | Answer                                                 |
| ---------------------------- | ----- | ---------------------- | ------------------------------------------------------ |
| `POST /:slug/api/connect`    | Coach | `name`, `fields`       | `{ state }`                                            |
| `POST /:slug/api/disconnect` | Coach | `name`                 | `{ state }`                                            |
| `GET /:slug/connect/:name`   | Coach | none                   | Redirects to Stripe, PayPal, Google or Zoom to sign in |
| `GET /connect/:name/back`    | Coach | What that company adds | Redirects back to setup or connections                 |

| `name`     | `fields`                                     |
| ---------- | -------------------------------------------- |
| `mail`     | `falcoon: true`, or `user`, `pass`, `host?`  |
| `whatsapp` | `falcoon: true`, or `phone`, `waba`, `token` |
| `make`     | `url` (Make.com or Zapier)                   |
| `stripe`   | `pk`, `sk`                                   |
| `paypal`   | `id`, `secret`, `live`                       |
| `zoom`     | `account`, `id`, `secret`                    |

Google only connects by signing in. Keep these keys encrypted and never send them back to the browser. `/:slug/api/practice` is only for the demo, so skip it.

### Webhooks

| Endpoint                   | Check                                 | Body                                                  |
| -------------------------- | ------------------------------------- | ----------------------------------------------------- |
| `POST /api/stripe/coaches` | `Stripe-Signature` header             | Stripe's event, for every connected coach             |
| `POST /:slug/api/stripe`   | `Stripe-Signature` header             | Stripe's event, for a coach who pasted their own keys |
| `POST /:slug/api/events`   | `x-key` header, equal to `EVENTS_KEY` | `type`, and the fields below                          |

| `type`    | Fields                                                            |
| --------- | ----------------------------------------------------------------- |
| `booking` | `client: { name, email?, phone? }`, `serviceId`, `start`, `paid?` |
| `payment` | `bookingId`                                                       |
| `move`    | `bookingId`, `start`                                              |
| `cancel`  | `bookingId`                                                       |

## 6. Founder

| Endpoint                 | Who     | Parameters          | Answer                                                   |
| ------------------------ | ------- | ------------------- | -------------------------------------------------------- |
| `GET /admin/api/state`   | Founder | none                | `{ coaches, clients, sales, fees, log }`, with an `ETag` |
| `POST /admin/api/action` | Founder | `action`, `payload` | `{ state, result }`                                      |

| `action`  | `payload`                                                                          |
| --------- | ---------------------------------------------------------------------------------- |
| `approve` | `id` (coach)                                                                       |
| `decline` | `id`, `why?`                                                                       |
| `step`    | `id`, `k` (`meeting`, `page`, `payments` or `domain`), `on`                        |
| `golive`  | `id`. Refused until all four steps are on                                          |
| `off`     | `id`, `why?`                                                                       |
| `on`      | `id`                                                                               |
| `add`     | `name`, `email`, `fee`, `business?`, `phone?`, `type?`, `place?`. Result: `{ id }` |
| `edit`    | `id`, and the same fields as `add`                                                 |
| `note`    | `id`, `note`                                                                       |
| `feePaid` | `id` (fee)                                                                         |

Coaches' private client notes must never be in the founder's answer.

## Records

`GET /:slug/api/state` answers with `account`, `services`, `hours`, `clients`, `bookings`, `notifications`, `page`, `auto` and `status`.

| Record            | Fields                                                                                                                                                                                                                                                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `account`         | `name`, `business`, `email`, `phone`, `timezone`, `currency`, `takingBookings`, `meetingLink`, `paymentLink`, `cards`, `billing?`, `pro?`                                                                                                                                                                                                            |
| `services[]`      | `id`, `name`, `minutes` (5 to 480), `price` (0 to 10000), `on`, `summary`, `detail`, `includes[]`, `image`, `video`, `payLink`, `faqs[]: { q, a }`, `format` (`one`, `group`), `pay` (`online`, `offline`), `platform` (`""`, `google`, `zoom`, `other`), `joinLink`, `old[]` (earlier addresses)                                                    |
| `hours`           | `week`, `gap`, `noticeHours`, `aheadDays`, `timeOff[]: { id, from, to, label }`, `blocks[]: { id, start, end }`, `holds[]: { token, start, end, until }`                                                                                                                                                                                             |
| `clients[]`       | `id`, `name`, `email`, `phone`, `note`, `since`                                                                                                                                                                                                                                                                                                      |
| `bookings[]`      | `id`, `clientId`, `serviceId`, `service`, `start`, `minutes`, `price`, `status` (`booked`, `cancelled`, `no-show`), `payment` (`unpaid`, `paid`, `refunded`), `paidAt`, `link`, `group`, `createdAt`, and when they apply `movedAt`, `cancelledAt`, `refundedAt`, `stripeId`, `captureId`, `web`, `wa`, `invoice`, `credit`, `reviewKey`, `reviewed` |
| `notifications[]` | `id`, `type` (`booking`, `payment`, `moved`, `cancelled`, `soon`, `review`), `bookingId`, `clientId`, `at`, `read`                                                                                                                                                                                                                                   |
| `auto`            | `rules`, `links`, `meetBy`, `since`, `log[]`, `stats`, `invoice`                                                                                                                                                                                                                                                                                     |

A booking keeps its own copy of the session's name, length and price, so later changes to the session don't alter it.

### Page

`type`, `published`, `photo`, `photoPosition` (`50%`), `logo`, `brand` (`#7a5a22`), `role`, `experience`, `place`, `languages`, `line`, `thanks`, `about`, `whatsapp`, `layout` (`grid` or `list`), `offer: { on, percent, ends, code }`, `pains[]`, `gains[]`, `steps[]: { q, a }`, `faqs[]: { q, a }`, `email`, `address`, `instagram`, `facebook`, `youtube`, `privacy`, `terms`, `sections[]`, `hidden[]`, `reviews[]: { id, name, stars, words, video, serviceId, hidden }`.

`sections` is the order of `sessions`, `pains`, `gains`, `about`, `reviews`, `steps` and `faqs`. A review with `fromClient` can be hidden, but not rewritten.

### Kinds of work

| `type`          | `role`                                                                |
| --------------- | --------------------------------------------------------------------- |
| `training`      | Personal trainer, Strength coach, Group class instructor              |
| `yoga`          | Yoga teacher, Pilates teacher, Meditation coach, Breathwork coach     |
| `nutrition`     | Nutrition coach, Registered nutritionist, Weight management coach     |
| `wellbeing`     | Health coach, Lifestyle coach, Sleep coach, Stress coach              |
| `life`          | Life coach, Career coach, Mindset coach                               |
| `counselling`   | Counsellor, Psychotherapist, CBT therapist, Practitioner psychologist |
| `physio`        | Physiotherapist, Occupational therapist                               |
| `speech`        | Speech and language therapist, Art therapist, Music therapist         |
| `complementary` | Hypnotherapist                                                        |

## Database notes

- Stop double bookings in the database, not only in code. In Postgres, use an exclusion constraint on coach and time range, for bookings with the status `booked`.
- Make the payment id (`stripeId`) unique, so a payment can't book twice.
- Lock the coach's invoice counter while taking a number, so numbers never repeat.
- Store passwords, session tickets and reset tokens as hashes only.
- Two jobs run in the background: send due messages every 30 seconds, and save visit counts every 20 seconds.

## Using a separate server

1. Set `NEXT_PUBLIC_API_URL=https://api.example.com` in `.env` and build again.
2. Allow the site's exact address with credentials, allow the headers `Content-Type` and `If-None-Match`, and expose `ETag` and `Date`.
3. Pages load their first records inside Next.js. Point those at your server too. The files are listed under "Your own backend" in the README.
4. Both servers must accept the same login.
