// Cores do mapa e da legenda.
import { PERIODOS, PERIODOS_H } from './consultas.ts'
import { nf } from './numeros.ts'
import type { Metrica } from './tipos.ts'

/** Azuis da lagoa; o primeiro (sem registro) é mais claro que o fundo bege para não sumir. */
export const RAMPA = ['#FAF8F2', '#CFE0E7', '#9DBFCF', '#6A9AB4', '#3F7393', '#1F4B64']
/** Madrugada, manhã, tarde, noite. */
export const CAT = ['#1F4B64', '#E2A93B', '#9DBFCF', '#4E5966']

export interface Escala {
  cor: (v: number | null) => string
  /** Faixas de valor (6 cores) ou itens soltos (período do dia). */
  faixas?: { cor: string; texto: string }[]
  itens?: { cor: string; texto: string; sub?: string }[]
}

export function escala(met: Metrica, valores: (number | null)[]): Escala {
  if (met === 'p')
    return {
      cor: (v) => (v === null ? RAMPA[0]! : CAT[v]!),
      itens: [
        ...PERIODOS.map((p, i) => ({ cor: CAT[i]!, texto: p, sub: PERIODOS_H[i] })),
        { cor: RAMPA[0]!, texto: 'poucos registros para dizer' },
      ],
    }
  // 6 classes com o mesmo número de áreas (sextis dos valores positivos)
  const v = valores.filter((x): x is number => x !== null && x > 0).toSorted((a, b) => a - b)
  const br = [1, 2, 3, 4, 5].map((i) => v[Math.floor((i * v.length) / 6)] ?? 0)
  return {
    cor: (x) => (!x ? RAMPA[0]! : RAMPA[Math.min(5, br.filter((b) => x >= b).length)]!),
    faixas: RAMPA.map((cor, i) => ({
      cor,
      texto:
        i === 0 ? 'até ' + nf(br[0]!) : i === 5 ? nf(br[4]!) + ' ou mais' : nf(br[i - 1]!) + '–' + nf(br[i]!),
    })),
  }
}
