// Depois do `vite build`: uma página por bairro (/bairro/savassi), a lista (/bairros), o 404 e o mapa do site.
// HTML puro, sem JavaScript. As regras são as do painel: só "caiu" ou "subiu" quando a mudança é grande o bastante,
// homicídio por bairro só no total de 3 anos, e bairro com menos de 20 registros no ano fica sem página.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { faixa, sinal } from './src/lib/estatistica.ts'

const SITE = 'https://seguranca.lab31.com.br'
const MINIMO = 20
/** Falta o autor aprovar o modelo: até lá, só o mapa do site é gravado. */
const COM_BAIRROS = !!process.env.COM_BAIRROS

const fmt = (x) => Math.round(x).toLocaleString('pt-BR')
const vezes = (x) => x.toFixed(1).replace('.', ',')
const soma = (xs) => xs.reduce((a, b) => a + b, 0)
const plural = (n, um, varios) => `${fmt(n)} ${n === 1 ? um : varios}`
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
export const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const REGIONAL = {
  NT: 'Norte',
  NE: 'Nordeste',
  LE: 'Leste',
  BA: 'Barreiro',
  OE: 'Oeste',
  PA: 'Pampulha',
  VN: 'Venda Nova',
  NO: 'Noroeste',
  CS: 'Centro-Sul',
  HC: 'Hipercentro',
}
const PERIODOS = [
  'Madrugada <small>0h–6h</small>',
  'Manhã <small>6h–12h</small>',
  'Tarde <small>12h–18h</small>',
  'Noite <small>18h–24h</small>',
]
// Os nomes do painel, para os lugares mais comuns; o resto fica fora da lista
const LUGAR = {
  'VIA DE ACESSO PUBLICA': 'Na rua',
  CASA: 'Casa',
  'DROGARIA / FARMACIA': 'Farmácia',
  ONIBUS: 'Ônibus',
  'BAR / LANCHONETE / RESTAURANTE / SIMILAR': 'Bar ou restaurante',
  'OUTROS - ESTABELECIMENTOS COMERCIAIS / SERVIC': 'Outros comércios',
  'LOJA DIVERSA': 'Loja',
  'SUPERMERCADO / HIPERMERCADO': 'Supermercado',
  'SHOPPING CENTER': 'Shopping',
  ESTACIONAMENTO: 'Estacionamento',
}
const ALVO = {
  Transeunte: 'Pessoa na rua',
  'Estabelecimento Comercial': 'Comércio',
  Residência: 'Casa',
  'Transporte Coletivo': 'Ônibus',
  Cargas: 'Carga',
  'Instituição Financeira': 'Banco',
  Outros: 'Outros',
}
const TIPOS = {
  furto: { um: 'furto', varios: 'furtos', u: 'fu12', a: 'fant12', p: 'ff6', anos: 'fanos', cidade: 'furto' },
  roubo: { um: 'roubo', varios: 'roubos', u: 'u12', a: 'ant12', p: 'f6', anos: 'anos', cidade: 'cidade' },
}

export const registros = (b) => (b.fu12 || 0) + (b.u12 || 0)
export const comPagina = (D) => D.bairros.filter((b) => registros(b) >= MINIMO)

/** "Caiu 28% em relação…", "Manteve…" ou "Poucos registros para comparar", como no painel. */
export function mudanca(u, a) {
  const f = faixa(u, a)
  const s = sinal(f)
  if (s === null) return 'Poucos registros para comparar com o ano anterior'
  const pct = Math.abs(Math.round(f.v * 100))
  return `${s < 0 ? `Caiu ${pct}%` : s > 0 ? `Subiu ${pct}%` : 'Manteve'} em relação aos 12 meses anteriores`
}

const barras = (pares, total) => {
  const max = Math.max(...pares.map((p) => p[1]), 1)
  return `<ul class="barras">${pares.map(([n, v]) => `<li class="${v === max ? 'top' : ''}"><span>${n}</span><span class="tr"><i style="width:${(v / max) * 100}%"></i></span><span>${total ? Math.round((v / total) * 100) + '%' : fmt(v)}</span></li>`).join('')}</ul>`
}
const cadaTanto = (u) => {
  const h = (365 * 24) / u
  return h < 1
    ? `${Math.round(h * 60)} min`
    : h < 48
      ? `${Math.round(h)} horas`
      : `${Math.round(h / 24)} dias`
}
/** Registros da cidade nos últimos 12 meses, com os que não trazem o bairro (como no painel). */
const daCidade = (D, t) =>
  soma(
    Object.entries(D[t.cidade].meses)
      .toSorted()
      .slice(-12)
      .map((x) => x[1]),
  )

function cartao(D, b, t) {
  const u = b[t.u] || 0
  const partes = [
    `<div><h2>${t.varios[0].toUpperCase() + t.varios.slice(1)}</h2></div>`,
    `<div><p class="big-n">${fmt(u)} <small>${u === 1 ? t.um : t.varios} em 12 meses</small></p><p class="mudanca">${mudanca(u, b[t.a] || 0)}</p></div>`,
  ]
  if (u) {
    const v = u / Math.max(b.area, 0.05) / (daCidade(D, t) / soma(D.regionais.map((r) => r.area)))
    const [n, frase] =
      v >= 1.15
        ? [vezes(v) + ' vezes', 'mais registros por km² que a média da cidade']
        : v <= 0.87
          ? [vezes(1 / Math.max(v, 0.01)) + ' vezes', 'menos registros por km² que a média da cidade']
          : ['Na média', 'da cidade, em registros por km²']
    partes.push(
      `<div class="fatos"><div><b>A cada ${cadaTanto(u)}</b>um ${t.um} é registrado aqui, em média</div><div><b>${n}</b>${frase}</div></div>`,
    )
    // Com poucos registros, a divisão por período e lugar não diz nada
    if (u >= MINIMO) {
      partes.push(
        `<div><p class="rotulo">Período do dia · 12 meses</p>${barras(
          PERIODOS.map((nome, i) => [nome, b[t.p][i]]),
          soma(b[t.p]),
        )}</div>`,
      )
      const [titulo, lista, nomes] =
        t === TIPOS.furto ? ['Onde acontece', b.flocais, LUGAR] : ['Quem foi roubado', b.alvos, ALVO]
      const mais = (lista || []).filter(([l]) => nomes[l]).slice(0, 3)
      if (mais.length)
        partes.push(
          `<div><p class="rotulo">${titulo}</p>${barras(
            mais.map(([l, x]) => [nomes[l], x]),
            u,
          )}</div>`,
        )
    }
  }
  const anos = Object.keys(D[t.cidade].anos).toSorted().slice(-6, -1)
  partes.push(
    `<div><p class="rotulo">Ano a ano</p>${barras(anos.map((a) => [a, b[t.anos]?.[a] || 0]))}</div>`,
  )
  return `<section class="ficha">${partes.join('')}</section>`
}

const links = (bs) =>
  `<ul>${bs.map((b) => `<li><a href="/bairro/${slug(b.nome)}">${b.nome}</a></li>`).join('')}</ul>`

export function paginaDoBairro(D, b, todos) {
  const longe = (x) => Math.hypot(x.c[0] - b.c[0], x.c[1] - b.c[1])
  const perto = todos
    .filter((x) => x !== b)
    .toSorted((x, y) => longe(x) - longe(y))
    .slice(0, 10)
  const h = b.h36 || 0
  return `<p class="passo">Bairro · Regional ${REGIONAL[b.reg]}</p>
<h1>${b.nome}</h1>
<p class="lead">Registros da polícia nos últimos 12 meses, de ${D.meta.janela}.</p>
<div class="fichas">${cartao(D, b, TIPOS.furto)}${cartao(D, b, TIPOS.roubo)}</div>
<section class="ficha so-uma"><div><h2>Homicídios</h2></div><div><p class="big-n">${fmt(h)} <small>${h === 1 ? 'homicídio' : 'homicídios'} nos últimos 3 anos</small></p><p class="mudanca">Por bairro os números são pequenos: um caso a mais ou a menos muda tudo. Por isso não comparamos bairros nem anos aqui.</p></div></section>
<p class="fonte">Contamos registros, não todos os crimes: muito furto nunca chega à polícia, e onde passa mais gente aparecem mais registros. Não é uma nota de segurança do bairro. Fonte: Sejusp-MG (REDS) e Prefeitura de BH, até ${D.meta.atualizado}.</p>
<section class="outros"><h2>Bairros próximos</h2>${links(perto)}<ul><li><a href="/bairros">Todos os bairros</a></li></ul></section>`
}

export function descricao(D, b) {
  const h = b.h36 || 0
  return `${b.nome}, regional ${REGIONAL[b.reg]} de Belo Horizonte: ${plural(b.fu12 || 0, 'furto', 'furtos')} e ${plural(b.u12 || 0, 'roubo', 'roubos')} registrados de ${D.meta.janela}, e ${plural(h, 'homicídio', 'homicídios')} em 3 anos. Dados da Sejusp-MG.`
}

/** Troca título, descrição e endereço do molde. Sem `url`, a página pede para não ser indexada. */
export function montar(molde, titulo, desc, url, miolo, noMapa = '/') {
  let html = molde
  const troca = (re, v) => {
    if (!re.test(html)) throw new Error('bairro.html mudou: não achei ' + re)
    html = html.replace(re, () => v)
  }
  troca(/<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`)
  troca(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${esc(desc)}" />`,
  )
  troca(/<meta\s+property="og:title"\s+content="[^"]*"/, `<meta property="og:title" content="${esc(titulo)}"`)
  troca(
    /<meta\s+property="og:description"\s+content="[^"]*"/,
    `<meta property="og:description" content="${esc(desc)}"`,
  )
  troca(
    /<meta\s+property="og:url"\s+content="[^"]*"/,
    `<meta property="og:url" content="${url ?? SITE + '/'}"`,
  )
  troca(
    /<link rel="canonical"[^>]*>/,
    url ? `<link rel="canonical" href="${url}" />` : '<meta name="robots" content="noindex" />',
  )
  troca(/<a class="botao" href="\/">/, `<a class="botao" href="${noMapa}">`)
  troca(/<!--pronto-->/, miolo)
  return html
}

const dist = (p) => new URL('./dist/' + p, import.meta.url)
const porNome = (x, y) => x.nome.localeCompare(y.nome, 'pt')

function gerar() {
  const mapa = (urls) =>
    writeFileSync(
      dist('sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`,
    )
  const molde = readFileSync(dist('bairro.html'), 'utf8')
  rmSync(dist('bairro.html'))
  if (!COM_BAIRROS) return mapa(['/'])

  const D = JSON.parse(readFileSync(dist('dados/bh.json'), 'utf8'))
  const todos = comPagina(D)
  mkdirSync(dist('bairro'), { recursive: true })
  for (const b of todos) {
    const url = '/bairro/' + slug(b.nome)
    writeFileSync(
      dist(url.slice(1) + '.html'),
      montar(
        molde,
        `${b.nome}, BH: furtos, roubos e homicídios · Segurança em BH`,
        descricao(D, b),
        SITE + url,
        paginaDoBairro(D, b, todos),
        '/#b=' + encodeURIComponent(b.nome),
      ),
    )
  }
  writeFileSync(
    dist('bairros.html'),
    montar(
      molde,
      'Bairros de Belo Horizonte · Segurança em BH',
      'Furtos, roubos e homicídios registrados em cada bairro de Belo Horizonte, por regional, com dados da Sejusp-MG.',
      SITE + '/bairros',
      `<h1>Bairros de Belo Horizonte</h1><p class="lead">Os que tiveram pelo menos ${MINIMO} registros em 12 meses. Com menos que isso, os números não dizem muito; eles estão no mapa.</p>${Object.entries(
        REGIONAL,
      )
        .toSorted((x, y) => x[1].localeCompare(y[1], 'pt'))
        .map(
          ([s, n]) =>
            `<section class="outros"><h2>${n}</h2>${links(todos.filter((b) => b.reg === s).toSorted(porNome))}</section>`,
        )
        .join('')}`,
    ),
  )
  writeFileSync(
    dist('404.html'),
    montar(
      molde,
      'Página não encontrada · Segurança em BH',
      'O endereço pode ter mudado.',
      null,
      '<h1>Página não encontrada</h1><p class="lead">O endereço pode ter mudado.</p><p><a class="botao" href="/bairros">Ver todos os bairros</a></p>',
    ),
  )
  mapa(['/', '/bairros', ...todos.map((b) => '/bairro/' + slug(b.nome))])
}
if (process.argv[1]?.endsWith('bairros.mjs')) gerar()
