// A seleção do painel no endereço, para o link copiado abrir igual: #roubos&bairro=santa-efigenia&ano=2025
type Painel = {
  tipo: string // f, r ou h
  per: string // '12m' ou o ano
  met: string // 'mais' ou 'hora'
  hora: number
  unid: string // 'total' ou 'km'
  todos: boolean
  reg: string | null
  bairro: string | null
}
type Lugares = { bairros: { nome: string; reg: string }[]; regionais: { sigla: string; nome: string }[] }

export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const TIPOS = ['furtos', 'roubos', 'homicidios'] // a inicial é o tipo no painel
const HORAS = ['madrugada', 'manha', 'tarde', 'noite']

/** O que o endereço escolhe; o que ele não diz, ou diz errado, fica de fora. */
export function lerLink(hash: string, D: Lugares): Partial<Painel> {
  const [tipo = '', ...resto] = hash.slice(1).split('&')
  const novo = TIPOS.includes(tipo)
  // Links antigos (#t=r&b=Savassi, até dez/2026) continuam abrindo.
  const p = new URLSearchParams(novo ? resto.join('&') : hash.slice(1))
  const s: Partial<Painel> = {}
  const t = novo ? tipo[0]! : (p.get('t') ?? '')
  if (/^[frh]$/.test(t)) s.tipo = t
  const ano = p.get(novo ? 'ano' : 'p') ?? ''
  if (/^\d{4}$/.test(ano)) s.per = ano
  const hora = novo
    ? HORAS.indexOf(p.get('hora') ?? '')
    : p.get('m') === 'hora'
      ? Number(p.get('h') ?? 3)
      : -1
  if (HORAS[hora]) {
    s.met = 'hora'
    s.hora = hora
  }
  if (p.get(novo ? 'por' : 'u') === (novo ? 'km2' : 'km')) s.unid = 'km'
  if (novo ? p.get('ver') === 'bairros' : p.get('todos')) s.todos = true
  const b = D.bairros.find((x) => (novo ? slug(x.nome) === p.get('bairro') : x.nome === p.get('b')))
  const r = D.regionais.find((x) => (novo ? slug(x.nome) === p.get('regional') : x.sigla === p.get('r')))
  if (b) {
    s.reg = b.reg
    s.bairro = b.nome
  } else if (r) s.reg = r.sigla
  return s
}

/** Vazio quando está tudo como na abertura. */
export function escreverLink(s: Painel, D: Lugares): string {
  const regional = D.regionais.find((r) => r.sigla === s.reg)
  const partes = [
    s.bairro ? 'bairro=' + slug(s.bairro) : regional && 'regional=' + slug(regional.nome),
    s.per !== '12m' && 'ano=' + s.per,
    s.met === 'hora' && 'hora=' + HORAS[s.hora],
    s.unid === 'km' && 'por=km2',
    s.todos && 'ver=bairros',
  ].filter(Boolean)
  const tipo = TIPOS.find((t) => t[0] === s.tipo)
  return partes.length || s.tipo !== 'f' ? '#' + [tipo, ...partes].join('&') : ''
}
