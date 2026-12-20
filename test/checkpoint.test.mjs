import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadCheckpoint, markStep, hasStep } from "../src/checkpoint.mjs";

test("checkpoint resume skips finished steps", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ns-crew-"));
  const path = join(dir, "checkpoint.json");
  const state = await loadCheckpoint(path);
  assert.equal(hasStep(state, "cycle-1:inspect"), false);
  await markStep(path, state, "cycle-1:inspect", { ok: true });
  const reloaded = await loadCheckpoint(path);
  assert.equal(hasStep(reloaded, "cycle-1:inspect"), true);
  assert.deepEqual(reloaded.steps["cycle-1:inspect"].output, { ok: true });
  assert.equal(hasStep(reloaded, "cycle-1:fix"), false);
});
