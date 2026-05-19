export type AiJob<T> = () => Promise<T>;

let chain = Promise.resolve();

export function enqueueAiJob<T>(job: AiJob<T>) {
  const next = chain.then(job, job);
  chain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}
