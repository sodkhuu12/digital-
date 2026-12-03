// Vercel build:
//  1) өгөгдлийн сан холбогдсон бол migration ажиллуулна (үгүй бол анхааруулаад build-ийг үргэлжлүүлнэ)
//  2) ADMIN_EMAIL + ADMIN_PASSWORD тохируулсан бол анхны эзэмшигч (owner) бүртгэлийг үүсгэнэ
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import pg from "pg";

const DIRECT = ["DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING", "DATABASE_URL_NON_POOLING", "STORAGE_URL_UNPOOLED"];
const POOLED = ["DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL", "NEON_DATABASE_URL", "STORAGE_URL"];
const found = [...DIRECT, ...POOLED].find((n) => process.env[n]?.trim());

if (!found) {
  console.warn("\n⚠️  Өгөгдлийн сан холбогдоогүй (DATABASE_URL алга) — migration алгаслаа. Vercel → Storage → Neon холбоно уу.\n");
  process.exit(0);
}

console.log(`→ prisma migrate deploy (${found})`);
execSync("npx prisma migrate deploy", { stdio: "inherit" });

await bootstrapOwner(process.env[found].trim());

async function bootstrapOwner(url) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("ℹ️  ADMIN_EMAIL / ADMIN_PASSWORD тохируулаагүй — анхны админыг /signup-аар үүсгэнэ.");
    return;
  }
  if (password.length < 8) {
    console.warn("⚠️  ADMIN_PASSWORD 8-аас цөөн тэмдэгттэй — админ үүсгэсэнгүй.");
    return;
  }
  const orgName = process.env.ADMIN_ORG_NAME?.trim() || "Digital Business";
  const slug = (process.env.ADMIN_ORG_SLUG?.trim() || "digital").toLowerCase();
  const name = process.env.ADMIN_NAME?.trim() || email.split("@")[0];

  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const existing = await client.query('SELECT id FROM "User" WHERE email = $1', [email]);
    if (existing.rowCount) {
      // Байгаа бүртгэлийн нууц үгийг build бүрт дарж бичихгүй
      console.log(`ℹ️  ${email} бүртгэл аль хэдийн байна — өөрчлөхгүй.`);
      return;
    }
    await client.query("BEGIN");
    let org = await client.query('SELECT id FROM "Organization" WHERE slug = $1', [slug]);
    const orgId = org.rowCount ? org.rows[0].id : randomUUID();
    if (!org.rowCount) await client.query('INSERT INTO "Organization" (id, name, slug, plan) VALUES ($1, $2, $3, $4)', [orgId, orgName, slug, "Pro"]);
    const userId = randomUUID();
    await client.query('INSERT INTO "User" (id, email, name, "passwordHash") VALUES ($1, $2, $3, $4)', [userId, email, name, await bcrypt.hash(password, 12)]);
    await client.query('INSERT INTO "Membership" (id, role, "userId", "orgId") VALUES ($1, $2, $3, $4)', [randomUUID(), "owner", userId, orgId]);
    await client.query('INSERT INTO "AuditLog" (id, "orgId", "userName", action, detail) VALUES ($1, $2, $3, $4, $5)', [randomUUID(), orgId, "Систем", "owner.bootstrap", email]);
    await client.query("COMMIT");
    console.log(`✓ Эзэмшигч бүртгэл үүслээ: ${email} (${orgName})`);
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await client.end();
  }
}
