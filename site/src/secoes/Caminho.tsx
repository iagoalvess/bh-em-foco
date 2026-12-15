import { useMemo, useState } from 'react'
import { Busca } from '../componentes/Busca.tsx'
import { Barras } from '../componentes/Graficos.tsx'
import { bairrosNoCaminho } from '../lib/caminho.ts'
import { type Consultas, NOME, PERIODOS, PERIODOS_H } from '../lib/consultas.ts'
import { RAMPA } from '../lib/escala.ts'
import { MINIMO, faixa, sinal } from '../lib/estatistica.ts'
import { fmt, nf, pctAbs } from '../lib/numeros.ts'
import type { Bairro, Crime, Estado } from '../lib/tipos.ts'
import { Cartao, Metodo, Secao } from './Secao.tsx'

const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const NO_PERIODO = ['de madrugada', 'de manhã', 'à tarde', 'à noite']

/**
 * "No seu caminho": registros na rua nos bairros entre dois lugares, nos últimos 12 meses.
 * Os bairros escolhidos ficam só na memória da página: não vão para o endereço nem para o navegador guardar.
 */
export function Caminho({ Q, mudar }: { Q: Consultas; mudar: (m: Partial<Estado>) => void }) {
  const { D, S } = Q
  const c = S.crime
  const [de, setDe] = useState<Bairro | null>(null)
  const [por, setPor] = useState<Bairro | null>(null)
  const [ate, setAte] = useState<Bairro | null>(null)
  const [perEscolhido, setPer] = useState<number | null>(null)
  // roubo na rua por bairro e período é pouco demais para comparar: vale só o dia todo
  const per = c === 'r' ? null : perEscolhido

  const paradas = useMemo(() => (de && ate ? [de, por, ate].filter((b) => b !== null) : []), [de, por, ate])
  const caminho = useMemo(() => bairrosNoCaminho(D.bairros, paradas), [D, paradas])

  const conta = (b: Bairro, k: 'f' | 'fa' | 'r' | 'ra') => (per === null ? soma(b.rua[k]) : b.rua[k][per]!)
  const itens = caminho.map((b) => {
    const n = conta(b, c)
    return { b, n, km: n >= MINIMO ? n / b.area : null }
  })
  const maior = itens.reduce<(typeof itens)[number] | null>(
    (m, x) => (x.km !== null && x.km > (m?.km ?? 0) ? x : m),
    null,
  )
  const total = soma(itens.map((x) => x.n))
  const f = faixa(total, soma(caminho.map((b) => conta(b, `${c}a`))))
  const s = sinal(f)
  const horas = PERIODOS.map((_, i) => soma(caminho.map((b) => b.rua[c][i]!)))
  const N = NOME[c][1]
  const quando = per === null ? '' : ' ' + NO_PERIODO[per]
  const cor = (km: number | null) =>
    km === null || !maior?.km ? RAMPA[0]! : RAMPA[Math.min(5, 1 + Math.floor((5 * km) / maior.km))]!

  return (
    <Secao
      id="caminho"
      sobre="No seu caminho"
      titulo="O que há entre dois lugares"
      texto={
        <>
          Escolha de onde você sai e aonde vai, como de casa ao trabalho. Mostramos os bairros no meio e os{' '}
          {N} registrados <b>na rua</b> em cada um, nos últimos 12 meses. Nada do que você escolhe aqui é
          salvo, enviado ou vai para o link.
        </>
      }
      lado={
        <>
          {caminho.length > 0 && (
            <Cartao className="!px-5 !py-[18px]">
              <div aria-live="polite">
                <p className="rotulo">Em resumo</p>
                <p className="mb-3 text-[17px] leading-snug font-bold">
                  {caminho.length === 1
                    ? `Você fica em ${caminho[0]!.nome}. `
                    : `Você passa por ${caminho.length} bairros. `}
                  {!maior
                    ? `São poucos ${N} registrados na rua${quando} para comparar.`
                    : caminho.length > 1 &&
                      `Onde os ${N} na rua${quando} mais se concentram, para o tamanho do bairro: ${maior.b.nome}.`}
                </p>
                <p className="mb-4">
                  {total === 1 ? `1 ${NOME[c][0]} registrado` : `${fmt(total)} ${N} registrados`} na rua
                  {quando}
                  {caminho.length > 1 && ', somando os bairros'}.{' '}
                  {s !== null && f && (
                    <b className={s < 0 ? 'text-cai' : s > 0 ? 'text-sobe' : undefined}>
                      {s ? `${s < 0 ? '↓ Caiu' : '↑ Subiu'} ${pctAbs(f.v)}` : '→ Manteve'} em relação aos 12
                      meses anteriores.
                    </b>
                  )}
                </p>
              </div>
              {soma(horas) >= MINIMO && (
                <>
                  <p className="rotulo">Período do dia · no caminho todo</p>
                  <Barras valores={horas} rotulos={PERIODOS} alto={horas.indexOf(Math.max(...horas))} />
                </>
              )}
            </Cartao>
          )}
          <Metodo titulo="O que isto não diz">
            <p>
              <b>Não é uma nota de risco.</b> Onde passa mais gente há mais registros, e não sabemos quantas
              pessoas passam em cada lugar.
            </p>
            <p>
              <b>O caminho é aproximado:</b> uma linha entre os bairros, não a rota pelas ruas. Os dados não
              dizem em que rua aconteceu. Se você passa por outro lugar, use "Passando por".
            </p>
            <p>"Na rua" deixa de fora lojas, casas e ônibus, mas pode incluir veículo estacionado.</p>
          </Metodo>
        </>
      }
    >
      <Cartao>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-3">
          {(
            [
              ['Saindo de', 'Bairro de saída', setDe],
              ['Passando por', 'Opcional', setPor],
              ['Chegando em', 'Bairro de chegada', setAte],
            ] as const
          ).map(([rotulo, dica, set]) => (
            <div key={rotulo}>
              <p className="rotulo">{rotulo}</p>
              <Busca campo bairros={D.bairros} rotulo={`${rotulo}: bairro`} dica={dica} aoEscolher={set} />
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <div className="seg" role="group" aria-label="Tipo de ocorrência no caminho">
            {(['f', 'r'] as Crime[]).map((x) => (
              <button key={x} type="button" aria-pressed={c === x} onClick={() => mudar({ crime: x })}>
                {NOME[x][2]}
              </button>
            ))}
          </div>
          <div className="seg flex-wrap" role="group" aria-label="Período do dia no caminho">
            {[null, 0, 1, 2, 3].map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={per === p}
                disabled={c === 'r' && p !== null}
                title={
                  p === null
                    ? undefined
                    : c === 'r'
                      ? 'Há poucos roubos por bairro para separar por período'
                      : PERIODOS_H[p]
                }
                onClick={() => setPer(p)}
              >
                {p === null ? 'Dia todo' : PERIODOS[p]!.charAt(0).toUpperCase() + PERIODOS[p]!.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {caminho.length ? (
          <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] items-start gap-6">
            <MapaCaminho bairros={D.bairros} itens={itens} paradas={paradas} cor={cor} />
            <div>
              <p className="rotulo">Na ordem do caminho · {N} na rua por km²</p>
              <ol className="m-0 list-none p-0">
                {itens.map(({ b, n, km }, i) => (
                  <li
                    key={b.nome}
                    className="border-linha grid grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-2 border-b-2 py-1.5"
                  >
                    <span className="text-suave font-bold">{i + 1}</span>
                    <span>
                      <b>{b.nome}</b> <span className="nota">· {fmt(n)} no total</span>
                      <span
                        className="mt-1 block h-2 rounded-full bg-[#6A9AB4]"
                        style={{ width: `${km && maior?.km ? (100 * km) / maior.km : 0}%` }}
                      />
                    </span>
                    {km === null ? (
                      <span className="nota">poucos registros</span>
                    ) : (
                      <b className="font-extrabold">{nf(km)}</b>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : (
          <p className="bg-fundo text-suave mt-5 rounded px-4 py-8 text-center font-semibold">
            Escolha o bairro de saída e o de chegada para ver o caminho.
          </p>
        )}
      </Cartao>
    </Secao>
  )
}

/** O trecho da cidade com os bairros do caminho numerados na ordem da lista. */
function MapaCaminho({
  bairros,
  itens,
  paradas,
  cor,
}: {
  bairros: Bairro[]
  itens: { b: Bairro; km: number | null }[]
  paradas: Bairro[]
  cor: (km: number | null) => string
}) {
  // enquadra os contornos inteiros dos bairros do caminho, num quadrado
  const pts = itens.flatMap(({ b }) => [...b.d.matchAll(/([\d.-]+) ([\d.-]+)/g)].map((m) => [+m[1]!, +m[2]!]))
  const xs = pts.map((p) => p[0]!)
  const ys = pts.map((p) => p[1]!)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const l = Math.max(x1 - x0, y1 - y0) * 1.1
  const k = l / 400
  // em caminho longo os números se atropelam: ficam só os das paradas
  const numerados = itens
    .map(({ b }, i) => [b, i] as const)
    .filter(([b]) => itens.length <= 10 || paradas.includes(b))
  return (
    <svg
      className="bg-fundo top-5 aspect-square w-full rounded min-[1150px]:sticky"
      viewBox={`${(x0 + x1 - l) / 2} ${(y0 + y1 - l) / 2} ${l} ${l}`}
      role="img"
      aria-label={`Mapa do caminho: ${itens.map((x) => x.b.nome).join(', ')}`}
    >
      {bairros.map((b) => (
        <path key={b.nome} d={b.d} fill="#E4DFD4" stroke="#EFEBE2" strokeWidth={k} />
      ))}
      {itens.map(({ b, km }) => (
        <path key={b.nome} d={b.d} fill={cor(km)} stroke="#14324A" strokeWidth={1.2 * k}>
          <title>{b.nome}</title>
        </path>
      ))}
      <polyline
        points={paradas.map((b) => b.c.join(',')).join(' ')}
        fill="none"
        stroke="#E2A93B"
        strokeWidth={4 * k}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {numerados.map(([b, i]) => (
        <g key={b.nome}>
          <circle cx={b.c[0]} cy={b.c[1]} r={9 * k} fill="#14324A" stroke="#FFFDF8" strokeWidth={1.5 * k} />
          <text
            x={b.c[0]}
            y={b.c[1] + 3.8 * k}
            fontSize={11 * k}
            fontWeight={800}
            textAnchor="middle"
            fill="#FFFDF8"
          >
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  )
}
