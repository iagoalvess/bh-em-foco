import { defineConfig } from 'vite'

export default defineConfig({
  // bairro.html é o molde das páginas de bairro; bairros.mjs gera uma por bairro e apaga o molde.
  build: { rolldownOptions: { input: ['index.html', 'bairro.html'] } },
})
