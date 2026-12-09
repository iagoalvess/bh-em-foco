import { type Consultas, NOME, REG } from '../lib/consultas.ts'
import { faixa, sinal } from '../lib/estatistica.ts'
import { fmt, pct } from '../lib/numeros.ts'
import type { Bairro } from '../lib/tipos.ts'
import { Cartao, Metodo, Secao } from './Secao.tsx'

/** Onde mais caiu e onde mais subiu, sempre nos últimos 12 meses. Só mudanças grandes o bastante para não serem acaso. */
export function Mudou({ Q, irBairro }: { Q: Consultas; irBairro: (b: Bairro) => void }) {
  const c = Q.S.crime
  const u = (b: Bairro) => Q.cnt(b, c, '12m')
  const a = (b: Bairro) => Q.ant(b, c, '12m') ?? 0
  const lst = Q.D.bairros.map((b) => [b, faixa(u(b), a(b))] as const).filter((x) => x[1])
  const up = lst.filter((x) => sinal(x[1]) === 1)
  const dn = lst.filter((x) => sinal(x[1]) === -1)
  // nas listas, só bairros com volume para a porcentagem fazer sentido para quem lê
  const vol = ([b]: (typeof lst)[number]) => u(b) >= 20 || a(b) >= 20
  const sub = up
    .filter(vol)
    .toSorted((x, y) => y[1]!.v - x[1]!.v)
    .slice(0, 8)
  const cai = dn
    .filter(vol)
    .toSorted((x, y) => x[1]!.v - y[1]!.v)
    .slice(0, 8)
  const mant = lst.length - up.length - dn.length

  const lista = (arr: typeof sub, cor: string) => {
    const m = Math.max(...arr.map((x) => Math.abs(x[1]!.v))) || 1
    return arr.length ? (
      arr.map(([b, f]) => (
        <button
          key={b.nome}
          type="button"
          onClick={() => {
            irBairro(b)
            scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className="border-linha grid w-full cursor-pointer grid-cols-[minmax(0,1.2fr)_1fr_58px] items-center gap-3 border-b-2 py-2 text-left"
        >
          <span>
            <b className="font-bold">{b.nome}</b>
            <br />
            <span className="nota">
              {REG[b.reg]} · de {fmt(a(b))} para {fmt(u(b))}
            </span>
          </span>
          <span
            className="block h-2.5 rounded-full"
            style={{ background: cor, width: `${(100 * Math.abs(f!.v)) / m}%` }}
          />
          <b className="text-right font-extrabold" style={{ color: cor }}>
            {pct(f!.v)}
          </b>
        </button>
      ))
    ) : (
      <p className="nota">Nenhum bairro.</p>
    )
  }

  const nota = `${NOME[c][1]} · últimos 12 meses, comparados aos 12 anteriores`
  return (
    <Secao
      id="mudou"
      sobre="O que mudou em 12 meses"
      titulo="Onde mais caiu e onde mais subiu"
      texto={
        <>
          Comparamos os últimos 12 meses com os 12 anteriores, bairro a bairro.{' '}
          <b>{dn.length} bairros tiveram queda</b>, <b>{up.length} tiveram alta</b> e {mant} se mantiveram.
        </>
      }
      lado={
        <>
          <Cartao className="!px-5 !py-[18px]">
            <p className="rotulo">Os bairros, em 12 meses</p>
            <div className="nums !m-0">
              <div>
                <b className="text-cai">{dn.length}</b>
                <span>caíram</span>
              </div>
              <div>
                <b className="text-sobe">{up.length}</b>
                <span>subiram</span>
              </div>
              <div>
                <b>{mant}</b>
                <span>se mantiveram</span>
              </div>
              <div>
                <b className="text-suave">{Q.D.bairros.length - lst.length}</b>
                <span>com poucos registros para comparar</span>
              </div>
            </div>
          </Cartao>
          <Metodo titulo="Por que alguns bairros não aparecem">
            <p>
              Em bairro com poucos casos, a porcentagem engana: passar de 4 para 9 {NOME[c][1]} já dá +125%, e
              isso pode ser só acaso. Por isso a lista mostra só mudanças grandes o bastante para não serem
              acaso. Nos outros, o número se manteve.
            </p>
          </Metodo>
        </>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-5">
        <Cartao>
          <h3 className="text-sobe text-[19px]">Subiu</h3>
          <p className="nota mb-3.5">{nota}</p>
          {lista(sub, 'var(--color-sobe)')}
        </Cartao>
        <Cartao>
          <h3 className="text-cai text-[19px]">Caiu</h3>
          <p className="nota mb-3.5">{nota}</p>
          {lista(cai, 'var(--color-cai)')}
        </Cartao>
      </div>
    </Secao>
  )
}
