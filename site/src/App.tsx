import { useEffect, useMemo, useRef, useState } from 'react'
import { Cabecalho } from './componentes/Cabecalho.tsx'
import { ComoLer } from './componentes/ComoLer.tsx'
import { Ficha } from './componentes/Ficha.tsx'
import { Legenda, Periodo } from './componentes/Legenda.tsx'
import { Mapa } from './componentes/Mapa.tsx'
import { Resumo } from './componentes/Resumo.tsx'
import { REG, criarConsultas } from './lib/consultas.ts'
import { escala } from './lib/escala.ts'
import { useEstado } from './lib/estado.ts'
import type { Bairro, Dados } from './lib/tipos.ts'
import { Caminho } from './secoes/Caminho.tsx'
import { Mudou } from './secoes/Mudou.tsx'
import { Anos, Onde, Quando } from './secoes/Outras.tsx'
import { Ritmo } from './secoes/Ritmo.tsx'

export function App() {
  const [D, setD] = useState<Dados | null>(null)
  const [erro, setErro] = useState(false)
  useEffect(() => {
    fetch('/dados/bh.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setD)
      .catch(() => setErro(true))
  }, [])
  if (erro)
    return <p className="p-8 font-semibold">Não foi possível carregar os dados. Recarregue a página.</p>
  if (!D) return <p className="text-suave p-8 font-semibold">Carregando o mapa…</p>
  return <Painel D={D} />
}

function Painel({ D }: { D: Dados }) {
  const [bruto, mudar] = useEstado()
  // o link guarda só o nome do bairro: a regional vem dele, e nome ou sigla desconhecidos são ignorados
  const S = useMemo(() => {
    const b = bruto.bairro ? D.bairros.find((x) => x.nome === bruto.bairro) : undefined
    const reg = b?.reg ?? (bruto.reg && D.regionais.some((r) => r.sigla === bruto.reg) ? bruto.reg : null)
    return { ...bruto, bairro: b?.nome ?? null, reg }
  }, [D, bruto])
  const Q = useMemo(() => criarConsultas(D, S), [D, S])
  const dialogo = useRef<HTMLDialogElement>(null)

  const irCidade = () => mudar({ reg: null, bairro: null, zoom: 1 })
  const irReg = (s: string) => mudar({ reg: s, bairro: null, zoom: 1 })
  const irBairro = (b: Bairro) => {
    mudar({ reg: b.reg, bairro: b.nome })
    if (innerWidth < 1150) document.getElementById('ficha')?.scrollIntoView({ behavior: 'smooth' })
  }

  // regionais primeiro; bairros ao escolher uma regional, com "Todos os bairros" ou no mapa de período do dia
  const soRegionais = !S.todos && !S.reg && S.met !== 'p'
  const E = useMemo(
    () =>
      escala(S.met, soRegionais ? D.regionais.map((r) => Q.metR(r.sigla)) : D.bairros.map((b) => Q.metB(b))),
    [D, Q, S.met, soRegionais],
  )
  const trilha: [string, (() => void) | null][] = [['Belo Horizonte', irCidade]]
  const reg = S.reg
  if (reg) trilha.push([REG[reg] ?? reg, () => irReg(reg)])
  if (S.bairro) trilha.push([S.bairro, null])

  return (
    <>
      <Cabecalho
        S={S}
        bairros={D.bairros}
        mudar={mudar}
        irBairro={irBairro}
        comoLer={() => dialogo.current?.showModal()}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 px-4 pb-5 min-[1150px]:h-[calc(100vh-60px)] min-[1150px]:grid-cols-[320px_minmax(0,1fr)_330px] min-[1150px]:grid-rows-[minmax(0,1fr)] min-[1150px]:gap-7 min-[1150px]:px-7">
        <Resumo Q={Q} irReg={irReg} />

        <main className="flex min-h-0 flex-col max-[1150px]:order-1" aria-label="Mapa">
          <div className="flex flex-wrap items-center gap-3.5">
            <nav className="flex items-center gap-1.5 font-bold" aria-label="Onde você está">
              {trilha.map(([nome, ir], i) => (
                <span key={nome} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-linha">›</span>}
                  {ir && i < trilha.length - 1 ? (
                    <button type="button" className="text-suave hover:text-texto cursor-pointer" onClick={ir}>
                      {nome}
                    </button>
                  ) : (
                    <span>{nome}</span>
                  )}
                </span>
              ))}
            </nav>
            <div className="seg ml-auto" role="group" aria-label="O mapa mostra">
              <button type="button" aria-pressed={S.met !== 'p'} onClick={() => mudar({ met: S.unid })}>
                Onde há mais
              </button>
              <button
                type="button"
                aria-pressed={S.met === 'p'}
                disabled={S.per !== '12m'}
                title={S.per !== '12m' ? 'O período do dia existe só para os últimos 12 meses' : undefined}
                onClick={() => mudar({ met: 'p' })}
              >
                Hora do dia
              </button>
            </div>
          </div>
          <Mapa
            Q={Q}
            E={E}
            soRegionais={soRegionais}
            irReg={irReg}
            irBairro={irBairro}
            alternarTodos={() => mudar({ todos: !S.todos, zoom: 1 })}
            zoom={(f) => mudar({ zoom: Math.min(6, Math.max(1, S.zoom * f)) })}
          />
          <Legenda Q={Q} E={E} mudar={mudar} />
          <Periodo Q={Q} mudar={mudar} />
        </main>

        <aside
          id="ficha"
          className="painel [scrollbar-width:none] self-start overflow-y-auto px-[22px] py-5 max-[1150px]:order-2 min-[1150px]:max-h-full"
          aria-live="polite"
          aria-label="Ficha"
        >
          <Ficha Q={Q} irCidade={irCidade} irReg={irReg} irBairro={irBairro} />
        </aside>
      </div>

      <div className="px-7 pt-10 max-[1150px]:px-4">
        <Caminho Q={Q} mudar={mudar} />
        <Mudou Q={Q} irBairro={irBairro} />
        <Ritmo Q={Q} />
        <Quando Q={Q} />
        <Anos
          Q={Q}
          irAno={(a) => {
            mudar({ per: a, met: S.met === 'p' ? S.unid : S.met })
            scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
        <Onde Q={Q} />
      </div>

      <footer className="border-linha text-suave mt-16 flex flex-wrap items-center gap-x-[18px] gap-y-1 border-t-2 px-7 py-5 text-xs font-semibold">
        <span>
          Sejusp-MG (REDS) e Prefeitura de BH · dados até <b>{D.meta.atualizado}</b>
        </span>
        <span>
          Registro não é risco: muito furto nunca chega à polícia.{' '}
          <button
            type="button"
            className="text-texto cursor-pointer underline"
            onClick={() => dialogo.current?.showModal()}
          >
            Entenda
          </button>
        </span>
        <span className="ml-auto">Projeto independente, não é site oficial</span>
      </footer>

      <ComoLer D={D} ref={dialogo} />
    </>
  )
}
