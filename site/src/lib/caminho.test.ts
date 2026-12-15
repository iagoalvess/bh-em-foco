import { describe, expect, it } from 'vitest'
import { bairrosNoCaminho } from './caminho.ts'

const quadrado = (nome: string, x: number, y: number, l = 20) => ({
  nome,
  c: [x + l / 2, y + l / 2] as [number, number],
  d: `M${x} ${y}L${x + l} ${y}L${x + l} ${y + l}L${x} ${y + l}L${x} ${y}Z`,
})
// A B C em linha; D abaixo de B; "fresta" é estreita demais para contar
const [A, B, C, D] = [quadrado('A', 0, 0), quadrado('B', 20, 0), quadrado('C', 43, 0), quadrado('D', 20, 20)]
const fresta = quadrado('fresta', 40, 8.5, 3)
const todos = [C!, D!, fresta, B!, A!]
const nomes = (...p: (typeof A)[]) => bairrosNoCaminho(todos, p as typeof todos).map((b) => b.nome)

describe('bairrosNoCaminho', () => {
  it('lista os bairros cruzados na ordem do caminho, nos dois sentidos', () => {
    expect(nomes(A, C)).toEqual(['A', 'B', 'C'])
    expect(nomes(C, A)).toEqual(['C', 'B', 'A'])
  })
  it('passa pela parada do meio', () => {
    expect(nomes(A, D, C)).toContain('D')
    expect(nomes(A, D, C).at(-1)).toBe('C')
  })
  it('saída e chegada iguais dão um bairro só', () => {
    expect(nomes(A, A)).toEqual(['A'])
  })
})
