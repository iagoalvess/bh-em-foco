import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { escreverLink, lerLink, slug } from './link.ts'

const D = JSON.parse(readFileSync(new URL('../../public/dados/bh.json', import.meta.url), 'utf8'))
const inicio = {
  tipo: 'f',
  per: '12m',
  met: 'mais',
  hora: 3,
  unid: 'total',
  todos: false,
  reg: null,
  bairro: null,
}
const abrir = (hash: string) => ({ ...inicio, ...lerLink(hash, D) })

test('o link antigo abre a mesma tela e vira um que dá para ler', () => {
  for (const [antigo, novo] of [
    ['', ''],
    ['#b=Savassi', '#furtos&bairro=savassi'],
    ['#t=r&b=Santa+Efig%C3%AAnia', '#roubos&bairro=santa-efigenia'],
    ['#t=h', '#homicidios'],
    ['#t=r&p=2025&u=km&r=CS', '#roubos&regional=centro-sul&ano=2025&por=km2'],
    ['#m=hora&h=0&todos=1', '#furtos&hora=madrugada&ver=bairros'],
  ] as const) {
    expect(escreverLink(abrir(antigo), D)).toBe(novo)
    expect(abrir(novo)).toEqual(abrir(antigo))
  }
})

test('ignora o que não existe', () => {
  for (const h of ['#roubo', '#furtos&bairro=nao-existe&hora=cedo&ano=ontem', '#t=x&b=Nada&m=hora&h=9'])
    expect(abrir(h)).toEqual(inicio)
})

test('cada bairro e cada regional tem o seu nome no endereço', () => {
  for (const xs of [D.bairros, D.regionais] as { nome: string }[][])
    expect(new Set(xs.map((x) => slug(x.nome))).size).toBe(xs.length)
})
