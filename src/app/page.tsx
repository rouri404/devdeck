import Link from "next/link";
import { HomeTable } from "@/components/home/HomeTable";
import { Nav } from "@/components/layout/Nav";

export default function Home() {
  return (
    <>
      <a className="skip" href="#home-login">
        Pular para o campo de usuário
      </a>
      <Nav current="/" sound />
      <main className="home" id="top">
        <HomeTable />
      </main>
      <footer className="foot foot-min">
        <div className="wrap foot-row">
          <p>
            Feito por <a href="https://github.com/rouri404">Gabriel Couto</a>, sem afiliação com o GitHub
          </p>
          <ul className="foot-links">
            <li>
              <Link href="/battle">Batalhas</Link>
            </li>
            <li>
              <Link href="/readme">README</Link>
            </li>
            <li>
              <Link href="/about">Como calculamos</Link>
            </li>
            <li>
              <Link href="/about#d-privacy">Privacidade</Link>
            </li>
          </ul>
        </div>
      </footer>
    </>
  );
}
