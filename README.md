# Pitch

A shared page for a gift. Someone lists what they actually want. Everyone else selects a gift or chips in. Selected gifts stay marked so two people do not buy the same thing.

There are two clients on one API, in the same shape as a Next.js backend plus a Flutter app:

- **Website** — Next.js 15, TypeScript, the marketing page and the full occasion flow
- **App** — Flutter for Android, iOS, and the web, using Provider, GoRouter, and Dio
- **API** — Next.js route handlers, JWT access and refresh tokens
- **Database** — PostgreSQL with Prisma
- **Cache** — in-memory, and Upstash Redis when `REDIS_REST_URL` is set
- **Payments** — Razorpay when keys are set, otherwise a demo capture so the pot still moves

## Privacy

Chip-ins are never shown to other gifters.

- **Visible to the receiver** (the default): the receiver sees who paid and how much. The organizer and the other gifters only see the pot total.
- **Anonymous pot**: anyone with the link can pay any amount. The receiver and the organizer cannot see who paid or how much. That choice is written on the occasion and again inside the chip-in sheet, for both gifters and the organizer.

A selected gift shows as **Selected** to everyone. Only the receiver sees the name of the person who selected it. The person who selected it sees “You selected this.”

## Sample story

Password for every sample person: `pitchdemo`

| Person | Email | What to look at |
| --- | --- | --- |
| Ananya | ananya@pitch.app | Organizer of Raghav’s farewell. Sees the total, not the names. |
| Raghav | raghav@pitch.app | Receiver. Sees who chipped in. |
| Priya | priya@pitch.app | Selected the linen shirt. |
| Kabir | kabir@pitch.app | Organizer of the anonymous Thailand fund. |
| Aanya | aanya@pitch.app | Receiver of that fund. The breakdown stays hidden. |

- Named pot: `/o/raghav-farewell`
- Anonymous pot: `/o/aanya-thailand`

## Run the website

PostgreSQL has to be running. With Docker:

```bash
docker compose -f docker-compose.dev.yml up -d
cp .env.example .env
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

The site listens on port **3847**.

Without Docker, create a database named `pitch` and put its URL in `DATABASE_URL`.

## Run the app

```bash
cd mobile
flutter pub get
flutter run -d chrome --dart-define=API_BASE_URL=http://127.0.0.1:3847
```

Android emulator:

```bash
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3847
```

A phone on the same network should use your computer’s LAN address instead of `127.0.0.1`.

## Payments

Leave the Razorpay variables empty to use demo capture. The button still says Pay, and the ledger records the chip-in.

To take real UPI or card payments, set:

```bash
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

The website then opens Razorpay Checkout. The webhook is `POST /api/payments/razorpay/webhook`.

## What this does not copy from a travel app

Map tiles, media hosting, email delivery, and a background scheduler are not part of gifting, so they are not in this repo. The cache degrades to memory when Redis is absent, the same way a two-tier cache should when the remote store is down.
