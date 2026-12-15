import { useId, useMemo, useState } from 'react'
import { REG } from '../lib/consultas.ts'
import type { Bairro } from '../lib/tipos.ts'
import { Icone } from './Icone.tsx'

const semAcento = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

interface Props {
  bairros: Bairro[]
  /** Com `campo`, recebe null quando o texto deixa de ser o bairro escolhido. */
  aoEscolher: (b: Bairro | null) => void
  /** Campo de formulário: mantém o nome escolhido escrito, em vez de limpar como a busca do topo. */
  campo?: boolean
  rotulo?: string
  dica?: string
}

/** Busca de bairro: lista própria embaixo do campo, até 8 resultados, sem acento e sem maiúscula. */
export function Busca({ bairros, aoEscolher, campo, rotulo = 'Buscar bairro', dica = 'Seu bairro' }: Props) {
  const id = useId()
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
    setQ(campo ? b.nome : '')
    setAberto(false)
    aoEscolher(b)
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
      <label
        className={`text-suave flex h-[38px] items-center gap-2 rounded px-3.5 ${campo ? 'bg-fundo' : 'bg-cartao shadow-[var(--sombra)]'}`}
      >
        <Icone n="busca" />
        <input
          value={q}
          placeholder={dica}
          aria-label={rotulo}
          role="combobox"
          aria-expanded={aberto && !!t}
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={res.length ? `${id}-${ativo}` : undefined}
          autoComplete="off"
          className={`text-texto border-0 bg-transparent font-semibold outline-0 max-[1150px]:w-full ${campo ? 'w-full min-w-0' : 'w-[170px]'}`}
          onChange={(e) => {
            setQ(e.target.value)
            setAtivo(0)
            setAberto(true)
            if (campo) aoEscolher(null)
          }}
          onBlur={() => {
            // nome digitado inteiro vale como escolha, mesmo sem clicar na lista
            const igual = campo && aberto && res.find((b) => semAcento(b.nome) === t)
            if (igual) escolher(igual)
            else setTimeout(() => setAberto(false), 120)
          }}
          onKeyDown={(e) => {
            if (!res.length || !aberto) return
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
          id={id}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- combobox ARIA; select/datalist nativos fogem do visual
          role="listbox"
          className="bg-cartao absolute top-11 right-0 left-0 z-50 m-0 min-w-[260px] list-none rounded p-1.5 shadow-[0_0_0_2px_var(--color-linha),0_12px_30px_rgb(20_50_74/0.12)]"
        >
          {res.length ? (
            res.map((b, i) => (
              <li
                key={b.nome}
                id={`${id}-${i}`}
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
