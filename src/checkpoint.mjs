import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

export async function loadCheckpoint(path) {
  try {
    const data = JSON.parse(await readFile(path, "utf8"));
    if (data && typeof data === "object" && data.steps) return data;
  } catch { /* missing or corrupt checkpoint starts fresh */ }
  return { steps: {}, cycles: 0, updatedAt: null };
}

export async function saveCheckpoint(path, state) {
  state.updatedAt = new Date().toISOString();
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  await writeFile(tmp, JSON.stringify(state, null, 2));
  await rename(tmp, path);
}

export function hasStep(state, id) {
  return Object.prototype.hasOwnProperty.call(state.steps, id);
}

export async function markStep(path, state, id, output) {
  state.steps[id] = { at: new Date().toISOString(), output };
  await saveCheckpoint(path, state);
  return output;
}
