// Depois do `vite build`: põe em dist/index.html os textos e números que o painel escreve ao abrir, para quem não
// roda JavaScript (boa parte dos buscadores e das IAs). Roda o próprio painel.js num documento de mentira, que só
// anota o que foi escrito em cada id: assim o texto é sempre o da tela, sem uma segunda conta para manter.
import { readFileSync, writeFileSync } from 'node:fs'

const dist = (p) => new URL('./dist/' + p, import.meta.url)
const IDS = [
  'notice',
  'janela',
  'numero',
  'numero-sub',
  'veredito',
  'rank-unid',
  'ranking',
  'ficha',
  'ritmo-manchete',
  'ritmo-fonte',
  'mudou-listas',
  'quando-txt',
  'anos-tit',
  'anos-txt',
  'onde-txt',
  'st-resumo',
  'st-lista',
]

const escrito = {}
const nada = () => {}
// Elemento de mentira: aceita qualquer leitura, escrita ou chamada. Listas (querySelectorAll) vêm vazias.
const elemento = (id) =>
  new Proxy(nada, {
    get: (_, p) =>
      p === Symbol.toPrimitive
        ? () => 0
        : p === 'querySelectorAll'
          ? () => []
          : p === 'innerHTML' || p === 'textContent' || p === 'value'
            ? ''
            : elemento(),
    set: (_, p, v) => {
      if (id && (p === 'innerHTML' || p === 'textContent')) escrito[id] = String(v)
      return true
    },
    apply: () => elemento(),
  })
const documento = new Proxy(nada, {
  get: (_, p) =>
    p === 'querySelector'
      ? (s) => elemento(/^#[\w-]+$/.test(s) ? s.slice(1) : '')
      : p === 'querySelectorAll'
        ? () => []
        : elemento(),
})
Object.assign(globalThis, {
  window: { DADOS: JSON.parse(readFileSync(dist('dados/bh.json'), 'utf8')) },
  document: documento,
  location: { hash: '', pathname: '/' },
  history: { replaceState: nada },
  localStorage: { getItem: () => null },
  addEventListener: nada,
})
await import('./src/painel.js')

let html = readFileSync(dist('index.html'), 'utf8')
for (const id of IDS) {
  // Só elementos vazios ou de texto simples: o fecho é o primeiro da mesma tag
  const re = new RegExp(`(<(\\w+)[^>]*\\sid="${id}"[^>]*>)[^<]*(</\\2>)`)
  if (!escrito[id] || !re.test(html))
    throw new Error(`O painel não preencheu #${id}, ou ele sumiu do index.html`)
  html = html.replace(re, (_, abre, _tag, fecha) => abre + escrito[id] + fecha)
}
writeFileSync(dist('index.html'), html)
