import type { Message } from "src/types";
import type { Register } from "./refs";
import type { ModelType } from "#/lib/models";

export default interface LLMProviderInterface {
  streamable?: boolean;
  mobileSupport?: boolean;
  id: string;
  slug?: string;
  provider: string;
  cloned?: boolean;
  /** original id before the cloning */
  originalId: string;

  load(): Promise<any>;

  generate(
    messages: Message[],
    reqParams: Partial<Omit<LLMConfig, "n">>,
    onToken?: (
      token: string,
      first: boolean
    ) => Promise<string | void | null | undefined>,
    customConfig?: any
  ): Promise<string>;

  generateMultiple(
    messages: Message[],
    reqParams: Partial<LLMConfig>,
    customConfig?: any
  ): Promise<string[]>;

  generateBatch(
    batches: { messages: Message[]; reqParams: Partial<LLMConfig> }[],
    customConfig?: any,
    onOneFinishs?: (content: string, index: number) => void
  ): Promise<string[]>;

  RenderSettings(props: {
    sectionId: string;
    register: Register;
    self: any;
  }): any;

  calcTokens(
    messages: Message[],
    reqParams: Partial<LLMConfig>
  ): Promise<{ tokens: number; maxTokens: number }>;

  calcPrice(tokens: number, reqParams: Partial<LLMConfig>): Promise<number>;

  getSettings(): Record<string, any>;

  getModels(): (ModelType & { id: string })[];

  makeMessage(content: any, role: "system" | "user" | "assistant"): Message;
}

export interface LLMConfig {
  api_key: string;
  endpoint?: string;
  basePath?: string;
  requestParams: RequestInit;
  otherOptions: any;
  stream: boolean;
  stop?: string[];
  n?: number;
  model: string;
  max_tokens: number;
  temperature: number;
  frequency_penalty: number;
  presence_penalty: number;
  llmPredict: boolean;
  bodyParams?: any;
  modelKwargs?: any;
  headers?: string;
  apiVersion?: string;

  // ============= Thinking Model Parameters =============
  /** Enable extended thinking for thinking models (o1, o3, Claude with extended thinking) */
  enableThinking?: boolean;
  /** Maximum tokens to use for thinking/reasoning (budget for internal reasoning) */
  thinkingBudget?: number;
  /** Include the thinking/reasoning process in the output */
  includeThinking?: boolean;
  /** Reasoning effort for OpenAI o-series models: "low" | "medium" | "high" */
  reasoningEffort?: "low" | "medium" | "high";
  /** Manual override: treat this model as a thinking/reasoning model regardless of auto-detection */
  isThinkingModel?: boolean;
  /** Anthropic effort (`output_config.effort`) for adaptive-thinking models */
  effort?: "low" | "medium" | "high" | "xhigh" | "max";
  /** Thinking mode for models that support adaptive and disabled modes */
  thinkingMode?: "adaptive" | "disabled";
  /** Request admission tier for providers that support tier selection */
  serviceTier?: "standard" | "priority";
  /** Official API region selected in provider settings */
  apiRegion?: "Global" | "China";
}
