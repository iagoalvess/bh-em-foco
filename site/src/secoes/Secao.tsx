import type { ReactNode } from 'react'

/** Seção na grade de 3 colunas do painel: leitura à esquerda (fixa ao rolar), gráficos no centro, apoio à direita. */
export function Secao({
  id,
  sobre,
  titulo,
  texto,
  lado,
  children,
}: {
  id: string
  sobre: string
  titulo: ReactNode
  texto?: ReactNode
  lado?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="secao" id={id} aria-labelledby={'t-' + id}>
      <div className="leitura">
        <p className="rotulo">{sobre}</p>
        <h2 id={'t-' + id}>{titulo}</h2>
        {texto && <p>{texto}</p>}
      </div>
      <div className="min-w-0">{children}</div>
      <aside className="flex flex-col gap-4">{lado}</aside>
    </section>
  )
}

export const Cartao = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`painel px-6 py-6 ${className}`}>{children}</div>
)

export const Metodo = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <div className="metodo">
    <p className="rotulo">{titulo}</p>
    {children}
  </div>
)
