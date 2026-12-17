# NearNest

[Open the interactive demo](https://g1oul.github.io/NearNest/)

GitHub Pages runs a browser-only sample marketplace. Use fictional information. Choose Switch account to see both sides of a booking. Changes stay in this browser and are not shared with other visitors. There is no SMS or payment processing in this demo. Clear site data to reset it.

The Pages workflow builds with npm run build:pages and tests the /NearNest/ path using Chrome. The default npm run build still targets the Node server. Both builds use marketplace.mjs for business rules.

Your Neighbourhood. Your People. Your Opportunities.

## Run locally

Use Node 24. From this folder run npm ci, npm run build and npm start. Visit http://127.0.0.1:4319. Run npm test for isolated API tests. Rebuild after frontend edits. The portfolio in the parent folder is independent.

## Try a request

1. As Aarav, open Car wash needed and apply. Use fictional information.
2. Under Profile choose Rohan Desai and apply again with another price.
3. Switch to Priya Mehta under Profile. Under My requests open the car wash, compare offers and select a helper. The other applicant gets a notification. Check Messages in each account using separate browser profiles or the account switcher.
4. Start and confirm the work as Priya. Both sides can review the other person. Alternatively cancel as the selected helper and reopen as Priya.
5. Try the drill rental as Aarav and approve as Rohan. Confirm return before relisting. The Pilot Admin account manages reports, verification, suspensions, listings and fee settings.

## Architecture

React and Tailwind, Express and SQLite. Requests and item listings share listing. Applications and bookings share offer. BEGIN IMMEDIATE serializes final-slot decisions and commits status changes, chat creation and notifications together. One write host is sufficient for testing. Messages and activity refresh every 3.5 seconds while visible. The server strips uploaded photo metadata by re-encoding images. Public text filters are heuristic. No address field is collected.

## Pilot boundaries

The local sandbox.db contains synthetic examples, public test account switching and on-screen test codes. Keep it on loopback. Never serve this folder or the parent portfolio directory publicly with local databases inside. Only dist should be exposed as static files.

MODE=live selects a separate pilot.db, disables sample logins and requires HTTPS cookies. For staging behind a TLS proxy, set ADMIN_PHONE to a ten-digit number before first registration. SMS_URL must point to a trusted HTTPS adapter accepting a JSON POST with to and otp and bearer SMS_KEY. This adapter is untested with an external provider. Codes live in process memory.

Before inviting residents, validate society names and replace illustrative distances with approved coordinates. Establish manual society checks, moderation and incident response, SMS abuse limits, retention and deletion workflows, backups and privacy and safety review. Restriction keywords alone cannot vet activities or content in photos. Settle directly in testing. Payment records estimate fees on completed agreements only. No gateway, held deposits, payouts or refund processing. Rentals reserve one item at a time with timing agreed in chat.

Start with one Andheri society. Track distinct registered residents, helpers active in the last 30 days and confirmed tasks against goals of 100, 20 and 30. Exclude sample accounts. Check time to first offer, cancellations and unresolved reports weekly before adding another society. Android, push notifications, local services, partnerships and online settlement remain future work.

## Wallet and live work

The wallet in the header and Profile sums completed task and rental agreements for the current payee. Gross less recorded fees gives estimated net earnings. Selected work appears separately at its agreed price until completion.

Choose Earn Money, then Use my location. Allow location access on localhost or HTTPS. Search uses a 0.005-degree grid, approximate distances and a radius from 1 to 25 km. The browser checks location once a minute while visible. Search points stay in server memory for up to 15 minutes after the last update. Stop live location to return to the saved society. Choose Other areas when registering outside the pilot.

Posts created in live mode retain the rounded grid point and public area label. No coordinates are sent to other residents. Use a broad neighbourhood label. The pilot society coordinates are illustrative. Scheduled times use the posting device's local time and display in the viewer's time zone. Upcoming work shows scheduled tasks first, followed by tasks without a fixed start time. Jobs with elapsed scheduled times disappear from discovery.
