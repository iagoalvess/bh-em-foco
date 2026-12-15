import { useState } from 'react'
import type { Bairro, Crime, Estado } from '../lib/tipos.ts'
import { Busca } from './Busca.tsx'
import { Icone } from './Icone.tsx'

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
        <Busca bairros={bairros} aoEscolher={(b) => b && irBairro(b)} />
        <button
          type="button"
          className="botao max-[1150px]:px-2.5"
          onClick={() => document.getElementById('caminho')?.scrollIntoView({ behavior: 'smooth' })}
        >
          Seu caminho
        </button>
        <button type="button" className="botao max-[1150px]:px-2.5" onClick={comoLer}>
          Como ler
        </button>
        <button type="button" className="botao forte max-[1150px]:px-2.5" onClick={compartilhar}>
          <Icone n="link" />
          {copiado ? 'Link copiado' : 'Compartilhar'}
        </button>
      </div>
    </header>
  )
}
