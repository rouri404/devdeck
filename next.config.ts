import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // gera .next/standalone com server.js e só as dependências usadas, para a imagem Docker
  output: "standalone",
  // binário nativo do resvg: carregado em tempo de execução, não empacotado
  serverExternalPackages: ["@resvg/resvg-js"],
  // as fontes da imagem da carta são lidas do disco
  outputFileTracingIncludes: { "/card/[file]": ["./src/lib/card-image/fonts/**"] },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
