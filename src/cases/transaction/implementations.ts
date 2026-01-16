import { createHooks } from 'src/utils/hooks';
import { effect, EffectFailed, EffectOptions, ReversibleError } from './client';
import { atomicDebit, credit, debit, getBalance } from './repository';
import postgres from 'postgres';

const transactionHooks = [
  'preEffect',
  'postEffect',
  'preDebit',
  'postDebit',
] as const;
type TransactionHook = (typeof transactionHooks)[number];

export function initTransactionHooks<H extends TransactionHook>(hooks?: H[]) {
  // @ts-expect-error readonly
  return createHooks(hooks ?? transactionHooks);
}

export type TransactionArguments = Partial<
  ReturnType<typeof initTransactionHooks>
>;

export type TransactionInterface = {
  accountId: string;
  amount: string;
  hooks?: TransactionArguments;
  effectOptions?: EffectOptions;
};

export async function naiveTransaction({
  accountId,
  amount,
  hooks,
  effectOptions,
}: TransactionInterface) {
  const balance = await getBalance(accountId);
  if (parseFloat(amount) > parseFloat(balance.balance)) return false;

  await effect({ hooks, ...effectOptions });

  await debit(accountId, amount, hooks);

  return true;
}

// First iteration, it has some not-ideal considerations
export async function yourImplementation({
  accountId,
  amount,
  hooks,
  effectOptions,
}: TransactionInterface) {
  const res = await atomicDebit(accountId, amount, hooks);

  // If debit was not made
  if (res.count !== 1) return false;

  try {
    await effect({ hooks, ...effectOptions });
    return true;
  } catch (err) {
    if (err instanceof ReversibleError) {
      await credit(accountId, amount);
    }

    // In real world scenario, here you would handle the PostEffectFailed throw.

    throw err;
  }
}

// Second and best solution
// TODO: check if worth it to add `measureTime` function implementation for log duration
export async function yourImplementation2({
  accountId,
  amount,
  hooks,
  effectOptions,
}: TransactionInterface) {
  let caughtIrreversible;
  const txRes = await db.begin(async tx => {
    const res = await atomicDebit(accountId, amount, hooks, tx);

    // If debit was not made
    if (res.count !== 1) return false;

    try {
      await effect({ hooks, ...effectOptions });
      return true;
    } catch (err) {
      if (err instanceof ReversibleError) {
        throw err;
      }

      caughtIrreversible = err;
      return true;
    }
  })

  if (caughtIrreversible) throw caughtIrreversible

  return txRes

}
