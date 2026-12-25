import type { Question } from './balancer';
import { createBalancer } from './balancer';
import { keep } from './keep';
import { createLimiter } from './limit';

const getBalancer = () =>
  keep('balancer', () => {
    const keys = (process.env.GROQ_API_KEYS ?? '').split(',').map((key) => key.trim());
    return createBalancer({ keys: keys.filter(Boolean) });
  });

/** The free AI quota is small, so one person can't use all of it. */
const getLimiter = () => keep('ask-limiter', () => createLimiter(20, 60 * 60 * 1000));

export type AiAnswer<T> = { value: T } | { problem: 'limit' | 'busy' };

/** Asks one of the AI models for a signed-in person. */
export async function askAi<T>(userId: string, question: Question<T>): Promise<AiAnswer<T>> {
  const limiter = getLimiter();
  if (!limiter.isAllowed(userId)) return { problem: 'limit' };
  limiter.count(userId);
  const answer = await getBalancer().ask(question);
  return answer ? { value: answer.value } : { problem: 'busy' };
}
