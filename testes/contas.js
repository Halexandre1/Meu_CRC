'use strict';
/* Confere o plano de contas e os lançamentos: node testes/contas.js [quantidade por tipo] */
const C=require('../contas.js'),QTD=+process.argv[2]||2000;let falhas=0,n=0,contas=0;const diz=(...a)=>{if(falhas++<15)console.log('FALHA',...a)};
// 1) natureza esperada por grupo, escrita à parte do app
const ESP={AC:'D',RLP:'D',INV:'D',IMO:'D',INT:'D',PC:'C',PNC:'C',PL:'C',REC:'C',DED:'D',CUS:'D',DES:'D',TRI:'D'};
if(new Set(C.contas.map(c=>c.nome)).size!==C.contas.length)diz('nome repetido');if(new Set(C.contas.map(c=>c.cod)).size!==C.contas.length)diz('código repetido');
for(const c of C.contas){const e=ESP[c.g];if(e&&(c.red?e===c.nat:e!==c.nat))diz('natureza',c.nome);if(!c.nota)diz('sem nota',c.nome)}
for(const[k,l]of Object.entries(C.CONF)){const c=C.conta(k);if(!c)diz('conta inexistente',k);else if(l.includes(c.g)||new Set(l).size!==3||l.some(g=>!C.grupo(g)))diz('opções',k)}
for(let i=0;i<20000;i++){const x=C.classificar();if(x.ops.length!==4||new Set(x.ops).size!==4||!x.ops.includes(x.c.g))diz('classificar',x.c.nome)}
// 2) efeito esperado em ativo, passivo e patrimônio líquido, pensado fato a fato
const EF={capital:'+0+',agio:'+0+',compra_prazo:'++0',compra_icms:'++0',venda:'+0+',icms_venda:'0+-',devolucao:'-0-',recebe_desc:'-0-',paga_desc:'--+',paga_juros:'---',maquina:'++0',deprec:'-0-',venda_imob:'+0+',impair:'-0-',seguro_paga:'000',seguro_mes:'-0-',folha:'0+-',energia:'0+-',adiant_forn:'000',adiant_cli:'++0',entrega_cli:'0-+',emprest:'0+-',desc_dupl:'++0',pecld:'-0-',baixa_cli:'000',provisao:'0+-',mep:'+0+',div_mep:'000',reserva:'000',dividendo:'0+-',tesouraria:'-0-',irpj:'0+-'};
const s=v=>v>0?'+':v<0?'-':'0',soma=l=>Math.round(l.reduce((a,b)=>a+b[1],0)*100);
const conta=t=>{const e=t.replace(/\u00a0/g,' ').replace(/R\$ /g,'').replace(/\./g,'').replace(/,/g,'.').replace(/(\d)%/g,'$1/100').replace(/−/g,'-').replace(/×/g,'*').replace(/÷/g,'/');if(!/^[\d\s.()+*\/-]+$/.test(e))throw Error('conta ilegível '+t);return Function('return '+e)()};
for(const[t]of C.tipos){if(!EF[t]){diz('sem efeito esperado',t);continue}const pos=[0,0,0,0];
  for(let i=0;i<QTD;i++){n++;const x=C.gerar(t),e=C.efeito(x.lanc),k=s(e.A)+s(e.P)+s(e.L);pos[x.c]++;
    if(k!==EF[t])diz(t,'efeito',k,'esperado',EF[t]);if(Math.abs(e.A-e.P-e.L)>.005)diz(t,'não fecha');
    for(const[o]of x.op){let d=0,c=0;for(const l of o.split('\n')){const m=l.match(/^([DC])  (.+): (R\$.+)$/);if(!m||!C.conta(m[2])){diz(t,'linha',l);continue}const v=Math.round(conta(m[3])*100);if(!(v>0))diz(t,'valor',l);m[1]==='D'?d+=v:c+=v}if(d!==c)diz(t,'débito diferente do crédito',o)}
    if(x.op.length!==4||new Set(x.op.map(o=>o[0])).size!==4||x.op[x.c][0]!==x.certo)diz(t,'alternativas');
    for(const[,p]of x.passos)if(p.includes(' = ')){const[a,b]=p.split(' = ');contas++;if(Math.abs(conta(a)-conta(b))>.006)diz(t,p)}
    if(t==='reserva'){const[L,K,S]=[...x.enun.matchAll(/R\$\s([\d.]+)/g)].map(m=>+m[1].replace(/\./g,''));if(Math.abs(Math.min(L/20,K/5-S)-x.lanc.D[0][1])>.005)diz(t,'reserva',x.enun)}
    if(/NaN|undefined/.test(JSON.stringify(x)))diz(t,'inválido')}
  if(Math.min(...pos)<QTD*.15)diz(t,'posição',pos)}
console.log(`${C.contas.length} contas, ${C.tipos.length} tipos de fato, ${n} lançamentos, ${contas} contas conferidas, ${falhas} falhas`);process.exit(falhas?1:0);
