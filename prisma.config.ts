import "dotenv/config";
import { defineConfig } from "prisma/config";
import { directDbUrl } from "./src/lib/db-url";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migration-д pooler-гүй (direct) холболт тохиромжтой. Neon/Vercel үүнийг DATABASE_URL_UNPOOLED гэж өгдөг.
    url: directDbUrl()?.url,
  },
});
