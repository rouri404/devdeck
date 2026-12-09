import { setHistoryVisible } from "@/app/me/actions";

export function HistoryToggle({ visible }: { visible: boolean }) {
  return (
    <form action={setHistoryVisible} className="hist-form">
      <label>
        <input type="checkbox" name="visible" defaultChecked={visible} />
        Mostrar minhas lutas ao vivo no perfil público
      </label>
      <button className="btn btn-quiet" type="submit">
        Salvar
      </button>
    </form>
  );
}
