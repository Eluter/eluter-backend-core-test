import { wait } from 'src/utils/timing';
import { TransactionArguments } from './implementations';

export class ReversibleError extends Error {}

export class PreEffectFailed extends ReversibleError {}
export class EffectFailed extends ReversibleError {}
export class PostEffectFailed extends Error {}

export type EffectOptions = {
  fail?: boolean;
  effectPerformed?: jest.Mock;
  delay?: number;
};

export async function effect(
  options?: {
    hooks?: TransactionArguments;
  } & EffectOptions,
) {
  try {
    await options?.hooks?.preEffect?.waitFor();
  } catch (err) {
    throw new PreEffectFailed();
  }

  await wait(options?.delay ?? 100);
  if (options?.fail) {
    throw new EffectFailed();
  }
  options?.effectPerformed?.();

  try {
    await options?.hooks?.postEffect?.waitFor();
  } catch (err) {
    throw new PostEffectFailed();
  }
}
