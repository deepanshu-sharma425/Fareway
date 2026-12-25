import type { Question } from './balancer';
import { createBalancer } from './balancer';
import { getAiLimiter } from './http';
import { keep } from './keep';

const getBalancer = () =>
  keep('balancer', () => {
    const keys = (process.env.GROQ_API_KEYS ?? '').split(',').map((key) => key.trim());
    return createBalancer({ keys: keys.filter(Boolean) });
  });

export type AiAnswer<T> = { value: T } | { problem: 'limit' | 'busy' };

/** Asks one of the AI models for a signed-in person. */
export async function askAi<T>(userId: string, question: Question<T>): Promise<AiAnswer<T>> {
  if (!(await getAiLimiter().take(userId))) return { problem: 'limit' };
  const answer = await getBalancer().ask(question);
  return answer ? { value: answer.value } : { problem: 'busy' };
}
