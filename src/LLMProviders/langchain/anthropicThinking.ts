/**
 * Thinking / sampling rules for Anthropic models.
 *
 * Anthropic changed how extended thinking is configured:
 * - Models before Claude 4.6 use `thinking: { type: "enabled", budget_tokens }`.
 * - Claude Opus/Sonnet 4.6 and later use `thinking: { type: "adaptive" }` and
 *   control depth with `output_config.effort`. From Opus 4.7 on, `budget_tokens`
 *   and the sampling parameters (`temperature`, `top_p`, `top_k`) are rejected.
 * - Some models (Claude Opus 5.5, Claude Sonnet 5.5, Fable, Mythos) cannot turn
 *   thinking off at all: `thinking: { type: "disabled" }` returns a 400.
 *
 * https://platform.claude.com/docs/en/build-with-claude/adaptive-thinking
 * https://platform.claude.com/docs/en/build-with-claude/effort
 */

export type AnthropicThinkingStyle =
  /** `enabled` + `budget_tokens`; thinking can be turned off. */
  | "budget"
  /** `adaptive` + effort; thinking can be turned off. */
  | "adaptive"
  /** `adaptive` + effort; thinking cannot be turned off. */
  | "adaptive-only";

export const ANTHROPIC_EFFORT_LEVELS = [
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;

export type AnthropicEffort = (typeof ANTHROPIC_EFFORT_LEVELS)[number];

export interface AnthropicModelTraits {
  thinkingStyle: AnthropicThinkingStyle;
  /** Whether the model accepts `temperature` / `top_p` / `top_k`. */
  supportsSampling: boolean;
}

const VERSIONED_MODEL =
  /claude-(opus|sonnet|haiku)-(\d+)(?:-(\d{1,2}))?(?=$|[-@:])/;

export function getAnthropicModelTraits(model?: string): AnthropicModelTraits {
  const name = (model || "").toLowerCase();

  if (/claude-(fable|mythos)/.test(name)) {
    return { thinkingStyle: "adaptive-only", supportsSampling: false };
  }

  const match = VERSIONED_MODEL.exec(name);
  if (!match) {
    // claude-3-x, claude-2, aliases we do not know: keep the legacy behavior.
    return { thinkingStyle: "budget", supportsSampling: true };
  }

  const family = match[1];
  const major = Number(match[2]);
  const minor = match[3] ? Number(match[3]) : 0;

  if (major >= 6) {
    return { thinkingStyle: "adaptive-only", supportsSampling: false };
  }

  if (major === 5) {
    // Opus 5.5 / Sonnet 5.5 reject `disabled`; Opus 5, Sonnet 5 and Haiku 5.5 accept it.
    const cannotDisable = minor >= 5 && family !== "haiku";
    return {
      thinkingStyle: cannotDisable ? "adaptive-only" : "adaptive",
      supportsSampling: false,
    };
  }

  if (major === 4 && minor >= 6 && family !== "haiku") {
    return { thinkingStyle: "adaptive", supportsSampling: minor === 6 };
  }

  return { thinkingStyle: "budget", supportsSampling: true };
}

export interface AnthropicThinkingInput {
  model?: string;
  enableThinking?: boolean;
  thinkingBudget: number;
  effort?: AnthropicEffort | "";
  temperature?: number;
}

export interface AnthropicThinkingOptions {
  thinking?:
    | { type: "enabled"; budget_tokens: number }
    | { type: "adaptive" };
  outputConfig?: { effort: AnthropicEffort };
  temperature?: number;
}

/**
 * Returns the `ChatAnthropic` constructor fields for thinking and temperature.
 *
 * These must be passed as top-level `ChatAnthropic` fields: `@langchain/anthropic`
 * ignores `modelKwargs`, and when `thinking` is not set it sends
 * `{ type: "disabled" }`, which newer models reject.
 */
export function getAnthropicThinkingOptions(
  input: AnthropicThinkingInput
): AnthropicThinkingOptions {
  const { thinkingStyle, supportsSampling } = getAnthropicModelTraits(
    input.model
  );
  const enableThinking = !!input.enableThinking;

  if (thinkingStyle === "budget") {
    return enableThinking
      ? {
          thinking: { type: "enabled", budget_tokens: input.thinkingBudget },
          temperature: 1, // required with extended thinking
        }
      : { temperature: input.temperature };
  }

  if (thinkingStyle === "adaptive-only" || enableThinking) {
    return {
      thinking: { type: "adaptive" },
      ...(input.effort ? { outputConfig: { effort: input.effort } } : {}),
    };
  }

  // Adaptive-capable model with thinking turned off.
  return supportsSampling ? { temperature: input.temperature } : {};
}
