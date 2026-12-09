import { describe, expect, it } from 'vitest'
import { INICIAL, escreverHash, lerHash } from './estado.ts'

describe('estado no endereço', () => {
  it('ida e volta preserva o que o link precisa', () => {
    const S = {
      ...INICIAL,
      crime: 'r' as const,
      met: 'k' as const,
      unid: 'k' as const,
      per: '2024',
      reg: 'PA',
      bairro: 'São Luiz',
    }
    expect(lerHash(escreverHash(S))).toEqual(S)
  })

  it('endereço estranho cai no padrão', () => {
    expect(lerHash('#x~v~abc~0~~')).toEqual(INICIAL)
    expect(lerHash('')).toEqual(INICIAL)
  })
})
