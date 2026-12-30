import test from "node:test";
import assert from "node:assert/strict";
import { Quality, levels, frameMs } from "../src/scripts/quality.ts";

function sample(q, frames, delta = frameMs, busy = false) {
  const changes = [];
  for (let i = 0; i < frames; i++) {
    if (q.record(delta, i % 5 === 0 ? busy : undefined)) changes.push(q.current);
  }
  return changes;
}

test("a single stall and normal refresh jitter preserve full quality", () => {
  const q = new Quality();
  q.record(402, true);
  for (let i = 0; i < 180; i++) q.record(i%2 ? 25 : 41.67, false);
  assert.equal(q.current, levels[0]);
});

test("sustained GPU pressure reduces detail even when frames are submitted on time", () => {
  const q = new Quality();
  assert.deepEqual(sample(q, 150, frameMs, true), [levels[1], levels[2]]);
  assert.deepEqual(sample(q, 200), []);
  assert.deepEqual(sample(q, 300), [levels[1], levels[0]]);
});

test("slow frame pacing works without GPU samples and stops at the lowest level", () => {
  const q = new Quality();
  for (let i = 0; i < 120; i++) q.record(50);
  assert.equal(q.current, levels[2]);
});

test("a failed recovery probe doubles the time before trying again", () => {
  const q = new Quality();
  sample(q, 30, 50);
  for (let i = 0; i < 240 && q.current !== levels[0]; i++) q.record(frameMs);
  assert.equal(q.current, levels[0]);
  sample(q, 30, 50);
  assert.equal(q.current, levels[1]);
  assert.deepEqual(sample(q, 400), []);
  assert.deepEqual(sample(q, 70), [levels[0]]);
});

test("pause and resize discard partial timing windows and retain the chosen level", () => {
  const q = new Quality();
  sample(q, 55, 50);
  q.reset();
  assert.equal(q.current, levels[1]);
  assert.deepEqual(sample(q, 10, 50), []);
});
