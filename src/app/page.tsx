import { HomeClient } from "@/components/home/HomeClient";
import { Nav } from "@/components/layout/Nav";

export default function Home() {
  return (
    <>
      <a className="skip" href="#login">
        Pular para o campo de usuário
      </a>
      <Nav current="/" />
      <HomeClient />
    </>
  );
}
