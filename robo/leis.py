"""Transforma as páginas oficiais em artigos. Nada é reescrito: só sai o que está riscado (revogado) no Planalto."""
import re
from bs4 import BeautifulSoup

P = 'https://www.planalto.gov.br/ccivil_03/'
# id: (nome curto, nome completo, matéria, url, faixas de artigos ou None para a lei inteira, último artigo esperado)
LEIS = {
 'dl9295': ('DL 9.295/46', 'Decreto-Lei 9.295/1946: Conselhos de Contabilidade e exercício da profissão', 'Ética e Legislação Profissional', P+'decreto-lei/del9295.htm', None, 36),
 'dl1040': ('DL 1.040/69', 'Decreto-Lei 1.040/1969: composição e eleição dos Conselhos de Contabilidade', 'Ética e Legislação Profissional', P+'decreto-lei/1965-1988/Del1040compilado.htm', None, 11),
 'l6404': ('Lei 6.404/76', 'Lei das Sociedades por Ações: exercício social, demonstrações, lucros, reservas e dividendos', 'Contabilidade Geral', P+'leis/l6404compilada.htm', [(1, 45), (175, 205), (243, 264)], 264),
 'ctn': ('CTN', 'Código Tributário Nacional (Lei 5.172/1966)', 'Direito e Legislação', P+'leis/l5172compilado.htm', None, 218),
 'lc214': ('LC 214/25', 'Lei Complementar 214/2025: IBS, CBS e Imposto Seletivo', 'Direito e Legislação', P+'leis/lcp/lcp214.htm', None, 544),
 'lc123': ('LC 123/06', 'Estatuto da Microempresa e do Simples Nacional', 'Direito e Legislação', P+'leis/lcp/lcp123.htm', None, 89),
 'clt': ('CLT', 'Consolidação das Leis do Trabalho: partes mais ligadas ao Exame', 'Direito e Legislação', P+'decreto-lei/del5452compilado.htm', [(1, 12), (58, 75), (129, 153), (442, 510)], 510),
 'cc': ('Código Civil', 'Código Civil: prova, empresa, sociedades e escrituração', 'Direito e Legislação', P+'leis/2002/l10406compilada.htm', [(40, 69), (212, 232), (966, 1195)], 1195),
 'cpc': ('Código de Processo Civil', 'Código de Processo Civil: impedimento, suspeição, perito e prova pericial', 'Perícia', P+'_ato2015-2018/2015/lei/l13105.htm', [(144, 148), (149, 158), (369, 380), (464, 480)], 480),
 'l4320': ('Lei 4.320/64', 'Normas de Direito Financeiro: orçamento, receita, despesa e balanços públicos', 'Setor Público', P+'leis/l4320.htm', None, 115),
 'lrf': ('LRF', 'Lei de Responsabilidade Fiscal (LC 101/2000)', 'Setor Público', P+'leis/lcp/lcp101.htm', None, 75),
 'l14133': ('Lei 14.133/21', 'Lei de Licitações e Contratos', 'Direito e Legislação', P+'_ato2019-2022/2021/lei/l14133.htm', None, 194),
}
ART = re.compile(r'^Art(?:igo)?\s*\.?\s*(\d{1,3}(?:\.\d{3})|\d+)\s*[ºo°ª]?\s*\.?\s*(?:-([A-Z]{1,2})(?=[\s.º–-]|$))?', re.S)
TIT = re.compile(r'^(LIVRO|T[ÍI]TULO|CAP[ÍI]TULO|SE[ÇC][ÃA]O|SUBSE[ÇC][ÃA]O|PARTE)\s+(?:[IVXLC]+\b|[ÚU]NIC|PRIMEIR|SEGUND|TERCEIR|QUART|COMPLEMENTAR|GERAL|ESPECIAL)', re.I)
FIM = re.compile(r'^(Bras[íi]lia|Rio de Janeiro)\s*,\s*(\(?DF\)?,?\s*)?(em\s+)?\d{1,2}', re.I)

NOTA = re.compile(r'^\(\s*(Revogad|Vetad)[^)]*\)\s*(\([^)]*\)\s*)*$', re.I)

def tira(t):
    cheio = bool(t.get_text(strip=True)); t.insert_before('\x02' if cheio else ''); t.decompose()

def paragrafos(html):
    s = BeautifulSoup(html, 'lxml')
    for t in s(['script', 'style', 'head']): t.decompose()
    # o riscado sai, mas deixa uma marca para a nota "(Revogado pela Lei...)" não parecer do trecho de cima
    for t in s(['strike', 's', 'del']):
        if not t.decomposed: tira(t)
    for t in s.find_all(style=re.compile(r'line-through', re.I)):
        if not t.decomposed: tira(t)
    for no in s.find_all(string=True):
        no.replace_with(re.sub(r'\s+', ' ', no.replace('\xa0', ' ')))
    BLOCO = ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'td', 'tr', 'table', 'li', 'ul', 'ol', 'center', 'blockquote', 'div', 'dd', 'dt', 'dl', 'br', 'hr']
    for t in s.find_all(BLOCO):
        t.insert_before('\x01'); t.insert_after('\x01')
    fora, riscado = [], False
    for x in s.get_text('').split('\x01'):
        marca = '\x02' in x; x = x.replace('\x02', '')
        x = re.sub(r'\s+', ' ', x).strip()
        x = re.sub(r'\s+([,.;:)])', r'\1', x); x = re.sub(r'\(\s+', '(', x)
        x = re.sub(r'(§+\s*\d+|[Aa]rts?\.\s*\d+|\bn)\s+([oº°])(?=[\s,.;])', r'\1\2', x)
        if not x: riscado = riscado or marca; continue
        if NOTA.match(x) and (marca or riscado): x = 'Dispositivo revogado, retirado daqui: ' + x
        riscado = False
        fora.append(x)
    return fora

def artigos(html, faixas=None, ultimo=9999):
    arts, cab, atual, n0, aberto = [], {}, None, 0, 0
    ordem = ['PARTE', 'LIVRO', 'TITULO', 'CAPITULO', 'SECAO', 'SUBSECAO']
    nivel = None
    for x in paragrafos(html):
        if atual and n0 >= ultimo*0.9 and FIM.match(x): break
        m = ART.match(x)
        n = int(m[1].replace('.', '')) if m else 0
        if m and not aberto and n0 <= n <= n0+60 and (n > n0 or m[2] or not atual):
            suf = m[2] or ''
            num = f'{n}-{suf}' if suf else str(n)
            if not any(a['n'] == num for a in arts):
                atual = {'n': num, 'c': ' > '.join(cab[k] for k in ordem if k in cab), 't': [x]}
                arts.append(atual); n0 = n; nivel = None
                aberto = max(0, x.count('“')-x.count('”'))
                continue
        if TIT.match(x) and len(x) < 160 and not aberto:
            k = TIT.match(x)[1].upper().replace('Í', 'I').replace('Ç', 'C').replace('Ã', 'A')
            for o in ordem[ordem.index(k):]: cab.pop(o, None)
            cab[k] = x; nivel = k; continue
        if nivel and len(x) < 160 and not re.match(r'^(§|Par[áa]grafo|[IVXLC]+\s*[-–]|[a-z]\))', x):
            cab[nivel] += ' ' + x; continue
        if atual:
            atual['t'].append(x); aberto = max(0, aberto + x.count('“')-x.count('”'))
            if aberto and re.search(r'\(NR\)\s*[”"]?$', x): aberto = 0
    ok = lambda a: any(i <= int(a['n'].split('-')[0]) <= f for i, f in faixas) if faixas else int(a['n'].split('-')[0]) <= ultimo
    return [a for a in arts if ok(a)], n0
