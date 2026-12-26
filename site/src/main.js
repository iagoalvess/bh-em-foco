// Carrega os dados e só então monta o painel (o painel lê window.DADOS).
import './estilo.css'

fetch('/dados/bh.json')
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
  .then((D) => {
    window.DADOS = D
    return import('./painel.js')
  })
  .then(() => delete document.documentElement.dataset.link)
  .catch(() => {
    document.body.insertAdjacentHTML(
      'afterbegin',
      '<p class="notice">Não foi possível carregar os dados. Recarregue a página.</p>',
    )
  })
