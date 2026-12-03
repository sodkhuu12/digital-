import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/** Хүсэлт илгээгчийн IP (Vercel x-forwarded-for) */
export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** Сүүлийн `windowMin` минутад `key`-ээр `max`-аас олон оролдлого хийсэн эсэх */
export async function isLimited(keys: string[], max: number, windowMin: number) {
  const since = new Date(Date.now() - windowMin * 60_000);
  const counts = await Promise.all(keys.map((key) => db.loginAttempt.count({ where: { key, createdAt: { gte: since } } })));
  return counts.some((n) => n >= max);
}

export async function recordAttempt(keys: string[]) {
  await db.loginAttempt.createMany({ data: keys.map((key) => ({ key })) });
}

export async function clearAttempts(key: string) {
  await db.loginAttempt.deleteMany({ where: { key } });
}
