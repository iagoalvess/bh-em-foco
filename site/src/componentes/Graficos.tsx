// Gráficos pequenos reaproveitados nas fichas e nas seções.
import { fmt } from '../lib/numeros.ts'

/** Barras verticais com rótulo embaixo; `alto` é a barra em destaque. */
export function Barras({ valores, rotulos, alto }: { valores: number[]; rotulos: string[]; alto: number }) {
  const m = Math.max(...valores) || 1
  const w = 300 / valores.length
  return (
    <svg
      viewBox="0 0 300 70"
      className="w-full"
      role="img"
      aria-label={rotulos.map((r, i) => `${r}: ${fmt(valores[i] ?? 0)}`).join(', ')}
    >
      {valores.map((x, i) => (
        <g key={rotulos[i]}>
          <rect
            x={i * w + 2}
            y={52 - (46 * x) / m}
            width={w - 4}
            height={Math.max(2, (46 * x) / m)}
            rx={4}
            fill={i === alto ? '#14324A' : '#9DBFCF'}
          >
            <title>{`${rotulos[i]}: ${fmt(x)}`}</title>
          </rect>
          <text x={i * w + w / 2} y={67} fontSize={11} fontWeight={700} textAnchor="middle" fill="#5A6470">
            {rotulos[i]}
          </text>
        </g>
      ))}
    </svg>
  )
}

/** Linha mensal com área, para o resumo da cidade. */
export function Tendencia({ valores, inicio, fim }: { valores: number[]; inicio: string; fim: string }) {
  const mx = Math.max(...valores)
  const mn = Math.min(...valores) * 0.8
  const X = (i: number) => 2 + i * (276 / (valores.length - 1))
  const Y = (v: number) => 52 - (46 * (v - mn)) / (mx - mn)
  const pts = valores.map((v, i) => `${X(i)},${Y(v)}`).join(' ')
  return (
    <svg
      viewBox="0 0 280 64"
      className="mt-2 w-full"
      role="img"
      aria-label={`Registros por mês de ${inicio} a ${fim}`}
    >
      <path
        d={`M${X(0)} 52 L${pts.replaceAll(' ', ' L')} L${X(valores.length - 1)} 52Z`}
        fill="#CFE0E7"
        opacity={0.6}
      />
      <polyline points={pts} fill="none" stroke="#3F7393" strokeWidth={2.2} strokeLinejoin="round" />
      <circle cx={X(valores.length - 1)} cy={Y(valores.at(-1) ?? 0)} r={4} fill="#14324A" />
      <text x={X(0)} y={63} fontSize={10} fontWeight={700} fill="#5A6470">
        {inicio}
      </text>
      <text x={X(valores.length - 1)} y={63} fontSize={10} fontWeight={700} fill="#5A6470" textAnchor="end">
        {fim}
      </text>
    </svg>
  )
}

/** Lista com barra proporcional, quantidade e participação. */
export function ListaBarras({ itens }: { itens: [string, number][] }) {
  const m = itens[0]?.[1] ?? 1
  const t = itens.reduce((a, b) => a + b[1], 0) || 1
  return (
    <div>
      {itens.slice(0, 7).map(([k, n]) => (
        <div
          key={k}
          className="border-linha grid grid-cols-[minmax(0,1.3fr)_1fr_64px_40px] items-center gap-2.5 border-b-2 py-[7px]"
        >
          <span className="font-bold">{k}</span>
          <span className="block h-2.5 rounded-full bg-[#6A9AB4]" style={{ width: `${(100 * n) / m}%` }} />
          <b className="text-right">{fmt(n)}</b>
          <span className="text-suave text-right font-bold">{Math.round((100 * n) / t)}%</span>
        </div>
      ))}
    </div>
  )
}
