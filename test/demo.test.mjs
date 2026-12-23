import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { liveEnabled } from "../lib/mode.ts";
import { sampleCompany, sampleBriefing } from "../lib/sample.ts";
import { checkAccess } from "../lib/accessCode.ts";

test("sample is self-contained and clearly labeled", () => {
  assert.ok(sampleCompany);
  assert.match(sampleBriefing, /Fictional/);
});

test("live mode needs explicit opt-in and three independent settings", () => {
  const settings = ["MERIDIAN_ACCESS_CODE", "MERIDIAN_ACCESS_SECRET", "ANTHROPIC_API_KEY", "MERIDIAN_LIVE"];
  for (const key of settings) delete process.env[key];
  assert.equal(liveEnabled(), false);
  assert.equal(checkAccess({}).status, "unconfigured");
  for (const key of settings.slice(0, 3)) process.env[key] = randomUUID();
  assert.equal(liveEnabled(), false);
  process.env.MERIDIAN_LIVE = "1";
  assert.equal(liveEnabled(), true);
  assert.equal(checkAccess({}).status, "denied");
  assert.equal(checkAccess({code: process.env.MERIDIAN_ACCESS_CODE}).status, "allowed");
  for (const key of settings) {
    const previous = process.env[key];
    process.env[key] = " ";
    assert.equal(liveEnabled(), false);
    process.env[key] = previous;
  }
});
