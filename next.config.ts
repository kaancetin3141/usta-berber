import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Bu uygulama oturum + veritabanı odaklı dinamik bir sistemdir;
     Cache Components (statik prerender) kapatıldı. */
  cacheComponents: false,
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
