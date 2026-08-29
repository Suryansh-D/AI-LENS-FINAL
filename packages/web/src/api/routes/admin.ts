import { z } from "zod";
import { count, desc, eq, gte, isNull, like, or } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { db } from "../database";
import { user } from "../database/auth-schema";
import * as schema from "../database/schema";
import { TOTAL_CREDITS } from "./credits";

/** Better Auth sessions do not carry custom columns, so admin status is always read from the DB. */
async function isAdminUser(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ isAdmin: user.isAdmin })
    .from(user)
    .where(eq(user.id, userId));
  return Boolean(row?.isAdmin);
}

const adminOnly = authed.use(async ({ context, next }) => {
  const ok = await isAdminUser(context.user.id);
  if (!ok) throw new ORPCError("FORBIDDEN", { message: "Admin access required" });
  return next({ context });
});

export const admin = {
  /** Safe for any signed-in user: tells the client whether to show admin UI. */
  me: authed.handler(async ({ context }) => {
    return { isAdmin: await isAdminUser(context.user.id) };
  }),

  overview: adminOnly.handler(async () => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      [totalRow],
      [guestRow],
      [adminRow],
      [imagesRow],
      [imagesTodayRow],
      [projectsRow],
      bonusRows,
    ] = await Promise.all([
      db.select({ n: count() }).from(user),
      db.select({ n: count() }).from(user).where(eq(user.isAnonymous, true)),
      db.select({ n: count() }).from(user).where(eq(user.isAdmin, true)),
      db
        .select({ n: count() })
        .from(schema.generations)
        .where(eq(schema.generations.status, "completed")),
      db
        .select({ n: count() })
        .from(schema.generations)
        .where(gte(schema.generations.createdAt, todayStart)),
      db.select({ n: count() }).from(schema.projects).where(isNull(schema.projects.deletedAt)),
      db.select({ total: user.bonusCredits }).from(user).where(gte(user.bonusCredits, 1)),
    ]);

    const totalUsers = totalRow?.n ?? 0;
    const guestUsers = guestRow?.n ?? 0;
    return {
      totalUsers,
      guestUsers,
      registeredUsers: totalUsers - guestUsers,
      adminUsers: adminRow?.n ?? 0,
      imagesGenerated: imagesRow?.n ?? 0,
      imagesToday: imagesTodayRow?.n ?? 0,
      projects: projectsRow?.n ?? 0,
      bonusCreditsGranted: (bonusRows ?? []).reduce(
        (sum: number, r: { total: number }) => sum + r.total,
        0,
      ),
    };
  }),

  users: adminOnly
    .input(z.object({ search: z.string().trim().max(200).optional() }).optional())
    .handler(async ({ input }) => {
      const search = input?.search?.trim();
      const where = search
        ? or(like(user.email, `%${search}%`), like(user.name, `%${search}%`))
        : undefined;

      const rows = await db
        .select({
          id: user.id,
          email: user.email,
          name: user.name,
          isAnonymous: user.isAnonymous,
          isAdmin: user.isAdmin,
          bonusCredits: user.bonusCredits,
          createdAt: user.createdAt,
        })
        .from(user)
        .where(where)
        .orderBy(desc(user.createdAt))
        .limit(200);

      const [genCounts, projectCounts] = await Promise.all([
        db
          .select({ userId: schema.generations.userId, n: count() })
          .from(schema.generations)
          .where(eq(schema.generations.status, "completed"))
          .groupBy(schema.generations.userId),
        db
          .select({ userId: schema.projects.userId, n: count() })
          .from(schema.projects)
          .where(isNull(schema.projects.deletedAt))
          .groupBy(schema.projects.userId),
      ]);
      const gensBy = new Map(genCounts.map((r) => [r.userId, r.n]));
      const projectsBy = new Map(projectCounts.map((r) => [r.userId, r.n]));

      return rows.map((row) => {
        const used = gensBy.get(row.id) ?? 0;
        const total = TOTAL_CREDITS + row.bonusCredits;
        return {
          ...row,
          isAnonymous: Boolean(row.isAnonymous),
          imagesGenerated: used,
          creditsTotal: total,
          creditsLeft: Math.max(total - used, 0),
          projectsCount: projectsBy.get(row.id) ?? 0,
        };
      });
    }),

  grantCredits: adminOnly
    .input(
      z.object({
        userId: z.string().min(1),
        amount: z
          .number()
          .int()
          .min(-1000)
          .max(1000)
          .refine((n) => n !== 0, { message: "Amount cannot be zero" }),
      }),
    )
    .handler(async ({ input }) => {
      const [target] = await db
        .select({ bonus: user.bonusCredits })
        .from(user)
        .where(eq(user.id, input.userId));
      if (!target) throw new ORPCError("NOT_FOUND", { message: "User not found" });

      const next = Math.max(0, target.bonus + input.amount);
      await db.update(user).set({ bonusCredits: next }).where(eq(user.id, input.userId));
      return { userId: input.userId, bonusCredits: next };
    }),

  setAdmin: adminOnly
    .input(z.object({ userId: z.string().min(1), isAdmin: z.boolean() }))
    .handler(async ({ input, context }) => {
      if (input.userId === context.user.id && !input.isAdmin) {
        throw new ORPCError("BAD_REQUEST", {
          message: "You cannot remove your own admin access",
        });
      }
      const [target] = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, input.userId));
      if (!target) throw new ORPCError("NOT_FOUND", { message: "User not found" });

      await db.update(user).set({ isAdmin: input.isAdmin }).where(eq(user.id, input.userId));
      return { userId: input.userId, isAdmin: input.isAdmin };
    }),
};
