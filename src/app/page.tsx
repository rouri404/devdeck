import { HomeClient } from "@/components/home/HomeClient";
import { Nav } from "@/components/layout/Nav";

export default function Home() {
  return (
    <>
      <a className="skip" href="#deck">
        Pular para o deck de exemplo
      </a>
      <Nav current="/" />
      <HomeClient />
    </>
  );
}
