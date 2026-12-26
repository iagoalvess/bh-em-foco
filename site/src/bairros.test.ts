import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
// @ts-expect-error -- script de build, sem tipos
import { comPagina, descricao, montar, mudanca, paginaDoBairro, registros } from '../bairros.mjs'
import { slug } from './lib/link.ts'

type Bairro = { nome: string }
const D = JSON.parse(readFileSync(new URL('../public/dados/bh.json', import.meta.url), 'utf8'))
const todos: Bairro[] = comPagina(D)

test('só bairro com registros suficientes tem página, cada um no seu endereço', () => {
  expect(todos.every((b) => registros(b) >= 20)).toBe(true)
  expect(new Set(todos.map((b) => slug(b.nome))).size).toBe(todos.length)
  expect(slug('Santa Efigênia')).toBe('santa-efigenia')
})

test('a mudança segue a regra do painel', () => {
  expect(mudanca(100, 200)).toMatch(/^Caiu 50%/)
  expect(mudanca(100, 104)).toMatch(/^Manteve/)
  expect(mudanca(4, 2)).toMatch(/^Poucos registros/)
})

test('nenhuma página sai com dado quebrado', () => {
  for (const b of todos)
    expect(paginaDoBairro(D, b, todos) + descricao(D, b)).not.toMatch(/undefined|NaN|Infinity|null/)
})

test('o molde aceita todas as trocas, e acusa se mudar', () => {
  const molde = readFileSync(new URL('../bairro.html', import.meta.url), 'utf8')
  const html = montar(molde, 'T', 'D', 'https://seguranca.lab31.com.br/bairro/savassi', 'miolo')
  expect(html).toContain('<link rel="canonical" href="https://seguranca.lab31.com.br/bairro/savassi" />')
  expect(() => montar('<title>só</title>', 'T', 'D', null, '')).toThrow('bairro.html mudou')
})
