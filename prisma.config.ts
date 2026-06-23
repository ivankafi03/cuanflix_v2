import "dotenv/config";
import { defineConfig } from "prisma/config";

function getDatabaseUrl(): string | undefined {
  const urls = [
    process.env["DATABASE_URL"],
    process.env["POSTGRES_URL_NON_POOLING"],
    process.env["POSTGRES_PRISMA_URL"],
    process.env["POSTGRES_URL"]
  ];
  
  for (const url of urls) {
    if (url) {
      // Jika berjalan di Vercel, abaikan URL localhost/127.0.0.1 agar menggunakan Vercel Postgres online
      if (process.env.VERCEL === "1" && (url.includes("localhost") || url.includes("127.0.0.1"))) {
        continue;
      }
      return url;
    }
  }
  return undefined;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: getDatabaseUrl(),
  },
});
