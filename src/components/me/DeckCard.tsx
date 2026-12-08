"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import { removeFromDeck } from "@/app/me/actions";
import { useCreate } from "@/components/match/MatchActions";
import type { DeckEntry } from "@/lib/deck/repo";

function Remove({ login }: { login: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="dk-btn" type="submit" disabled={pending} aria-busy={pending || undefined} aria-label={`Tirar @${login} do deck`}>
      {pending ? "Tirando" : "Tirar"}
    </button>
  );
}

export function DeckCard({ entry }: { entry: DeckEntry }) {
  const { create, pending, error } = useCreate();
  const { login, ovr, type } = entry;
  return (
    <li className="dk" data-type={type}>
      <Link className="dk-card" href={`/u/${login}`} aria-label={`Carta de @${login}, tipo ${type}, OVR ${ovr}`}>
        <span className="dk-top">
          <i aria-hidden="true" />
          {type}
        </span>
        <b className="dk-num tnum">{ovr}</b>
        <span className="dk-who">@{login}</span>
      </Link>
      <div className="dk-acts">
        <button className="dk-btn" type="button" onClick={() => create({ mode: "treino", opponent: login })} disabled={pending} aria-busy={pending || undefined} aria-label={`Treinar contra @${login}`}>
          {pending ? "Embaralhando" : "Treinar"}
        </button>
        <form action={removeFromDeck}>
          <input type="hidden" name="login" value={login} />
          <Remove login={login} />
        </form>
      </div>
      {error && (
        <p className="dk-err" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}
