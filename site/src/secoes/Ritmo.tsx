import { type Consultas, NOME } from '../lib/consultas.ts'
import { modelo } from '../lib/estatistica.ts'
import { MES, MES_LONGO, fmt, maiuscula, mesCurto, pct, pctAbs } from '../lib/numeros.ts'
import { Cartao, Metodo, Secao } from './Secao.tsx'

/** "Este mês foi normal?": cada mês contra a faixa do que seria comum para a época, e o que esperar do próximo. */
export function Ritmo({ Q }: { Q: Consultas }) {
  const N = NOME[Q.S.crime][1]
  const M = modelo(Q.meses())
  const n = M.meses.length
  const obs = M.meses.map((x) => x[1])
  const idx = [...Array(n + 1).keys()]
  const lo = idx.map(M.min)
  const hi = idx.map(M.max)
  const topo = Math.max(...obs, ...hi) * 1.05
  const base = Math.min(...obs, ...lo) * 0.9
  const X = (i: number) => 70 + i * (850 / n)
  const Y = (v: number) => 255 - (225 * (v - base)) / (topo - base)
  const ultimo = M.meses.at(-1)?.[0] ?? '2000-01'
  const [ano, mes] = ultimo.split('-').map(Number) as [number, number]
  const prox = mes === 12 ? `${ano + 1}-01` : `${ano}-${String(mes + 1).padStart(2, '0')}`
  const bruto = (topo - base) / 3
  const p10 = 10 ** Math.floor(Math.log10(bruto))
  const passo = p10 * (bruto / p10 > 5 ? 5 : bruto / p10 > 2 ? 2 : 1)
  const grade: number[] = []
  for (let g = Math.ceil(base / passo) * passo; g < topo; g += passo) grade.push(g)
  const fora = obs.filter((_, i) => Math.abs(M.z(i)) > 1.96).length
  // efeito de cada mês do calendário
  const ep = Array<number>(12).fill(0)
  M.meses.slice(0, 12).forEach((x, k) => (ep[Number(x[0].slice(5)) - 1] = M.epoca(k)))
  const mx = ep.indexOf(Math.max(...ep))
  const mn = ep.indexOf(Math.min(...ep))
  const escEp = Math.max(...ep.map(Math.abs)) || 1
  const mesU = MES_LONGO[mes - 1]!

  return (
    <Secao
      id="ritmo"
      sobre="O ritmo da cidade"
      titulo="Este mês foi normal?"
      texto={
        <>
          Em{' '}
          <b>
            {mesU} de {ano}
          </b>{' '}
          foram {fmt(obs.at(-1) ?? 0)} {N}. O normal para {mesU} era entre{' '}
          <b>
            {fmt(lo[n - 1]!)} e {fmt(hi[n - 1]!)}
          </b>
          .{' '}
          {fora
            ? `${fora} dos últimos ${n} meses ficaram fora da faixa.`
            : `Nenhum dos últimos ${n} meses saiu da faixa: as mudanças vêm da tendência e da época do ano, não de meses fora do comum.`}
        </>
      }
      lado={
        <>
          <Cartao className="!px-5 !py-[18px]">
            <p className="rotulo">Tendência</p>
            <p className="my-1 text-[30px] leading-[1.05] font-extrabold tracking-[-0.02em]">
              <span style={{ color: M.ano < 0 ? 'var(--color-cai)' : 'var(--color-sobe)' }}>
                {pct(M.ano)}
              </span>{' '}
              <span className="text-[17px]">por ano</span>
            </p>
            <p className="nota">
              Descontada a época do ano, os {N} registrados {M.ano < 0 ? 'caem' : 'sobem'} cerca de{' '}
              {pctAbs(M.ano)} a cada ano.
            </p>
          </Cartao>
          <Cartao className="!px-5 !py-[18px]">
            <p className="rotulo">O que esperar no próximo mês</p>
            <p className="my-1 text-[30px] leading-[1.05] font-extrabold tracking-[-0.02em]">
              {fmt(lo[n]!)} a {fmt(hi[n]!)}
            </p>
            <p className="nota">
              {maiuscula(N)} esperados para <b className="text-texto">{MES_LONGO[mes % 12]}</b>, se nada
              mudar. Fora disso, é sinal de que algo diferente aconteceu.
            </p>
          </Cartao>
          <Metodo titulo="Como sabemos o que é normal">
            <p>
              Alguns meses sempre têm mais registros (fevereiro, com o Carnaval) e os números vêm mudando ano
              a ano. A faixa clara mostra o que seria comum para cada mês, levando isso em conta.
            </p>
          </Metodo>
        </>
      }
    >
      <Cartao>
        <svg
          viewBox="0 0 960 300"
          className="w-full"
          role="img"
          aria-label={`${N} por mês com a faixa do normal; ${fora} de ${n} meses fora da faixa`}
        >
          {grade.map((g) => (
            <g key={g}>
              <line x1={70} x2={930} y1={Y(g)} y2={Y(g)} stroke="#DEDAD0" />
              <text x={60} y={Y(g) + 4} textAnchor="end" fontSize={12} fontWeight={700} fill="#5A6470">
                {fmt(g)}
              </text>
            </g>
          ))}
          <path
            d={`M${lo
              .slice(0, n)
              .map((v, i) => `${X(i)} ${Y(v)}`)
              .join('L')}L${hi
              .slice(0, n)
              .map((v, i) => `${X(i)} ${Y(v)}`)
              .toReversed()
              .join('L')}Z`}
            fill="#CFE0E7"
            opacity={0.8}
          />
          <path
            d={`M${X(n - 1)} ${Y(lo[n - 1]!)}L${X(n)} ${Y(lo[n]!)}L${X(n)} ${Y(hi[n]!)}L${X(n - 1)} ${Y(hi[n - 1]!)}Z`}
            fill="none"
            stroke="#6A9AB4"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          <polyline
            points={obs.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}
            fill="none"
            stroke="#6A9AB4"
            strokeWidth={1.5}
          />
          {obs.map((v, i) => {
            const z = M.z(i)
            const f = z > 1.96 ? 1 : z < -1.96 ? -1 : 0
            return (
              <circle
                key={i}
                cx={X(i)}
                cy={Y(v)}
                r={f ? 7 : 4.5}
                fill={f > 0 ? '#B8622F' : f < 0 ? '#2F6E93' : '#14324A'}
                stroke="#FFFDF8"
                strokeWidth={2}
              >
                <title>{`${mesCurto(M.meses[i]![0])}: ${fmt(v)} ${N} · normal entre ${fmt(lo[i]!)} e ${fmt(hi[i]!)}`}</title>
              </circle>
            )
          })}
          <text x={X(n)} y={Y(hi[n]!) - 10} textAnchor="middle" fontSize={12} fontWeight={800} fill="#3F7393">
            {mesCurto(prox)}?
          </text>
          {M.meses.map(([k], i) =>
            i % 3 === 0 || i === n - 1 ? (
              <text
                key={k}
                x={X(i)}
                y={285}
                textAnchor="middle"
                fontSize={12}
                fontWeight={700}
                fill="#5A6470"
              >
                {mesCurto(k)}
              </text>
            ) : null,
          )}
        </svg>
        <p className="nota mt-2">
          A faixa clara é o normal esperado para cada mês, levando em conta a tendência e a época do ano.
          Ponto fora da faixa é mês fora do comum.
        </p>
      </Cartao>
      <Cartao className="mt-5">
        <p className="rotulo">Época do ano · comparada a um mês comum</p>
        <p className="nota mb-2">
          <b className="text-texto">{maiuscula(MES_LONGO[mx]!)}</b> costuma ter {pctAbs(ep[mx]!)} mais {N} que
          um mês comum. <b className="text-texto">{maiuscula(MES_LONGO[mn]!)}</b>, {pctAbs(ep[mn]!)} menos.
        </p>
        <svg
          viewBox="0 0 600 90"
          className="w-full"
          role="img"
          aria-label={ep.map((v, k) => `${MES_LONGO[k]}: ${pct(v)}`).join(', ')}
        >
          {ep.map((v, k) => {
            const h = (60 * Math.abs(v)) / escEp
            const x = k * 50 + 4
            return (
              <g key={k}>
                <rect
                  x={x}
                  y={v > 0 ? 38 - h / 2 : 38}
                  width={42}
                  height={Math.max(2, h / 2)}
                  rx={4}
                  fill={v > 0 ? '#B8622F' : '#2F6E93'}
                  opacity={k === mx || k === mn ? 1 : 0.45}
                >
                  <title>{`${MES_LONGO[k]}: ${pct(v)}`}</title>
                </rect>
                <text x={x + 21} y={86} fontSize={12} fontWeight={700} textAnchor="middle" fill="#5A6470">
                  {MES[k]!.charAt(0).toUpperCase()}
                </text>
              </g>
            )
          })}
          <line x1={0} x2={600} y1={38} y2={38} stroke="#14324A" />
        </svg>
      </Cartao>
    </Secao>
  )
}
