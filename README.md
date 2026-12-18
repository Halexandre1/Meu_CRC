# Meu CRC 2027

App de estudo para o Exame de Suficiência do CFC.

- **Plano** de 12 semanas, cronômetro, anotações e caderno de erros com revisão programada.
- **Lei:** texto oficial do Planalto, com busca. Quando a IA responde, o app só mostra frases cuja citação existe no artigo.
- **Simulado:** provas da FGV corrigidas pelo gabarito oficial e questões montadas do próprio texto da lei.
- **Treinador de cálculo:** exercícios com números novos a cada vez, contas por fórmula (sem IA) e resolução passo a passo. As fórmulas ficam em `calculo.js`; para conferir todas, rode `node testes/calculo.js`.

## De onde vêm os dados

Toda segunda-feira, `robo/baixar.py` baixa as leis do [Planalto](https://www.planalto.gov.br) e os gabaritos da [FGV](https://conhecimento.fgv.br/exames/cfc-exame-de-suficiencia), confere e grava em `dados/`. Se uma fonte falhar, a versão anterior é mantida e `dados/status.json` registra o problema. Os cadernos de prova não são copiados: o app abre o PDF no site da FGV. O texto das leis não substitui o publicado no Diário Oficial.

Os dados de estudo ficam só no navegador de quem usa. A chave da IA é de cada pessoa e nunca vem para este repositório. Não envie apostilas, backups ou chaves.

Feito por HAlexandre. [LinkedIn](https://www.linkedin.com/in/herbert-lemos/)
