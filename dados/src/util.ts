// Peças puras do gerador: leitura de CSV, geometria e janelas de tempo.

export type Ponto = [number, number]

/** Nome comparável: sem acento, maiúsculo, só letras e números. */
export const exato = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Nome comparável e sem prefixos como "Vila" ou "Bairro" (a Sejusp às vezes omite, às vezes acrescenta). */
export const norm = (s: string): string =>
  exato(s)
    .replace(/^(BAIRRO|VILA|CONJUNTO|JARDIM|DOS|DAS|DO|DA|DE) /, '')
    .trim()

/**
 * Casa o bairro escrito pela Sejusp com o bairro da PBH: primeiro o nome exato; sem ele, o nome sem prefixo,
 * mas só se esse nome sem prefixo apontar para um único bairro ("Vila Paraíso" e "Paraíso" são bairros diferentes).
 */
export function casarBairros(nomes: string[]): (escrito: string) => number | undefined {
  const porExato = new Map(nomes.map((n, i) => [exato(n), i]))
  const porNorm = new Map<string, number | null>()
  nomes.forEach((n, i) => {
    const k = norm(n)
    porNorm.set(k, porNorm.has(k) ? null : i)
  })
  return (escrito) => porExato.get(exato(escrito)) ?? porNorm.get(norm(escrito)) ?? undefined
}

/** CSV separado por ";" com cabeçalho, como os da PBH. */
export function lerCsv(texto: string): Record<string, string>[] {
  const linhas = texto.replace(/^﻿/, '').split(/\r?\n/).filter(Boolean)
  const cab = (linhas[0] ?? '').split(';')
  return linhas.slice(1).map((l) => Object.fromEntries(l.split(';').map((v, i) => [cab[i] ?? String(i), v])))
}

/** Anéis externos de um WKT POLYGON/MULTIPOLYGON. */
export const aneis = (wkt: string): Ponto[][] =>
  [...wkt.matchAll(/\(\(([^()]+)\)/g)].map((m) =>
    (m[1] ?? '').split(',').map((p) => {
      const [x, y] = p.trim().split(/\s+/).map(Number)
      return [x ?? 0, y ?? 0] as Ponto
    }),
  )

/** Douglas-Peucker. */
export function simplificar(pts: Ponto[], tol: number): Ponto[] {
  if (pts.length < 4) return pts
  const manter = new Uint8Array(pts.length)
  manter[0] = manter[pts.length - 1] = 1
  const pilha: [number, number][] = [[0, pts.length - 1]]
  while (pilha.length) {
    const [a, b] = pilha.pop()!
    const [x1, y1] = pts[a]!
    const [x2, y2] = pts[b]!
    const dx = x2 - x1
    const dy = y2 - y1
    const len = Math.hypot(dx, dy) || 1
    let md = 0
    let mi = -1
    for (let i = a + 1; i < b; i++) {
      const [x, y] = pts[i]!
      const d = Math.abs(dy * x - dx * y + x2 * y1 - y2 * x1) / len
      if (d > md) {
        md = d
        mi = i
      }
    }
    if (md > tol) {
      manter[mi] = 1
      pilha.push([a, mi], [mi, b])
    }
  }
  return pts.filter((_, i) => manter[i])
}

/** Anel fechado: simplifica as duas metades, senão o Douglas-Peucker colapsa num ponto. */
export function simplificarAnel(r: Ponto[], tol: number): Ponto[] {
  const m = r.length >> 1
  return [...simplificar(r.slice(0, m + 1), tol), ...simplificar(r.slice(m), tol).slice(1)]
}

export function dentro([x, y]: Ponto, r: Ponto[]): boolean {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i]!
    const [xj, yj] = r[j]!
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

export function centroide(r: Ponto[]): Ponto {
  let a = 0
  let cx = 0
  let cy = 0
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xj, yj] = r[j]!
    const [xi, yi] = r[i]!
    const f = xj * yi - xi * yj
    a += f
    cx += (xj + xi) * f
    cy += (yj + yi) * f
  }
  return [cx / (3 * a), cy / (3 * a)]
}

/** Mês "AAAA-MM" deslocado em n meses. */
export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number)
  const t = (a ?? 0) * 12 + (m ?? 1) - 1 + n
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}

/** As duas janelas de 12 meses: a última (terminando em `ultimo`) e a anterior a ela. */
export function janelas(ultimo: string) {
  const ini = somarMeses(ultimo, -11)
  const antIni = somarMeses(ultimo, -23)
  const antFim = somarMeses(ultimo, -12)
  return {
    ini,
    fim: ultimo,
    u12: (k: string) => k >= ini && k <= ultimo,
    a12: (k: string) => k >= antIni && k <= antFim,
  }
}
