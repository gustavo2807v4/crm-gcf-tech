import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O modo demo (npm run demo) usa outra pasta de build, para rodar ao mesmo
  // tempo que o painel real sem os dois servidores brigarem pela .next.
  distDir: process.env.PAINEL_DEMO === "1" ? ".next-demo" : ".next",
  // No demo, esconde o botãozinho "N" do Next no canto da tela (sairia nos prints).
  devIndicators: process.env.PAINEL_DEMO === "1" ? false : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
  },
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
