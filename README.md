# Segurança em BH

Onde, quando e o quê: furtos, roubos e homicídios registrados em cada regional e bairro de Belo Horizonte. O mapa abre pelas regionais, desce aos bairros com um clique e mostra, em palavras simples, o que caiu, o que subiu e o que se manteve nos últimos 12 meses. Não tem servidor nem cadastro: é uma página estática que lê um JSON gerado a partir dos dados abertos da Sejusp-MG e da Prefeitura.

## O que a página mostra

- **Mapa:** "Onde há mais" (total ou por km², escolhido na legenda) e "Hora do dia" (o período do dia com mais registros em cada lugar). Regionais primeiro; bairros ao clicar numa regional ou em "Todos os bairros".
- **Ficha:** da cidade, da regional (com o ranking dos bairros) ou do bairro (registros, intervalo médio entre registros, por km², a mudança em uma frase, período do dia, anos e onde aconteceu).
- **No seu caminho:** a pessoa escolhe o bairro de saída, o de chegada e, se quiser, um no meio; a página mostra os bairros cruzados pela linha entre eles e os registros **na rua** em cada um. A linha é aproximada (as fontes não têm rua nem coordenada), não é uma rota nem uma nota de risco. Tudo é calculado no navegador; os bairros escolhidos não são salvos, enviados nem postos no link.
- **Abaixo do painel:** onde mais caiu e onde mais subiu; "o último mês fugiu do padrão?" (tendência, época do ano e o que esperar no próximo mês); a hora e o dia da semana; a série ano a ano; onde acontece (de cada 100 registros) e quem foi roubado.
- **Homicídios:** como são poucos por bairro, o painel fica na cidade e nas regionais (sem mapa nem ranking de bairros, sem "onde mudou" nem caminho). Ao buscar um bairro, mostra só o total de 3 anos. Hora, dia, meio e perfil das vítimas (sexo e faixa de idade) são totais da cidade em 3 anos; nada caso a caso.
- O endereço guarda o estado da tela (`#roubos&bairro=savassi&ano=2025`), então o link compartilhado abre igual.

## A estatística, por trás

A tela só mostra conclusões ("caiu 28%", "manteve", "dentro do normal"). O que decide cada uma está em [`site/src/lib/estatistica.ts`](site/src/lib/estatistica.ts):

- **Caiu, subiu ou manteve:** faixa provável (95%) da variação entre duas contagens, pela razão de duas Poisson. Se a faixa passa pelo zero, a mudança cabe no sobe e desce natural e a página diz "manteve". Menos de 10 registros nos dois períodos somados: "poucos registros". Nas listas de "onde mais caiu/subiu" entram só bairros com pelo menos 20 registros em um dos períodos.
- **Dentro do normal:** `log(registros do mês) = tendência linear + efeito do mês do ano`, por mínimos quadrados nos últimos 36 meses. O normal é a faixa de 95% em torno do esperado; o próximo mês é a mesma conta um passo adiante.

## Estrutura do repositório

```
dados/   gerador do JSON a partir dos CSVs das fontes (TypeScript, Node)
site/    a página (Vite, JavaScript sem framework)
  index.html     a marcação do painel
  src/painel.js  mapa, fichas, gráficos e estado no endereço
  src/lib/       estatística e bairros no caminho (TypeScript, com testes)
  public/        dados/bh.json, fontes e fotos dos capítulos
marca/   ícone (o mesmo dos projetos de BH) e versões antigas da garça
privado/ protótipos e decisões de design (fora do git)
```

## Como desenvolver

Requer Node 22.18 ou mais novo.

```sh
npm install        # instala os dois pacotes (npm workspaces)
npm run dev        # a página em modo de desenvolvimento
npm run baixar     # baixa as fontes oficiais para dados/brutos/ (cerca de 1,4 GB, fora do git)
npm run gerar      # refaz site/public/dados/bh.json a partir de dados/brutos/

npm run lint       # oxlint
npm run format     # Prettier (format:check só confere)
npm run typecheck  # tsc --noEmit em cada pacote
npm run test       # Vitest
npm run build      # site/dist
npm run deploy     # build e publicação no Cloudflare Pages (bh-em-foco.pages.dev)
```

Cada push na `main` confere tudo e publica sozinho (`.github/workflows/publicar.yml`), desde que o repositório tenha os segredos `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.

## Dados

`npm run baixar` busca as fontes e `npm run gerar` lê os CSVs (separados por `;`) em `dados/brutos/`, que fica fora do git:

| Arquivo         | Fonte                                                                                      | Colunas usadas                                                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bairros.csv`   | PBH, [Bairro Popular](https://dados.pbh.gov.br/dataset/bairro-popular), o CSV mais recente | `NOME`, `AREA_KM2`, `GEOMETRIA` (WKT em UTM)                                                                                                                              |
| `regionais.csv` | PBH, [Região Administrativa](https://dados.pbh.gov.br/dataset/regiao-administrativa)       | `SIGLA`, `NOME`, `AREA_KM2`, `GEOMETRIA`                                                                                                                                  |
| `roubos.csv`    | Sejusp-MG, base completa "Alvo - Roubo Consumado" (REDS)                                   | `Município`, `Ano Fato`, `Mês Numérico Fato`, `Horário Fato`, `Dia Da Semana Fato`, `Bairro - Fato Final`, `Descrição Local Imediato`, `Alvo`, `Descrição Meio Utilizado` |
| `furtos-*.csv`  | Sejusp-MG, base completa "Furto Consumado" (REDS), um arquivo por faixa de anos            | as mesmas, sem `Alvo`                                                                                                                                                     |

O bairro escrito no registro é casado com o da PBH pelo nome exato (sem acento) e, se não houver, pelo nome sem prefixo como "Vila", desde que isso não deixe dúvida entre dois bairros. A janela de 12 meses termina no último mês presente na base de roubos. Ocorrências com bairro "DESCONHECIDO" contam no total da cidade, mas ficam fora do mapa; a página diz quanto isso representa.

O `bh.json` que está no repositório foi gerado com as bases atualizadas até outubro de 2026 (roubos desde 2015, furtos e homicídios desde 2012).

## Licenças

- **Código:** [MIT](LICENSE).
- **Dados:** Secretaria de Estado de Justiça e Segurança Pública de Minas Gerais (Sejusp-MG) e Prefeitura de Belo Horizonte, portais de dados abertos. Registro não é o mesmo que crime ocorrido: muito furto não chega à polícia.
- **Fontes:** Inter e Source Serif 4, SIL Open Font License 1.1 (licenças em [`site/public/fontes/`](site/public/fontes)).
- **Fotos:** Pedro Vilela / Ministério do Turismo (domínio público); [foto do MOVE](https://commons.wikimedia.org/wiki/File:Move_Articulado_BHTRANS.jpg) por Felipe Fernandes Ladislau ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br)).
- **Ícone:** feito para os projetos de BH, em [`marca/`](marca).

## Aviso

Projeto independente. Não é site oficial da Sejusp-MG, da Polícia Militar, da Polícia Civil nem da Prefeitura de Belo Horizonte.
