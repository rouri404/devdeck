import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // gera .next/standalone com server.js e só as dependências usadas, para a imagem Docker
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
