"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { HOME_HTML } from "./home-html";
import { initHome } from "./init.js";

export function HomeClient() {
  const router = useRouter();
  useEffect(() => {
    const stop: () => void = initHome({ navigate: (login: string) => router.push(`/u/${login}`) });
    return stop;
  }, [router]);
  return <div dangerouslySetInnerHTML={{ __html: HOME_HTML }} />;
}
