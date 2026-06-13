import { PrismaClient } from "@prisma/client";
import net from "net";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * True while `next build` is prerendering pages/sitemaps. During this phase the
 * database is typically unreachable (CI / build container), and Prisma's native
 * query engine can hard-crash (SIGSEGV / 0xC0000005) instead of throwing a
 * catchable error — which aborts the whole build. We therefore skip DB reads at
 * build time and return safe fallbacks; ISR revalidation re-fetches live data at
 * runtime once the database is available.
 */
export const isBuildPhase =
  process.env.NEXT_PHASE === "phase-production-build" &&
  process.env.ALLOW_DB_AT_BUILD !== "1";

// ─── DB REACHABILITY PROBE ──────────────────────────────────────────────
// Prisma's native query engine can hard-crash the process with a SIGSEGV
// (Windows 0xC0000005) when the database host is unreachable, rather than
// throwing a catchable error. A try/catch cannot save us from that. So before
// issuing reads on public, anonymous-accessible pages we do a cheap cached TCP
// probe of the DB host:port and short-circuit to a fallback if it is down.
// When the DB is up (production / dev with a running DB) the probe passes in
// well under a millisecond and behaviour is identical to calling Prisma directly.

function parseDbHostPort(): { host: string; port: number } | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  try {
    const u = new URL(url);
    return { host: u.hostname, port: Number(u.port) || 5432 };
  } catch {
    return null;
  }
}

let probeCache: { ok: boolean; at: number } | null = null;
const PROBE_TTL_MS = 5_000;

export async function dbReachable(): Promise<boolean> {
  const target = parseDbHostPort();
  if (!target) return false;

  const now = Date.now();
  if (probeCache && now - probeCache.at < PROBE_TTL_MS) return probeCache.ok;

  const ok = await new Promise<boolean>((resolve) => {
    const socket = new net.Socket();
    const done = (result: boolean) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(400);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
    socket.connect(target.port, target.host);
  });

  probeCache = { ok, at: now };
  return ok;
}

/**
 * Run a Prisma read that must never break a static build OR a server hitting an
 * unreachable database. Returns `fallback` during the build prerender phase,
 * when the DB is unreachable, or if the query itself throws/rejects.
 */
export async function safeRead<T>(query: () => Promise<T>, fallback: T): Promise<T> {
  if (isBuildPhase) return fallback;
  if (!(await dbReachable())) {
    console.warn("[safeRead] database unreachable, using fallback");
    return fallback;
  }
  try {
    return await query();
  } catch (error) {
    console.error("[safeRead] query failed, using fallback:", error);
    return fallback;
  }
}

/**
 * Run a Prisma read that must never break a static build. Returns `fallback`
 * during the build prerender phase or if the query throws/rejects.
 */
export async function buildSafe<T>(
  query: () => Promise<T>,
  fallback: T
): Promise<T> {
  if (isBuildPhase) return fallback;
  try {
    return await query();
  } catch (error) {
    console.error("[buildSafe] query failed, using fallback:", error);
    return fallback;
  }
}
