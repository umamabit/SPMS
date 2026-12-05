import { Prisma } from '@prisma/client';

const PREFIX = { booking: 'BK', receipt: 'RC' } as const;

/** Next sequential number for a key, atomically incremented inside the caller's transaction. */
export async function nextNumber(tx: Prisma.TransactionClient, key: keyof typeof PREFIX): Promise<string> {
  const c = await tx.counter.upsert({ where: { key }, create: { key, value: 1 }, update: { value: { increment: 1 } } });
  return `${PREFIX[key]}-${String(c.value).padStart(6, '0')}`;
}
