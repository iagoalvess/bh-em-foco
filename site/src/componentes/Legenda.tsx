import { type Consultas, NOME } from '../lib/consultas.ts'
import type { Escala } from '../lib/escala.ts'
import type { Estado } from '../lib/tipos.ts'

/** Barra embaixo do mapa: as cores e, em "Onde há mais", a escolha entre total e por km². */
export function Legenda({ Q, E, mudar }: { Q: Consultas; E: Escala; mudar: (m: Partial<Estado>) => void }) {
  const { S } = Q
  return (
    <div className="text-suave pt-1.5 text-[11px] font-semibold">
      {E.faixas ? (
        <>
          <p className="rotulo mb-1.5">
            {NOME[S.crime][1]}{' '}
            <span
              className="bg-cartao mx-0.5 inline-flex gap-0.5 rounded p-0.5 align-[1px] shadow-sm"
              role="group"
              aria-label="Unidade"
            >
              {(['t', 'k'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={S.met === u}
                  title={
                    u === 'k'
                      ? 'Divide pelo tamanho da área: compara bairro grande e pequeno de forma justa'
                      : undefined
                  }
                  onClick={() => mudar({ met: u, unid: u })}
                  className="aria-pressed:bg-texto cursor-pointer rounded-sm px-2 py-0.5 text-[10.5px] font-extrabold tracking-[0.06em] uppercase aria-pressed:text-white"
                >
                  {u === 't' ? 'total' : 'por km²'}
                </button>
              ))}
            </span>{' '}
            ·{' '}
            <span className="tracking-normal normal-case">
              6 cores, cada uma com o mesmo número de áreas, de quem tem menos a quem tem mais
            </span>
          </p>
          <div className="flex">
            {E.faixas.map((f, i) => (
              <div key={f.cor} className="flex-1">
                <i
                  className="mb-1 block h-2.5"
                  style={{ background: f.cor, boxShadow: i ? undefined : 'inset 0 0 0 1px #D9D3C7' }}
                />
                {f.texto}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="rotulo mb-1.5">
            Período do dia com mais registros ·{' '}
            <span className="tracking-normal normal-case">últimos 12 meses</span>
          </p>
          <div className="flex flex-wrap gap-x-[18px] gap-y-1.5">
            {E.itens?.map((it) => (
              <span key={it.texto}>
                <i
                  className="mr-1.5 inline-block h-[11px] w-[11px] align-[-1px]"
                  style={{ background: it.cor }}
                />
                {it.texto} {it.sub && <span className="opacity-75">{it.sub}</span>}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/** Linha de período embaixo da legenda. */
export function Periodo({ Q, mudar }: { Q: Consultas; mudar: (m: Partial<Estado>) => void }) {
  const { S } = Q
  const anos = Q.anos()
  const fim = Q.ultimoMes
    ? [
        '',
        'janeiro',
        'fevereiro',
        'março',
        'abril',
        'maio',
        'junho',
        'julho',
        'agosto',
        'setembro',
        'outubro',
        'novembro',
        'dezembro',
      ][Number(Q.ultimoMes.slice(5))]
    : ''
  const botao = (p: string, t: string) => (
    <button
      key={p}
      type="button"
      aria-pressed={S.per === p}
      onClick={() => mudar({ per: p, met: p !== '12m' && S.met === 'p' ? S.unid : S.met })}
      className="text-suave hover:bg-cartao aria-pressed:bg-texto cursor-pointer rounded px-2.5 py-1.5 font-extrabold whitespace-nowrap aria-pressed:text-white"
    >
      {t}
    </button>
  )
  return (
    <div className="flex items-center gap-1 overflow-x-auto pt-2.5" role="group" aria-label="Período">
      <span className="rotulo mr-2 mb-0">Período</span>
      {botao('12m', '12 meses')}
      {anos.map((a) => botao(a, a === Q.anoAberto ? a + '*' : a))}
      <span className="text-suave ml-auto pl-2 text-[11.5px] font-semibold whitespace-nowrap">
        {Q.anoAberto && `*até ${fim}`}
      </span>
    </div>
  )
}
