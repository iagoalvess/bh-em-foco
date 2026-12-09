import { type Consultas, NOME, REG } from '../lib/consultas.ts'
import { modelo, sinal } from '../lib/estatistica.ts'
import { MES_LONGO, fmt, maiuscula, mesCurto, pctAbs } from '../lib/numeros.ts'
import { Tendencia } from './Graficos.tsx'
import { Icone } from './Icone.tsx'

/** Coluna esquerda: o número da cidade, a tendência, as regionais e o selo. */
export function Resumo({ Q, irReg }: { Q: Consultas; irReg: (s: string) => void }) {
  const { D, S } = Q
  const c = S.crime
  const tot = Q.totCid()
  const a = Q.antCid()
  const v = a ? (tot - a) / a : null
  const m = Q.meses()
  const ultimo = m.at(-1)?.[0] ?? ''
  const M = modelo(m)
  const zl = M.z(m.length - 1)
  const periodo =
    S.per === '12m' ? D.meta.janela : S.per === Q.anoAberto ? `jan a ${D.meta.atualizado}` : S.per

  const rs = D.regionais
    .map((r) => [r.sigla, Q.soma(r.sigla, (b) => Q.cnt(b)), Q.faixaR(r.sigla)] as const)
    .toSorted((x, y) => y[1] - x[1])
  const mx = rs[0]?.[1] ?? 1

  return (
    <aside
      className="flex min-h-0 flex-col gap-3.5 overflow-hidden max-[1150px]:order-3 max-[1150px]:overflow-visible"
      aria-label="Resumo da cidade"
    >
      <div className="painel px-5 py-[18px]">
        <p className="rotulo">Atlas de ocorrências registradas</p>
        <p className="text-suave mb-2 text-[12.5px] font-semibold">Belo Horizonte · {periodo}</p>
        <h1 className="mb-1.5 text-[34px] leading-[1.02]">
          {fmt(tot)} {NOME[c][1]}
          <small className="text-suave mt-1.5 block text-sm font-semibold tracking-normal">
            registrados {Q.rotPer()}
          </small>
        </h1>
        {v === null ? (
          <p className="nota">Ano ainda em andamento: sem comparação.</p>
        ) : (
          <p className="flex items-center gap-2 font-bold">
            <span
              className="grid h-[26px] w-[26px] flex-none place-items-center rounded-full text-white"
              style={{ background: v < 0 ? 'var(--color-cai)' : 'var(--color-sobe)' }}
            >
              <Icone n={v < 0 ? 'baixo' : 'cima'} className="h-[15px] w-[15px]" />
            </span>
            {pctAbs(v)} {v < 0 ? 'a menos' : 'a mais'}{' '}
            {S.per === '12m' ? 'que nos 12 meses anteriores' : 'que em ' + (Number(S.per) - 1)}
          </p>
        )}
        <Tendencia valores={m.map((x) => x[1])} inicio={mesCurto(m[0]?.[0] ?? '')} fim={mesCurto(ultimo)} />
        <p className="nota">
          Média de{' '}
          <b className="text-texto">{fmt(m.slice(-12).reduce((x, y) => x + y[1], 0) / 365)} por dia</b>.{' '}
          <b className="text-texto">{maiuscula(MES_LONGO[Number(ultimo.slice(5)) - 1] ?? '')}</b> ficou{' '}
          <b
            style={{
              color: zl > 1.96 ? 'var(--color-sobe)' : zl < -1.96 ? 'var(--color-cai)' : 'var(--color-texto)',
            }}
          >
            {zl > 1.96 ? 'acima do normal' : zl < -1.96 ? 'abaixo do normal' : 'dentro do normal'}
          </b>{' '}
          para esta época do ano.{' '}
          <a href="#ritmo" className="text-texto font-bold underline">
            Como sabemos ↓
          </a>
        </p>
      </div>

      <div className="painel px-5 py-[18px]">
        <p className="rotulo">Por regional</p>
        <ul className="m-0 list-none p-0">
          <li className="text-suave grid grid-cols-[84px_minmax(0,1fr)_52px_58px] gap-2 px-1.5 text-[10.5px] font-bold">
            <span />
            <span />
            <span className="text-right">registros</span>
            <span className="text-right">{S.per === '12m' ? 'em 1 ano' : 'vs. ' + (Number(S.per) - 1)}</span>
          </li>
          {rs.map(([sigla, n, f]) => {
            const s = sinal(f)
            return (
              <li key={sigla}>
                <button
                  type="button"
                  onClick={() => irReg(sigla)}
                  aria-current={S.reg === sigla}
                  className="hover:bg-fundo aria-[current=true]:bg-fundo grid w-full cursor-pointer grid-cols-[84px_minmax(0,1fr)_52px_58px] items-center gap-2 rounded-[3px] px-1.5 py-[3px] text-left"
                >
                  <span className="font-bold">{REG[sigla]}</span>
                  <span>
                    <span
                      className={`block h-2.5 rounded-full ${S.reg === sigla ? 'bg-texto' : 'bg-[#6A9AB4]'}`}
                      style={{ width: `${(100 * n) / mx}%` }}
                    />
                  </span>
                  <span className="text-right text-[12.5px] font-extrabold">{fmt(n)}</span>
                  <span
                    className="text-right text-xs font-bold"
                    style={{
                      color: s ? (s < 0 ? 'var(--color-cai)' : 'var(--color-sobe)') : 'var(--color-suave)',
                    }}
                  >
                    {S.per === Q.anoAberto || s === null
                      ? '—'
                      : s
                        ? `${s < 0 ? '↓' : '↑'} ${pctAbs(f!.v)}`
                        : 'manteve'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="painel mt-auto flex items-center gap-3.5 px-4 py-3">
        <img
          src="/img/garca-selo-igreja.png"
          alt="Selo da garça da Pampulha"
          className="h-[46px] w-[46px] flex-none object-contain mix-blend-multiply"
        />
        <div>
          <b className="block text-[15px]">BH em Foco</b>
          <span className="text-suave block text-[11.5px] leading-snug">
            {D.meta.fonte} · dados até {D.meta.atualizado}
          </span>
        </div>
      </div>
    </aside>
  )
}
