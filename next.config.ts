import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static files, so GitHub Pages can host it; data access is guarded by Supabase RLS
  output: "export",
  trailingSlash: true,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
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
