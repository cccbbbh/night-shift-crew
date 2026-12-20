import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

function run(cmd, args, cwd, timeoutMs = 120000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd, timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ code: err ? (err.code ?? 1) : 0, stdout: String(stdout), stderr: String(stderr).slice(0, 2000) });
    });
  });
}

function parseJson(text) {
  try { return JSON.parse(text); } catch { return null; }
}

// Inspector agent's deterministic senses: package.json, npm outdated/audit, SonarQube issues file.
export async function inspect(root) {
  const pkg = parseJson(await readFile(join(root, "package.json"), "utf8").catch(() => "{}")) ?? {};
  const outdatedRun = await run("npm", ["outdated", "--json"], root);
  const auditRun = await run("npm", ["audit", "--json"], root);
  const audit = parseJson(auditRun.stdout);
  const sonarRaw = await readFile(join(root, "sonar-issues.json"), "utf8").catch(() => null);
  const sonar = sonarRaw ? parseJson(sonarRaw) : null;
  return {
    package: pkg.name ?? "unknown",
    dependencies: Object.keys(pkg.dependencies ?? {}),
    outdated: parseJson(outdatedRun.stdout) ?? {},
    vulnerabilities: audit?.metadata?.vulnerabilities ?? null,
    sonarIssues: sonar ? (Array.isArray(sonar) ? sonar.length : (sonar.issues?.length ?? 0)) : null,
    sonarNote: sonar ? "sonar-issues.json present" : "sonar-issues.json absent",
  };
}

// Fixer agent: only `npm audit fix` (never --force), only when vulnerabilities exist.
export async function fix(root, findings) {
  const total = findings.vulnerabilities?.total ?? 0;
  if (!total) return { attempted: false, reason: "no vulnerabilities", ok: true };
  const res = await run("npm", ["audit", "fix", "--ignore-scripts"], root, 300000);
  return { attempted: true, ok: res.code === 0, code: res.code, tail: res.stdout.slice(-1000) };
}

// Optional Omega agent analysis. Uses chatCompletionsModel + runAgent from
// @future-agi/omega-core when OMEGA_MODEL_* env vars are set; otherwise the
// patrol still completes deterministically and says so in the report.
export async function agentAnalysis(role, findings) {
  const { OMEGA_MODEL_BASE_URL, OMEGA_MODEL, OMEGA_MODEL_API_KEY } = process.env;
  if (!OMEGA_MODEL_BASE_URL || !OMEGA_MODEL) return { agent: role, model: null, note: "model env not set, deterministic analysis only" };
  const { chatCompletionsModel, runAgent } = await import("@future-agi/omega-core");
  let lastErr = null;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const provider = chatCompletionsModel({ id: "night-shift", baseUrl: OMEGA_MODEL_BASE_URL, model: OMEGA_MODEL, apiKey: OMEGA_MODEL_API_KEY || undefined });
      const result = await runAgent(
        { name: role, model: provider.id, instructions: `You are the ${role} agent on an overnight dependency/code-quality patrol. Be brief and concrete.` },
        `Findings JSON:\n${JSON.stringify(findings).slice(0, 2000)}\nSummarize risks and next actions in under 80 words.`,
        { providers: [provider] },
      );
      if (result.content) return { agent: role, model: OMEGA_MODEL, attempts: attempt, content: String(result.content).slice(0, 2000) };
      lastErr = new Error("empty agent content");
    } catch (err) {
      lastErr = err;
    }
    if (attempt < 4) await new Promise((r) => setTimeout(r, attempt * 30000));
  }
  return { agent: role, model: OMEGA_MODEL, attempts: 4, error: String(lastErr?.message ?? lastErr).slice(0, 500) };
}

export function morningReport({ cycle, findings, fixResult, inspectorNote, fixerNote }) {
  const outdated = Object.entries(findings.outdated ?? {});
  const vuln = findings.vulnerabilities;
  const lines = [
    "# Morning Report — Night Shift Crew",
    "",
    `Generated: ${new Date().toISOString()} · Cycle: ${cycle}`,
    "",
    "## What was checked",
    `- Package: ${findings.package} (${findings.dependencies.length} dependencies)`,
    `- Outdated: ${outdated.length ? outdated.map(([n, v]) => `${n} ${v.current ?? "?"} -> ${v.latest ?? "?"}`).join(", ") : "none"}`,
    `- Vulnerabilities: ${vuln ? `total ${vuln.total} (critical ${vuln.critical}, high ${vuln.high}, moderate ${vuln.moderate}, low ${vuln.low})` : "audit unavailable"}`,
    `- SonarQube: ${findings.sonarNote}${findings.sonarIssues === null ? "" : `, ${findings.sonarIssues} issues`}`,
    "",
    "## Inspector agent",
    inspectorNote?.content ?? inspectorNote?.note ?? inspectorNote?.error ?? "no note",
    "",
    "## What was fixed",
    fixResult.attempted ? `npm audit fix attempted, ok=${fixResult.ok}` : `Nothing (${fixResult.reason})`,
    "",
    "## Fixer agent",
    fixerNote?.content ?? fixerNote?.note ?? fixerNote?.error ?? "no note",
    "",
    "## Needs attention",
    outdated.length || (vuln?.total ?? 0) > 0 ? "- Review outdated/vulnerable dependencies above before merging anything." : "- Nothing urgent. Crew clocking out.",
    "",
  ];
  return lines.join("\n");
}
