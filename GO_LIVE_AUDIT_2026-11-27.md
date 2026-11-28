# Go-Live Audit — semptify.org/bill — 2026-11-27

End-to-end live test + local selfcheck + infra inspection, ahead of the
legislature push. Local `python selfcheck.py` = FULL PASS (100+ assertions).
The application logic is sound. **The production serving layer is not.**

## CRITICAL — blockers for go-live

### C1. The interactive platform is effectively DOWN for real users
Evidence chain (all verified live 2026-11-27 ~23:20-23:45 UTC):
- `semptify-jsam.onrender.com` — even `/` and `/health` time out at 60-90s.
- `/bill/margin` → 503 "Render - Application loading".
- `/bill/mark` → 429 `x-render-routing: hibernate-rate-limited`.
- `/bill/sign`, `/bill/changes` → 429 Cloudflare `Cf-Mitigated: challenge`
  interstitial ("Just a moment…") that did NOT clear after 18s+ in a real
  browser engine.
- After wake triggered, service boot logs show uvicorn starting at 23:34 —
  requests still timing out at 23:44+. Boot on free-tier CPU takes many
  minutes (Neon DB is also asleep and stalls startup further).
- Only snapshot-served reads work: /bill/, /bill/bill, /bill/calculator,
  /bill/help, /bill/legal, /bill/teach, /bill/what-the-bill-changes — fast 200s.

**A legislator or constituent clicking "sign" or "leave a mark" today hits
a challenge page, a 503, or a multi-minute hang.** Root causes C2-C4:

### C2. Keepalive is broken by design — GH Actions cron doesn't run on schedule
`.github/workflows/keepalive.yml` schedules `*/10 * * * *` but actual runs:
19:43, 10:53, 02:11 UTC — roughly every 8 hours, not every 10 minutes.
(GitHub throttles/cancels scheduled workflows on free repos — documented
behavior.) Render hibernates after 15 min idle, so the origin is asleep
~95%+ of the time. The keepalive also only pings semptify-jsam root —
it cannot keep pace regardless.
Fix options:
  a. External cron pinger (UptimeRobot free tier, cron-job.org) hitting a
     LIGHT endpoint every 5 min — but see C5: a heavy hang means the ping
     itself may not count or succeed.
  b. Render paid tier ($7/mo) — no hibernation at all. The clean answer
     for a legislature-facing launch.
  c. Reduce boot cost so wake = seconds not minutes (see C4).

### C3. Cloudflare managed challenge sits in front of live interactive paths
`/bill/sign` and `/bill/changes` returned `Cf-Mitigated: challenge` — a
JS interstitial. Automated browsers fail it; some percentage of real users
(VPNs, privacy browsers, corporate networks, older devices) will too.
For a public-input platform this is a silent participation filter.
Fix: Cloudflare dashboard → Security/WAF — set security level / disable
managed challenge for the semptify.org zone or add a WAF exception rule
for /bill/* paths. Verify manually in a real browser after change.

### C4. Cold boot takes minutes, not seconds
Even after wake, the service was unresponsive 10+ minutes. Contributors:
full Semptify app (148 modules) + embedded bill platform in one container,
7-stage startup with retries, Neon compute asleep (suspends after ~5 min
idle — first DB connect stalls). With `healthCheckPath` empty, Render
can't even detect a hung instance.
Fix options: trim startup for the render_mvp profile, set healthCheckPath,
pre-warm Neon, or paid tier + always-on.

## HIGH — routing/serving bugs

### H1. Proxy worker STATIC map mismatch — all /bill/bill/* content pages bypass the snapshot
`edge/proxy.js` STATIC set lists `/bill/research`, `/bill/history`,
`/bill/providers`, `/bill/brief`, `/bill/classroom`, `/bill/press`,
`/bill/myths` — but the site links (and live mount) use DOUBLE-bill URLs:
`/bill/bill/research` etc. Those never match STATIC → always proxy live
→ time out whenever the origin sleeps. Verified: every /bill/bill/* page
timed out while single-bill snapshot pages were fast.
Additionally `snapFile()` would compute `bill/bill/research.html` for the
corrected path, but the snapshot file is `bill/research.html` — the mapping
needs adjusting too.
Fix: STATIC entries → `/bill/bill/research`… + snapFile strips the mount
prefix before mapping (`path.slice(10)`-style for content pages). Verify
each against site/bill/*.html, redeploy worker.

### H2. Rate limiter keys on proxy IP — one user can lock out everyone
`server.py:_rate_ok` uses `self.client_address[0]`. Behind the Cloudflare
proxy every request arrives from CF edge IPs — all visitors share a handful
of "client" IPs. POST cap is 12/5min per IP: a few active users (or one
crawler) exhaust the budget for EVERYONE on that edge node.
Fix: read `CF-Connecting-IP` (or X-Forwarded-For first hop) when the
request comes through the worker; fall back to client_address locally.

### H3. Mode cookie opts users out of the fast path permanently
STATIC serving requires `bp_mode=auto`. Any visitor who ever clicks
Desktop/Mobile/TV mode gets live-rendered for EVERY page forever after —
multiplying origin load exactly among the most engaged users.
Consider: snapshot the desk/mobile variants too, or serve snapshots for
reads regardless of mode with a client-side mode adaptation.

## MEDIUM — deploy/state gaps

### M1. Nov-25 deploy failed — `update_failed`
Commit 0f94de29 (website-split P2 merge) never reached production. Live
deploy is still Nov-19 (e69a2086). Investigate the failure in the Render
dashboard; production is 8+ days behind main.

### M2. bill-platform-5873 suspended; embed is the only live path
By design — but it means the bill platform's availability == Semptify's
availability. Any Semptify startup regression takes the bill down too.
Litestream replication status should be re-verified inside the embed
(DB persistence across restarts — the 2026-11-17 verification predates
the embed).

### M3. Unpushed-commit trap still open
Prod reads GitHub main; local commits don't exist publicly. Several
repo notes flag accumulated unpushed work. Pre-launch: audit
`git status`/`git log origin/main..main` in bill-platform, master-repo,
and app-crm.

## LOW — content/polish (from repo's own BUILD_STATE + scan)

- L1. Voice review queue: 4 posts awaiting moderation at /admin/public-voice
  incl. a `probe-do-not-post` test row (decline it). Public board shows
  "Nothing posted yet" — decide whether to seed before launch.
- L2. Legacy home.html origin-down fallback — retirement decision pending
  (Brad's call).
- L3. Dead scene artifacts gen-flux-4.png + mask-buck.png at root — delete.
- L4. bill-scene-alt1.jpg + bill-scene-ai.jpg fail scene-authenticity
  (deer in water / campfire placement) — don't use in rotation until fixed.
- L5. bill.semptify.org scene-img 404s (dormant host issue).
- L6. bill@semptify.org send-as + DMARC p=none record — pending.
- L7. Gmail outreach drafts pending (server was down; drafts in
  app-crm/docs/OUTREACH_DRAFTS.md).
- L8. Content scan of 8 snapshot pages: no placeholder/TODO/lorem text —
  all clean, substantive (bill reader ~2,224 words, teach ~1,008,
  what-the-bill-changes ~1,007).

## What VERIFIED WORKING (snapshot path, today)

- /bill/ (200, 0.3s) /bill/bill reader (200, 0.4s, 33kb) /bill/calculator
  /bill/help /bill/legal /bill/teach /bill/what-the-bill-changes — all
  fast, no placeholder content.
- Local platform: full selfcheck PASS — every board, steward gate,
  moderation path, signature flow, calculator math, 3 screen modes,
  smart toolbars, honeypot, rate limiting, receipts/track, search.

## Recommended pre-launch order

1. Decide hosting: paid Render tier ($7/mo kills C1/C2/C4 in one move)
   vs. external pinger + boot-trim (cheaper, fragile).
2. Cloudflare: remove/scope the managed challenge off /bill/* (C3).
3. Fix proxy STATIC map + snapFile for /bill/bill/* (H1); redeploy worker.
4. Fix rate-limiter IP source (H2).
5. Clear the failed Nov-25 deploy; get main deployed green (M1).
6. Verify a real browser can: load /bill/sign, submit a test signature,
   get a receipt at /track — end to end, in production.
7. Sweep unpushed commits across all three repos (M3).
8. Moderate the voice queue; decide board seeding (L1).
