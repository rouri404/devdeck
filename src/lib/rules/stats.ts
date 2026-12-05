import type { Stats } from "@/lib/types";
import type { Metrics } from "./metrics";
import { normLin, normLog } from "./normalize";

/** §4.2: os seis stats de 0 a 99. */
export function computeStats(m: Metrics, L: number): Stats {
  return {
    poder: normLog(m.S, 10000),
    constancia: normLin(m.AD365, 250),
    velocidade: normLog(m.C365, 2000),
    sinergia: normLog(m.PR365 + m.REV365 + 0.5 * m.ISS365, 500),
    versatilidade: normLin(L, 12),
    carisma: normLog(m.F, 10000),
  };
}

/** §4.2: nota geral ponderada. */
export function computeOvr(s: Stats): number {
  // pesos em centésimos para a soma ser inteira e o arredondamento de .5 ser exato
  return Math.round(
    (25 * s.poder + 20 * s.constancia + 20 * s.velocidade + 15 * s.sinergia + 10 * s.versatilidade + 10 * s.carisma) / 100,
  );
}
