import { NextAuthOptions } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import { PrismaAdapter } from "@auth/prisma-adapter";
import GoogleProvider from "next-auth/providers/google";
import DiscordProvider from "next-auth/providers/discord";
import { prisma, dbReachable } from "@/lib/db";

/**
 * Prisma's native query engine can hard-crash the Node process with a SIGSEGV
 * (Windows 0xC0000005) when the database is unreachable, instead of throwing a
 * catchable error — see lib/db.ts. The OAuth callback is the first DB *write*
 * (the adapter creates the User + Account rows), so a down database there takes
 * the whole server with it. We wrap every adapter method with the same cheap TCP
 * reachability probe used by safeRead: if the DB is down we throw a normal error
 * (NextAuth renders the error page) rather than letting Prisma crash the process.
 */
function guardedAdapter(base: Adapter): Adapter {
  const guarded = {} as Record<string, unknown>;
  for (const key of Object.keys(base) as (keyof Adapter)[]) {
    const value = base[key];
    guarded[key as string] =
      typeof value === "function"
        ? async (...args: unknown[]) => {
            if (!(await dbReachable())) {
              throw new Error(
                "Database unreachable — authentication is temporarily unavailable"
              );
            }
            return (value as (...a: unknown[]) => unknown)(...args);
          }
        : value;
  }
  return guarded as Adapter;
}

export const authOptions: NextAuthOptions = {
  adapter: guardedAdapter(PrismaAdapter(prisma) as Adapter) as any,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    // JWT strategy: enrich the token from the DB. Runs on sign-in (when `user`
    // is present) and on every subsequent request, so admin changes to
    // role/approval/ban status propagate without requiring re-login.
    async jwt({ token, user }) {
      const userId = user?.id ?? (token.sub as string | undefined);
      if (!userId) return token;
      // Skip DB enrichment if the database is down so a transient outage can't
      // crash the process; the token keeps its existing claims until next request.
      if (!(await dbReachable())) return token;
      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true, username: true, isApproved: true, isBanned: true },
      });
      if (dbUser) {
        token.sub = dbUser.id;
        token.role = dbUser.role;
        token.username = dbUser.username;
        token.isApproved = dbUser.isApproved;
        token.isBanned = dbUser.isBanned;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as string | undefined;
        session.user.username = token.username as string | null | undefined;
        session.user.isApproved = token.isApproved as boolean | undefined;
        session.user.isBanned = token.isBanned as boolean | undefined;
      }
      return session;
    },
    async signIn({ user }) {
      // If the DB is unreachable we cannot verify ban status; deny rather than
      // crash, and rather than let a banned user slip through on an open failure.
      if (!(await dbReachable())) return false;
      const dbUser = await prisma.user.findUnique({ where: { email: user.email! } });
      if (dbUser?.isBanned) return false;
      return true;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
};
