import { useState } from 'react'
import { type Consultas, NOME, PERIODOS, REG } from '../lib/consultas.ts'
import { type Faixa, sinal } from '../lib/estatistica.ts'
import { fmt, intervalo, legivel, nf, pct, pctAbs } from '../lib/numeros.ts'
import type { Bairro } from '../lib/tipos.ts'
import { Barras } from './Graficos.tsx'
import { Icone } from './Icone.tsx'

interface Props {
  Q: Consultas
  irCidade: () => void
  irReg: (s: string) => void
  irBairro: (b: Bairro) => void
}

/** A mudança em uma frase: "↓ Caiu 28% em relação aos 12 meses anteriores" ou "→ Manteve…". */
function Mudanca({ Q, f }: { Q: Consultas; f: Faixa | null }) {
  const caixa = 'mb-[18px] rounded bg-fundo px-3 py-2.5 leading-snug'
  const sub = 'block text-[12.5px] font-semibold text-suave'
  if (Q.S.per === Q.anoAberto)
    return (
      <p className={caixa}>
        <span className={sub}>{Q.S.per} ainda não terminou: sem comparação com o ano anterior.</span>
      </p>
    )
  if (!f)
    return (
      <p className={caixa}>
        <b className="block text-[17px] font-extrabold">Poucos registros</b>
        <span className={sub}>
          para comparar com {Q.S.per === '12m' ? 'os 12 meses anteriores' : Number(Q.S.per) - 1}.
        </span>
      </p>
    )
  const s = sinal(f)
  return (
    <p className={caixa}>
      <b
        className="block text-[17px] font-extrabold"
        style={{ color: s ? (s < 0 ? 'var(--color-cai)' : 'var(--color-sobe)') : undefined }}
      >
        {s ? `${s < 0 ? '↓ Caiu' : '↑ Subiu'} ${pctAbs(f.v)}` : '→ Manteve'}
      </b>
      <span className={sub}>
        em relação {Q.comparado()}
        {s ? '.' : ` (variou ${pct(f.v)}).`}
      </span>
    </p>
  )
}

function Cabeca({
  sobre,
  titulo,
  ant,
  prox,
  fechar,
}: {
  sobre: string
  titulo: string
  ant: () => void
  prox: () => void
  fechar: () => void
}) {
  const b =
    'grid h-[30px] w-[30px] cursor-pointer place-items-center rounded-full text-suave hover:bg-fundo hover:text-texto'
  return (
    <>
      <p className="rotulo">{sobre}</p>
      <div className="flex items-start gap-2">
        <h2 className="flex-1 text-[28px] leading-[1.05]">{titulo}</h2>
        <button type="button" className={b} aria-label="Anterior" onClick={ant}>
          <Icone n="esq" />
        </button>
        <button type="button" className={b} aria-label="Próximo" onClick={prox}>
          <Icone n="dir" />
        </button>
        <button type="button" className={b} aria-label="Fechar" onClick={fechar}>
          <Icone n="x" />
        </button>
      </div>
    </>
  )
}

const porNome = (a: Bairro, b: Bairro) => a.nome.localeCompare(b.nome, 'pt')

export function Ficha({ Q, irCidade, irReg, irBairro }: Props) {
  const { D, S } = Q
  const c = S.crime
  const outro = c === 'f' ? 'r' : 'f'
  const bairro = S.bairro ? D.bairros.find((b) => b.nome === S.bairro) : undefined

  if (bairro) {
    const vizinhos = Q.regBs(bairro.reg).toSorted(porNome)
    const i = vizinhos.indexOf(bairro)
    const vai = (d: number) => irBairro(vizinhos[(i + d + vizinhos.length) % vizinhos.length]!)
    const u = Q.cnt(bairro)
    const ff = Q.f6(bairro)
    const anos = Object.entries(c === 'r' ? bairro.anos : (bairro.fanos ?? {}))
      .toSorted()
      .filter(([a]) => Q.anos().includes(a))
    const itens =
      c === 'r' ? bairro.alvos : (bairro.flocais ?? []).map(([k, n]) => [legivel(k), n] as [string, number])
    return (
      <>
        <Cabeca
          sobre={`Bairro · Regional ${REG[bairro.reg]}`}
          titulo={bairro.nome}
          ant={() => vai(-1)}
          prox={() => vai(1)}
          fechar={() => irReg(bairro.reg)}
        />
        <div className="nums">
          <div>
            <b>{fmt(u)}</b>
            <span>
              {NOME[c][1]} {Q.rotPer()}
            </span>
          </div>
          <div>
            <b>{intervalo(u, Q.diasPer())}</b>
            <span>em média, entre um {NOME[c][0]} registrado e o próximo</span>
          </div>
          <div>
            <b>{nf(u / bairro.area)}</b>
            <span>registros por km² (área de {bairro.area.toFixed(2).replace('.', ',')} km²)</span>
          </div>
          <div>
            <b>{fmt(Q.cnt(bairro, outro))}</b>
            <span>{NOME[outro][1]} no mesmo período</span>
          </div>
        </div>
        <Mudanca Q={Q} f={Q.faixaB(bairro)} />
        <p className="rotulo">Período do dia · últimos 12 meses</p>
        <Barras valores={ff} rotulos={PERIODOS} alto={ff.indexOf(Math.max(...ff))} />
        <p className="rotulo mt-4">{NOME[c][1]} por ano</p>
        <Barras
          valores={anos.map((x) => x[1])}
          rotulos={anos.map((x) => (x[0] === Q.anoAberto ? x[0].slice(2) + '*' : x[0].slice(2)))}
          alto={anos.findIndex((x) => x[0] === S.per)}
        />
        {Q.anoAberto && <p className="nota">*{Q.anoAberto} ainda em andamento.</p>}
        <p className="rotulo mt-4">{c === 'r' ? 'Quem foi o alvo' : 'Onde aconteceu'} · 12 meses</p>
        <table className="lista-simples">
          <tbody>
            {itens.length ? (
              itens.map(([k, n]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{fmt(n)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={2}>—</td>
              </tr>
            )}
          </tbody>
        </table>
      </>
    )
  }

  if (S.reg)
    return (
      <FichaRegional
        key={S.reg + S.crime + S.met + S.per}
        Q={Q}
        irCidade={irCidade}
        irReg={irReg}
        irBairro={irBairro}
      />
    )

  // a cidade inteira
  const hs = c === 'r' ? D.cidade.horas : D.furto.horas
  const hp = hs.indexOf(Math.max(...hs))
  const dias = c === 'r' ? D.cidade.dias : D.furto.dias
  const dp = (Object.entries(dias).toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? '').split('-')[0]?.toLowerCase()
  const itens =
    c === 'r' ? D.cidade.alvos : D.furto.locais.map(([k, n]) => [legivel(k), n] as [string, number])
  return (
    <>
      <div className="mb-5 flex items-center gap-4">
        <img
          src="/img/garca-vazio.png"
          alt="A garça da Pampulha"
          className="h-[88px] w-[132px] flex-none rounded object-cover mix-blend-multiply"
        />
        <p className="font-semibold">Clique numa regional ou num bairro, ou busque o seu lá em cima.</p>
      </div>
      <p className="rotulo">A cidade inteira</p>
      <div className="nums">
        <div>
          <b>{hp}h</b>
          <span>hora do dia com mais {NOME[c][1]}</span>
        </div>
        <div>
          <b>{dp}</b>
          <span>dia da semana com mais registros</span>
        </div>
      </div>
      <p className="rotulo">{c === 'r' ? 'Quem foi o alvo' : 'Onde acontece'} · 12 meses</p>
      <table className="lista-simples">
        <tbody>
          {itens.slice(0, 4).map(([k, n]) => (
            <tr key={k}>
              <td>{k}</td>
              <td>{fmt(n)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <a href="#quando" className="botao text-texto mt-[18px] no-underline">
        Ver relógio, dias e anos ↓
      </a>
    </>
  )
}

function FichaRegional({ Q, irCidade, irReg, irBairro }: Props) {
  const { S } = Q
  const sigla = S.reg!
  const [pag, setPag] = useState(0)
  const POR = 5
  const val = (b: Bairro) => (S.met === 'p' ? Q.cnt(b) : Q.metB(b))
  const bs = Q.regBs(sigla).toSorted(
    (a, b) => (val(b) ?? -1) - (val(a) ?? -1) || a.nome.localeCompare(b.nome, 'pt'),
  )
  const np = Math.ceil(bs.length / POR)
  const regs = Object.keys(REG).toSorted((a, b) => REG[a]!.localeCompare(REG[b]!, 'pt'))
  const i = regs.indexOf(sigla)
  const u = Q.soma(sigla, (b) => Q.cnt(b))
  const ff = bs.reduce((s, b) => s.map((x, j) => x + (Q.f6(b)[j] ?? 0)), [0, 0, 0, 0])
  const i0 = pag * POR
  return (
    <>
      <Cabeca
        sobre={`Regional · ${bs.length} bairros`}
        titulo={REG[sigla] ?? sigla}
        ant={() => irReg(regs[(i - 1 + regs.length) % regs.length]!)}
        prox={() => irReg(regs[(i + 1) % regs.length]!)}
        fechar={irCidade}
      />
      <div className="nums">
        <div>
          <b>{fmt(u)}</b>
          <span>
            {NOME[S.crime][1]} {Q.rotPer()}
          </span>
        </div>
        <div>
          <b>{intervalo(u, Q.diasPer())}</b>
          <span>em média, entre um {NOME[S.crime][0]} registrado e o próximo</span>
        </div>
      </div>
      <Mudanca Q={Q} f={Q.faixaR(sigla)} />
      <p className="rotulo">Período do dia · últimos 12 meses</p>
      <Barras valores={ff} rotulos={PERIODOS} alto={ff.indexOf(Math.max(...ff))} />
      <p className="rotulo mt-4">
        Bairros, do maior para o menor · {S.met === 'k' ? 'registros por km²' : 'registros'}
      </p>
      <table className="lista-simples">
        <tbody>
          {bs.slice(i0, i0 + POR).map((b, j) => {
            const x = val(b)
            return (
              <tr key={b.nome} className="clicavel" onClick={() => irBairro(b)}>
                <td>
                  {i0 + j + 1}. {b.nome}
                </td>
                <td>{x === null ? '—' : nf(x)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="text-suave mt-2.5 flex items-center justify-between text-xs font-bold">
        <button
          type="button"
          className="text-texto cursor-pointer p-1 disabled:cursor-default disabled:opacity-30"
          aria-label="Página anterior"
          disabled={!pag}
          onClick={() => setPag(pag - 1)}
        >
          <Icone n="esq" />
        </button>
        <span>
          {i0 + 1}–{Math.min(i0 + POR, bs.length)} de {bs.length}
        </span>
        <button
          type="button"
          className="text-texto cursor-pointer p-1 disabled:cursor-default disabled:opacity-30"
          aria-label="Próxima página"
          disabled={pag >= np - 1}
          onClick={() => setPag(pag + 1)}
        >
          <Icone n="dir" />
        </button>
      </div>
    </>
  )
}
