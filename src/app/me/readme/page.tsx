import { Suspense } from "react";
import { MainSkeleton, SignIn } from "@/components/me/Gate";
import { ReadmeBuilder } from "@/components/readme/ReadmeBuilder";
import { meData } from "@/lib/me/load";

export const metadata = { title: "Sua carta no README, devdeck" };

export default function MeReadmePage() {
  return (
    <Suspense fallback={<MainSkeleton />}>
      <Readme />
    </Suspense>
  );
}

async function Readme() {
  const me = await meData();
  if (!me) return <SignIn next="/me/readme" />;
  return (
    <>
      <header className="me-head">
        <h1 className="me-title">
          README <span>a carta no seu perfil</span>
        </h1>
      </header>
      <div className="me-readme">
        <ReadmeBuilder initialLogin={me.user.login} />
      </div>
    </>
  );
}
