# Night Shift Crew

An Omega agent team that takes the night shift on a small repo: it patrols
dependencies and code quality overnight, applies only safe fixes, survives
being killed mid-job, and leaves a morning report.

Built for the WeMakeDevs **Night Shift** hackathon (Sonar × Future AGI):
built with **Tirion**, agents run on **Omega**
(`@future-agi/omega-core`, `@future-agi/omega-sdk`, `@future-agi/omega-memory`).
Other tools used: Node.js built-ins only; Muse (cc) assisted with
scaffolding and debugging, listed here per hackathon rules.

## The crew

1. **Inspector agent** — reads `package.json`, runs `npm outdated` /
   `npm audit --json` (failures tolerated), reads `sonar-issues.json` if
   present, and asks its Omega model to summarize risks.
2. **Fixer/reporter agent** — applies only safe fixes (`npm audit fix`,
   never `--force`, only when vulnerabilities exist), asks its model for
   next actions, and writes `reports/morning-report.md`.

Deterministic code does the touching; the Omega agents do the judging.
If no model env is set, the patrol still completes and the report says so.

## Run

```bash
npm install
cp .env.example .env   # fill in your model endpoint; never commit .env
set -a; . ./.env; set +a
node src/main.mjs                                   # one patrol cycle
node src/main.mjs --loop --hours 6 --interval-min 30  # unattended night shift
npm test
```

Env vars: `OMEGA_MODEL_BASE_URL` (OpenAI-compatible root, e.g. ending in
`/v2` or `/v1`), `OMEGA_MODEL`, `OMEGA_MODEL_API_KEY`.

## Pull-the-plug test

Every step is checkpointed to `checkpoint.json` (atomic write) before the
next starts, and every event is logged as JSONL to `runs/run-*.jsonl`
(plus `runs/latest.log`). Kill the process mid-cycle and restart it:
finished steps are skipped (`step-skip-resumed` in the log) and the crew
carries on from the last saved step instead of starting over.

## SonarQube

`sonar-project.properties` is included; connect the repo in SonarQube Cloud
(free for public projects) and the quality gate runs on `main`.

## Night Shift run (2026-12-20/21)

Ran unattended 23:00:35 CST → 05:08:30 CST (6h 07m 55s), 26 patrol
cycles at 10-minute intervals, surviving repeated host VM replacements
via checkpoint resume. Evidence: `evidence/run-summary.md`,
`evidence/all-runs.jsonl`, `evidence/morning-report.md`.
SonarQube Cloud: https://sonarcloud.io/project/overview?id=cccbbbh_night-shift-crew
