import Link from "next/link";
import { Nav } from "@/components/layout/Nav";

export default function NotFound() {
  return (
    <>
      <Nav />
      <main className="wrap b-main nf" id="conteudo">
        <p className="nf-code tnum">404</p>
        <h1>Não encontrado</h1>
        <p className="lead">Link inválido ou duelo inexistente</p>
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
