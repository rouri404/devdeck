"use client";

import { useActionState } from "react";
import type { CardModel } from "@/lib/types";
import { acceptDuelAction, type DuelFormState } from "@/app/battle/actions";
import { MiniCard } from "@/components/card/MiniCard";
import { HandPicker } from "./HandPicker";
import { Scout, topStats } from "./Scout";
import { FaceDown } from "./Seats";
import { Icon } from "@/components/ui/Sprite";

const START: DuelFormState = { error: null };

export function AnswerDuelForm({ id, me, rival }: { id: string; me: CardModel; rival: CardModel }) {
  const [state, action, pending] = useActionState(acceptDuelAction, START);
  return (
    <form className="duel-form" action={action}>
      <input type="hidden" name="id" value={id} />
      <HandPicker
        stats={me.stats}
        threats={topStats(rival)}
        seed={`${rival.login}:${me.login}`}
        left={
          <Scout rival={rival} mine={me}>
            <FaceDown />
          </Scout>
        }
        right={<MiniCard card={me} />}
      />
      <div className="df-foot">
        <button className="btn btn-light" type="submit" disabled={pending} aria-busy={pending || undefined}>
          <Icon name="swords" />
          {pending ? "Revelando as mãos" : "Aceitar o duelo"}
        </button>
      </div>
      {state.error && (
        <p className="df-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
