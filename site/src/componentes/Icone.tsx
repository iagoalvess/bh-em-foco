// Ícones próprios em traço (sem biblioteca).
const CAMINHOS = {
  busca: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" />
      <path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
    </>
  ),
  esq: <path d="m15 18-6-6 6-6" />,
  dir: <path d="m9 18 6-6-6-6" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  baixo: <path d="M12 5v14m-6-6 6 6 6-6" />,
  cima: <path d="M12 19V5m-6 6 6-6 6 6" />,
}

export function Icone({ n, className = '' }: { n: keyof typeof CAMINHOS; className?: string }) {
  return (
    <svg className={`ic ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      {CAMINHOS[n]}
    </svg>
  )
}
