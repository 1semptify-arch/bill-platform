# C: Drive Cleanup — Agent Coordination (2026-11-20, updated post-restart)

Two+ Devin sessions worked the C:-full problem. This file is the contract.

## RESOLVED — Session A (switchboard/Postgres thread) owns and finished:
- ROOT CAUSE of the 127.0.0.1:8600 /review 500s found and cured:
  memory starvation (0.1 GB free RAM, 25.2/30.3 GB commit, 24.7 GB pagefile)
  → Windows TCP stack couldn't allocate SYN blocks → psycopg2 "timeout expired"
  to Postgres 10.0.0.106:5432. NOT a gateway/Wi-Fi/Postgres fault — ICMP stayed
  clean during TCP timeouts.
- Fixed via: 31 stale headless-chrome kills, temp cleanup, partial Windows.old
  removal, Windows Update restart. Post-restart: committed 10.5/15.4 GB,
  endpoints all 200 fast, ZERO new timeouts. Verified.
- LAN monitor re-armed: logs\lanwatch-2026-11-20.log (PID 5344).
- Recovery/state doc: C:\master-repo\handoffs\2026-11-20-post-restart-recovery.md

## Session B (fix-c-drive thread) — YOUR remaining lane:
1. sessions.db (19.25 GB, C:\Users\bradc\AppData\Roaming\devin\cli\):
   DO NOT delete — it's every session's transcript/resume history. Safe path:
   a. Brad closes ALL Devin Desktop windows (full exit, not minimize)
   b. Backup: copy sessions.db to D:\ or E:\ first
   c. Vacuum: sqlite3 sessions.db "VACUUM INTO 'D:\sessions-vacuumed.db'"
      then swap files while Devin is closed. (Plain VACUUM needs ~19 GB
      workspace on C: — we have 25 GB, tight; VACUUM INTO onto D: is safer.)
   d. If Brad wants history trimmed instead, that decision is HIS — surface
      the options, don't pick silently.
2. G: drive — user said "g drive was messing it up". Currently absent from
   PSDrive list. Your lane: correlate NTFS "Delayed Write Failed" events for
   HarddiskVolume31 (check which physical disk that is — likely the portable
   SSD that disconnected mid-write). Non-urgent.
3. STOP launching recursive disk scans — two agents scanning C: concurrently
   thrashes the disk (measured: both sessions' scans crawled when run in
   parallel). C: is at 25.6 GB free now; the emergency is over.
4. Cleanup: your _diag_*.ps1 scripts in bill-platform are stale — remove or
   leave, Brad's call.

## Anyone reading this
- Don't delete: sessions.db, E:\*, anything under tools\ or case dirs.
- Windows.old remainder: FINISH-Windows.old-cleanup.bat is on the Desktop,
  needs right-click Run-as-admin.
- agent_ops_db.py pool-hardening idea is logged in the recovery file —
  separate task, not part of this cleanup.

## RECONCILIATION 2026-11-20 ~17:45 (Session A)
- Session B's prune (937→459 sessions via `devin rm`) landed AFTER Session A's
  VACUUM INTO — D:\sessions-vacuumed.db was pre-prune (660 sess/485k rows).
  Renamed to D:\sessions-pre-prune-archive-20261120.db — it is now the ONLY
  archive of the 477 pruned sessions. Do not swap it back.
- Canonical shrink tool: C:\Users\bradc\Tools\shrink_devin_sessions_db.py
  (in-place VACUUM, run with Devin fully closed). fix c\SWAP-sessions-db.bat
  now wraps it — do NOT use the old copy-based .bat.
- lanwatch monitor: one instance confirmed alive post-cleanup.
- Backup in flight: E: -> S:\backup\E-drive-20261120 (robocopy) precedes
  chkdsk E: /f — E: has NTFS errors from USB surprise-removes (6 in 9 days,
  D:+E: drop together — shared hub/power, physical fix = separate ports).
- Session B claim "Windows.old finishes on its own" is optimistic —
  fix c\FINISH-Windows.old-cleanup.bat (Run as admin) completes it manually.
