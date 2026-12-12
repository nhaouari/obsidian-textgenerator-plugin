import { describe, expect, it } from "vitest";

import {
  getAnthropicModelTraits,
  getAnthropicThinkingOptions,
} from "./anthropicThinking";

describe("getAnthropicModelTraits", () => {
  it.each([
    ["claude-3-5-sonnet-latest", "budget", true],
    ["claude-3-7-sonnet-20250219", "budget", true],
    ["claude-sonnet-4-20250514", "budget", true],
    ["claude-opus-4-1-20250805", "budget", true],
    ["claude-opus-4-5-20251101", "budget", true],
    ["claude-sonnet-4-5-20250929", "budget", true],
    ["claude-haiku-4-5", "budget", true],
    ["claude-opus-4-6", "adaptive", true],
    ["claude-sonnet-4-6", "adaptive", true],
    ["claude-opus-4-7", "adaptive", false],
    ["claude-opus-4-8", "adaptive", false],
    ["claude-opus-5", "adaptive", false],
    ["claude-sonnet-5", "adaptive", false],
    ["claude-haiku-5-5", "adaptive", false],
    ["claude-opus-5-5", "adaptive-only", false],
    ["claude-sonnet-5-5", "adaptive-only", false],
    ["claude-fable-5-2", "adaptive-only", false],
    ["claude-mythos-5-2", "adaptive-only", false],
    ["anthropic.claude-opus-5-5", "adaptive-only", false],
    ["claude-opus-4-5@20251101", "budget", true],
  ] as const)("%s -> %s", (model, thinkingStyle, supportsSampling) => {
    expect(getAnthropicModelTraits(model)).toEqual({
      thinkingStyle,
      supportsSampling,
    });
  });
});

describe("getAnthropicThinkingOptions", () => {
  const base = { thinkingBudget: 10000, temperature: 0.7 };

  it("uses budget_tokens on older models when thinking is enabled", () => {
    expect(
      getAnthropicThinkingOptions({
        ...base,
        model: "claude-sonnet-4-5-20250929",
        enableThinking: true,
      })
    ).toEqual({
      thinking: { type: "enabled", budget_tokens: 10000 },
      temperature: 1,
    });
  });

  it("keeps temperature on older models when thinking is off", () => {
    expect(
      getAnthropicThinkingOptions({
        ...base,
        model: "claude-3-5-sonnet-latest",
      })
    ).toEqual({ temperature: 0.7 });
  });

  it("uses adaptive thinking and effort on 4.6+ models when enabled", () => {
    expect(
      getAnthropicThinkingOptions({
        ...base,
        model: "claude-opus-4-7",
        enableThinking: true,
        effort: "high",
      })
    ).toEqual({
      thinking: { type: "adaptive" },
      outputConfig: { effort: "high" },
    });
  });

  it("drops temperature on models that reject sampling parameters", () => {
    expect(
      getAnthropicThinkingOptions({ ...base, model: "claude-opus-4-8" })
    ).toEqual({});
    expect(
      getAnthropicThinkingOptions({ ...base, model: "claude-sonnet-4-6" })
    ).toEqual({ temperature: 0.7 });
  });

  it("always sends adaptive thinking to models that cannot disable it", () => {
    expect(
      getAnthropicThinkingOptions({
        ...base,
        model: "claude-opus-5-5",
        enableThinking: false,
      })
    ).toEqual({ thinking: { type: "adaptive" } });
    expect(
      getAnthropicThinkingOptions({
        ...base,
        model: "claude-opus-5-5",
        enableThinking: true,
        effort: "medium",
      })
    ).toEqual({
      thinking: { type: "adaptive" },
      outputConfig: { effort: "medium" },
    });
  });
});
