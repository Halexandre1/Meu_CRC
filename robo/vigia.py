"""Vigia de novidades: resoluções da CVM que mexem em CPC e a página do próximo Exame na FGV.
Só registra o aviso em dados/avisos.json. Nenhum texto de norma é gravado (direitos autorais)."""
import datetime, html, json, pathlib, re, subprocess, time
ARQ = pathlib.Path(__file__).resolve().parent.parent / 'dados' / 'avisos.json'
HOJE = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date()

def baixar(url, arq):
    """Código HTTP da resposta, ou 0 se não houve resposta."""
    r = subprocess.run(['curl', '-sSLg', '-m', '90', '--retry', '2', '-o', str(arq), '-w', '%{http_code}', url], capture_output=True, text=True)
    return int(r.stdout or 0) if r.returncode == 0 else 0

def le_resolucao(txt, n):
    """Devolve o aviso se a resolução tratar de pronunciamento contábil; senão, None."""
    ini = re.sub(r'\s+', ' ', txt)[:9000]
    if not re.search(r'Pronunciamentos? T[ée]cnicos?|Interpreta[çc][ãa]o T[ée]cnica|Orienta[çc][ãa]o T[ée]cnica', ini[:2500], re.I): return None
    cods = sorted(set(re.findall(r'\b(CPC \d\d|CBPS \d\d)\b', ini)))
    dt = re.search(r'RESOLU[ÇC][ÃA]O CVM N\S*\s*\d+,\s*DE\s*(\d{1,2}º?\s+DE\s+\w+\s+DE\s+\d{4})', ini, re.I)
    em = re.search(r'entra em vigor (.{5,140}?)[.;]', ini)
    return f"Resolução CVM {n}{', de ' + dt[1].lower() if dt else ''}, trata de " + (', '.join(cods) if cods else 'norma contábil') + (f'. Entra em vigor {em[1].strip()}' if em else '') + '. Confira se algum item do seu guia mudou.'

def cvm(d):
    n, vazias = d['cvm'], 0
    while vazias < 4:
        n += 1; pasta = f'{n//100*100:03d}' if n >= 100 else '001'
        url = f'https://conteudo.cvm.gov.br/export/sites/cvm/legislacao/resolucoes/anexos/{pasta}/resol{n:03d}.pdf'
        pdf = pathlib.Path('/tmp/r.pdf'); cod = baixar(url, pdf); time.sleep(1)
        if cod in (404, 410): vazias += 1; continue
        if cod != 200 or pdf.read_bytes()[:4] != b'%PDF': raise RuntimeError(f'CVM respondeu {cod}')
        vazias = 0; d['cvm'] = n
        txt = subprocess.run(['pdftotext', '-l', '6', str(pdf), '-'], capture_output=True, text=True).stdout
        t = le_resolucao(txt, n)
        if t: d['avisos'].insert(0, {'id': f'cvm{n}', 'data': HOJE.isoformat(), 'txt': t, 'url': url})

def fgv(d):
    for ed in [f'{a}.{k}' for a in (2027, 2028) for k in (1, 2, 3)]:
        if ed in d['fgv']: continue
        pag = pathlib.Path('/tmp/f.html'); url = 'https://conhecimento.fgv.br/exames/cfc/' + ed; cod = baixar(url, pag)
        if cod in (403, 404, 410): return
        if cod != 200: raise RuntimeError(f'FGV respondeu {cod}')
        t = pag.read_text('utf8', 'replace'); ln = [html.unescape(x) for x in re.findall(r'href="([^"]*edital[^"]*\.pdf)"', t, re.I)]
        if not ln: return
        d['fgv'].append(ed); e = ln[0] if ln[0].startswith('http') else 'https://conhecimento.fgv.br' + ln[0]
        d['avisos'].insert(0, {'id': 'edital' + ed, 'data': HOJE.isoformat(), 'txt': f'Saiu o edital do exame {ed}. Confira as datas de inscrição e de prova e quais normas serão cobradas.', 'url': e})
        time.sleep(1)

if __name__ == '__main__':
    d = json.loads(ARQ.read_text('utf8')); ok = True
    for f in (cvm, fgv):
        try: f(d)
        except Exception as e: ok = False; print(f.__name__, 'falhou:', e)
    if ok: d['conferido'] = HOJE.isoformat()
    d['avisos'] = d['avisos'][:40]
    ARQ.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf8'); print(len(d['avisos']), 'avisos; última resolução CVM:', d['cvm'])
