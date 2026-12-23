# Cikka: Operations runbook (production)

Service: Cloud Run `cikka-backend`, project `cikka-application`, region `asia-south1`. API: https://api.cikka.club

## 1. One-time setup (about 10 minutes)

Run in Cloud Shell (or any machine with `gcloud` logged in):

```bash
cd cikka-backend
ALERT_EMAIL=you@example.com SQL_INSTANCE=<your-cloud-sql-instance> bash infra/gcp/setup-monitoring.sh
```

Find the instance name with `gcloud sql instances list`. The script is safe to re-run (it skips anything that exists). It creates:

| Alert | Fires when the logs contain | What it means / what to do |
|---|---|---|
| `[ALERT]` line | any `[ALERT]` (Hubble pending order, refund retry failing, payment reconcile, payout issues) | A human is needed. Open the log line, it names the order / payment. |
| Backend refused to start | `Refusing to start` | A new revision is missing an env var. The log lists the names. Cloud Run keeps the old revision live. |
| Setu webhook problem | `BillPay webhook` + `not configured` / `Processing failed` | Bill payment status will not update. Check `SETU_BILLPAY_WEBHOOK_API_KEY` and the URL in Setu. |
| Razorpay webhook / reconcile | `RECONCILE_ALERT`, webhook signature errors | Payment captured without an order, or a wrong webhook secret. |
| Cron lock errors | `[cron-lock]` | Scheduled jobs are being skipped (database lock check failing). |
| OTP SMS failures | `MSG91 Warning`, `MSG91 OTP delivery failed`, `[alt-phone] SMS send failed` | Users may not get OTPs. Check MSG91 credit, template ids, DLT. |
| 5xx spike | more than 10 5xx responses in 5 minutes | API is erroring. Check logs and the database. |

Each alert emails at most once an hour and auto-closes after 24 hours. It also sets Cloud Run `min-instances=1` and CPU always allocated (`--no-cpu-throttling`): the scheduled jobs (bill auto-fetch, refunds, reconcile, payouts) are in-process timers and only run while CPU is allocated and, when `SQL_INSTANCE` is given, daily Cloud SQL backups (14 kept) plus point-in-time recovery.

## 2. Verify the alerts work

1. Cloud Console -> Monitoring -> Alerting: the 7 policies are listed with your email as channel.
2. Cloud Console -> Logging -> Logs-based Metrics: `cikka_alert_any`, `cikka_boot_refused`, `cikka_setu_webhook_problem`, `cikka_razorpay_webhook_problem`, `cikka_cron_lock_error`, `cikka_sms_failure`.
3. Test it: in Logs Explorer run a query on the service, or trigger a harmless `[ALERT]` (for example the first time a cancel refund retry logs one). You should get an email within about 5-10 minutes.

## 3. Uptime check (console, 2 minutes)

Monitoring -> Uptime checks -> Create:
- Protocol HTTPS, host `api.cikka.club`, path `/health` (readiness: also checks the database; `/health/live` is the liveness one).
- Check every 1 minute, from 3+ regions, response must be 200.
- Create alert: notify the same email channel, fires after the check fails twice.

## 4. Multi-instance safety (already in the code)

- Scheduled jobs: `src/cron/leaderLock.ts` takes a database lock (`cron_locks`) so only one instance runs each tick. More than one Cloud Run instance is safe for crons.
- Rate limits: in memory per instance, so the real ceiling is up to (instances x limit). Acceptable for abuse throttling; OTP resend is also limited in the database.
- Deploys: `deploy-gcp.yml` runs type-check and tests first; a failed boot check never replaces the live revision.

## 5. Daily / weekly checks (first 2 weeks after launch)

Cloud Run -> Logs, search these once a day:
- `[Auto Bill Fetch]` (daily 10:00 IST): `due=` and `fetched=` numbers.
- `[HubbleReconcile]`: orders completed or refunded; any `[ALERT]` needs action.
- `[Payment Reconcile Cron]` and `RECONCILE_ALERT`.
- `[BBPS Ratio]` (daily 03:00 IST): fetch-to-payment ratio must stay under 5.
- Weekly: Cloud SQL backups list (Cloud SQL -> Backups) and one test restore into a scratch instance.

## 6. Incident quick reference

| Symptom | First look |
|---|---|
| App cannot log in | OTP SMS failures alert, MSG91 balance, DLT template ids |
| Money deducted, status failed | Setu webhook alert; logs `BillPay webhook`; Setu dashboard transaction |
| Mall payment paid, no order | `RECONCILE_ALERT`; Razorpay dashboard payment; reconcile cron refunds orphans |
| Voucher not in My Coupons | `[HubbleReconcile]` for the order reference; pending orders resolve every 10 minutes |
| New deploy not live | `Refusing to start` alert: read the missing variable names in that revision's logs |
| Sudden 5xx | Cloud SQL status, then recent revision; roll back by routing traffic to the previous revision in Cloud Run |

Rollback: Cloud Run -> `cikka-backend` -> Revisions -> pick the last good revision -> Manage traffic -> 100%.
