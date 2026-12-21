// Gera site/public/dados/bh.json a partir dos CSVs baixados em dados/brutos/ (ver README, "Dados").
// Uso: npm run gerar
//
// Entradas (nomes fixos em dados/brutos/):
//   bairros.csv    PBH, bairros com área e geometria (WKT, UTM)
//   regionais.csv  PBH, regionais com sigla, nome, área e geometria
//   roubos.csv     Sejusp-MG, roubos consumados com o alvo (REDS)
//   furtos-*.csv   Sejusp-MG, furtos consumados (REDS), um arquivo por faixa de anos
//   homicidios.csv Sejusp-MG, vítimas de homicídio consumado (uma linha por vítima)
// Todos são baixados por "npm run baixar".
import { createReadStream, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  type Ponto,
  aneis,
  centroide,
  dentro,
  janelas,
  lerCsv,
  casarBairros,
  simplificarAnel,
  somarMeses,
} from './util.ts'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const BRUTOS = join(RAIZ, 'dados', 'brutos')
const SAIDA = join(RAIZ, 'site', 'public', 'dados', 'bh.json')

const arquivo = (n: string) => {
  const p = join(BRUTOS, n)
  if (!existsSync(p)) throw new Error(`Falta ${p}. Baixe as fontes listadas no README (seção "Dados").`)
  return readFileSync(p, 'utf8')
}

type Contagem = Record<string, number>
const inc = (o: Contagem, k: string, n = 1) => (o[k] = (o[k] ?? 0) + n)
const top = (o: Contagem, n = 8) =>
  Object.entries(o)
    .toSorted((a, b) => b[1] - a[1])
    .slice(0, n)

// ---------- geometria ----------
const regs = lerCsv(arquivo('regionais.csv')).map((r) => ({
  sigla: r.SIGLA ?? '',
  nome: r.NOME ?? '',
  area: Number(r.AREA_KM2),
  aneis: aneis(r.GEOMETRIA ?? ''),
}))
const bairros = lerCsv(arquivo('bairros.csv')).map((r) => ({
  nome: r.NOME ?? '',
  area: Number(r.AREA_KM2),
  aneis: aneis(r.GEOMETRIA ?? ''),
  reg: '??',
  c: [0, 0] as Ponto,
}))
const todos = [...regs, ...bairros].flatMap((o) => o.aneis.flat())
const minX = Math.min(...todos.map((p) => p[0]))
const maxX = Math.max(...todos.map((p) => p[0]))
const minY = Math.min(...todos.map((p) => p[1]))
const maxY = Math.max(...todos.map((p) => p[1]))
// projeção para um SVG de 1000 de largura, com o norte para cima
const W = 1000
const esc = W / (maxX - minX)
const H = Math.round((maxY - minY) * esc)
const tr = ([x, y]: Ponto): Ponto => [+((x - minX) * esc).toFixed(1), +((maxY - y) * esc).toFixed(1)]
const caminho = (rs: Ponto[][], tol: number) =>
  rs
    .map(
      (r) =>
        'M' +
        simplificarAnel(r, tol)
          .map(tr)
          .map((p) => p.join(' '))
          .join('L') +
        'Z',
    )
    .join('')

for (const b of bairros) {
  const maior = b.aneis.reduce((a, r) => (r.length > a.length ? r : a))
  const c = centroide(maior)
  const reg =
    regs.find((g) => g.aneis.some((r) => dentro(c, r))) ??
    regs.find((g) => g.aneis.some((r) => maior[0] && dentro(maior[0], r)))
  b.reg = reg?.sigla ?? '??'
  b.c = tr(c)
}

// ---------- ocorrências ----------
const casar = casarBairros(bairros.map((b) => b.nome))

interface Linha {
  ano: string
  mes: string
  hora: number
  dia: string
  bairro: string
  /** Aconteceu na rua (via de acesso), e não dentro de loja, casa, ônibus... */
  rua: boolean
  local: string
  alvo: string
  meio: string
  /** Só no arquivo de homicídios: idade aparente e sexo da vítima (saem só em totais da cidade). */
  idade: number
  sexo: string
}
/** Lê um CSV grande da Sejusp em fluxo (centenas de MB) e devolve só as linhas de Belo Horizonte. */
async function ler(nome: string): Promise<Linha[]> {
  const p = join(BRUTOS, nome)
  if (!existsSync(p)) throw new Error(`Falta ${p}. Rode "npm run baixar".`)
  const linhas = createInterface({ input: createReadStream(p, 'utf8'), crlfDelay: Infinity })[
    Symbol.asyncIterator
  ]()
  const primeira = (await linhas.next()).value as string | undefined
  const cab = Object.fromEntries((primeira ?? '').split(';').map((h, i) => [h.replace(/^﻿/, ''), i]))
  const col = (f: string[], k: string) => f[cab[k] ?? -1] ?? ''
  const out: Linha[] = []
  for await (const l of { [Symbol.asyncIterator]: () => linhas }) {
    if (!l) continue
    const f = l.split(';')
    if (col(f, 'Município') !== 'BELO HORIZONTE') continue
    const ano = col(f, 'Ano Fato')
    out.push({
      ano,
      mes: ano + '-' + col(f, 'Mês Numérico Fato').padStart(2, '0'),
      hora: Number.parseInt(col(f, 'Horário Fato'), 10),
      dia: col(f, 'Dia Da Semana Fato'),
      bairro: col(f, 'Bairro - Fato Final'),
      rua: col(f, 'Descrição Grupo Local Imediato') === 'VIA DE ACESSO',
      local: col(f, 'Descrição Local Imediato'),
      alvo: col(f, 'Alvo'),
      meio: col(f, 'Descrição Meio Utilizado'),
      idade: Number.parseInt(col(f, 'Idade Aparente'), 10),
      sexo: col(f, 'Sexo'),
    })
  }
  return out
}

const roubos = await ler('roubos.csv')
const furtos: Linha[] = []
const arqFurtos = readdirSync(BRUTOS)
  .filter((n) => /^furtos.*\.csv$/.test(n))
  .toSorted()
if (!arqFurtos.length) throw new Error('Falta dados/brutos/furtos-*.csv. Rode "npm run baixar".')
for (const n of arqFurtos) for (const x of await ler(n)) furtos.push(x)
const homicidios = await ler('homicidios.csv')
const ultimo = roubos.reduce((m, x) => (x.mes > m ? x.mes : m), '')
const J = janelas(ultimo)

interface PorBairro {
  total: number
  u12: number
  ant12: number
  anos: Contagem
  f6: number[]
  alvos: Contagem
  fanos: Contagem
  fu12: number
  fant12: number
  ff6: number[]
  flocais: Contagem
  rua: Record<'f' | 'fa' | 'r' | 'ra', number[]>
  hanos: Contagem
  hu12: number
  hant12: number
  hf6: number[]
  h36: number
}
const B: PorBairro[] = bairros.map(() => ({
  total: 0,
  u12: 0,
  ant12: 0,
  anos: {},
  f6: [0, 0, 0, 0],
  alvos: {},
  fanos: {},
  fu12: 0,
  fant12: 0,
  ff6: [0, 0, 0, 0],
  flocais: {},
  rua: { f: [0, 0, 0, 0], fa: [0, 0, 0, 0], r: [0, 0, 0, 0], ra: [0, 0, 0, 0] },
  hanos: {},
  hu12: 0,
  hant12: 0,
  hf6: [0, 0, 0, 0],
  h36: 0,
}))

/** Conta o registro na rua por período do dia: últimos 12 meses (f, r) e os 12 anteriores (fa, ra). */
const contarRua = (b: PorBairro, x: Linha, c: 'f' | 'r') => {
  if (!x.rua) return
  const p = Math.floor(x.hora / 6)
  if (J.u12(x.mes)) b.rua[c][p]!++
  else if (J.a12(x.mes)) b.rua[`${c}a`][p]!++
}

const cidade = {
  anos: {} as Contagem,
  meses: {} as Contagem,
  horas: Array<number>(24).fill(0),
  dias: {} as Contagem,
  alvos: {} as Contagem,
  locais: {} as Contagem,
  meios: {} as Contagem,
}
let semBairro = 0
let semMatch = 0
for (const x of roubos) {
  inc(cidade.anos, x.ano)
  inc(cidade.meses, x.mes)
  if (J.u12(x.mes)) {
    cidade.horas[x.hora] = (cidade.horas[x.hora] ?? 0) + 1
    inc(cidade.dias, x.dia)
    inc(cidade.alvos, x.alvo)
    inc(cidade.locais, x.local)
    inc(cidade.meios, x.meio)
  }
  if (x.bairro === 'DESCONHECIDO') {
    semBairro++
    continue
  }
  const i = casar(x.bairro)
  if (i === undefined) {
    semMatch++
    continue
  }
  const b = B[i]!
  b.total++
  contarRua(b, x, 'r')
  inc(b.anos, x.ano)
  if (J.u12(x.mes)) {
    b.u12++
    b.f6[Math.floor(x.hora / 6)]!++
    inc(b.alvos, x.alvo)
  }
  if (J.a12(x.mes)) b.ant12++
}

const furto = {
  anos: {} as Contagem,
  meses: {} as Contagem,
  horas: Array<number>(24).fill(0),
  dias: {} as Contagem,
  locais: {} as Contagem,
  semBairro: 0,
  total: 0,
}
for (const x of furtos) {
  furto.total++
  inc(furto.anos, x.ano)
  inc(furto.meses, x.mes)
  if (J.u12(x.mes)) {
    furto.horas[x.hora] = (furto.horas[x.hora] ?? 0) + 1
    inc(furto.locais, x.local)
    inc(furto.dias, x.dia)
  }
  if (x.bairro === 'DESCONHECIDO') {
    furto.semBairro++
    continue
  }
  const i = casar(x.bairro)
  if (i === undefined) continue
  const b = B[i]!
  inc(b.fanos, x.ano)
  contarRua(b, x, 'f')
  if (J.u12(x.mes)) {
    b.fu12++
    b.ff6[Math.floor(x.hora / 6)]!++
    inc(b.flocais, x.local)
  }
  if (J.a12(x.mes)) b.fant12++
}

// Homicídios: poucos por bairro, então o painel só mostra a cidade e as regionais; no bairro, o total de 3 anos.
// Hora, dia, meio e perfil das vítimas: últimos 36 meses e só totais da cidade, nunca caso a caso.
const ini36 = somarMeses(ultimo, -35)
const FAIXAS: [string, number][] = [
  ['Até 17 anos', 17],
  ['18 a 24 anos', 24],
  ['25 a 29 anos', 29],
  ['30 a 39 anos', 39],
  ['40 a 59 anos', 59],
  ['60 anos ou mais', 999],
]
const homicidio = {
  anos: {} as Contagem,
  meses: {} as Contagem,
  horas: Array<number>(24).fill(0),
  dias: {} as Contagem,
  meios: {} as Contagem,
  locais: {} as Contagem,
  idades: {} as Contagem,
  sexo: {} as Contagem,
  n36: 0,
  semBairro: 0,
  total: 0,
}
for (const x of homicidios) {
  if (x.mes > ultimo) continue
  homicidio.total++
  inc(homicidio.anos, x.ano)
  inc(homicidio.meses, x.mes)
  const em36 = x.mes >= ini36
  if (em36) {
    homicidio.n36++
    if (!Number.isNaN(x.hora)) homicidio.horas[x.hora] = (homicidio.horas[x.hora] ?? 0) + 1
    inc(homicidio.dias, x.dia)
    inc(homicidio.meios, x.meio)
    inc(homicidio.locais, x.local)
    inc(homicidio.sexo, x.sexo)
    const fx =
      Number.isNaN(x.idade) || x.idade <= 0 ? 'Idade não informada' : FAIXAS.find(([, m]) => x.idade <= m)![0]
    inc(homicidio.idades, fx)
  }
  if (x.bairro === 'DESCONHECIDO') {
    homicidio.semBairro++
    continue
  }
  const i = casar(x.bairro)
  if (i === undefined) continue
  const b = B[i]!
  inc(b.hanos, x.ano)
  if (em36) b.h36++
  if (J.u12(x.mes)) {
    b.hu12++
    if (!Number.isNaN(x.hora)) b.hf6[Math.floor(x.hora / 6)]!++
  }
  if (J.a12(x.mes)) b.hant12++
}

const ultimos36 = (o: Contagem) =>
  Object.fromEntries(
    Object.entries(o)
      .filter(([k]) => k <= ultimo)
      .toSorted()
      .slice(-36),
  )
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const rot = (k: string) => MES[Number(k.slice(5)) - 1] + '/' + k.slice(0, 4)

const saida = {
  meta: {
    fonte: 'Sejusp-MG (REDS) e PBH',
    atualizado: rot(ultimo),
    W,
    H,
    totalBH: roubos.length,
    semBairro,
    semMatch,
    janela: `${rot(J.ini)} a ${rot(J.fim)}`,
    ultimoMes: ultimo,
    anteriorIni: somarMeses(ultimo, -23),
  },
  regionais: regs.map((g) => ({ sigla: g.sigla, nome: g.nome, area: g.area, d: caminho(g.aneis, 40) })),
  bairros: bairros.map((b, i) => {
    const x = B[i]!
    return {
      nome: b.nome,
      reg: b.reg,
      area: b.area,
      c: b.c,
      d: caminho(b.aneis, 15),
      total: x.total,
      u12: x.u12,
      ant12: x.ant12,
      anos: x.anos,
      f6: x.f6,
      alvos: top(x.alvos, 4),
      fanos: x.fanos,
      fu12: x.fu12,
      fant12: x.fant12,
      ff6: x.ff6,
      flocais: top(x.flocais, 3),
      rua: x.rua,
      hanos: x.hanos,
      hu12: x.hu12,
      hant12: x.hant12,
      hf6: x.hf6,
      h36: x.h36,
    }
  }),
  cidade: {
    ...cidade,
    alvos: top(cidade.alvos),
    locais: top(cidade.locais),
    meios: top(cidade.meios, 6),
    meses: ultimos36(cidade.meses),
  },
  furto: { ...furto, locais: top(furto.locais), meses: ultimos36(furto.meses) },
  homicidio: {
    ...homicidio,
    meios: top(homicidio.meios, 6),
    locais: top(homicidio.locais),
    idades: FAIXAS.map(([f]) => [f, homicidio.idades[f] ?? 0]),
    idadeNaoInformada: homicidio.idades['Idade não informada'] ?? 0,
    sexo: top(homicidio.sexo),
    meses: ultimos36(homicidio.meses),
  },
}

writeFileSync(SAIDA, JSON.stringify(saida))
console.log(
  `janela ${saida.meta.janela} · roubos BH ${roubos.length} · furtos BH ${furtos.length} · homicídios BH ${homicidio.total}`,
)
console.log(
  `sem bairro ${semBairro} · bairro sem correspondência ${semMatch} · ${statSync(SAIDA).size} bytes em ${SAIDA}`,
)
console.log(
  'sem regional:',
  bairros
    .filter((b) => b.reg === '??')
    .map((b) => b.nome)
    .join(', ') || 'nenhum',
)
