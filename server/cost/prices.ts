import type { ModelUsage } from './session.ts';

/** US dollars per million tokens, from Anthropic's first-party API list prices. */
interface Price {
  input: number;
  output: number;
  cacheWrite5m: number;
  cacheWrite1h: number;
  cacheRead: number;
}

/** Cache writes follow input on every model. Cache reads don't, so each model names its own. */
function price(input: number, output: number, cacheRead: number): Price {
  return { input, output, cacheWrite5m: input * 1.25, cacheWrite1h: input * 2, cacheRead };
}

const PRICES: Record<string, Price> = {
  'claude-fable-5-2': price(8, 40, 0.2),
  'claude-mythos-5-2': price(8, 40, 0.2),
  'claude-fable-5-1': price(10, 50, 0.25),
  'claude-mythos-5-1': price(10, 50, 0.25),
  'claude-fable-5': price(10, 50, 1),
  'claude-mythos-5': price(10, 50, 1),
  'claude-opus-5-6': price(4, 20, 0.2),
  'claude-opus-5-5': price(4, 20, 0.2),
  'claude-opus-5': price(5, 25, 0.5),
  'claude-opus-4-8': price(5, 25, 0.5),
  'claude-opus-4-7': price(5, 25, 0.5),
  'claude-opus-4-6': price(5, 25, 0.5),
  'claude-sonnet-5-6': price(2, 10, 0.1),
  'claude-sonnet-5-5': price(2, 10, 0.1),
  'claude-sonnet-5': price(2, 10, 0.2),
  'claude-sonnet-4-6': price(3, 15, 0.3),
  'claude-haiku-5-5': price(0.1, 0.5, 0.01),
  'claude-haiku-4-5': price(1, 5, 0.1),
};

/** Models that charge more for the whole request when its prompt is long. */
const LONG_PROMPT_PRICES: Record<string, Price> = {
  'claude-haiku-5-5': price(0.5, 2.5, 0.05),
};

const LONG_PROMPT_TOKENS = 100_000;

/** Takes one request's counts, since a sum over requests says nothing about any prompt's length. */
export function isLongPrompt(
  request: Pick<ModelUsage, 'input' | 'cacheCreation' | 'cacheRead'>,
): boolean {
  return request.input + request.cacheCreation + request.cacheRead > LONG_PROMPT_TOKENS;
}

/** `null` for a model the table doesn't price. A dated snapshot id prices as its model. */
export function dollarsOf(usage: ModelUsage): number | null {
  const model = usage.model.replace(/-\d{8}$/, '');
  const rate = (usage.longPrompt && LONG_PROMPT_PRICES[model]) || PRICES[model];
  if (!rate) return null;
  const hour = Math.min(usage.cacheCreation1h, usage.cacheCreation);
  const perMillion =
    usage.input * rate.input +
    usage.output * rate.output +
    (usage.cacheCreation - hour) * rate.cacheWrite5m +
    hour * rate.cacheWrite1h +
    usage.cacheRead * rate.cacheRead;
  return perMillion / 1_000_000;
}
