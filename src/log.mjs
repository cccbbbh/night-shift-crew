import { appendFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export async function createLogger(runsDir) {
  await mkdir(runsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = join(runsDir, `run-${stamp}.jsonl`);
  const latest = join(runsDir, "latest.log");
  await writeFile(latest, "");
  return {
    file,
    async log(event, data = {}) {
      const line = JSON.stringify({ ts: new Date().toISOString(), event, ...data });
      await appendFile(file, line + "\n");
      await appendFile(latest, line + "\n");
      console.log(line);
    },
  };
}
