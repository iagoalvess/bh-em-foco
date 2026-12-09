import { useMemo, useState } from 'react'
import { REG } from '../lib/consultas.ts'
import type { Bairro, Crime, Estado } from '../lib/tipos.ts'
import { Icone } from './Icone.tsx'

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

interface Props {
  S: Estado
  bairros: Bairro[]
  mudar: (m: Partial<Estado>) => void
  irBairro: (b: Bairro) => void
  comoLer: () => void
}

export function Cabecalho({ S, bairros, mudar, irBairro, comoLer }: Props) {
  const [copiado, setCopiado] = useState(false)
  const compartilhar = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      prompt('Copie o link:', location.href)
    }
  }
  return (
    <header className="flex min-h-[60px] flex-wrap items-center gap-x-7 gap-y-3 px-7 py-2 max-[1150px]:px-4">
      <a
        href="/"
        className="text-texto flex items-center gap-2.5 no-underline"
        aria-label="BH em Foco, início"
      >
        <img
          src="/img/garca-mono.png"
          alt=""
          className="h-[34px] w-[34px] object-contain mix-blend-multiply"
        />
        <b className="text-xl font-extrabold tracking-[-0.02em]">BH em Foco</b>
      </a>
      <div className="seg" role="group" aria-label="Tipo de ocorrência">
        {(['f', 'r'] as Crime[]).map((c) => (
          <button key={c} type="button" aria-pressed={S.crime === c} onClick={() => mudar({ crime: c })}>
            {c === 'f' ? 'Furtos' : 'Roubos'}
          </button>
        ))}
      </div>
      <div className="ml-auto flex items-center gap-2.5 max-[1150px]:ml-0 max-[1150px]:w-full max-[1150px]:flex-wrap">
        <Busca bairros={bairros} irBairro={irBairro} />
        <button type="button" className="botao" onClick={comoLer}>
          Como ler
        </button>
        <button type="button" className="botao forte" onClick={compartilhar}>
          <Icone n="link" />
          {copiado ? 'Link copiado' : 'Compartilhar'}
        </button>
      </div>
    </header>
  )
}

/** Busca de bairro: lista própria embaixo do campo, até 8 resultados, sem acento e sem maiúscula. */
function Busca({ bairros, irBairro }: { bairros: Bairro[]; irBairro: (b: Bairro) => void }) {
  const [q, setQ] = useState('')
  const [aberto, setAberto] = useState(false)
  const [ativo, setAtivo] = useState(0)
  const indice = useMemo(
    () =>
      [...bairros]
        .toSorted((a, b) => a.nome.localeCompare(b.nome, 'pt'))
        .map((b) => [b, semAcento(b.nome)] as const),
    [bairros],
  )
  const t = semAcento(q.trim())
  const res = t
    ? [
        ...indice.filter(([, n]) => n.startsWith(t)),
        ...indice.filter(([, n]) => !n.startsWith(t) && n.includes(t)),
      ]
        .slice(0, 8)
        .map((x) => x[0])
    : []
  const escolher = (b: Bairro | undefined) => {
    if (!b) return
    setQ('')
    setAberto(false)
    irBairro(b)
  }
  const marcar = (nome: string) => {
    const i = semAcento(nome).indexOf(t)
    return (
      <>
        {nome.slice(0, i)}
        <mark className="decoration-acao bg-transparent text-inherit underline decoration-[3px]">
          {nome.slice(i, i + t.length)}
        </mark>
        {nome.slice(i + t.length)}
      </>
    )
  }
  return (
    <div className="relative max-[1150px]:flex-[1_1_100%]">
      <label className="bg-cartao text-suave flex h-[38px] items-center gap-2 rounded px-3.5 shadow-[var(--sombra)]">
        <Icone n="busca" />
        <input
          value={q}
          placeholder="Seu bairro"
          aria-label="Buscar bairro"
          role="combobox"
          aria-expanded={aberto && !!t}
          aria-controls="sugestoes"
          aria-autocomplete="list"
          aria-activedescendant={res.length ? `op${ativo}` : undefined}
          autoComplete="off"
          className="text-texto w-[170px] border-0 bg-transparent font-semibold outline-0 max-[1150px]:w-full"
          onChange={(e) => {
            setQ(e.target.value)
            setAtivo(0)
            setAberto(true)
          }}
          onBlur={() => setTimeout(() => setAberto(false), 120)}
          onKeyDown={(e) => {
            if (!res.length) return
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setAtivo((ativo + (e.key === 'ArrowDown' ? 1 : -1) + res.length) % res.length)
            } else if (e.key === 'Enter') {
              e.preventDefault()
              escolher(res[ativo])
            } else if (e.key === 'Escape') setAberto(false)
          }}
        />
      </label>
      {aberto && t && (
        <ul
          id="sugestoes"
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- combobox ARIA; select/datalist nativos fogem do visual
          role="listbox"
          className="bg-cartao absolute top-11 right-0 left-0 z-50 m-0 min-w-[260px] list-none rounded p-1.5 shadow-[0_0_0_2px_var(--color-linha),0_12px_30px_rgb(20_50_74/0.12)]"
        >
          {res.length ? (
            res.map((b, i) => (
              <li
                key={b.nome}
                id={`op${i}`}
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- opção do combobox
                role="option"
                aria-selected={i === ativo}
                onMouseDown={(e) => {
                  e.preventDefault()
                  escolher(b)
                }}
                className="hover:bg-fundo aria-selected:bg-fundo flex cursor-pointer justify-between gap-2.5 rounded-[3px] px-2.5 py-2 font-bold"
              >
                <b>{marcar(b.nome)}</b>
                <span className="text-suave text-xs font-semibold whitespace-nowrap">{REG[b.reg]}</span>
              </li>
            ))
          ) : (
            <li className="text-suave px-2.5 py-2 font-semibold">Nenhum bairro com esse nome</li>
          )}
        </ul>
      )}
    </div>
  )
}
