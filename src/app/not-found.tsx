import Link from "next/link";
import { Nav } from "@/components/layout/Nav";

export default function NotFound() {
  return (
    <>
      <Nav />
      <main className="wrap b-main nf" id="conteudo">
        <p className="nf-code tnum">404</p>
        <h1>Essa carta não está no deck</h1>
        <p className="lead">O endereço não existe, ou o duelo já saiu do arquivo. Duelos ficam guardados por 30 dias</p>
        <div className="b-actions duel-actions">
          <Link className="btn btn-light" href="/battle">
            Ir para as batalhas
          </Link>
          <Link className="btn btn-quiet" href="/">
            Gerar uma carta
          </Link>
        </div>
      </main>
    </>
  );
}
