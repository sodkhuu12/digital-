// Vercel Postgres / Neon интеграци өөр өөр нэрээр холболт өгдөг — бүгдийг нь таньна.
const POOLED = ["DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL", "NEON_DATABASE_URL", "STORAGE_URL"];
const DIRECT = ["DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING", "DATABASE_URL_NON_POOLING", "STORAGE_URL_UNPOOLED"];

const pick = (names: string[]) => {
  for (const n of names) {
    const v = process.env[n];
    if (v && v.trim()) return { name: n, url: v.trim() };
  }
  return null;
};

export const pooledDbUrl = () => pick(POOLED);
export const directDbUrl = () => pick(DIRECT) ?? pick(POOLED);
