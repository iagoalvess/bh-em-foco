import { type KeyboardEvent, type MouseEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { type Consultas, NOME, PERIODOS, REG } from '../lib/consultas.ts'
import type { Escala } from '../lib/escala.ts'
import { fmt, nf } from '../lib/numeros.ts'
import type { Bairro } from '../lib/tipos.ts'

interface Props {
  Q: Consultas
  E: Escala
  soRegionais: boolean
  irReg: (s: string) => void
  irBairro: (b: Bairro) => void
  alternarTodos: () => void
  zoom: (fator: number) => void
}

/** Centro de uma regional: média dos centros dos bairros. */
function centroReg(bs: Bairro[]): [number, number] {
  return [bs.reduce((x, b) => x + b.c[0], 0) / bs.length, bs.reduce((x, b) => x + b.c[1], 0) / bs.length]
}

const ativar = (ev: KeyboardEvent, f: () => void) => ev.key === 'Enter' && f()

export function Mapa({ Q, E, soRegionais, irReg, irBairro, alternarTodos, zoom }: Props) {
  const { D, S } = Q
  const ref = useRef<SVGSVGElement>(null)
  const [tam, setTam] = useState({ w: 0, h: 0 })
  const [dica, setDica] = useState<{ x: number; y: number; t: ReactNode } | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ob = new ResizeObserver(([e]) => e && setTam({ w: e.contentRect.width, h: e.contentRect.height }))
    ob.observe(el)
    return () => ob.disconnect()
  }, [])

  // enquadramento: a cidade, ou a regional escolhida (salvo com "Todos os bairros" e um bairro aberto)
  let [x, y, w, h] = [-30, -30, D.meta.W + 60, D.meta.H + 60]
  if (S.reg && (!S.todos || !S.bairro)) {
    const bs = Q.regBs(S.reg)
    const xs = bs.map((b) => b.c[0])
    const ys = bs.map((b) => b.c[1])
    x = Math.min(...xs) - 90
    y = Math.min(...ys) - 90
    w = Math.max(...xs) - x + 90
    h = Math.max(...ys) - y + 90
  }
  const cx = x + w / 2
  const cy = y + h / 2
  w /= S.zoom
  h /= S.zoom
  const vb = [cx - w / 2, cy - h / 2, w, h] as const
  // k: quanto vale 1 px da tela em unidades do mapa (textos com tamanho fixo em qualquer zoom)
  const k = tam.w ? 1 / Math.min(tam.w / vb[2], tam.h / vb[3]) : 2

  const mostrar = (ev: MouseEvent, t: ReactNode) => setDica({ x: ev.clientX, y: ev.clientY, t })
  const rotulo = (v: number | null) =>
    S.met === 'p'
      ? v === null
        ? 'poucos registros'
        : 'mais registros de ' + PERIODOS[v]
      : v === null
        ? '—'
        : S.met === 'k'
          ? nf(v) + ' registros por km²'
          : fmt(v) + ' ' + NOME[S.crime][1]

  const lista = soRegionais ? [] : S.reg && !S.todos ? Q.regBs(S.reg) : D.bairros
  // até 3 etiquetas com os maiores valores da vista (ou a do bairro aberto)
  const aberto = S.bairro ? D.bairros.find((b) => b.nome === S.bairro) : undefined
  const etiquetas: [Bairro, string][] = aberto
    ? [[aberto, S.met === 'p' ? (PERIODOS[Q.metB(aberto) ?? -1] ?? '—') : nf(Q.metB(aberto) ?? 0)]]
    : S.met === 'p'
      ? []
      : lista
          .map((b) => [b, Q.metB(b) ?? 0] as const)
          .filter(([b, v]) => v > 0 && (S.met !== 'k' || b.area >= 0.3))
          .toSorted((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([b, v]) => [b, nf(v)])

  return (
    <div className="relative min-h-0 flex-1">
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- só esconde a dica ao sair do mapa */}
      <svg
        ref={ref}
        className="mapa block h-full w-full max-[1150px]:aspect-[1000/1444] max-[1150px]:max-h-[72vh]"
        viewBox={vb.join(' ')}
        role="img"
        aria-label={`Mapa de ${S.reg ? 'regional ' + REG[S.reg] : 'Belo Horizonte'}`}
        onMouseLeave={() => setDica(null)}
      >
        {soRegionais ? (
          <>
            {D.regionais.map((r) => {
              const v = Q.metR(r.sigla)
              return (
                <path
                  key={r.sigla}
                  d={r.d}
                  className="area"
                  fill={E.cor(v)}
                  stroke="#EFEBE2"
                  strokeWidth={3}
                  tabIndex={0}
                  role="button"
                  aria-label={`${REG[r.sigla]}: ${rotulo(v)}`}
                  onMouseMove={(ev) =>
                    mostrar(
                      ev,
                      <>
                        <b>{REG[r.sigla]}</b>
                        <br />
                        {rotulo(v)}
                        <br />
                        Clique para ver os bairros
                      </>,
                    )
                  }
                  onClick={() => {
                    setDica(null)
                    irReg(r.sigla)
                  }}
                  onKeyDown={(ev) => ativar(ev, () => irReg(r.sigla))}
                />
              )
            })}
            {D.regionais.map((r) => {
              const [tx, ty] = centroReg(Q.regBs(r.sigla))
              return (
                <text
                  key={r.sigla}
                  x={tx}
                  y={ty + 4 * k}
                  textAnchor="middle"
                  fontSize={12 * k}
                  fontWeight={800}
                  fill="#14324A"
                  stroke="#FFFDF8"
                  strokeWidth={3.5 * k}
                  paintOrder="stroke"
                  pointerEvents="none"
                >
                  {REG[r.sigla]}
                </text>
              )
            })}
          </>
        ) : (
          <>
            {S.reg &&
              !S.todos &&
              D.regionais
                .filter((r) => r.sigla !== S.reg)
                .map((r) => <path key={r.sigla} d={r.d} fill="#E4DFD4" stroke="#EFEBE2" strokeWidth={3} />)}
            {lista.map((b) => {
              const v = Q.metB(b)
              return (
                <path
                  key={b.nome}
                  d={b.d}
                  className="area"
                  fill={E.cor(v)}
                  stroke="#FFFDF8"
                  strokeWidth={0.7}
                  tabIndex={0}
                  role="button"
                  aria-label={`${b.nome}: ${rotulo(v)}`}
                  onMouseMove={(ev) =>
                    mostrar(
                      ev,
                      <>
                        <b>{b.nome}</b> · {REG[b.reg]}
                        <br />
                        {rotulo(v)}
                      </>,
                    )
                  }
                  onClick={() => {
                    setDica(null)
                    irBairro(b)
                  }}
                  onKeyDown={(ev) => ativar(ev, () => irBairro(b))}
                />
              )
            })}
            {(S.reg && !S.todos ? D.regionais.filter((r) => r.sigla === S.reg) : D.regionais).map((r) => (
              <path
                key={r.sigla}
                d={r.d}
                fill="none"
                stroke="#14324A"
                strokeWidth={1.6}
                pointerEvents="none"
              />
            ))}
            {aberto && (
              <path d={aberto.d} fill="none" stroke="#E2A93B" strokeWidth={4} pointerEvents="none" />
            )}
          </>
        )}
        {etiquetas.map(([b, valor]) => (
          <Etiqueta key={b.nome} b={b} valor={valor} k={k} lado={b.c[0] < cx ? -1 : 1} vb={vb} />
        ))}
      </svg>

      <div className="absolute right-0 bottom-2 flex items-center gap-1.5">
        <button
          type="button"
          role="switch"
          aria-checked={S.todos}
          title="Ver a cidade inteira dividida em bairros"
          onClick={alternarTodos}
          className="botao h-[34px] text-[13px]"
        >
          <i
            className={`relative h-4 w-7 rounded-full transition-colors ${S.todos ? 'bg-texto' : 'bg-linha'} after:absolute after:top-0.5 after:h-3 after:w-3 after:rounded-full after:bg-white after:transition-[left] ${S.todos ? 'after:left-[14px]' : 'after:left-0.5'}`}
          />
          Todos os bairros
        </button>
        <button
          type="button"
          className="botao h-[34px] w-[34px] justify-center p-0"
          aria-label="Afastar"
          onClick={() => zoom(1 / 1.4)}
        >
          −
        </button>
        <button
          type="button"
          className="botao h-[34px] w-[34px] justify-center p-0"
          aria-label="Aproximar"
          onClick={() => zoom(1.4)}
        >
          +
        </button>
      </div>

      {dica && (
        <div className="dica" style={{ left: Math.min(innerWidth - 250, dica.x + 14), top: dica.y + 14 }}>
          {dica.t}
        </div>
      )}
    </div>
  )
}

/** Etiqueta com o valor real em cima do mapa: [valor | nome], ligada ao centro do bairro. */
function Etiqueta({
  b,
  valor,
  k,
  lado,
  vb,
}: {
  b: Bairro
  valor: string
  k: number
  lado: number
  vb: readonly number[]
}) {
  const [x, y] = b.c
  const w1 = valor.length * 13 * k * 0.62 + 12 * k
  const w2 = b.nome.length * 12 * k * 0.58 + 14 * k
  const hh = 22 * k
  const topo = y - 22 * k - hh / 2
  let l = lado
  if (l < 0 && x - 34 * k - w1 - w2 < vb[0]!) l = 1
  else if (l > 0 && x + 34 * k + w1 + w2 > vb[0]! + vb[2]!) l = -1
  const tx = x + l * 34 * k
  const esq = l > 0 ? tx : tx - w1 - w2
  return (
    <g pointerEvents="none">
      <line x1={x} y1={y} x2={tx} y2={y - 22 * k} stroke="#14324A" strokeWidth={1.5 * k} />
      <circle cx={x} cy={y} r={3.5 * k} fill="#14324A" />
      <rect
        x={esq + w1 - 4 * k}
        y={topo}
        width={w2 + 4 * k}
        height={hh}
        rx={6 * k}
        fill="#FFFDF8"
        stroke="#14324A"
        strokeWidth={1.5 * k}
      />
      <rect x={esq} y={topo} width={w1} height={hh} rx={6 * k} fill="#14324A" />
      <text x={esq + 6 * k} y={topo + hh / 2 + 4.5 * k} fontSize={13 * k} fontWeight={800} fill="#F5F1E8">
        {valor}
      </text>
      <text
        x={esq + w1 + 6 * k}
        y={topo + hh / 2 + 4.5 * k}
        fontSize={12 * k}
        fontWeight={700}
        fill="#14324A"
      >
        {b.nome}
      </text>
    </g>
  )
}
