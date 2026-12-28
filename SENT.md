# Session text notices through Sent (optional, off by default)

Texts an opted-in member when a session is requested, confirmed or cancelled, or when an admin sends an
update or reminder. Only the phone number and a template id leave the app.

Create one fixed-wording template in Sent, for example:
`Stillpoint: there is an update about your session. Sign in to view. Reply STOP to opt out.`

Set `SENT_ENABLED=1`, `SENT_API_KEY` (secret), `SENT_TEMPLATE_ID` and `SENT_ALLOWED_NUMBERS`
(comma-separated E.164). Delivery is simulated unless `SENT_LIVE=1`. Simulation still sends listed
numbers to Sent, so use your own test number.

**Apply the database migration (`drizzle/0003_*.sql`) before deploying this code.**

Before opening beyond test numbers: verify number ownership (not built), update the privacy notice and
confirm STOP handling in Sent. Not included: automatic scheduled reminders, delivery receipts, retry.
Not tested against Sent's live service.
