// Tema antes da primeira pintura: a escolha salva (chave "tema-bhf") ou a do sistema, acompanhada ao vivo no automático.
;(function () {
  var m = matchMedia('(prefers-color-scheme: light)')
  function aplicar() {
    var t = null
    try {
      t = localStorage.getItem('tema-bhf')
    } catch {
      // sem armazenamento: fica o tema do sistema
    }
    document.documentElement.dataset.tema =
      t === 'claro' || t === 'escuro' ? t : m.matches ? 'claro' : 'escuro'
  }
  aplicar()
  // Link com seleção (#t=r&b=Savassi): o CSS esconde os números prontos do início até o painel abrir.
  if (location.hash.indexOf('=') > 0) document.documentElement.dataset.link = ''
  m.addEventListener('change', aplicar)
})()
