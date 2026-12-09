// Formatação em pt-BR.

export const fmt = (n: number) => Math.round(n).toLocaleString('pt-BR')

/** Porcentagem com sinal: +12%, −8%, 0%. */
export const pct = (x: number) => {
  const r = Math.round(x * 100)
  return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '%'
}

/** Porcentagem sem sinal: 12%. */
export const pctAbs = (x: number) => Math.abs(Math.round(x * 100)) + '%'

/** Número curto: 1.429 · 46 · 4,2. */
export const nf = (x: number) =>
  x >= 100 ? fmt(x) : x >= 10 ? String(Math.round(x)) : x.toFixed(1).replace('.', ',')

export const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const MES_LONGO = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]
/** "2025-11" → "nov/25". */
export const mesCurto = (k: string) => MES[Number(k.slice(5)) - 1] + '/' + k.slice(2, 4)
export const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Intervalo médio entre registros num período de `dias`: "5 horas", "40 min", "6 dias". */
export function intervalo(registros: number, dias: number): string {
  if (!registros) return '—'
  const h = (dias * 24) / registros
  if (h < 1) return Math.round(60 * h) + ' min'
  if (h < 48) return Math.round(h) + (Math.round(h) === 1 ? ' hora' : ' horas')
  return Math.round(h / 24) + ' dias'
}

// A base escreve em maiúsculas e sem acento; devolvemos o texto legível.
const ACENTO: Record<string, string> = {
  PUBLICA: 'PÚBLICA',
  FARMACIA: 'FARMÁCIA',
  ONIBUS: 'ÔNIBUS',
  SERVIC: 'SERVIÇOS',
  RESIDENCIA: 'RESIDÊNCIA',
}
export const legivel = (s: string) => {
  const t = s.replace(/[A-Z]+/g, (w) => ACENTO[w] ?? w)
  return t.charAt(0) + t.slice(1).toLowerCase()
}
