// §4.2: escalas de 0 a 99, arredondadas com Math.round.

export function normLog(x: number, ref: number): number {
  return Math.min(99, Math.round((99 * Math.log(1 + Math.max(0, x))) / Math.log(1 + ref)));
}

export function normLin(x: number, ref: number): number {
  return Math.min(99, Math.round((99 * Math.max(0, x)) / ref));
}
