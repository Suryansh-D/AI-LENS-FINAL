import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer, anonymous } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "./database";
import * as schema from "./database/schema";

export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: process.env.WEBSITE_URL,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: { enabled: true },
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: (request) => {
    const origin = request?.headers.get("origin");
    return origin ? [origin] : ["*"];
  },
  plugins: [
    bearer(),
    anonymous({
      emailDomainName: "guest.ailens.app",
      onLinkAccount: async ({ anonymousUser, newUser }) => {
        const from = anonymousUser.user.id;
        const to = newUser.user.id;
        await db
          .update(schema.projects)
          .set({ userId: to })
          .where(eq(schema.projects.userId, from));
        await db
          .update(schema.assets)
          .set({ userId: to })
          .where(eq(schema.assets.userId, from));
        await db
          .update(schema.generations)
          .set({ userId: to })
          .where(eq(schema.generations.userId, from));
        await db
          .update(schema.referenceImages)
          .set({ userId: to })
          .where(eq(schema.referenceImages.userId, from));
        await db
          .update(schema.usageLogs)
          .set({ userId: to })
          .where(eq(schema.usageLogs.userId, from));
      },
    }),
  ],
});
