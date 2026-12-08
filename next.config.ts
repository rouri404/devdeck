import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // standalone só para a imagem Docker; na Vercel o build usa o adaptador dela
  output: process.env.VERCEL ? undefined : "standalone",
  // binário nativo do resvg: carregado em tempo de execução, não empacotado
  serverExternalPackages: ["@resvg/resvg-js"],
  // as fontes da imagem da carta são lidas do disco
  outputFileTracingIncludes: { "/card/[file]": ["./src/lib/card-image/fonts/**"] },
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok.app"],
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/me/battles", destination: "/me#lutas", permanent: true },
      { source: "/me/codex", destination: "/me#codex", permanent: true },
      { source: "/me/evolution", destination: "/me#evolucao", permanent: true },
      { source: "/me/readme", destination: "/me#readme", permanent: true },
    ];
  },
};

export default nextConfig;
