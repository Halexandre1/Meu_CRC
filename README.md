# Meu CRC 2027

App de estudo para o Exame de Suficiência do CFC.

- **Plano** de 12 semanas, cronômetro, anotações e caderno de erros com revisão programada.
- **Lei:** texto oficial do Planalto, com busca. Quando a IA responde, o app só mostra frases cuja citação existe no artigo.
- **Simulado:** provas da FGV corrigidas pelo gabarito oficial e questões montadas do próprio texto da lei.
- **Treinador de cálculo:** exercícios com números novos a cada vez, contas por fórmula (sem IA) e resolução passo a passo. As fórmulas ficam em `calculo.js`; para conferir todas, rode `node testes/calculo.js`.
- **Plano de contas:** consulta de contas por grupo e natureza (Lei 6.404, arts. 178 a 187), treino de classificação e de lançamentos, sem IA. Dados em `contas.js`; confira com `node testes/contas.js`.
- **Guia das NBCs:** resumo próprio das normas mais ligadas ao Exame, com o item de cada ponto e as alterações posteriores (`dados/normas.json`).

## De onde vêm os dados

Toda segunda-feira, `robo/baixar.py` baixa as leis do [Planalto](https://www.planalto.gov.br) e os gabaritos da [FGV](https://conhecimento.fgv.br/exames/cfc-exame-de-suficiencia), confere e grava em `dados/`. Na mesma hora, `robo/vigia.py` procura resoluções novas da CVM que mexem em CPC e o edital do próximo exame, e registra o aviso em `dados/avisos.json`. A lista do que cada pessoa precisa baixar, com a versão em vigor, fica em `dados/pdfs.json`. Se uma fonte falhar, a versão anterior é mantida e `dados/status.json` registra o problema. Os cadernos de prova não são copiados: o app abre o PDF no site da FGV. O texto das leis não substitui o publicado no Diário Oficial.

O texto dos CPCs tem direitos autorais da Fundação IFRS e não é publicado aqui. Quem quiser o texto completo abre o PDF oficial da CVM no app: a leitura é feita no aparelho (`importar.js`) e fica só naquele navegador. O leitor de PDF é o [PDF.js](https://mozilla.github.io/pdf.js/), licença Apache 2.0. Não envie esses PDFs para este repositório.

Os dados de estudo ficam só no navegador de quem usa. A chave da IA é de cada pessoa e nunca vem para este repositório. Não envie apostilas, backups ou chaves.

Feito por HAlexandre. [LinkedIn](https://www.linkedin.com/in/herbert-lemos/)

## Antes de publicar uma mudança

O código da página fica em `app.js`. Depois de mudar qualquer `.js`, rode `node testes/site.js --grava` (atualiza a versão no endereço) e os testes `node testes/calculo.js 500` e `node testes/contas.js 500`. O GitHub repete esses testes sozinho a cada envio. O texto integral de normas com direitos autorais nunca entra aqui.
