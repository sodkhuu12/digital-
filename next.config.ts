import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Нэвтрэлт (cookie) ашигладаг тул admin хуудсууд динамик рендерлэгдэнэ
  serverExternalPackages: ["better-sqlite3"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
