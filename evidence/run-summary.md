# Unattended run evidence — Night Shift Crew

- Loop first start: 2026-12-20T15:00:35Z (23:00:35 CST)
- Last completed cycle: cycle-26 done 2026-12-20T21:08:30Z (05:08:30 CST)
- Wall-clock span: 6h 07m 55s (>= 6 hours), 26 completed patrol cycles
- Interval: 10 minutes between cycles
- The host VM was replaced repeatedly overnight; a watchdog plus a
  20-minute patrol restarted relay + loop each time and the crew resumed
  from `checkpoint.json` (`resumedCycles` in each `start` event,
  `step-skip-resumed` for finished steps). 16 loop starts in total —
  that is the pull-the-plug behaviour happening for real, not simulated.
- Full event log: `evidence/all-runs.jsonl` (includes 3 short pre-flight
  test cycles before 15:00Z; loop cycles are cycle-1..26 from 15:00:35Z)
- Final morning report: `evidence/morning-report.md` (cycle 26)
- Both Omega agents (inspector + fixer) returned real model analysis in
  the later cycles; early cycle-1 agent calls failed on a tunnel drop and
  the patrol still completed and reported honestly.
