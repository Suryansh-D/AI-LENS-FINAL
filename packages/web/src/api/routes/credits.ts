import { and, count, eq } from "drizzle-orm";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { user } from "../database/auth-schema";

/** Every account starts with 10 credits. One shoot returns 2 images and costs 2 credits (1 per image). */
export const TOTAL_CREDITS = 10;
export const CREDITS_PER_SHOOT = 2;

export async function creditsTotal(userId: string): Promise<number> {
  const [row] = await db
    .select({ bonus: user.bonusCredits })
    .from(user)
    .where(eq(user.id, userId));
  return TOTAL_CREDITS + (row?.bonus ?? 0);
}

export async function creditsUsed(userId: string): Promise<number> {
  const [row] = await db
    .select({ used: count() })
    .from(schema.generations)
    .where(
      and(eq(schema.generations.userId, userId), eq(schema.generations.status, "completed")),
    );
  return row?.used ?? 0;
}

export const credits = {
  balance: authed.handler(async ({ context }) => {
    const [used, total] = await Promise.all([
      creditsUsed(context.user.id),
      creditsTotal(context.user.id),
    ]);
    return {
      total,
      used: Math.min(used, total),
      left: Math.max(total - used, 0),
      perShoot: CREDITS_PER_SHOOT,
    };
  }),
};
