// Quando acontece, ano a ano, e onde/contra quem.
import { type Consultas, NOME } from '../lib/consultas.ts'
import { fmt, legivel } from '../lib/numeros.ts'
import { ListaBarras } from '../componentes/Graficos.tsx'
import { Cartao, Metodo, Secao } from './Secao.tsx'

const DIAS = [
  'SEGUNDA-FEIRA',
  'TERÇA-FEIRA',
  'QUARTA-FEIRA',
  'QUINTA-FEIRA',
  'SEXTA-FEIRA',
  'SÁBADO',
  'DOMINGO',
]

const dia = (d: string) => legivel(d).split('-')[0]
/** Ponto no relógio (centro 160,160). */
const P = (r: number, a: number) => `${160 + r * Math.cos(a)} ${160 + r * Math.sin(a)}`

export function Quando({ Q }: { Q: Consultas }) {
  const c = Q.S.crime
  const N = NOME[c][1]
  const hs = c === 'r' ? Q.D.cidade.horas : Q.D.furto.horas
  const mx = Math.max(...hs)
  const hp = hs.indexOf(mx)
  const tot = hs.reduce((a, b) => a + b, 0) || 1
  const noite = [...hs.slice(18), ...hs.slice(0, 6)].reduce((a, b) => a + b, 0)
  const src = c === 'r' ? Q.D.cidade.dias : Q.D.furto.dias
  const v = DIAS.map((d) => src[d] ?? 0)
  const mv = Math.max(...v)
  const mn = Math.min(...v)
  return (
    <Secao
      id="quando"
      sobre="Quando acontece"
      titulo="A hora e o dia da semana"
      texto={
        <>
          O pico dos {N} registrados é às <b>{hp}h</b>. {Math.round((100 * noite) / tot)}% são registrados
          entre 18h e 6h (as barras escuras do relógio).
        </>
      }
      lado={
        <Metodo titulo="Atenção">
          <p>
            A hora é a que a vítima informou no registro. Muito furto só é percebido depois, então a hora é
            aproximada, principalmente de madrugada.
          </p>
        </Metodo>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-5">
        <Cartao>
          <h3 className="text-[19px]">Relógio de 24 horas</h3>
          <p className="nota mb-3.5">Cada barra é uma hora · últimos 12 meses · BH inteira</p>
          <svg
            viewBox="0 0 320 320"
            className="mx-auto block w-full max-w-[380px]"
            role="img"
            aria-label={`${N} por hora; pico às ${hp}h`}
          >
            {hs.map((x, h) => {
              const a0 = (h / 24) * 2 * Math.PI - Math.PI / 2
              const a1 = a0 + ((2 * Math.PI) / 24) * 0.82
              const r1 = 56 + (80 * x) / mx
              return (
                <path
                  key={h}
                  d={`M${P(56, a0)}L${P(r1, a0)}A${r1} ${r1} 0 0 1 ${P(r1, a1)}L${P(56, a1)}A56 56 0 0 0 ${P(56, a0)}Z`}
                  fill={h === hp ? '#14324A' : h >= 6 && h < 18 ? '#9DBFCF' : '#3F7393'}
                >
                  <title>{`${h}h: ${fmt(x)}`}</title>
                </path>
              )
            })}
            {(
              [
                ['meia-noite', 0],
                ['6h', 6],
                ['meio-dia', 12],
                ['18h', 18],
              ] as const
            ).map(([t, h]) => {
              const a = (h / 24) * 2 * Math.PI - Math.PI / 2
              return (
                <text
                  key={t}
                  x={160 + 150 * Math.cos(a)}
                  y={164 + 150 * Math.sin(a)}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill="#5A6470"
                >
                  {t}
                </text>
              )
            })}
            <text x={160} y={162} textAnchor="middle" fontSize={34} fontWeight={800} fill="#14324A">
              {hp}h
            </text>
            <text x={160} y={180} textAnchor="middle" fontSize={11} fontWeight={700} fill="#5A6470">
              hora de pico
            </text>
          </svg>
        </Cartao>
        <Cartao>
          <h3 className="text-[19px]">Dia da semana</h3>
          <p className="nota mb-3.5">Últimos 12 meses · BH inteira</p>
          <svg
            viewBox="0 0 520 230"
            className="w-full"
            role="img"
            aria-label={DIAS.map((d, i) => `${d.toLowerCase()} ${v[i]}`).join(', ')}
          >
            {v.map((n, i) => {
              const x = 14 + i * 72
              const h = (160 * n) / (mv || 1)
              return (
                <g key={i}>
                  <rect
                    x={x}
                    y={182 - h}
                    width={56}
                    height={h}
                    rx={8}
                    fill={n === mv ? '#14324A' : '#9DBFCF'}
                  />
                  <text
                    x={x + 28}
                    y={174 - h}
                    textAnchor="middle"
                    fontSize={13}
                    fontWeight={800}
                    fill="#14324A"
                  >
                    {fmt(n)}
                  </text>
                  <text x={x + 28} y={204} textAnchor="middle" fontSize={13} fontWeight={700} fill="#5A6470">
                    {DIAS[i]!.slice(0, 3).toLowerCase()}
                  </text>
                </g>
              )
            })}
          </svg>
          <p className="mt-3.5 text-[15px]">
            <b>{dia(DIAS[v.indexOf(mv)]!)}</b> tem mais registros e <b>{dia(DIAS[v.indexOf(mn)]!)}</b> tem
            menos: diferença de {Math.round((100 * (mv - mn)) / (mn || 1))}%.
          </p>
        </Cartao>
      </div>
    </Secao>
  )
}

export function Anos({ Q, irAno }: { Q: Consultas; irAno: (a: string) => void }) {
  const c = Q.S.crime
  const A = Q.D.cidade.anos
  const F = Q.D.furto.anos
  // eixo com todos os anos das duas bases (furtos começam antes dos roubos)
  const anos = [...new Set([...Object.keys(A), ...Object.keys(F)])].toSorted()
  const iniR = Object.keys(A).toSorted()[0] ?? ''
  const iniF = Object.keys(F).toSorted()[0] ?? ''
  const teto = Math.ceil(Math.max(...Object.values(A), ...Object.values(F)) / 20000) * 20000
  const X = (i: number) => 70 + i * (800 / (anos.length - 1))
  const Y = (n: number) => 260 - (230 * n) / teto
  const linha = (src: Record<string, number>, k: 'f' | 'r') => {
    const on = k === c
    const cor = on ? '#14324A' : '#9DBFCF'
    const pts = anos.flatMap((a, i) =>
      src[a] !== undefined ? [[X(i), Y(src[a]!), src[a]!, a] as const] : [],
    )
    const ult = pts.at(-1)
    return (
      <g key={k}>
        <polyline
          points={pts.map((p) => p[0] + ',' + p[1]).join(' ')}
          fill="none"
          stroke={cor}
          strokeWidth={on ? 4 : 2.5}
          strokeLinejoin="round"
        />
        {pts.map(([x, y, n, a]) => (
          <g key={a} onClick={on ? () => irAno(a) : undefined} className={on ? 'cursor-pointer' : undefined}>
            <circle
              cx={x}
              cy={y}
              r={on ? 6 : 4}
              fill={a === Q.anoAberto ? '#FFFDF8' : cor}
              stroke={cor}
              strokeWidth={2.5}
            >
              <title>{`${NOME[k][1]} ${a}: ${fmt(n)}`}</title>
            </circle>
            {on && (
              <text x={x} y={y - 13} textAnchor="middle" fontSize={12} fontWeight={800} fill="#14324A">
                {(n / 1000).toFixed(1).replace('.', ',')} mil
              </text>
            )}
          </g>
        ))}
        {ult && (
          <text x={ult[0] + 14} y={ult[1] + 22} fontSize={14} fontWeight={800} fill={cor}>
            {NOME[k][1]}
          </text>
        )}
      </g>
    )
  }
  const grade = [0, 1, 2, 3, 4].map((i) => (teto * i) / 4)
  return (
    <Secao
      id="anos"
      sobre="Ao longo dos anos"
      titulo="Furtos e roubos ano a ano"
      texto={
        c === 'r' ? (
          <>
            Os roubos registrados caíram de <b>{fmt(A[iniR] ?? 0)}</b> em {iniR} para{' '}
            <b>{fmt(A[String(Number(Q.anoAberto ?? anos.at(-1)) - 1)] ?? 0)}</b> em{' '}
            {Number(Q.anoAberto ?? anos.at(-1)) - 1}. Clique num ano para ver o mapa daquele ano.
          </>
        ) : (
          <>
            Os furtos registrados ficaram entre{' '}
            <b>
              {fmt(
                Math.min(
                  ...Object.entries(F)
                    .filter(([a]) => a !== Q.anoAberto)
                    .map((x) => x[1]),
                ),
              )}
            </b>{' '}
            e <b>{fmt(Math.max(...Object.values(F)))}</b> por ano desde {iniF}. Clique num ano para ver o mapa
            daquele ano.
          </>
        )
      }
      lado={
        <Metodo titulo="Atenção">
          <p>
            Contamos registros, não todos os crimes que aconteceram. Uma queda pode ser menos crime ou menos
            gente registrando. A base de roubos começa em {iniR} e a de furtos em {iniF}.
          </p>
        </Metodo>
      }
    >
      <Cartao>
        <svg
          viewBox="0 0 960 300"
          className="w-full"
          role="img"
          aria-label="Roubos e furtos registrados por ano em Belo Horizonte"
        >
          {grade.map((g) => (
            <g key={g}>
              <line x1={70} x2={880} y1={Y(g)} y2={Y(g)} stroke="#DEDAD0" strokeWidth={g ? 1 : 2} />
              <text x={60} y={Y(g) + 4} textAnchor="end" fontSize={12} fontWeight={700} fill="#5A6470">
                {g ? g / 1000 + ' mil' : '0'}
              </text>
            </g>
          ))}
          {linha(A, 'r')}
          {linha(F, 'f')}
          {anos.map((a, i) => (
            <text
              key={a}
              x={X(i)}
              y={290}
              textAnchor="middle"
              fontSize={12}
              fontWeight={700}
              fill={a === Q.S.per ? '#14324A' : '#5A6470'}
            >
              {a === Q.anoAberto ? a + '*' : a}
            </text>
          ))}
        </svg>
        {Q.anoAberto && <p className="nota mt-1">*{Q.anoAberto} ainda em andamento.</p>}
      </Cartao>
    </Secao>
  )
}

export function Onde({ Q }: { Q: Consultas }) {
  const c = Q.S.crime
  const N = NOME[c][1]
  return (
    <Secao
      id="onde"
      sobre="Onde e contra quem"
      titulo="O tipo de lugar e o alvo"
      lado={
        <Metodo titulo="Atenção">
          <p>A base diz o tipo de lugar e, nos roubos, quem foi o alvo. Ela não diz a rua nem o número.</p>
        </Metodo>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-5">
        <Cartao>
          <h3 className="text-[19px]">Onde aconteceu</h3>
          <p className="nota mb-3.5">{N} · últimos 12 meses · BH inteira</p>
          <ListaBarras
            itens={(c === 'r' ? Q.D.cidade.locais : Q.D.furto.locais).map(([k, n]) => [legivel(k), n])}
          />
        </Cartao>
        <Cartao>
          <h3 className="text-[19px]">Quem foi o alvo</h3>
          <p className="nota mb-3.5">
            Roubos · últimos 12 meses · BH inteira{c === 'f' && '. A base de furtos não informa o alvo.'}
          </p>
          <ListaBarras itens={Q.D.cidade.alvos} />
        </Cartao>
      </div>
    </Secao>
  )
}
