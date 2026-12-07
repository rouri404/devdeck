import { LogoMark } from "@/components/layout/LogoMark";

export function CardBack({ busy = false, login }: { busy?: boolean; login?: string }) {
  return (
    <div className={`card-back${busy ? " busy" : ""}`} aria-hidden="true">
      <LogoMark className="card-back-mark" />
      {login && <span className="card-back-login">@{login}</span>}
    </div>
  );
}

export function FaceDown({ n = 3 }: { n?: number }) {
  return (
    <ol className="played closed" aria-label="Mão virada para baixo">
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className="pc">
          <span className="pc-in">
            <span className="pc-back" aria-hidden="true" />
          </span>
        </li>
      ))}
    </ol>
  );
}
