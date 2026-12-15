// Formato de public/dados/bh.json (gerado por dados/src/gerar.ts).

export type Lista = [string, number][]
export type Contagem = Record<string, number>

export interface Regional {
  sigla: string
  nome: string
  area: number
  d: string
}

export interface Bairro {
  nome: string
  reg: string
  area: number
  /** Centro no SVG. */
  c: [number, number]
  d: string
  total: number
  /** Roubos: últimos 12 meses, 12 anteriores, por ano, por período do dia (4 faixas de 6 h) e alvo. */
  u12: number
  ant12: number
  anos: Contagem
  f6: number[]
  alvos: Lista
  /** Furtos: o mesmo, com o tipo de local no lugar do alvo. */
  fanos?: Contagem
  fu12?: number
  fant12?: number
  ff6?: number[]
  flocais?: Lista
  /** Só o que aconteceu na rua, por período do dia: últimos 12 meses (f, r) e os 12 anteriores (fa, ra). */
  rua: Record<'f' | 'fa' | 'r' | 'ra', number[]>
}

export interface Dados {
  meta: {
    fonte: string
    atualizado: string
    W: number
    H: number
    totalBH: number
    semBairro: number
    semMatch: number
    janela: string
  }
  regionais: Regional[]
  bairros: Bairro[]
  cidade: {
    anos: Contagem
    meses: Contagem
    horas: number[]
    dias: Contagem
    alvos: Lista
    locais: Lista
    meios: Lista
  }
  furto: {
    anos: Contagem
    meses: Contagem
    horas: number[]
    dias: Contagem
    locais: Lista
    total: number
    semBairro: number
  }
}

export type Crime = 'f' | 'r'
/** t: total · k: por km² · p: período do dia com mais registros. */
export type Metrica = 't' | 'k' | 'p'

export interface Estado {
  crime: Crime
  met: Metrica
  /** Unidade lembrada ao voltar para "Onde há mais". */
  unid: 't' | 'k'
  /** '12m' ou um ano ('2024'). */
  per: string
  todos: boolean
  reg: string | null
  bairro: string | null
  zoom: number
}
