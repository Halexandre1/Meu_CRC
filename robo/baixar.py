"""Baixa as leis (Planalto) e os gabaritos (FGV), confere e grava em dados/.
Se uma fonte falhar ou vier incompleta, o arquivo anterior é mantido e o problema fica em dados/status.json."""
import datetime, hashlib, html, json, pathlib, re, subprocess, sys, time
from leis import LEIS, artigos

RAIZ = pathlib.Path(__file__).resolve().parent.parent
DADOS = RAIZ / 'dados'
(DADOS / 'leis').mkdir(parents=True, exist_ok=True)
HOJE = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date().isoformat()
LOCAL = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None

def baixar(url, arq):
    r = subprocess.run(['curl', '-fsSLg', '-m', '120', '--retry', '4', '--retry-all-errors', '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126 Safari/537.36', '-o', str(arq), url], capture_output=True, text=True)
    if r.returncode: raise RuntimeError('não abriu: ' + r.stderr.strip()[:120])
    return arq

def gravar(p, obj): p.write_text(json.dumps(obj, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
LEITOR = 2  # aumente quando leis.py mudar a forma de ler
status = {'data': HOJE, 'leis': {}, 'provas': {}}

for k, (curto, nome, mat, url, faixas, ultimo) in LEIS.items():
    destino = DADOS / 'leis' / f'{k}.json'
    try:
        arq = LOCAL / f"{ {'dl9295': 'del9295'}.get(k, k) }.html" if LOCAL else baixar(url, pathlib.Path(f'/tmp/{k}.html'))
        arts, ult = artigos(arq.read_bytes().decode('cp1252', 'replace'), faixas, ultimo)
        nums = {int(a['n'].split('-')[0]) for a in arts}
        previstos = set(range(1, ultimo+1)) if not faixas else {i for a, b in faixas for i in range(a, b+1)}
        if len(previstos - nums) > len(previstos) * .08: raise RuntimeError(f'texto incompleto: faltam {len(previstos-nums)} artigos')
        if destino.exists():
            antes = len(json.loads(destino.read_text('utf8'))['artigos'])
            if len(arts) < antes * .9: raise RuntimeError(f'veio menor que antes ({len(arts)} de {antes} artigos)')
        marca = hashlib.sha256(json.dumps(arts, ensure_ascii=False).encode()).hexdigest()[:16]
        mudou = None
        if destino.exists():
            v = json.loads(destino.read_text('utf8')); mudou = v.get('mudou')
            if v['marca'] != marca and v.get('leitor') == LEITOR: mudou = HOJE  # leitor novo muda o texto gravado, não a lei
        gravar(destino, {'id': k, 'curto': curto, 'nome': nome, 'mat': mat, 'url': url, 'marca': marca, 'leitor': LEITOR, 'mudou': mudou, 'artigos': arts})
        status['leis'][k] = {'ok': True, 'curto': curto, 'nome': nome, 'mat': mat, 'url': url, 'artigos': len(arts), 'mudou': mudou, 'sem': sorted(previstos-nums)}
    except Exception as e:
        status['leis'][k] = {'ok': False, 'curto': curto, 'nome': nome, 'mat': mat, 'url': url, 'erro': str(e)[:200]}
    if not LOCAL: time.sleep(1)

# Normas do CFC: o site bloqueia o robô, então o arquivo é colocado à mão e mantido como está
for arq in sorted((DADOS/'leis').glob('*.json')):
    v = json.loads(arq.read_text('utf8'))
    if v.get('fixa'): status['leis'][v['id']] = {'ok': True, 'fixa': True, 'curto': v['curto'], 'nome': v['nome'], 'mat': v['mat'], 'url': v['url'], 'artigos': len(v['artigos']), 'mudou': None, 'sem': []}

# Provas: só link do caderno e gabarito oficial do tipo 1. O texto das questões não é copiado.
F = 'https://conhecimento.fgv.br/sites/default/files/concursos/'
EDICOES = ['2026.3', '2026.2', '2026.1', '2025.2', '2025.1', '2024.2', '2024.1']
FIXAS = {'2024.1': (F+'contadorcns001-tipo-1.pdf', F+'cfc-gabarito-definitivo.pdf', 'definitivo')}
# divisão por matéria feita pela ordem das questões do caderno tipo 1 (não é da FGV)
N = {'P': 'Português', 'M': 'Matemática Financeira e Estatística', 'D': 'Direito e Legislação', 'E': 'Ética e Legislação Profissional', 'T': 'Teoria da Contabilidade', 'N': 'Princípios e NBCs', 'G': 'Contabilidade Geral', 'C': 'Custos', 'I': 'Gerencial', 'S': 'Setor Público', 'O': 'Controladoria', 'A': 'Auditoria', 'R': 'Perícia'}
MAPA = {
 '2026.3': 'PPMMDDDEEEETTTTNNNN'+'G'*17+'CCCCIISSSOAARR',
 '2026.2': 'PPMMDDDEEETTTNNNN'+'G'*16+'CCCCIIISSSSOAAARR',
 '2026.1': 'PPMMDDDEETTTTNNNN'+'G'*17+'CCCCIIIISSSOAARR',
 '2025.2': 'PPMMDDDEETTTTNNNN'+'G'*17+'CCCCIICSSSOOAARR',
 '2025.1': 'PPMMDDDEETTTTTNNNN'+'G'*16+'CCCCIIISSSOOAARR',
 '2024.2': 'PPMMDDDEEEETTTTNNNN'+'G'*17+'CCCCIISSSOAARR',
 '2024.1': 'PPMMDDDEEETTTTNNNN'+'G'*18+'CCCCIISSSOAARR'}
assert all(len(v) == 50 for v in MAPA.values()), {k: len(v) for k, v in MAPA.items()}

def gabarito(txt):
    """Lê o primeiro quadro (tipo 1): linhas de números seguidas de linhas de letras."""
    r, pend = {}, None
    for l in txt.split('\n'):
        t = l.split()
        if len(t) >= 5 and all(x.isdigit() for x in t): pend = [int(x) for x in t]
        elif pend and len(t) == len(pend) and all(re.fullmatch(r'[A-D*]', x) for x in t):
            for n, x in zip(pend, t):
                if n in r: return r
                r[n] = x
            pend = None
            if len(r) == 50: return r
    return r

provas = []
ant = {p['ed']: p for p in json.loads((DADOS/'provas.json').read_text('utf8'))} if (DADOS/'provas.json').exists() else {}
for ed in EDICOES:
    try:
        if LOCAL:
            g = LOCAL.parent/'bruto2'/(f'g{ed}.txt' if ed != '2026.3' else 'g2026.3p.txt'); txt = g.read_text(); pdf = ''; gab = ''; tipo = 'preliminar' if ed == '2026.3' else 'definitivo'
        else:
            if ed in FIXAS: pdf, gab, tipo = FIXAS[ed]
            else:
                pag = baixar('https://conhecimento.fgv.br/exames/cfc/'+ed, pathlib.Path('/tmp/p.html')).read_text('utf8', 'replace')
                links = [(html.unescape(h), re.sub(r'<[^>]+>|\s+', ' ', html.unescape(x)).strip()) for h, x in re.findall(r'<a[^>]+href="([^"]+\.pdf)"[^>]*>(.*?)</a>', pag, re.S)]
                acha = lambda r: next((h if h.startswith('http') else 'https://conhecimento.fgv.br'+h for h, x in links if re.search(r, x, re.I)), None)
                pdf = acha(r'^Tipo 1$'); gab = acha(r'Gabarito Oficial Definitivo'); tipo = 'definitivo'
                if not gab: gab = acha(r'Gabarito Oficial Preliminar'); tipo = 'preliminar'
            if not pdf or not gab: raise RuntimeError('links da prova não encontrados')
            baixar(gab, pathlib.Path('/tmp/g.pdf')); subprocess.run(['pdftotext', '-layout', '/tmp/g.pdf', '/tmp/g.txt'], check=True); txt = pathlib.Path('/tmp/g.txt').read_text()
        r = gabarito(txt)
        if sorted(r) != list(range(1, 51)): raise RuntimeError(f'gabarito lido com {len(r)} respostas')
        provas.append({'ed': ed, 'pdf': pdf, 'gab': gab, 'tipo': tipo, 'resp': ''.join(r[i] for i in range(1, 51)), 'mat': [N[x] for x in MAPA[ed]]})
        status['provas'][ed] = {'ok': True, 'tipo': tipo}
    except Exception as e:
        status['provas'][ed] = {'ok': False, 'erro': str(e)[:200]}
        if ed in ant: provas.append(ant[ed])
gravar(DADOS/'provas.json', provas)
(DADOS/'status.json').write_text(json.dumps(status, ensure_ascii=False, indent=1), encoding='utf8')
ruins = [f"{k}: {v['erro']}" for g in ('leis', 'provas') for k, v in status[g].items() if not v['ok']]
print('\n'.join(ruins) or 'Todas as fontes conferidas'); print(sum(v.get('artigos', 0) for v in status['leis'].values()), 'artigos')
if len(ruins) == len(LEIS)+len(EDICOES): sys.exit('Nenhuma fonte respondeu')
