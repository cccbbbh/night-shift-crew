import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCheckpoint, saveCheckpoint, hasStep, markStep } from "./checkpoint.mjs";
import { createLogger } from "./log.mjs";
import { inspect, fix, agentAnalysis, morningReport } from "./patrol.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const checkpointPath = join(root, "checkpoint.json");

function parseArgs(argv) {
  const args = { loop: false, hours: 6, intervalMin: 30 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--loop") args.loop = true;
    else if (argv[i] === "--hours") args.hours = Number(argv[++i]);
    else if (argv[i] === "--interval-min") args.intervalMin = Number(argv[++i]);
  }
  return args;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function cycle(state, logger, cycleNo) {
  const step = async (name, fn) => {
    const id = `cycle-${cycleNo}:${name}`;
    if (hasStep(state, id)) {
      await logger.log("step-skip-resumed", { id });
      return state.steps[id].output;
    }
    await logger.log("step-start", { id });
    const output = await fn();
    await markStep(checkpointPath, state, id, output);
    await logger.log("step-done", { id });
    return output;
  };

  const findings = await step("inspect", () => inspect(root));
  const inspectorNote = await step("inspector-agent", () => agentAnalysis("inspector", findings));
  const fixResult = await step("fix", () => fix(root, findings));
  const fixerNote = await step("fixer-agent", () => agentAnalysis("fixer", { findings, fixResult }));
  await step("report", async () => {
    await mkdir(join(root, "reports"), { recursive: true });
    const md = morningReport({ cycle: cycleNo, findings, fixResult, inspectorNote, fixerNote });
    await writeFile(join(root, "reports", "morning-report.md"), md);
    return { report: "reports/morning-report.md", bytes: md.length };
  });
  state.cycles = Math.max(state.cycles, cycleNo);
  await saveCheckpoint(checkpointPath, state);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const logger = await createLogger(join(root, "runs"));
  const state = await loadCheckpoint(checkpointPath);
  await logger.log("start", { loop: args.loop, hours: args.hours, intervalMin: args.intervalMin, resumedCycles: state.cycles });
  const deadline = Date.now() + args.hours * 3600_000;
  let cycleNo = state.cycles + 1;
  // If a previous run died mid-cycle, its steps are in checkpoint and get skipped.
  if (Object.keys(state.steps).some((id) => id.startsWith(`cycle-${cycleNo}:`))) {
    await logger.log("resume-mid-cycle", { cycleNo });
  }
  for (;;) {
    await cycle(state, logger, cycleNo);
    await logger.log("cycle-done", { cycleNo });
    if (!args.loop || Date.now() >= deadline) break;
    const waitMs = Math.min(args.intervalMin * 60_000, Math.max(0, deadline - Date.now()));
    await logger.log("sleep", { waitMs });
    await sleep(waitMs);
    if (Date.now() >= deadline) break;
    cycleNo += 1;
  }
  await logger.log("clock-out", { cycles: state.cycles });
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
