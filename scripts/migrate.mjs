// Vercel build: өгөгдлийн сан холбогдсон бол migration ажиллуулна, үгүй бол анхааруулаад build-ийг үргэлжлүүлнэ.
import { execSync } from "node:child_process";

const names = ["DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING", "DATABASE_URL_NON_POOLING", "STORAGE_URL_UNPOOLED", "DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL", "NEON_DATABASE_URL", "STORAGE_URL"];
const found = names.find((n) => process.env[n]?.trim());

if (!found) {
  console.warn("\n⚠️  Өгөгдлийн сан холбогдоогүй (DATABASE_URL алга) — migration алгаслаа. Vercel → Storage → Neon холбоно уу.\n");
  process.exit(0);
}
console.log(`→ prisma migrate deploy (${found})`);
execSync("npx prisma migrate deploy", { stdio: "inherit" });
