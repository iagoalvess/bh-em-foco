// Baixa as fontes para dados/brutos/ (fora do git). Uso: npm run baixar
//
// Sejusp-MG: bases completas (uma linha por ocorrência) na pasta do Google Drive linkada em
//   https://www.seguranca.mg.gov.br/index.php/transparencia/dados-abertos
//   (a pasta é atualizada todo mês; pegamos os arquivos pelo nome, então a versão nova entra sozinha)
// PBH: bairros e regionais no portal de dados abertos (CKAN), sempre o CSV mais recente.
import { createWriteStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream } from 'node:stream/web'
import { fileURLToPath } from 'node:url'

const BRUTOS = join(dirname(fileURLToPath(import.meta.url)), '..', 'brutos')
const PASTA_SEJUSP = '1CjziaHx_ehpY6XozeV5FIR-zoCfCjh8k'
// os portais recusam clientes sem cara de navegador
const CAB = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
}

async function texto(url: string) {
  const r = await fetch(url, { headers: CAB })
  if (!r.ok) throw new Error(`${r.status} em ${url}`)
  return r.text()
}

async function baixar(url: string, destino: string) {
  const r = await fetch(url, { headers: CAB })
  if (!r.ok || !r.body) throw new Error(`${r.status} em ${url}`)
  const total = Number(r.headers.get('content-length') ?? 0)
  if (total && existsSync(destino) && statSync(destino).size === total) {
    console.log(`já atualizado: ${destino}`)
    await r.body.cancel()
    return
  }
  await pipeline(Readable.fromWeb(r.body as ReadableStream), createWriteStream(destino))
  console.log(`${(statSync(destino).size / 1e6).toFixed(0)} MB → ${destino}`)
}

/** Arquivos da pasta pública do Drive: [id, nome]. */
async function listarPasta(id: string): Promise<[string, string][]> {
  const html = await texto(`https://drive.google.com/embeddedfolderview?id=${id}`)
  const re =
    /<a href="https:\/\/drive\.google\.com\/file\/d\/([\w-]+)[^"]*"[^>]*>[\s\S]*?<div class="flip-entry-title">([^<]+)<\/div>/g
  return [...html.matchAll(re)].map((m) => [m[1]!, m[2]!])
}

const doDrive = (id: string) =>
  `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`

/** CSV mais recente de um conjunto do portal da PBH. */
async function ckanMaisRecente(conjunto: string): Promise<string> {
  const j = JSON.parse(await texto(`https://dados.pbh.gov.br/api/3/action/package_show?id=${conjunto}`)) as {
    result: { resources: { url: string; format?: string; created?: string }[] }
  }
  const csv = j.result.resources
    .filter((r) => /csv/i.test(r.format ?? '') || r.url.endsWith('.csv'))
    .toSorted((a, b) => (a.created ?? '').localeCompare(b.created ?? ''))
  const ult = csv.at(-1)
  if (!ult) throw new Error(`sem CSV em ${conjunto}`)
  return ult.url
}

mkdirSync(BRUTOS, { recursive: true })

await baixar(await ckanMaisRecente('bairro-popular'), join(BRUTOS, 'bairros.csv'))
await baixar(await ckanMaisRecente('regiao-administrativa'), join(BRUTOS, 'regionais.csv'))

const arquivos = await listarPasta(PASTA_SEJUSP)
const roubo = arquivos.find(([, n]) => /^Alvo - Roubo Consumado/i.test(n))
if (!roubo) throw new Error('Não achei "Alvo - Roubo Consumado" na pasta da Sejusp.')
console.log('roubos:', roubo[1])
await baixar(doDrive(roubo[0]), join(BRUTOS, 'roubos.csv'))

const furtos = arquivos.filter(([, n]) => /^Furto Consumado - /i.test(n))
if (!furtos.length) throw new Error('Não achei "Furto Consumado" na pasta da Sejusp.')
for (const [id, nome] of furtos) {
  // "Furto Consumado - Jan 2012 a Dez 2014.csv" → furtos-2012.csv
  const ano = nome.match(/\d{4}/)?.[0] ?? id
  console.log('furtos:', nome)
  await baixar(doDrive(id), join(BRUTOS, `furtos-${ano}.csv`))
}

const hom = arquivos.find(([, n]) => /^V[ií]timas de Homic[ií]dio Consumado/i.test(n))
if (!hom) throw new Error('Não achei "Vítimas de Homicídio Consumado" na pasta da Sejusp.')
console.log('homicídios:', hom[1])
await baixar(doDrive(hom[0]), join(BRUTOS, 'homicidios.csv'))
