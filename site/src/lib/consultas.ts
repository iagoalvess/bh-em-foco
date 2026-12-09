// Leituras dos dados para o estado atual da página (tipo, período, métrica).
import { type Faixa, faixa } from './estatistica.ts'
import type { Bairro, Crime, Dados, Estado } from './tipos.ts'

export const REG: Record<string, string> = {
  NT: 'Norte',
  NE: 'Nordeste',
  LE: 'Leste',
  BA: 'Barreiro',
  OE: 'Oeste',
  PA: 'Pampulha',
  VN: 'Venda Nova',
  NO: 'Noroeste',
  CS: 'Centro-Sul',
  HC: 'Hipercentro',
}
export const NOME: Record<Crime, [string, string, string]> = {
  f: ['furto', 'furtos', 'Furtos'],
  r: ['roubo', 'roubos', 'Roubos'],
}
export const PERIODOS = ['madrugada', 'manhã', 'tarde', 'noite']
export const PERIODOS_H = ['0h–6h', '6h–12h', '12h–18h', '18h–24h']

/** Período do dia com mais registros (null com menos de 5 no maior). */
const dominante = (f: number[]) => {
  const m = Math.max(...f)
  return m < 5 ? null : f.indexOf(m)
}
const anosDe = (b: Bairro, c: Crime) => (c === 'r' ? b.anos : (b.fanos ?? {}))

export function criarConsultas(D: Dados, S: Estado) {
  const ultimoMes = Object.keys(D.cidade.meses).toSorted().at(-1) ?? ''
  const mesesNoAno = Number(ultimoMes.slice(5))
  /** Ano ainda em andamento na base (sem comparação com o anterior). */
  const anoAberto = mesesNoAno < 12 ? ultimoMes.slice(0, 4) : null
  const serieAnos = (c: Crime) => (c === 'r' ? D.cidade.anos : D.furto.anos)

  const cnt = (b: Bairro, c: Crime = S.crime, per = S.per): number =>
    per === '12m' ? (c === 'r' ? b.u12 : (b.fu12 ?? 0)) : (anosDe(b, c)[per] ?? 0)
  const ant = (b: Bairro, c: Crime = S.crime, per = S.per): number | null =>
    per === '12m'
      ? c === 'r'
        ? b.ant12
        : (b.fant12 ?? 0)
      : per === anoAberto
        ? null
        : (anosDe(b, c)[String(Number(per) - 1)] ?? null)

  const regBs = (s: string) => D.bairros.filter((b) => b.reg === s)
  const soma = (s: string, f: (b: Bairro) => number | null) => regBs(s).reduce((x, b) => x + (f(b) ?? 0), 0)
  const antReg = (s: string) => (regBs(s).every((b) => ant(b) === null) ? null : soma(s, (b) => ant(b)))
  const f6 = (b: Bairro) => (S.crime === 'r' ? b.f6 : b.ff6) ?? [0, 0, 0, 0]

  const faixaB = (b: Bairro): Faixa | null => faixa(cnt(b), ant(b))
  const faixaR = (s: string): Faixa | null =>
    faixa(
      soma(s, (b) => cnt(b)),
      antReg(s),
    )

  const meses = (c: Crime = S.crime) =>
    Object.entries(c === 'r' ? D.cidade.meses : D.furto.meses).toSorted() as [string, number][]
  const totCid = (per = S.per, c: Crime = S.crime) =>
    per === '12m'
      ? meses(c)
          .slice(-12)
          .reduce((x, y) => x + y[1], 0)
      : (serieAnos(c)[per] ?? 0)
  const antCid = (per = S.per, c: Crime = S.crime) =>
    per === '12m'
      ? meses(c)
          .slice(-24, -12)
          .reduce((x, y) => x + y[1], 0)
      : per === anoAberto
        ? null
        : (serieAnos(c)[String(Number(per) - 1)] ?? null)

  /** Dias cobertos pelo período (para "1 registro a cada X horas"). */
  const diasPer = () => (S.per === anoAberto ? Math.round(mesesNoAno * 30.4) : 365)
  const rotPer = () =>
    S.per === '12m'
      ? 'nos últimos 12 meses'
      : S.per === anoAberto
        ? `de janeiro a ${['', 'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro'][mesesNoAno]} de ${S.per}`
        : 'em ' + S.per
  /** "aos 12 meses anteriores" / "a 2023". */
  const comparado = () => (S.per === '12m' ? 'aos 12 meses anteriores' : 'a ' + (Number(S.per) - 1))

  const metB = (b: Bairro) => (S.met === 't' ? cnt(b) : S.met === 'k' ? cnt(b) / b.area : dominante(f6(b)))
  const metR = (s: string) => {
    const u = soma(s, (b) => cnt(b))
    const r = D.regionais.find((x) => x.sigla === s)
    return S.met === 'k' && r ? u / r.area : u
  }

  return {
    D,
    S,
    ultimoMes,
    anoAberto,
    anos: (c: Crime = S.crime) => Object.keys(serieAnos(c)).toSorted(),
    cnt,
    ant,
    regBs,
    soma,
    f6,
    dominante,
    faixaB,
    faixaR,
    meses,
    totCid,
    antCid,
    diasPer,
    rotPer,
    comparado,
    metB,
    metR,
  }
}

export type Consultas = ReturnType<typeof criarConsultas>
