import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { pooledDbUrl } from "@/lib/db-url";

export class DbNotConfiguredError extends Error {
  constructor() {
    super("Өгөгдлийн сан холбогдоогүй байна (DATABASE_URL).");
  }
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function client() {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;
  const url = pooledDbUrl()?.url;
  if (!url) throw new DbNotConfiguredError();
  // Serverless (Vercel) дээр жижиг pool — Neon-ий pooled URL-тэй хамт ашиглана
  const adapter = new PrismaPg({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
  globalForPrisma.prisma = new PrismaClient({ adapter });
  return globalForPrisma.prisma;
}

/** Анх ашиглах үед холбогдоно — build үед DATABASE_URL байхгүй байсан ч модуль ачаалагдана */
export const db = new Proxy({} as PrismaClient, {
  get(_, key) {
    const c = client();
    const v = Reflect.get(c, key, c);
    return typeof v === "function" ? v.bind(c) : v;
  },
});
