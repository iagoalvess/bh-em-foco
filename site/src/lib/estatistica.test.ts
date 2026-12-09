import { describe, expect, it } from 'vitest'
import { faixa, modelo, sinal } from './estatistica.ts'

describe('faixa e sinal', () => {
  it('mudança grande num número grande é real', () => {
    const f = faixa(1200, 1000)!
    expect(f.v).toBeCloseTo(0.2)
    expect(f.lo).toBeCloseTo(0.1, 1)
    expect(f.hi).toBeCloseTo(0.31, 1)
    expect(sinal(f)).toBe(1)
  })

  it('a mesma porcentagem num número pequeno é oscilação', () => {
    expect(sinal(faixa(9, 4))).toBe(0)
    expect(sinal(faixa(6574, 8136))).toBe(-1)
  })

  it('sem base de comparação, não compara', () => {
    expect(faixa(5, 3)).toBeNull()
    expect(faixa(20, 0)).toBeNull()
    expect(faixa(20, null)).toBeNull()
    expect(sinal(null)).toBeNull()
  })

  it('queda para zero ainda é comparável', () => {
    expect(sinal(faixa(0, 30))).toBe(-1)
  })
})

describe('modelo', () => {
  it('recupera tendência e época do ano de uma série sem ruído', () => {
    // −10% ao ano e fevereiro 20% acima do resto
    const meses: [string, number][] = Array.from({ length: 36 }, (_, i) => {
      const mes = ((i % 12) + 1).toString().padStart(2, '0')
      return [`${2023 + Math.floor(i / 12)}-${mes}`, 1000 * 0.9 ** (i / 12) * (mes === '02' ? 1.2 : 1)]
    })
    // um pouco de ruído para o desvio não ser zero
    meses.forEach((m, i) => (m[1] *= 1 + (i % 2 ? 0.01 : -0.01)))
    const M = modelo(meses)
    expect(M.ano).toBeCloseTo(-0.1, 2)
    expect(M.epoca(1)).toBeGreaterThan(M.epoca(0) + 0.15)
    expect(Math.abs(M.z(20))).toBeLessThan(1.96)
    expect(M.min(36)).toBeLessThan(M.esperado(36))
    expect(M.max(36)).toBeGreaterThan(M.esperado(36))
  })
})
