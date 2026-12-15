// "No seu caminho": os bairros cruzados pela linha entre a saída e a chegada.
import type { Bairro } from './tipos.ts'

type Ponto = [number, number]
type Area = Pick<Bairro, 'nome' | 'c' | 'd'>

/** Anéis do contorno no formato do gerador ("M1 2L3 4Z"). */
const aneis = (d: string): Ponto[][] =>
  d
    .split('Z')
    .filter(Boolean)
    .map((a) =>
      a
        .slice(1)
        .split('L')
        .map((p) => p.split(' ').map(Number) as Ponto),
    )

function dentro([x, y]: Ponto, r: Ponto[]): boolean {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i]!
    const [xj, yj] = r[j]!
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

/** Trecho mínimo para contar como "passa por": 1 unidade do mapa ≈ 22 m, então cerca de 110 m. */
const TRECHO = 5

/**
 * Bairros na ordem em que a linha que liga os centros das paradas passa por eles.
 * ponytail: linha reta entre paradas, não rota pelas ruas; o dado é por bairro e a rota exigiria mandar
 * o trajeto da pessoa para um serviço externo. Quem quiser ajustar usa a parada do meio.
 */
export function bairrosNoCaminho<T extends Area>(bairros: T[], paradas: T[]): T[] {
  const formas = bairros.map((b) => [b, aneis(b.d)] as const)
  const ordem = new Set<T>(paradas.slice(0, 1))
  for (let i = 1; i < paradas.length; i++) {
    const [x1, y1] = paradas[i - 1]!.c
    const [x2, y2] = paradas[i]!.c
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1))
    const passos = new Map<T, number>()
    for (let k = 0; k <= n; k++) {
      const p: Ponto = [x1 + ((x2 - x1) * k) / (n || 1), y1 + ((y2 - y1) * k) / (n || 1)]
      const b = formas.find(([, rs]) => rs.some((r) => dentro(p, r)))?.[0]
      if (b) passos.set(b, (passos.get(b) ?? 0) + 1)
    }
    for (const [b, t] of passos) if (t >= TRECHO && !paradas.includes(b)) ordem.add(b)
    ordem.add(paradas[i]!)
  }
  return [...ordem]
}
