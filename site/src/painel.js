// Painel do Segurança em BH, sem framework: cada parte é redesenhada inteira a cada mudança de estado.
// Por isso os eventos usam elemento.onclick = ... (o novo substitui o anterior; addEventListener acumularia).
import { bairrosNoCaminho as noCaminho } from './lib/caminho.ts'
import { faixa as faixaProvavel, modelo, sinal } from './lib/estatistica.ts'

const D = window.DADOS
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const fmt = (x) => Math.round(x).toLocaleString('pt-BR')
const cap = (s) =>
  s
    .toLowerCase()
    .replace(/(^|[\s\-/])\S/g, (m) => m.toUpperCase())
    .replace(/ (De|Da|Do|Dos|Das|E) /g, (m) => m.toLowerCase())
const semAcento = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
const soma = (xs) => xs.reduce((a, b) => a + b, 0)
const REG = Object.fromEntries(D.regionais.map((r) => [r.sigla, cap(r.nome)]))
const PER = [
  ['Madrugada', '0h–6h'],
  ['Manhã', '6h–12h'],
  ['Tarde', '12h–18h'],
  ['Noite', '18h–24h'],
]
const LOCAL = {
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
const nomeLocal = (s) => LOCAL[s] ?? cap(s).replace(/ - .*/, '')
const ALVO = {
  Transeunte: 'Pessoa na rua',
  'Estabelecimento Comercial': 'Comércio',
  Residência: 'Casa',
  'Transporte Coletivo': 'Ônibus',
  Cargas: 'Carga',
  'Instituição Financeira': 'Banco',
  Outros: 'Outros',
}
const nomeAlvo = (s) => ALVO[s] ?? cap(s)
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const mesNome = (m) => `${MES[+m.slice(5) - 1]}/${m.slice(2, 4)}`
const ANO_ATUAL = '2026'
const K = {
  f: { u: 'fu12', a: 'fant12', p: 'ff6', anos: 'fanos', loc: 'flocais', nome: 'furtos', um: 'furto' },
  r: { u: 'u12', a: 'ant12', p: 'f6', anos: 'anos', loc: null, nome: 'roubos', um: 'roubo' },
  h: { u: 'hu12', a: 'hant12', p: 'hf6', anos: 'hanos', loc: null, nome: 'homicídios', um: 'homicídio' },
}
const k = () => K[S.tipo]
const CID = { f: 'furto', r: 'cidade', h: 'homicidio' }
const cid = () => D[CID[S.tipo]]
// Homicídios: poucos por bairro (a maioria tem 0, 1 ou 2 por ano). O painel fica nas regionais e na cidade,
// sem ranking nem mapa de bairros; no bairro, só o total de 3 anos.
const H = () => S.tipo === 'h'

/* ---------- Estado, guardado no link (menos o caminho, que é só da página) ---------- */
const S = {
  tipo: 'f',
  per: '12m',
  met: 'mais',
  hora: 3,
  unid: 'total',
  todos: false,
  reg: null,
  bairro: null,
  pag: 0,
  zoom: 1,
}
;(function lerLink() {
  const p = new URLSearchParams(location.hash.slice(1))
  if (K[p.get('t')]) S.tipo = p.get('t')
  if (p.get('p') && /^\d{4}$/.test(p.get('p'))) S.per = p.get('p')
  if (p.get('m') === 'hora') S.met = 'hora'
  if (p.get('h') && +p.get('h') >= 0 && +p.get('h') < 4) S.hora = +p.get('h')
  if (p.get('u') === 'km') S.unid = 'km'
  if (p.get('todos')) S.todos = true
  const b = D.bairros.find((x) => x.nome === p.get('b'))
  if (b) {
    S.reg = b.reg
    S.bairro = b.nome
  } else if (REG[p.get('r')]) S.reg = p.get('r')
})()
function gravarLink() {
  const p = new URLSearchParams()
  if (S.tipo !== 'f') p.set('t', S.tipo)
  if (S.per !== '12m') p.set('p', S.per)
  if (S.met === 'hora') {
    p.set('m', 'hora')
    p.set('h', S.hora)
  }
  if (S.unid === 'km') p.set('u', 'km')
  if (S.todos) p.set('todos', '1')
  if (S.bairro) p.set('b', S.bairro)
  else if (S.reg) p.set('r', S.reg)
  history.replaceState(null, '', p.toString() ? '#' + p : location.pathname)
}

/* ---------- Contas ---------- */
// O que o mapa e o ranking contam agora: 12 meses (ou um período do dia), ou um ano.
const horaAtiva = () => S.met === 'hora' && S.per === '12m'
function cur(b) {
  if (S.per !== '12m') return (b[k().anos] || {})[S.per] || 0
  if (horaAtiva()) return (b[k().p] || [])[S.hora] || 0
  return b[k().u] || 0
}
// Com o que comparar: 12 meses anteriores, ou o ano anterior (o ano em andamento não se compara).
function ant(b) {
  if (S.per === ANO_ATUAL) return null
  if (S.per !== '12m') return (b[k().anos] || {})[S.per - 1] ?? null
  return b[k().a] || 0
}
const u12 = (b) => b[k().u] || 0
const dens = (u, area) => u / Math.max(area, 0.05)
const medida = (u, area) => (S.unid === 'km' ? dens(u, area) : u)

function agrega(bs) {
  const p = [0, 1, 2, 3].map((i) => soma(bs.map((b) => (b[k().p] || [])[i] || 0)))
  const loc = {},
    alvos = {}
  if (k().loc) bs.forEach((b) => (b[k().loc] || []).forEach(([l, n]) => (loc[l] = (loc[l] || 0) + n)))
  if (S.tipo === 'r') bs.forEach((b) => (b.alvos || []).forEach(([l, n]) => (alvos[l] = (alvos[l] || 0) + n)))
  const antes = bs.map(ant)
  return {
    u: soma(bs.map(cur)),
    a: antes.every((x) => x === null) ? null : soma(antes.map((x) => x || 0)),
    u12: soma(bs.map(u12)),
    area: soma(bs.map((b) => b.area)),
    p,
    loc: Object.entries(loc).toSorted((x, y) => y[1] - x[1]),
    alvos: Object.entries(alvos).toSorted((x, y) => y[1] - x[1]),
  }
}
const regiao = (s) => ({
  ...agrega(D.bairros.filter((b) => b.reg === s)),
  area: D.regionais.find((r) => r.sigla === s).area,
})
// O total da cidade inclui os registros sem bairro (que ficam fora do mapa e das regionais)
const maisMeses = (m, n) => {
  const t = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}
function cidade() {
  const g = agrega(D.bairros)
  if (horaAtiva()) return g
  const c = cid(),
    fim = D.meta.ultimoMes
  const entre = (a, b) =>
    soma(
      Object.entries(c.meses)
        .filter(([m]) => m >= a && m <= b)
        .map(([, v]) => v),
    )
  if (S.per === '12m') {
    g.u = entre(maisMeses(fim, -11), fim)
    g.a = entre(maisMeses(fim, -23), maisMeses(fim, -12))
  } else {
    g.u = c.anos[S.per] || 0
    g.a = S.per === ANO_ATUAL ? null : (c.anos[S.per - 1] ?? null)
  }
  return g
}

// A estatística decide por trás; a tela só mostra a conclusão (regra do GOSTO.md).
// ponytail: aproximação de Poisson (|u−a| > 1,96·√(u+a)); o site real usa lib/estatistica.ts.
function mudou(u, a) {
  if (a === null)
    return {
      s: '·',
      t: S.per === ANO_ATUAL ? 'Ano em andamento: sem comparação' : 'Sem ano anterior para comparar',
      real: false,
    }
  const f = faixaProvavel(u, a),
    s = sinal(f)
  if (s === null) return { s: '·', t: 'Poucos registros para comparar', real: false }
  const pct = Math.round(f.v * 100)
  if (s) return { s: s < 0 ? '↓' : '↑', t: s < 0 ? `Caiu ${-pct}%` : `Subiu ${pct}%`, real: true, pct }
  return { s: '→', t: 'Manteve', real: false, pct }
}
const dir = (m) => (m.s === '↓' ? 'cai' : m.s === '↑' ? 'sobe' : '')
const contra = () => (S.per === '12m' ? 'em relação aos 12 meses anteriores' : `em relação a ${S.per - 1}`)
const quando = () =>
  S.per === '12m'
    ? horaAtiva()
      ? `${PER[S.hora][0].toLowerCase()}, em 12 meses`
      : 'em 12 meses'
    : S.per === ANO_ATUAL
      ? `em ${S.per} (até ${D.meta.atualizado.split('/')[0]})`
      : `em ${S.per}`

/* ---------- Fotos do lugar: só onde há foto de verdade; senão, a da cidade ---------- */
const FOTO = '/fotos/'
const FOTOS = {
  BH: ['parque', 'Parque Municipal'],
  CS: ['savassi', 'Praça da Savassi'],
  HC: ['estacao', 'Praça da Estação'],
  PA: ['igrejinha', 'Igreja de São Francisco de Assis, Pampulha'],
}
const fotoDe = (s) => FOTOS[s] ?? FOTOS.BH
const urlFoto = (f) => `${FOTO}${f}.webp`
$('#faixa').style.setProperty('--foto', `url(${urlFoto('estacao')})`)

/* ---------- Busca reaproveitada (painel e caminho) ---------- */
function ligarBusca(raiz, aoEscolher) {
  const input = $('input', raiz),
    lista = $('.matches', raiz)
  let achados = [],
    sel = 0
  const desenhar = () => {
    const q = semAcento(input.value.trim())
    if (!q) {
      achados = []
      lista.innerHTML = ''
      input.ariaExpanded = 'false'
      return
    }
    const com = D.bairros.filter((b) => semAcento(b.nome).includes(q))
    achados = [
      ...com.filter((b) => semAcento(b.nome).startsWith(q)),
      ...com.filter((b) => !semAcento(b.nome).startsWith(q)),
    ].slice(0, 8)
    sel = 0
    lista.innerHTML = achados.length
      ? achados
          .map((b, i) => {
            const n = semAcento(b.nome).indexOf(q)
            return `<div role="option" data-i="${i}" aria-selected="${i === sel}"><span>${b.nome.slice(0, n)}<b>${b.nome.slice(n, n + q.length)}</b>${b.nome.slice(n + q.length)}</span><small>${REG[b.reg]}</small></div>`
          })
          .join('')
      : '<p style="padding:10px 14px;font-size:14px;color:var(--texto-2)">Nenhum bairro com esse nome.</p>'
    input.ariaExpanded = String(achados.length > 0)
  }
  const escolher = (b) => {
    if (!b) return
    lista.innerHTML = ''
    input.blur()
    aoEscolher(b, input)
  }
  input.oninput = desenhar
  input.onfocus = () => input.select()
  input.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + achados.length) % (achados.length || 1)
      $$('[role=option]', lista).forEach((o, i) => (o.ariaSelected = String(i === sel)))
    } else if (e.key === 'Enter') escolher(achados[sel])
    else if (e.key === 'Escape') {
      lista.innerHTML = ''
    }
  }
  input.onblur = () =>
    setTimeout(() => {
      lista.innerHTML = ''
    }, 150)
  lista.onmousedown = (e) => {
    const o = e.target.closest('[role=option]')
    if (o) {
      e.preventDefault()
      escolher(achados[+o.dataset.i])
    }
  }
}
ligarBusca($('[data-busca=painel]'), (b, input) => {
  input.value = ''
  abrirBairro(b, true)
})

/* ---------- Controles ---------- */
$$('[data-tipo]').forEach(
  (b) =>
    (b.onclick = () => {
      S.tipo = b.dataset.tipo
      S.pag = 0
      if ((S.tipo === 'f' && +S.per < 2022) || !(S.per in cid().anos)) S.per = '12m'
      if (H()) S.todos = false
      tudo()
    }),
)
$$('[data-met]').forEach(
  (b) =>
    (b.onclick = () => {
      if (b.dataset.met === 'hora' && S.per !== '12m') S.per = '12m'
      S.met = b.dataset.met
      painel()
    }),
)
$('#todos').onclick = (e) => {
  const b = e.target.closest('[data-todos]')
  if (b && S.todos !== (b.dataset.todos === '1')) {
    S.todos = b.dataset.todos === '1'
    S.zoom = 1
    painel()
  }
}
$$('[data-z]').forEach(
  (b) =>
    (b.onclick = () => {
      S.zoom = Math.min(6, Math.max(1, S.zoom * +b.dataset.z))
      desenharMapa()
    }),
)

/* ---------- Navegação ---------- */
const POR_PAG = 5
const bairrosDaReg = (s = S.reg) =>
  D.bairros.filter((b) => b.reg === s).toSorted((x, y) => cur(y) - cur(x) || x.nome.localeCompare(y.nome))
function irCidade() {
  S.reg = null
  S.bairro = null
  S.pag = 0
  S.zoom = 1
  painel()
}
function irReg(s) {
  S.reg = s
  S.bairro = null
  S.pag = 0
  S.zoom = 1
  painel()
}
function abrirBairro(b, rolar) {
  if (S.reg !== b.reg) S.zoom = 1
  S.reg = b.reg
  S.bairro = b.nome
  painel()
  if (rolar) $('#topo').scrollIntoView({ behavior: 'smooth' })
}
function irAno(a) {
  S.per = a
  if (a !== '12m') S.met = 'mais'
  painel()
  $('#topo').scrollIntoView({ behavior: 'smooth' })
}

/* ---------- Panorama (esquerda): sempre a cidade ---------- */
function desenharPanorama() {
  const c = cidade(),
    m = mudou(c.u, c.a)
  $('#janela').textContent =
    S.per === '12m'
      ? `Últimos 12 meses · ${D.meta.janela}`
      : S.per === ANO_ATUAL
        ? `Ano de ${S.per} · até ${D.meta.atualizado}`
        : `Ano de ${S.per}`
  $('#numero').textContent = fmt(c.u)
  $('#numero-sub').textContent = `${k().nome} em Belo Horizonte`
  $('#veredito').innerHTML = horaAtiva()
    ? `${PER[S.hora][0]} <small>${PER[S.hora][1]}</small>`
    : `<span class="${dir(m)}">${m.s} ${m.t}</span> ${m.pct !== undefined ? `<small>${contra()}</small>` : ''}`
  $('#rank-unid').textContent =
    (S.unid === 'km' ? 'por km²' : 'registros') + (horaAtiva() || S.per === ANO_ATUAL ? '' : ' · em um ano')
  const rs = D.regionais
    .map((r) => ({ s: r.sigla, ...regiao(r.sigla) }))
    .map((r) => ({ ...r, d: medida(r.u, r.area) }))
    .toSorted((x, y) => y.d - x.d)
  const max = rs[0].d || 1
  $('#ranking').innerHTML = rs
    .map((r) => {
      const mm = mudou(r.u, r.a)
      const mud =
        horaAtiva() || S.per === ANO_ATUAL
          ? ''
          : ' · ' +
            (mm.real
              ? `<span class="${dir(mm)}">${mm.s} ${Math.abs(mm.pct)}%</span>`
              : mm.s === '→'
                ? '→ manteve'
                : '·')
      return `<li><button type="button" data-s="${r.s}" class="${S.reg === r.s ? 'on' : ''}"><span>${REG[r.s]}</span><span class="v"><strong>${fmt(r.d)}</strong>${mud}</span><span class="tr"><i style="width:${(r.d / max) * 100}%"></i></span></button></li>`
    })
    .join('')
  $('#ranking').onclick = (e) => {
    const b = e.target.closest('[data-s]')
    if (!b) return
    if (S.reg === b.dataset.s && !S.bairro) irCidade()
    else irReg(b.dataset.s)
  }
}

/* ---------- Mapa ---------- */
function classes(vals) {
  const v = vals.filter((x) => x > 0).toSorted((a, b) => a - b)
  const q = [0.2, 0.4, 0.6, 0.8].map((p) => v[Math.floor(p * (v.length - 1))] ?? 0)
  return (x) => (x <= 0 ? -1 : q.filter((c) => x > c).length)
}
const cor = (c) => (c < 0 ? 'var(--vazio)' : `var(--c${c})`)
let caixaReg = {}
function desenharMapa() {
  const svg = $('#mapa')
  const soRegionais = H() || (!S.reg && !S.todos)
  const titulo = (nome, u, area) =>
    `${nome}: ${fmt(u)} ${u === 1 ? k().um : k().nome} ${quando()}${S.unid === 'km' ? ` · ${fmt(dens(u, area))} por km²` : ''}`
  let html = ''
  if (soRegionais) {
    const rs = D.regionais.map((r) => ({ r, g: regiao(r.sigla) }))
    const cl = classes(rs.map(({ g, r }) => medida(g.u, r.area)))
    html = rs
      .map(
        ({ r, g }) =>
          `<path data-id="${r.sigla}" class="${r.sigla === S.reg ? 'sel' : ''}" d="${r.d}" style="fill:${cor(cl(medida(g.u, r.area)))}"><title>${titulo(REG[r.sigla], g.u, r.area)}</title></path>`,
      )
      .join('')
  } else {
    const bs = S.reg ? D.bairros.filter((b) => b.reg === S.reg) : D.bairros
    const cl = classes(bs.map((b) => medida(cur(b), b.area)))
    if (S.reg)
      html = D.regionais
        .filter((r) => r.sigla !== S.reg)
        .map(
          (r) => `<path class="fora" data-id="${r.sigla}" d="${r.d}"><title>${REG[r.sigla]}</title></path>`,
        )
        .join('')
    html += bs
      .map(
        (b) =>
          `<path data-b="${D.bairros.indexOf(b)}" data-id="b" d="${b.d}" class="${b.nome === S.bairro ? 'sel' : ''}" style="fill:${cor(cl(medida(cur(b), b.area)))}"><title>${titulo(b.nome, cur(b), b.area)}</title></path>`,
      )
      .join('')
    if (!S.reg)
      html += `<g class="linhas">${D.regionais.map((r) => `<path d="${r.d}" style="stroke:var(--mapa-fundo);stroke-width:2.5"></path>`).join('')}</g>`
  }
  svg.innerHTML = html
  const sel = $('.sel', svg)
  if (sel) svg.append(sel)

  // enquadramento: cidade inteira ou a regional escolhida; o zoom aproxima a partir do centro
  let [x, y, w, h] = [0, 0, 1000, 1444]
  if (S.reg && !soRegionais) {
    if (!caixaReg[S.reg]) {
      const bb = $$('path[data-b]', svg).map((p) => p.getBBox())
      const x0 = Math.min(...bb.map((r) => r.x)),
        y0 = Math.min(...bb.map((r) => r.y))
      caixaReg[S.reg] = [
        x0 - 30,
        y0 - 30,
        Math.max(...bb.map((r) => r.x + r.width)) - x0 + 60,
        Math.max(...bb.map((r) => r.y + r.height)) - y0 + 60,
      ]
    }
    ;[x, y, w, h] = caixaReg[S.reg]
  }
  if (S.zoom > 1) {
    const alvo = sel ? sel.getBBox() : null
    const cx = alvo ? alvo.x + alvo.width / 2 : x + w / 2,
      cy = alvo ? alvo.y + alvo.height / 2 : y + h / 2
    w /= S.zoom
    h /= S.zoom
    x = cx - w / 2
    y = cy - h / 2
  }
  svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`)

  // Rótulos: nome de cada regional; nos 3 lugares com mais registros, o número também (na unidade escolhida)
  const NS = 'http://www.w3.org/2000/svg'
  const valor = (v) => fmt(v) + (S.unid === 'km' ? '/km²' : '')
  const rotulo = (x, y, tam, nome, num) => {
    const t = document.createElementNS(NS, 'text')
    t.setAttribute('x', x)
    t.setAttribute('y', y)
    t.setAttribute('text-anchor', 'middle')
    t.style.fontSize = tam + 'px'
    t.textContent = nome
    if (num) {
      const n = document.createElementNS(NS, 'tspan')
      n.setAttribute('x', x)
      n.setAttribute('dy', '1.15em')
      n.setAttribute('class', 'num-mapa')
      n.textContent = num
      t.append(n)
    }
    svg.append(t)
  }
  if (soRegionais) {
    const XY = {
      HC: [590, 746],
      CS: [635, 901],
      NO: [365, 712],
      OE: [368, 887],
      LE: [793, 633],
      NE: [758, 425],
      BA: [260, 1135],
      PA: [420, 415],
      VN: [415, 165],
      NT: [610, 259],
    }
    const vals = Object.fromEntries(D.regionais.map((r) => [r.sigla, medida(regiao(r.sigla).u, r.area)]))
    const top = Object.keys(vals)
      .toSorted((a, b) => vals[b] - vals[a])
      .slice(0, 3)
    $$('path[data-id]', svg).forEach((p) => {
      const s = p.dataset.id,
        r = p.getBBox(),
        [x, y] = XY[s] ?? [r.x + r.width / 2, r.y + r.height / 2]
      rotulo(x, y, 34 / S.zoom, REG[s], top.includes(s) && vals[s] > 0 ? valor(vals[s]) : '')
    })
  } else {
    // bairros: nome e número dos 3 com mais registros (e o nome do escolhido, se não estiver entre eles)
    const bs = S.reg ? D.bairros.filter((b) => b.reg === S.reg) : D.bairros
    const top = bs
      .map((b) => [b, medida(cur(b), b.area)])
      .filter((x) => x[1] > 0)
      .toSorted((a, b) => b[1] - a[1])
      .slice(0, 3)
    const tam = Math.max(11, w / 28)
    top.forEach(([b, v]) => rotulo(b.c[0], b.c[1] - tam * 0.4, tam, b.nome, valor(v)))
    if (sel && !top.some(([b]) => b.nome === S.bairro)) {
      const r = sel.getBBox()
      rotulo(r.x + r.width / 2, r.y - 8, Math.max(12, w / 40), S.bairro, '')
    }
  }
  // Dica própria no lugar do tooltip do navegador: o <title> vira o nome acessível do caminho
  $$('path', svg).forEach((p) => {
    const t = p.querySelector('title')
    if (t) {
      p.setAttribute('aria-label', t.textContent)
      t.remove()
    }
  })
  const dica = $('#dica-mapa')
  svg.onmousemove = (e) => {
    const p = e.target.closest('path[data-id]')
    if (!p) {
      dica.hidden = true
      return
    }
    let nome,
      passo,
      u,
      a,
      area,
      extra = ''
    if (p.dataset.b) {
      const b = D.bairros[+p.dataset.b]
      nome = b.nome
      passo = 'Bairro · ' + REG[b.reg]
      u = cur(b)
      a = ant(b)
      area = b.area
    } else if (p.classList.contains('fora')) {
      nome = REG[p.dataset.id]
      passo = 'Regional'
      extra = 'Clique para ver os bairros'
    } else {
      const g = regiao(p.dataset.id)
      nome = REG[p.dataset.id]
      passo = 'Regional'
      u = g.u
      a = g.a
      area = g.area
    }
    let corpo = ''
    if (u !== undefined) {
      const m = mudou(u, a)
      corpo = `<p class="dm-num"><b>${fmt(u)}</b> ${u === 1 ? k().um : k().nome} ${quando()}</p>
        <p class="dm-km">${fmt(dens(u, area))} por km²</p>
        ${horaAtiva() ? '' : `<p class="dm-mud ${dir(m)}">${m.s} ${m.t}${m.pct !== undefined ? ' <small>' + contra() + '</small>' : ''}</p>`}`
      extra = p.dataset.b
        ? 'Clique para ver a ficha'
        : H()
          ? 'Clique para ver a regional'
          : 'Clique para ver os bairros'
    }
    dica.innerHTML = `<p class="passo">${passo}</p><p class="dm-nome">${nome}</p>${corpo}<p class="dm-pe">${extra}</p>`
    dica.hidden = false
    const caixa = svg.parentElement.getBoundingClientRect(),
      r = dica.getBoundingClientRect()
    let x = e.clientX - caixa.left + 18,
      y = e.clientY - caixa.top + 18
    if (x + r.width > caixa.width - 8) x = e.clientX - caixa.left - r.width - 18
    if (y + r.height > caixa.height - 8) y = e.clientY - caixa.top - r.height - 18
    dica.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, y)}px)`
  }
  svg.onmouseleave = () => (dica.hidden = true)
  svg.onclick = (e) => {
    dica.hidden = true
    const p = e.target.closest('path[data-id]')
    if (!p) return
    if (p.dataset.b) abrirBairro(D.bairros[+p.dataset.b])
    else irReg(p.dataset.id)
  }

  // Hora do dia: escolha do período por cima do mapa
  $('#chips-hora').innerHTML = horaAtiva()
    ? PER.map(
        ([n, h], i) =>
          `<button type="button" data-h="${i}" aria-pressed="${S.hora === i}">${n} <small>${h}</small></button>`,
      ).join('')
    : ''
  $('#chips-hora').onclick = (e) => {
    const b = e.target.closest('[data-h]')
    if (b) {
      S.hora = +b.dataset.h
      painel()
    }
  }

  $('#legenda').innerHTML =
    `<div class="linha"><span>${soRegionais ? 'Regionais' : 'Bairros'}${horaAtiva() ? ', ' + PER[S.hora][0].toLowerCase() : ''}</span>
      <span class="unid" role="group" aria-label="Unidade"><button type="button" data-u="km" aria-pressed="${S.unid === 'km'}">Por km²</button><button type="button" data-u="total" aria-pressed="${S.unid === 'total'}">Total</button></span></div>
    <div class="rampa">${[0, 1, 2, 3, 4].map((i) => `<i style="background:var(--c${i})"></i>`).join('')}</div>
    <div class="pontas"><span>Menos ${k().nome}</span><span>Mais</span></div>`
  $('#legenda').onclick = (e) => {
    const b = e.target.closest('[data-u]')
    if (b) {
      S.unid = b.dataset.u
      painel()
    }
  }
  $$('#todos button').forEach((b) => (b.ariaPressed = String((b.dataset.todos === '1') === S.todos)))
  $('#todos').hidden = !!S.reg || H()

  const seg = $('#seg-met')
  seg.dataset.v = S.met === 'hora' ? 1 : 0
  $$('button', seg).forEach((b) => (b.ariaPressed = String(b.dataset.met === S.met)))
  $('[data-met=hora]').title =
    S.per !== '12m' ? 'A hora do dia só está disponível para os últimos 12 meses.' : ''

  const tr = []
  if (S.reg) tr.push('<button type="button" data-ir="bh">‹ Belo Horizonte</button>')
  if (S.bairro) tr.push(`<button type="button" data-ir="reg">${REG[S.reg]}</button>`, `<b>${S.bairro}</b>`)
  else tr.push(`<b>${S.reg ? 'Regional ' + REG[S.reg] : 'Belo Horizonte'}</b>`)
  $('#trilha').innerHTML = tr.join(' ')
  $('#trilha').onclick = (e) => {
    const b = e.target.closest('[data-ir]')
    if (!b) return
    if (b.dataset.ir === 'bh') irCidade()
    else irReg(S.reg)
  }

  const anos = Object.keys(cid().anos).toSorted()
  $('#periodo').innerHTML =
    `<span>Período</span><button type="button" data-p="12m" aria-pressed="${S.per === '12m'}">Últimos 12 meses</button>` +
    anos
      .map(
        (a) =>
          `<button type="button" data-p="${a}" aria-pressed="${S.per === a}">${a}${a === ANO_ATUAL ? ' (até ' + D.meta.atualizado.split('/')[0] + ')' : ''}</button>`,
      )
      .join('')
  $('#periodo').onclick = (e) => {
    const b = e.target.closest('[data-p]')
    if (b) {
      S.per = b.dataset.p
      if (S.per !== '12m') S.met = 'mais'
      painel()
    }
  }
}

/* ---------- Ficha (direita) ---------- */
// "De cada 100": 100 quadradinhos, o mais comum na cor dos dados, os seguintes em tons dela, o resto em cinza.
// Arredonda pelo maior resto, para somar exatamente 100.
function partes(pares, total, outros) {
  const resto = total - soma(pares.map((p) => p[1]))
  const itens = [...pares, ...(resto > 0 ? [[outros, resto]] : [])]
  const bruto = itens.map(([, v]) => (v / total) * 100)
  const n = bruto.map(Math.floor)
  bruto
    .map((x, i) => [x - n[i], i])
    .toSorted((a, b) => b[0] - a[0])
    .slice(0, 100 - soma(n))
    .forEach(([, i]) => n[i]++)
  const TONS = [
    'var(--dados)',
    'color-mix(in srgb, var(--dados) 62%, var(--superficie))',
    'color-mix(in srgb, var(--dados) 38%, var(--superficie))',
    'color-mix(in srgb, var(--dados) 20%, var(--superficie))',
  ]
  const cor = (i) => ((i === itens.length - 1 && resto > 0) || i >= TONS.length ? 'var(--borda)' : TONS[i])
  return { itens, n, cor }
}
function deCada100(pares, total, outros, frase) {
  const { itens, n, cor } = partes(pares, total, outros)
  const quad = itens
    .flatMap(([nome], i) =>
      Array.from(
        { length: n[i] },
        () => `<i style="background:${cor(i)}" title="${nome}: ${n[i]} em cada 100"></i>`,
      ),
    )
    .join('')
  const lista = itens
    .map(
      ([nome], i) =>
        `<li><span class="amostra" style="background:${cor(i)}"></span><span>${nome}</span><b>${n[i]}</b></li>`,
    )
    .join('')
  return `<div class="de100"><div class="grade100" role="img" aria-label="${itens.map(([nome], i) => nome + ': ' + n[i]).join(', ')}, em cada 100">${quad}</div><div>${frase ? `<p class="frase-partes">${frase(itens[0][0], n[0])}</p>` : ''}<ul class="leg100">${lista}</ul></div></div>`
}
// Dia da semana: os dias são quase iguais, então o que importa é quanto cada um fica acima ou abaixo da média.
function desvioDias(dv) {
  const media = soma(dv.map((x) => x[1])) / dv.length
  const d = dv.map(([n, v]) => [n, Math.round((v / media - 1) * 100), v])
  const max = Math.max(...d.map((x) => Math.abs(x[1])), 1)
  return `<ul class="desvio">${d.map(([n, p, v]) => `<li title="${n}: ${fmt(v)} registros"><span>${n}</span><span class="eixo-d"><i class="${p >= 0 ? 'acima' : 'abaixo'}" style="width:${(Math.abs(p) / max) * 50}%"></i></span><b>${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p)}%</b></li>`).join('')}</ul><p class="fonte">Em relação à média de ${fmt(media)} registros em cada dia da semana. Barra para a direita: acima da média; para a esquerda: abaixo.</p>`
}
function barras(pares, total, max = Math.max(...pares.map((p) => p[1]), 1)) {
  return `<ul class="barras">${pares.map(([n, v]) => `<li class="${v === max ? 'top' : ''}"><span>${n}</span><span class="tr"><i style="width:${(v / max) * 100}%"></i></span><span>${total ? Math.round((v / total) * 100) + '%' : fmt(v)}</span></li>`).join('')}</ul>`
}
const cadaTanto = (u) => {
  if (!u) return '—'
  const h = (365 * 24) / u
  return h < 1
    ? `${Math.round(h * 60)} min`
    : h < 48
      ? `${Math.round(h)} horas`
      : `${Math.round(h / 24)} dias`
}
function desenharFicha() {
  const b = S.bairro && D.bairros.find((x) => x.nome === S.bairro)
  const c = cid()
  let navLista = [],
    navI = 0
  let nome,
    passo,
    g,
    foto,
    extra = '',
    pe = ''
  if (b && H()) {
    desenharFichaHomicidioBairro(b)
    return
  }
  if (b) {
    nome = b.nome
    passo = `Bairro · Regional ${REG[b.reg]}`
    foto = fotoDe(b.reg)
    g = agrega([b])
    g.area = b.area
    const lista = bairrosDaReg(),
      i = lista.indexOf(b)
    const media = dens(cidade().u, soma(D.regionais.map((r) => r.area)))
    const vezes = dens(g.u, b.area) / media
    extra = `<div class="fatos"><div><b>${S.per === '12m' && !horaAtiva() ? 'A cada ' + cadaTanto(g.u) : `${i + 1}º de ${lista.length}`}</b>${S.per === '12m' && !horaAtiva() ? `um ${k().um} é registrado aqui, em média` : 'na regional, em número de registros'}</div>
      <div><b>${vezes >= 1.15 ? vezes.toFixed(1).replace('.', ',') + ' vezes' : vezes <= 0.87 ? (1 / Math.max(vezes, 0.01)).toFixed(1).replace('.', ',') + ' vezes' : 'Na média'}</b>${vezes >= 1.15 ? 'mais registros por km² que a média da cidade' : vezes <= 0.87 ? 'menos registros por km² que a média da cidade' : 'da cidade, em registros por km²'}</div></div>`
    pe = `<div class="ficha-pe"><button type="button" data-nav="-1" ${i > 0 ? '' : 'disabled'} aria-label="Bairro anterior">‹</button><button type="button" data-nav="1" ${i < lista.length - 1 ? '' : 'disabled'} aria-label="Próximo bairro">›</button></div>`
    navLista = lista
    navI = i
  } else if (S.reg) {
    g = regiao(S.reg)
    nome = REG[S.reg]
    passo = 'Regional'
    foto = fotoDe(S.reg)
    const lista = H() ? [] : bairrosDaReg(),
      pags = Math.ceil(lista.length / POR_PAG)
    S.pag = Math.min(S.pag, pags - 1)
    const pag = lista.slice(S.pag * POR_PAG, (S.pag + 1) * POR_PAG)
    if (H())
      extra =
        '<p class="fonte">Por bairro os números são pequenos demais para comparar, então ficamos nas regionais. Ao buscar um bairro, mostramos o total de 3 anos.</p>'
    else
      extra = `<div><p class="rotulo">Bairros com mais ${k().nome} · ${lista.length} no total</p><ul class="lista-b">${pag.map((x, j) => `<li><button type="button" data-b="${D.bairros.indexOf(x)}"><span>${S.pag * POR_PAG + j + 1}. ${x.nome}</span><span class="v">${fmt(cur(x))}</span></button></li>`).join('')}</ul>
      <div class="pag"><button type="button" data-p="-1" ${S.pag ? '' : 'disabled'} aria-label="Anteriores">‹</button><span>${S.pag + 1} de ${pags}</span><button type="button" data-p="1" ${S.pag < pags - 1 ? '' : 'disabled'} aria-label="Próximos">›</button></div></div>`
  } else {
    g = cidade()
    nome = 'Belo Horizonte'
    passo = 'Cidade'
    foto = FOTOS.BH
    g.loc = c.locais || []
    g.alvos = S.tipo === 'r' ? c.alvos : []
  }
  const m = mudou(g.u, g.a)
  const blocos = []
  const tot = soma(g.p)
  if ((S.reg || (!horaAtiva() && !g.alvos.length)) && tot && S.per === '12m')
    blocos.push(
      `<div><p class="rotulo">Período do dia · 12 meses</p>${barras(
        PER.map(([n, h], j) => [`${n} <small>${h}</small>`, g.p[j]]),
        tot,
      )}</div>`,
    )
  if (!S.reg && S.per === '12m' && !horaAtiva()) {
    const h = c.horas,
      pico = h.indexOf(Math.max(...h))
    // mais dois fatos da cidade: o dia da semana com mais registros e onde mais acontece (de cada 100)
    const DS = [
      'DOMINGO',
      'SEGUNDA-FEIRA',
      'TERÇA-FEIRA',
      'QUARTA-FEIRA',
      'QUINTA-FEIRA',
      'SEXTA-FEIRA',
      'SÁBADO',
    ]
    const diaTop = DS.reduce((x, y) => ((c.dias[y] || 0) > (c.dias[x] || 0) ? y : x))
    const totDias = soma(Object.values(c.dias)),
      loc0 = (c.locais || [])[0]
    const quarto = H()
      ? `<div><b>${Math.round((c.meios[0][1] / totDias) * 100)} de cada 100</b>foram com arma de fogo</div>`
      : loc0
        ? `<div><b>${Math.round((loc0[1] / totDias) * 100)} de cada 100</b>${k().nome} acontecem ${nomeLocal(loc0[0]) === 'Na rua' ? 'na rua' : 'em ' + nomeLocal(loc0[0]).toLowerCase()}</div>`
        : ''
    blocos.push(`<div class="fatos"><div><b>${pico}h às ${pico + 1}h</b>a hora com mais registros</div><div><b>A cada ${cadaTanto(g.u)}</b>um ${k().um} é registrado na cidade, em média</div>
      <div><b>${cap(diaTop).replace('-Feira', '-feira')}</b>o dia da semana com mais registros</div>${quarto}</div>`)
  }
  // a lista de lugares traz só os mais comuns: a porcentagem é sobre o total de registros, não sobre a soma da lista
  const tl = b ? g.u : soma(Object.values(c.dias))
  if (g.loc.length && b && !horaAtiva() && S.per === '12m')
    blocos.push(
      `<div><p class="rotulo">Onde acontece</p>${barras(
        g.loc.slice(0, 3).map(([l, n]) => [nomeLocal(l), n]),
        tl,
      )}</div>`,
    )
  const ta = b ? g.u : soma(g.alvos.map((x) => x[1]))
  if (g.alvos.length && b && !horaAtiva() && S.per === '12m')
    blocos.push(
      `<div><p class="rotulo">Quem foi roubado</p>${barras(
        g.alvos.slice(0, 3).map(([l, n]) => [nomeAlvo(l), n]),
        ta,
      )}</div>`,
    )
  if (extra) blocos.push(extra)

  const fotoDaCidade = (foto === FOTOS.BH && nome !== 'Belo Horizonte') || !!b
  $('#ficha').innerHTML = `<div class="ficha-foto" style="--foto:url(${urlFoto(foto[0])})"><i></i>
      <div><p class="passo">${passo}</p><h2 class="${nome.length > 19 ? 'longo' : ''}">${nome}</h2></div>
      <div class="attr"><button type="button" class="info" aria-label="Crédito da foto"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" /><path d="M12 11v6M12 7.5v.5" /></svg></button><span>${foto[1]}. Foto: Pedro Vilela / Ministério do Turismo, domínio público.${fotoDaCidade ? ' Imagem de referência da cidade.' : ''}</span></div>
    </div>
    <div class="ficha-corpo">
      <div ${!S.reg && !horaAtiva() && S.per === '12m' ? 'hidden' : ''}><p class="big-n">${fmt(g.u)} <small>${g.u === 1 ? k().um : k().nome} ${quando()}</small></p>
      <p class="mudanca">${horaAtiva() ? 'A comparação com o ano anterior só vale para o dia inteiro.' : `<b class="${dir(m)}">${m.s} ${m.t}</b> ${m.pct !== undefined ? contra() : ''}${!m.real && m.pct !== undefined ? ` (variou ${m.pct > 0 ? '+' : ''}${m.pct}%)` : ''}`}</p></div>
      ${g.u || !b ? blocos.join('') : `<p style="color:var(--texto-2)">Nenhum ${k().um} registrado ${quando()}.</p>`}
      ${pe}
    </div>`
  $('#ficha').onclick = (e) => {
    const t = e.target.closest('button')
    if (!t) return
    if (t.dataset.b) abrirBairro(D.bairros[+t.dataset.b])
    else if (t.dataset.p) {
      S.pag += +t.dataset.p
      desenharFicha()
    } else if (t.dataset.nav) abrirBairro(navLista[navI + +t.dataset.nav])
  }
}

// Bairro com homicídios: só o total de 3 anos, sem comparação nem ranking (os números são pequenos demais)
function desenharFichaHomicidioBairro(b) {
  const foto = fotoDe(b.reg)
  $('#ficha').innerHTML = `<div class="ficha-foto" style="--foto:url(${urlFoto(foto[0])})"><i></i>
      <div><p class="passo">Bairro · Regional ${REG[b.reg]}</p><h2 class="${b.nome.length > 19 ? 'longo' : ''}">${b.nome}</h2></div>
    </div>
    <div class="ficha-corpo">
      <div><p class="big-n">${fmt(b.h36)} <small>${b.h36 === 1 ? 'homicídio' : 'homicídios'} nos últimos 3 anos</small></p></div>
      <p class="fonte" style="font-size:15px">Por bairro os números são pequenos: um caso a mais ou a menos muda tudo. Por isso não comparamos bairros nem anos aqui.</p>
      <button type="button" class="botao-reg" data-reg="${b.reg}">Ver a regional ${REG[b.reg]}</button>
    </div>`
  $('#ficha').onclick = (e) => {
    const t = e.target.closest('[data-reg]')
    if (t) irReg(t.dataset.reg)
  }
}

/* ---------- No seu caminho ---------- */
const bairrosNoCaminho = (paradas) => noCaminho(D.bairros, paradas)
// Anéis do contorno ("M1 2L3 4Z"), para enquadrar o mapa pequeno do caminho
const aneis = (d) =>
  d
    .split('Z')
    .filter(Boolean)
    .map((s) =>
      s
        .slice(1)
        .split('L')
        .map((p) => p.split(' ').map(Number)),
    )
const C = {
  de: D.bairros.find((b) => b.nome === 'Padre Eustáquio'),
  por: null,
  ate: D.bairros.find((b) => b.nome === 'Savassi'),
}
// Registros na rua nos últimos 12 meses, somando os períodos do dia
const naRua = (b) => (b.rua?.[S.tipo] ? soma(b.rua[S.tipo]) : null)
for (const campo of ['de', 'por', 'ate']) {
  const raiz = $(`[data-busca=${campo}]`)
  ligarBusca(raiz, (b, input) => {
    C[campo] = b
    input.value = b.nome
    desenharCaminho()
  })
  $('input', raiz).value = C[campo]?.nome ?? ''
  $('input', raiz).addEventListener('input', (e) => {
    if (!e.target.value.trim()) {
      C[campo] = null
      desenharCaminho()
    }
  })
}
$('#inverter').onclick = () => {
  ;[C.de, C.ate] = [C.ate, C.de]
  $('[data-busca=de] input').value = C.de?.nome ?? ''
  $('[data-busca=ate] input').value = C.ate?.nome ?? ''
  desenharCaminho()
}
function desenharCaminho() {
  const el = $('#caminho-res')
  if (!C.de || !C.ate) {
    el.innerHTML = '<p class="fonte" style="font-size:15px;margin-top:20px">Escolha a saída e a chegada.</p>'
    return
  }
  const paradas = [C.de, C.por, C.ate].filter(Boolean)
  const cam = bairrosNoCaminho(paradas)
  const itens = cam.map((b) => ({ b, n: naRua(b), km: naRua(b) === null ? null : dens(naRua(b), b.area) }))
  const max = Math.max(...itens.map((x) => x.km), 1)
  const maior = itens.reduce((m, x) => (x.n >= 20 && x.km > (m?.km ?? 0) ? x : m), null)
  const onde = 'na rua'
  const cl = (km) => Math.min(4, Math.floor((5 * km) / (max * 1.0001)))
  // mini mapa: só a área do caminho, com folga
  const xs = cam.flatMap((b) =>
      aneis(b.d)
        .flat()
        .map((p) => p[0]),
    ),
    ys = cam.flatMap((b) =>
      aneis(b.d)
        .flat()
        .map((p) => p[1]),
    )
  const x0 = Math.min(...xs) - 60,
    y0 = Math.min(...ys) - 60,
    w = Math.max(...xs) - x0 + 60,
    h = Math.max(...ys) - y0 + 60
  const perto = D.bairros.filter(
    (b) => b.c[0] > x0 - 80 && b.c[0] < x0 + w + 80 && b.c[1] > y0 - 80 && b.c[1] < y0 + h + 80,
  )
  el.innerHTML = `<div class="caminho-res">
    <svg class="mini-mapa" viewBox="${x0} ${y0} ${w} ${h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Bairros no caminho">
      ${perto
        .filter((b) => !cam.includes(b))
        .map((b) => `<path d="${b.d}"></path>`)
        .join('')}
      ${itens.map((x) => `<path class="no" d="${x.b.d}" style="fill:${x.km === null ? 'var(--vazio)' : `var(--c${cl(x.km)})`}"><title>${x.b.nome}: ${x.n === null ? 'sem dado' : fmt(x.n) + ' ' + k().nome + ' ' + onde}</title></path>`).join('')}
      ${paradas
        .slice(1)
        .map(
          (p, i) =>
            `<line x1="${paradas[i].c[0]}" y1="${paradas[i].c[1]}" x2="${p.c[0]}" y2="${p.c[1]}"></line>`,
        )
        .join('')}
      ${paradas.map((p) => `<circle cx="${p.c[0]}" cy="${p.c[1]}" r="${w / 90}"></circle>`).join('')}
    </svg>
    <div>
      <p class="rotulo">Em resumo</p>
      <p class="resumo-cam">Você passa por <b>${cam.length} bairros</b>. ${maior ? `Levando em conta o tamanho de cada bairro, o que tem mais ${k().nome} no caminho é <b>${maior.b.nome}</b>.` : `São poucos ${k().nome} ${onde} para comparar.`}</p>
      <p class="rotulo">Na ordem do caminho · ${k().nome} em 12 meses</p>
      <ol class="trajeto">${itens.map((x) => `<li class="${paradas.includes(x.b) ? 'ponta' : ''}"><span>${x.b.nome}</span><span class="v">${x.n === null ? 'sem dado' : `<b>${fmt(x.n)}</b> · ${fmt(x.km)} por km²`}</span></li>`).join('')}</ol>
    </div></div>`
}

/* ---------- O último mês fugiu do padrão? ---------- */
// Faixa do esperado para cada mês: tendência e época do ano (estatistica.ts, modelo).
function desenharRitmo() {
  const ms = Object.entries(cid().meses).toSorted()
  const M = modelo(ms)
  const pts = ms.map(([m, v], i) => ({ m, v, lo: M.min(i), hi: M.max(i) })).slice(-24)
  // Largura real do quadro: no celular o texto do eixo fica legível
  const W = Math.min($('#ritmo-graf').clientWidth || 900, 900),
    H = 240,
    passo = W < 600 ? 6 : 3,
    max = Math.max(...pts.map((p) => Math.max(p.v, p.hi))),
    min = Math.min(...pts.map((p) => Math.min(p.v, p.lo)))
  const fol = (max - min) * 0.1,
    X = (i) => 30 + (i * (W - 40)) / (pts.length - 1),
    Y = (v) => H - 24 - ((v - min + fol) / (max - min + 2 * fol)) * (H - 40)
  const faixa =
    pts.map((p, i) => `${X(i)},${Y(p.hi)}`).join(' ') +
    ' ' +
    pts
      .map((p, i) => `${X(i)},${Y(p.lo)}`)
      .toReversed()
      .join(' ')
  const fora = pts.filter((p) => p.v < p.lo || p.v > p.hi).length
  const u = pts.at(-1)
  const veredito =
    u.v > u.hi ? 'acima do esperado' : u.v < u.lo ? 'abaixo do esperado' : 'parecido com os meses anteriores'
  $('#ritmo-manchete').innerHTML = `Em ${mesNome(u.m)} foram ${fmt(u.v)} ${k().nome}: ${veredito}.`
  $('#ritmo-graf').innerHTML =
    `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${k().nome} por mês com a faixa em que os meses costumam variar; ${fora} de ${pts.length} meses fora da faixa">
    <polygon class="faixa-n" points="${faixa}"></polygon>
    <polyline class="linha-n" points="${pts.map((p, i) => `${X(i)},${Y(p.v)}`).join(' ')}"></polyline>
    ${pts.map((p, i) => `<circle class="${p.v < p.lo || p.v > p.hi ? 'fora' : ''}" cx="${X(i)}" cy="${Y(p.v)}" r="3.5"><title>${mesNome(p.m)}: ${fmt(p.v)} · o esperado ia de ${fmt(p.lo)} a ${fmt(p.hi)}</title></circle>`).join('')}
    ${pts.map((p, i) => (i % passo === 0 || i === pts.length - 1 ? `<text x="${X(i)}" y="${H - 4}" text-anchor="middle">${mesNome(p.m)}</text>` : '')).join('')}
  </svg>`
  $('#ritmo-fonte').textContent =
    `${fora} de ${pts.length} meses ficaram fora da faixa. Os pontos destacados são esses meses.`
}

/* ---------- Seções da cidade ---------- */
function colunas(pares, rotulos, parcial, clicavel) {
  const max = Math.max(...pares.map((p) => p[1]), 1)
  const tag = clicavel ? 'button' : 'div'
  return `<div class="colunas">${pares.map(([n, v]) => `<${tag} ${clicavel ? `type="button" data-ano="${n}" aria-pressed="${S.per === n}"` : ''} class="${v === max && !clicavel ? 'top' : ''} ${n === parcial ? 'parcial' : ''}" title="${n}: ${fmt(v)}"><i style="height:${(v / max) * 100}%"></i></${tag}>`).join('')}</div>
    <div class="eixo">${pares.map(([n], i) => `<span>${rotulos(n, i)}</span>`).join('')}</div>`
}
function desenharSecoes() {
  // Homicídios: sem caminho nem "onde mudou" (são por bairro); hora, dia e perfil em 3 anos
  $('#caminho').style.display = H() ? 'none' : ''
  $('#mudou').style.display = H() ? 'none' : ''
  const janela = H() ? 'Toda a cidade · últimos 3 anos' : 'Toda a cidade · últimos 12 meses'
  $('#quando .passo').textContent = janela
  $('#onde .passo').textContent = janela
  fotoOnde()
  $('#quando .fonte').textContent = H()
    ? 'A hora é a anotada no boletim de ocorrência.'
    : 'A hora é a que a vítima informou. Muito furto só é percebido depois, então ela é aproximada.'
  // Onde mais caiu e mais subiu (sempre 12 meses)
  const bs = D.bairros
    .map((b) => ({ b, u: b[k().u] || 0, a: b[k().a] || 0 }))
    .filter((x) => x.u + x.a >= 20)
    .map((x) => ({ ...x, m: mudou(x.u, x.a) }))
    .filter((x) => x.m.real)
  const lista = (arr, tit) =>
    `<div><h3 style="font-size:28px;margin:0 0 16px">${tit}</h3>${
      arr.length
        ? arr
            .map(
              (x) => `<button type="button" class="cartao d-${dir(x.m)}" data-b="${D.bairros.indexOf(x.b)}">
      <span class="seta">${x.m.s}</span><span class="meio"><span class="nome">${x.b.nome}</span><span class="dados">${REG[x.b.reg]} · de <b>${fmt(x.a)}</b> para <b>${fmt(x.u)}</b></span></span><span class="pct">${x.m.pct > 0 ? '+' : '−'}${Math.abs(x.m.pct)}%</span></button>`,
            )
            .join('')
        : '<p style="color:var(--texto-2)">Nenhum bairro teve mudança grande o bastante.</p>'
    }</div>`
  $('#mudou-listas').innerHTML =
    lista(
      bs
        .filter((x) => x.m.pct < 0)
        .toSorted((x, y) => x.m.pct - y.m.pct)
        .slice(0, 6),
      'Mais caiu',
    ) +
    lista(
      bs
        .filter((x) => x.m.pct > 0)
        .toSorted((x, y) => y.m.pct - x.m.pct)
        .slice(0, 6),
      'Mais subiu',
    )
  $('#mudou-listas').onclick = (e) => {
    const c = e.target.closest('[data-b]')
    if (c) {
      S.per = '12m'
      abrirBairro(D.bairros[+c.dataset.b], true)
    }
  }

  const c = cid()
  const h = c.horas,
    pico = h.indexOf(Math.max(...h)),
    vale = h.indexOf(Math.min(...h))
  $('#horas').innerHTML = colunas(
    h.map((v, i) => [i + 'h', v]),
    (n, i) => (i % 6 === 0 ? n : ''),
  )
  const DIAS = [
    'DOMINGO',
    'SEGUNDA-FEIRA',
    'TERÇA-FEIRA',
    'QUARTA-FEIRA',
    'QUINTA-FEIRA',
    'SEXTA-FEIRA',
    'SÁBADO',
  ]
  const dv = DIAS.map((d) => [cap(d).replace('-Feira', ''), c.dias[d] || 0])
  $('#dias').innerHTML = desvioDias(dv)
  const util = soma(dv.slice(1, 6).map((x) => x[1])) / 5,
    fds = (dv[0][1] + dv[6][1]) / 2,
    dif = Math.round((fds / util - 1) * 100)
  $('#quando-txt').innerHTML =
    `O horário com mais ${k().nome} é <b>das ${pico}h às ${pico + 1}h</b>; o com menos, das ${vale}h às ${vale + 1}h. No sábado e no domingo há <b>${Math.abs(dif)}% ${dif > 0 ? 'mais' : 'menos'}</b> registros por dia do que nos dias úteis.`

  const pa = Object.entries(c.anos).toSorted()
  const pico2 = pa.reduce((x, y) => (y[1] > x[1] ? y : x))
  $('#anos-tit').textContent = `${cap(k().nome)} ano a ano`
  $('#anos-graf').innerHTML = colunas(pa, (n) => `<s>${n.slice(0, 2)}</s>${n.slice(2)}`, ANO_ATUAL, true)
  $('#anos-graf').onclick = (e) => {
    const b = e.target.closest('[data-ano]')
    if (b) irAno(b.dataset.ano)
  }
  const [a0, n0] = pa[0],
    [a1, n1] = pa.at(-2)
  $('#anos-txt').innerHTML = H()
    ? `Em ${a0}, foram <b>${fmt(n0)}</b>. Em ${a1}, <b>${fmt(n1)}</b>: ${Math.round((1 - n1 / n0) * 100)}% menos.`
    : `O ano com mais registros foi <b>${pico2[0]}</b>, com ${fmt(pico2[1])}. Em ${pa.at(-2)[0]}, foram <b>${fmt(pa.at(-2)[1])}</b>. `

  // a lista de lugares traz só os 8 mais comuns: o total vem dos dias, que cobrem todos os registros
  const loc = c.locais || [],
    tl = soma(Object.values(c.dias))
  desenharOnde(loc, tl)
  $('#onde h2').textContent = H() ? 'Como acontece e quem são as vítimas' : 'Onde acontece e quem é roubado'
  $('#onde .nota').innerHTML = H()
    ? '<p><b>Cada número é uma pessoa.</b> Mostramos só totais da cidade, nunca um caso.</p>'
    : NOTA_ONDE
  if (H())
    $('#onde-txt').innerHTML =
      `De cada 100 homicídios, <b>${Math.round((c.meios[0][1] / tl) * 100)} foram com arma de fogo</b> e ${Math.round((loc[0][1] / tl) * 100)} aconteceram na rua.`
  else
    $('#onde-txt').innerHTML =
      `De cada 100 ${k().nome}, <b>${Math.round((loc[0][1] / tl) * 100)} acontecem na rua</b>. Depois vêm ${nomeLocal(loc[1][0]).toLowerCase()} e ${nomeLocal(loc[2][0]).toLowerCase()}.`
}

// Nos homicídios, a foto do Mercado Central (cheia de cor) não combina: troca por uma mais sóbria
function fotoOnde() {
  const h = $('#onde > header')
  const [f, n] = H()
    ? ['igrejinha', 'Igreja de São Francisco de Assis, Pampulha']
    : ['mercado', 'Mercado Central']
  h.style.setProperty('--foto', `url(/fotos/${f}.webp)`)
  const s = $('.attr span', h)
  if (s) s.textContent = `${n}. Foto: Pedro Vilela / Ministério do Turismo, domínio público.`
}

// Onde aconteceu | Quem foi roubado: um quadro, o mesmo gráfico, duas perguntas
// (nos homicídios: Como aconteceu | Quem eram as vítimas)
const NOTA_ONDE = $('#onde .nota').innerHTML
const MEIO = {
  'ARMAS DE FOGO': 'Arma de fogo',
  'INSTRUMENTO CONTUNDENTE / CORTANTE / PERFURANTE (ARMA BRANCA)': 'Faca ou outro objeto',
  'AGRESSAO FISICA SEM EMPREGO DE INSTRUMENTOS': 'Agressão sem objeto',
}
let verOnde = 0
function graficoHomicidio(tl) {
  const h = D.homicidio
  if (!verOnde)
    return deCada100(
      h.meios.filter(([m]) => MEIO[m]).map(([m, n]) => [MEIO[m], n]),
      tl,
      'Outros ou não informado',
      (nome, n) => `<b>${n} de cada 100</b> homicídios foram com ${nome.toLowerCase()}.`,
    )
  const i = Object.fromEntries(h.idades)
  const tot = soma(h.idades.map((x) => x[1])) + h.idadeNaoInformada
  const homens = (h.sexo.find(([s]) => s === 'MASCULINO') || [0, 0])[1]
  const jovens = i['Até 17 anos'] + i['18 a 24 anos'] + i['25 a 29 anos']
  return deCada100(
    [
      ['Até 29 anos', jovens],
      ['30 a 39 anos', i['30 a 39 anos']],
      ['40 anos ou mais', i['40 a 59 anos'] + i['60 anos ou mais']],
    ],
    tot,
    'Idade não informada',
    () =>
      `<b>${Math.round((homens / tot) * 100)} de cada 100</b> vítimas eram homens; ${Math.round((jovens / tot) * 100)} tinham até 29 anos.`,
  )
}
function desenharOnde(loc, tl) {
  const al = D.cidade.alvos,
    ta = soma(al.map((x) => x[1]))
  const seg = $('#seg-onde')
  seg.dataset.v = verOnde
  const rot = H() ? ['Como aconteceu', 'Quem eram as vítimas'] : ['Onde aconteceu', 'Quem foi roubado']
  $$('button', seg).forEach((b) => {
    b.ariaPressed = String(+b.dataset.ver === verOnde)
    b.textContent = rot[+b.dataset.ver]
  })
  $('#onde-tit').textContent = rot[verOnde]
  $('#onde-graf').innerHTML = H()
    ? graficoHomicidio(tl)
    : verOnde
      ? deCada100(
          al
            .filter(([l]) => l !== 'Outros')
            .slice(0, 4)
            .map(([l, n]) => [nomeAlvo(l), n]),
          ta,
          'Outras vítimas',
          (nome, n) => `Em <b>${n} de cada 100</b> roubos, a vítima foi uma ${nome.toLowerCase()}.`,
        )
      : deCada100(
          loc.slice(0, 4).map(([l, n]) => [nomeLocal(l), n]),
          tl,
          'Outros lugares',
          (nome, n) =>
            `<b>${n} de cada 100</b> ${k().nome} acontecem ${nome === 'Na rua' ? 'na rua' : 'em ' + nome.toLowerCase()}.`,
        )
  seg.onclick = (e) => {
    const b = e.target.closest('[data-ver]')
    if (b) {
      verOnde = +b.dataset.ver
      desenharOnde(loc, tl)
    }
  }
}

function desenharDados() {
  $('#st-resumo').textContent = `Dados em dia: registros até ${D.meta.atualizado}.`
  const FONTES = [
    [
      '✓',
      'st-ok',
      'Furtos registrados · Secretaria de Segurança de Minas (Sejusp-MG)',
      `Registros de ${Object.keys(D.furto.anos).toSorted()[0]} até ${D.meta.atualizado}, por bairro, hora, dia e tipo de lugar. ${fmt(D.furto.total)} no total.`,
    ],
    [
      '✓',
      'st-ok',
      'Roubos registrados · Secretaria de Segurança de Minas (Sejusp-MG)',
      `Registros de ${Object.keys(D.cidade.anos).toSorted()[0]} até ${D.meta.atualizado}, por bairro, hora, dia, tipo de lugar e vítima.`,
    ],
    [
      '✓',
      'st-ok',
      'Vítimas de homicídio · Secretaria de Segurança de Minas (Sejusp-MG)',
      `Vítimas de ${Object.keys(D.homicidio.anos).toSorted()[0]} até ${D.meta.atualizado}, uma linha por pessoa. Aqui só aparecem totais: da cidade, das regionais e de cada bairro em 3 anos.`,
    ],
    [
      '◷',
      '',
      'Bairros e regionais · Prefeitura de BH',
      `${D.bairros.length} bairros em ${D.regionais.length} regionais. Essa informação quase não muda.`,
    ],
    [
      '!',
      '',
      'Registros sem bairro',
      `${fmt(D.meta.semBairro + D.meta.semMatch)} registros não trazem o bairro ou trazem um nome que não existe no mapa da Prefeitura. Entram no total da cidade, mas não no mapa.`,
    ],
  ]
  $('#st-lista').innerHTML = FONTES.map(
    ([i, c, t, p]) => `<li><span class="st-icone ${c}">${i}</span><div><h3>${t}</h3><p>${p}</p></div></li>`,
  ).join('')
}

/* ---------- Tudo ---------- */
function painel() {
  desenharPanorama()
  desenharMapa()
  desenharFicha()
  gravarLink()
}
function tudo() {
  const seg = $('#seg-tipo')
  seg.dataset.v = Object.keys(K).indexOf(S.tipo)
  $$('button', seg).forEach((b) => (b.ariaPressed = String(b.dataset.tipo === S.tipo)))
  painel()
  desenharSecoes()
  desenharRitmo()
  desenharCaminho()
}
// No celular, a frase curta: a longa quebrava em duas linhas
$('#notice').innerHTML =
  `<span class="notice-longo">Projeto independente · Dados da Sejusp-MG e da Prefeitura de BH até ${D.meta.atualizado}</span><span class="notice-curto">Projeto independente · dados até ${D.meta.atualizado}</span>`
desenharDados()
tudo()

/* ---------- Menu ---------- */
const TEXTOS = {
  ler: [
    'Como ler',
    '<p>O mapa abre com o total de registros dos últimos 12 meses. Escolha “Por km²” para comparar lugares de tamanhos diferentes. A legenda mostra como as cores vão de menos a mais registros.</p><p>“Caiu” e “Subiu” só aparecem quando a mudança é grande o bastante para não ser coincidência. Se não, dizemos que se manteve.</p><dl><dt>Registro</dt><dd>Cada boletim de ocorrência feito na polícia.</dd><dt>Por km²</dt><dd>Registros divididos pela área do lugar. Serve para comparar lugares de tamanhos diferentes.</dd><dt>Manteve</dt><dd>Variou pouco: pode ser só a diferença comum de um ano para o outro.</dd><dt>Parecido com os meses anteriores</dt><dd>O mês ficou dentro da faixa do esperado para ele.</dd><dt>Furto e roubo</dt><dd>Furto é sem violência. Roubo é com ameaça ou violência.</dd><dt>Homicídio</dt><dd>Quando uma pessoa mata outra de propósito. Contamos as vítimas: se duas pessoas morrem no mesmo caso, são dois homicídios.</dd></dl>',
  ],
  privacidade: [
    'Privacidade',
    '<p>Não pedimos nome, e-mail nem endereço. Não há conta, cookies nem rastreamento.</p><p>O link guarda o que está no mapa (bairro, período e tipo de crime). O caminho entre dois lugares nunca vai para o link.</p><p>Se você escolher o tema claro ou escuro, essa escolha fica salva no seu navegador.</p>',
  ],
  termos: [
    'Termos de uso',
    '<p>O site é gratuito e independente. Não é da polícia, da Sejusp nem da Prefeitura.</p><p>Os números são registros, não uma nota de segurança dos bairros.</p>',
  ],
}
const menu = $('#menu')
function menuCorpo(t) {
  $('#menu-corpo').innerHTML = t
    ? `<div class="menu-texto"><h2>${TEXTOS[t][0]}</h2>${TEXTOS[t][1]}<p><button type="button" id="menu-voltar">‹ Voltar</button></p></div>`
    : `<nav class="menu-links"><button type="button" data-ir="topo">Painel</button><button type="button" data-ir="caminho">No seu caminho</button><button type="button" data-ir="ritmo">O último mês</button><button type="button" data-ir="mudou">Onde mudou</button><button type="button" data-ir="quando">Hora e dia</button><a href="/bairros">Bairros</a><button type="button" data-ir="dados">De onde vêm os dados</button><button type="button" data-t="ler">Como ler</button></nav>
       <div class="menu-pe"><button type="button" data-t="privacidade">Privacidade</button><button type="button" data-t="termos">Termos de uso</button><a href="https://bh.lab31.com.br/">Outros projetos de BH</a></div>`
}
function abrirMenu(t = null) {
  menuCorpo(t)
  menu.showModal()
  $('#fechar-menu').focus()
}
$('#abrir-menu').onclick = () => abrirMenu()
$('#fechar-menu').onclick = () => menu.close()
menu.onclick = (e) => {
  if (e.target === menu) return menu.close()
  const b = e.target.closest('button')
  if (!b) return
  if (b.id === 'menu-voltar') return menuCorpo(null)
  if (b.dataset.t) return menuCorpo(b.dataset.t)
  if (b.dataset.ir) {
    menu.close()
    $('#' + b.dataset.ir).scrollIntoView({ behavior: 'smooth' })
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-texto]')
  if (!b) return
  abrirMenu(b.dataset.texto)
})
// O botão dá lugar às explicações; o foco vai junto, para quem usa teclado ou leitor de tela
$('#abrir-ler').onclick = (e) => {
  e.target.hidden = true
  $('#ler').hidden = false
  $('#ler').focus({ preventScroll: true })
}
const marcarTema = () => {
  let t = 'auto'
  try {
    t = localStorage.getItem('tema-bhf') || 'auto'
  } catch {}
  $$('.tema button').forEach((b) => (b.ariaPressed = String(b.dataset.tema === t)))
}
$$('.tema button').forEach(
  (b) =>
    (b.onclick = () => {
      const t = b.dataset.tema
      try {
        if (t === 'auto') localStorage.removeItem('tema-bhf')
        else localStorage.setItem('tema-bhf', t)
      } catch {}
      document.documentElement.dataset.tema =
        t !== 'auto' ? t : matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'escuro'
      marcarTema()
    }),
)
marcarTema()

// Capítulos com foto e navegação fixa (do hub fotográfico). Fotos e créditos do Morar em BH.
;(function () {
  const F = '/fotos/'
  const CAPS = [
    ['caminho', 'move', 'No seu caminho', 'Ônibus do MOVE. Foto: Felipe Fernandes Ladislau, CC BY-SA 4.0.'],
    [
      'ritmo',
      'vista-noturna',
      'Último mês',
      'Belo Horizonte ao anoitecer. Foto: Pedro Vilela / Ministério do Turismo, domínio público.',
    ],
    [
      'mudou',
      'savassi',
      'Onde mudou',
      'Praça da Savassi. Foto: Pedro Vilela / Ministério do Turismo, domínio público.',
    ],
    [
      'quando',
      'estacao',
      'Hora e dia',
      'Praça da Estação. Foto: Pedro Vilela / Ministério do Turismo, domínio público.',
    ],
    [
      'anos',
      'palacio',
      'Ano a ano',
      'Palácio da Liberdade. Foto: Pedro Vilela / Ministério do Turismo, domínio público.',
    ],
    [
      'onde',
      'mercado',
      'Onde acontece',
      'Mercado Central. Foto: Pedro Vilela / Ministério do Turismo, domínio público.',
    ],
    [
      'dados',
      'liberdade',
      'Dados',
      'Praça da Liberdade. Foto: Pedro Vilela / Ministério do Turismo, domínio público.',
    ],
  ]
  CAPS.forEach(([id, f, , credito], i) => {
    const h = document.querySelector('#' + id + ' > header')
    if (!h) return
    h.classList.add('capitulo')
    h.style.setProperty('--foto', 'url(' + F + f + '.webp)')
    h.dataset.n = String(i + 1).padStart(2, '0')
    h.insertAdjacentHTML(
      'beforeend',
      '<div class="attr"><button type="button" class="info" aria-label="Crédito da foto"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" /><path d="M12 11v6M12 7.5v.5" /></svg></button><span>' +
        credito +
        '</span></div>',
    )
  })
  fotoOnde()
})()

// Dica própria dos gráficos, no estilo da dica do mapa: o title (ou o <title> do SVG) vira o conteúdo
// e sai do elemento, para o navegador não mostrar o quadrado preto. O mapa tem a dica dele.
const dicaG = document.createElement('div')
dicaG.className = 'dica-mapa dica-grafico'
dicaG.setAttribute('role', 'tooltip')
dicaG.hidden = true
document.body.append(dicaG)
const alvoDica = (el) => {
  if (!el || el.closest('#mapa')) return null
  const svgT = el.querySelector?.(':scope > title')
  if (svgT) {
    el.dataset.dica = svgT.textContent
    el.setAttribute('aria-label', svgT.textContent)
    svgT.remove()
  }
  const c = el.closest('[data-dica], [title]')
  if (!c || c.closest('#mapa')) return null
  if (c.hasAttribute('title')) {
    c.dataset.dica = c.getAttribute('title')
    if (!c.hasAttribute('aria-label')) c.setAttribute('aria-label', c.getAttribute('title'))
    c.removeAttribute('title')
  }
  return c
}
const moverDica = (e) => {
  const r = dicaG.getBoundingClientRect()
  let x = e.clientX + 16,
    y = e.clientY + 16
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 16
  if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 16
  dicaG.style.transform = `translate(${Math.max(8, x)}px, ${Math.max(8, y)}px)`
}
document.addEventListener('mouseover', (e) => {
  const el = alvoDica(e.target)
  if (!el) {
    dicaG.hidden = true
    return
  }
  // "Nome: valor" vira nome em destaque e valor embaixo; número solto ganha "registros"
  const t = el.dataset.dica,
    i = t.indexOf(': ')
  const nome = i > 0 ? t.slice(0, i) : t
  let resto = i > 0 ? t.slice(i + 2) : ''
  if (/^[\d.]+$/.test(resto)) resto += ' registros'
  dicaG.innerHTML = `<p class="dm-nome">${nome}</p>${resto ? `<p>${resto.replace(' · ', '<br>')}</p>` : ''}`
  dicaG.hidden = false
  moverDica(e)
})
document.addEventListener('mousemove', (e) => {
  if (!dicaG.hidden) moverDica(e)
})
document.addEventListener('scroll', () => (dicaG.hidden = true), { passive: true })
