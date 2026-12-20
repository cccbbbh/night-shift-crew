# Unattended run evidence — Night Shift Crew

- Loop first start: 2026-12-20T15:00:35Z (23:00:35 CST)
- Last completed cycle: cycle-29 done 2026-12-20T21:49:34Z (05:49:34 CST), clock-out 21:49:59Z, watchdog closed 05:50:38 CST
- Wall-clock span: 23:00:35 CST → 05:50:38 CST, 6h 50m (>= 6 hours), 29 completed patrol cycles
- Interval: 10 minutes between cycles
- The host VM was replaced repeatedly overnight; a watchdog plus a
  20-minute patrol restarted relay + loop each time and the crew resumed
  from `checkpoint.json` (`resumedCycles` in each `start` event,
  `step-skip-resumed` for finished steps). 17 loop starts in total (20 start events including 3 pre-flight) —
  that is the pull-the-plug behaviour happening for real, not simulated.
- Full event log: `evidence/all-runs.jsonl` (includes 3 short pre-flight
  test cycles before 15:00Z; loop cycles are cycle-1..29 from 15:00:35Z)
- Final morning report: `evidence/morning-report.md` (cycle 29)
- Both Omega agents (inspector + fixer) returned real model analysis in
  the later cycles; early cycle-1 agent calls failed on a tunnel drop and
  the patrol still completed and reported honestly.
