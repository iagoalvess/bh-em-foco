import { describe, expect, it } from 'vitest'
import { aneis, casarBairros, janelas, lerCsv, norm, somarMeses } from './util.ts'

describe('norm', () => {
  it('casa nomes escritos de jeitos diferentes nas duas bases', () => {
    expect(norm('Vila Santo Antônio Barroquinha')).toBe('SANTO ANTONIO BARROQUINHA')
    expect(norm('BAIRRO  São Luíz')).toBe('SAO LUIZ')
    expect(norm('Alípio de Melo')).toBe(norm('ALIPIO DE MELO'))
  })
})

describe('casarBairros', () => {
  it('prefere o nome exato e só usa o nome sem prefixo quando não há ambiguidade', () => {
    const casar = casarBairros(['Paraíso', 'Vila Paraíso', 'Santo Antônio Barroquinha'])
    expect(casar('PARAISO')).toBe(0)
    expect(casar('VILA PARAISO')).toBe(1)
    expect(casar('VILA SANTO ANTONIO BARROQUINHA')).toBe(2)
    expect(casar('BAIRRO PARAISO')).toBeUndefined()
    expect(casar('INEXISTENTE')).toBeUndefined()
  })
})

describe('lerCsv', () => {
  it('lê CSV com ";" e BOM', () => {
    expect(lerCsv('﻿A;B\r\n1;2\n3;4\n')).toEqual([
      { A: '1', B: '2' },
      { A: '3', B: '4' },
    ])
  })
})

describe('aneis', () => {
  it('extrai o anel externo de cada polígono de um MULTIPOLYGON', () => {
    expect(aneis('MULTIPOLYGON (((0 0, 1 0, 1 1, 0 0)), ((5 5, 6 5, 6 6, 5 5)))')).toHaveLength(2)
  })
})

describe('janelas', () => {
  it('monta os 12 meses e os 12 anteriores atravessando a virada do ano', () => {
    expect(somarMeses('2026-01', -1)).toBe('2025-12')
    const j = janelas('2026-10')
    expect(j.ini).toBe('2025-11')
    expect(j.u12('2025-11') && j.u12('2026-10')).toBe(true)
    expect(j.u12('2025-10')).toBe(false)
    expect(j.a12('2024-11') && j.a12('2025-10')).toBe(true)
    expect(j.a12('2025-11')).toBe(false)
  })
})
