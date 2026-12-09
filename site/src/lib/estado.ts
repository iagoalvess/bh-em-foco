// Estado da página guardado no endereço (#f~t~12m~0~PA~Savassi), para o link compartilhado abrir igual.
import { useCallback, useEffect, useState } from 'react'
import type { Estado } from './tipos.ts'

export const INICIAL: Estado = {
  crime: 'f',
  met: 't',
  unid: 't',
  per: '12m',
  todos: false,
  reg: null,
  bairro: null,
  zoom: 1,
}

export function lerHash(hash: string): Estado {
  const p = decodeURIComponent(hash.replace(/^#/, '')).split('~')
  const S = { ...INICIAL }
  if (p.length < 6) return S
  const [c, m, per, t, rg, bn] = p
  if (c === 'f' || c === 'r') S.crime = c
  if (m === 't' || m === 'k' || m === 'p') S.met = m
  if (m === 'k') S.unid = 'k'
  if (per && /^(12m|\d{4})$/.test(per)) S.per = per
  S.todos = t === '1'
  S.reg = rg || null
  S.bairro = bn || null
  return S
}

export const escreverHash = (S: Estado) =>
  '#' + encodeURIComponent([S.crime, S.met, S.per, S.todos ? 1 : 0, S.reg ?? '', S.bairro ?? ''].join('~'))

export function useEstado() {
  const [S, setS] = useState<Estado>(() => lerHash(location.hash))
  useEffect(() => {
    history.replaceState(null, '', escreverHash(S))
  }, [S])
  const mudar = useCallback((m: Partial<Estado>) => setS((s) => ({ ...s, ...m })), [])
  return [S, mudar] as const
}
