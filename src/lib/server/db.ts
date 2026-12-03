import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function client() {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL тохируулаагүй байна (PostgreSQL холболт).");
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
