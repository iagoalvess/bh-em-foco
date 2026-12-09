// A estatística decide por trás; a tela só mostra a conclusão ("caiu", "subiu", "manteve", "dentro do normal").

export interface Faixa {
  /** Variação observada (0,2 = +20%). */
  v: number
  /** Faixa provável da variação real, com 95% de confiança. */
  lo: number
  hi: number
}

/** Menos que isso, somando os dois períodos, não dá para comparar. */
export const MINIMO = 10

/**
 * Faixa provável da variação entre duas contagens (razão de duas Poisson, aproximação log-normal).
 * Número pequeno sobe e desce sozinho; a faixa larga de um bairro pequeno é isso.
 */
export function faixa(atual: number, anterior: number | null): Faixa | null {
  if (anterior === null || !anterior || atual + anterior < MINIMO) return null
  const u = atual || 0.5
  const r = Math.log(u / anterior)
  const e = 1.96 * Math.sqrt(1 / u + 1 / anterior)
  return { v: atual / anterior - 1, lo: Math.exp(r - e) - 1, hi: Math.exp(r + e) - 1 }
}

/** −1 caiu, 1 subiu, 0 manteve (a faixa passa pelo zero), null sem dados para comparar. */
export const sinal = (f: Faixa | null): -1 | 0 | 1 | null => (!f ? null : f.lo > 0 ? 1 : f.hi < 0 ? -1 : 0)

export const VEREDITO = { '-1': 'caiu', '0': 'manteve', '1': 'subiu' } as const

export interface Modelo {
  meses: [string, number][]
  /** Variação anual da tendência (−0,1 = cai 10% ao ano). */
  ano: number
  esperado: (i: number) => number
  min: (i: number) => number
  max: (i: number) => number
  /** Quantos desvios o mês i ficou do esperado (|z| > 1,96 = fora do normal). */
  z: (i: number) => number
  /** Efeito de cada posição do ano (índice 0 = mês do primeiro registro), relativo a um mês comum. */
  epoca: (k: number) => number
}

/**
 * "Este mês foi normal?": log(registros do mês) = tendência linear + efeito do mês do ano,
 * por mínimos quadrados. Pede pelo menos 24 meses consecutivos.
 */
export function modelo(meses: [string, number][]): Modelo {
  const y = meses.map((x) => Math.log(x[1]))
  const n = y.length
  const tb: number[] = []
  const yb: number[] = []
  for (let k = 0; k < 12; k++) {
    const ix = y.map((_, i) => i).filter((i) => i % 12 === k)
    tb[k] = ix.reduce((a, i) => a + i, 0) / ix.length
    yb[k] = ix.reduce((a, i) => a + y[i]!, 0) / ix.length
  }
  let nu = 0
  let de = 0
  y.forEach((v, i) => {
    const k = i % 12
    nu += (i - tb[k]!) * (v - yb[k]!)
    de += (i - tb[k]!) ** 2
  })
  const b = nu / de
  const e = (i: number) => yb[i % 12]! + b * (i - tb[i % 12]!)
  const sd = Math.sqrt(y.reduce((s, v, i) => s + (v - e(i)) ** 2, 0) / (n - 13))
  const saz = yb.map((v, k) => v - b * tb[k]!)
  const media = saz.reduce((a, x) => a + x, 0) / 12
  return {
    meses,
    ano: Math.exp(12 * b) - 1,
    esperado: (i) => Math.exp(e(i)),
    min: (i) => Math.exp(e(i) - 1.96 * sd),
    max: (i) => Math.exp(e(i) + 1.96 * sd),
    z: (i) => (y[i]! - e(i)) / sd,
    epoca: (k) => Math.exp(saz[k]! - media) - 1,
  }
}
