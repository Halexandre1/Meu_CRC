'use strict';
/* Confere o treinador: node testes/calculo.js [quantidade por tipo]
   1) refaz cada resposta por outro caminho, lendo só o que aparece na tela;
   2) recalcula toda conta escrita nos passos;
   3) verifica alternativas repetidas e números quebrados. */
const C=require('../calculo.js'),QTD=+process.argv[2]||2000;
const num=t=>{const m=String(t).replace(/\u00a0/g,' ').match(/(−)?(?:R\$ )?(−)?(\d[\d.]*(?:,\d+)?)/);return m?(m[1]||m[2]?-1:1)*parseFloat(m[3].replace(/\./g,'').replace(',','.')):NaN};
const valor=t=>/prejuízo|perda|consumo/.test(t)?-num(t):num(t);
const meses='janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ');
// estoque simulado unidade por unidade
function unidades(x,fim){const fila=[];let cmv=0,vend=0;for(const[o,q,c]of x.dados){const n=num(q);if(o.startsWith('Venda')){vend+=n;for(let i=0;i<n;i++)cmv+=fila.shift()}else for(let i=0;i<n;i++)fila.push(num(c))}return{cmv,vend,ef:fila.reduce((a,b)=>a+b,0)}}
function media(x){let q=0,v=0,cmv=0,vend=0;for(const[o,a,c]of x.dados){const n=num(a);if(o.startsWith('Venda')){const s=v*(q-n)/q;cmv+=v-s;v=s;q-=n;vend+=n}else{q+=n;v+=n*num(c)}}return{cmv,vend,ef:v}}
const vcLinear=(x,d)=>{const m=meses.findIndex(k=>x.enun.includes('de '+k+' de X1'))+1,y=+(x.perg+x.enun).match(/31\/12\/X(\d)/)[1];let v=d('Custo de aq');const fim=d('Custo de aq')-d('Valor residual');for(let a=1,k=m;a<=y;a++,k=1)for(;k<=12;k++)v-=fim/d('Vida')/12;return v};
const pct=t=>+t.match(/(\d+)%/)[1]/100;
const fab=d=>{const P=d('Unidades prod'),V=d('Unidades vend');return{P,V,p:d('Preço'),c:d('Custo variável'),dv:d('Despesa variável'),CF:d('Custos fixos'),DF:d('Despesas fixas')}};
const absor=f=>f.V*f.p-(f.P*f.c+f.CF)*f.V/f.P-f.V*f.dv-f.DF, vari=f=>f.V*(f.p-f.c-f.dv)-f.CF-f.DF;
const eq=(d,x=0)=>(d('Custos fixos')+d('Despesas fixas')+x)/(d('Preço')-d('Custo variável')-d('Despesa variável'));
const R={
'estoques/peps_cmv':x=>unidades(x).cmv,'estoques/peps_ef':x=>unidades(x).ef,'estoques/media_cmv':x=>media(x).cmv,
'estoques/lucro':x=>{const k=x.enun.includes('PEPS')?unidades(x):media(x);return k.vend*num(x.perg.match(/a (R\$.+?) por/)[1])-k.cmv},
'depreciacao/vc':vcLinear,'depreciacao/venda':(x,d)=>d('Preço')-vcLinear(x,d),
'depreciacao/unidades':(x,d)=>d('Custo')-(d('Custo')-d('Valor res'))*(d('Produção em X1')+d('Produção em X2'))/d('Produção total'),
'depreciacao/estimativa':(x,d)=>{const n=+x.enun.match(/depois de (\d)/)[1];return(d('Custo')-(d('Custo')-d('Valor residual o'))*n/d('Vida')-d('Novo valor'))/d('Nova vida')},
'recuperavel/perda':(x,d)=>d('Custo')-d('Depreciação')-Math.max(d('Valor justo')-d('Despesas'),d('Valor em uso')),
'recuperavel/uso':(x,d)=>{const i=pct(x.enun);let v=0;x.dados.filter(l=>l[0].startsWith('Fluxo')).reverse().forEach(l=>v=(v+num(l[1]))/(1+i));return d('Valor contábil')-Math.max(v,d('Valor justo'))},
'recuperavel/depois':(x,d)=>(d('Valor recup')-d('Valor residual'))/(d('Vida')-x.enun.match(/por (\d+) anos/)[1]),
'recuperavel/reversao':(x,d)=>{const n=+x.enun.match(/Depois de (\d)/)[1],t=x.enun.includes('Um ano depois')?1:+x.enun.match(/(\d) anos depois/)[1],L=d('Vida'),v=d('Valor recuperável no primeiro')*(L-n-t)/(L-n);return Math.min(d('Valor recuperável no novo'),d('Custo')*(L-n-t)/L)-v},
'absorcao/rateio':x=>{const[m,o,q]=x.dados.map(l=>[num(l[1]),num(l[2])]);return(m[0]+o[0]+num(x.enun.match(/somaram (R\$[^e]+)/)[1])/(o[0]+o[1])*o[0])/q[0]},
'absorcao/lucro':(x,d)=>absor(fab(d)),'absorcao/estoque':(x,d)=>{const f=fab(d);return(f.P*f.c+f.CF)/f.P*(f.P-f.V)},
'variavel/lucro':(x,d)=>vari(fab(d)),'variavel/diferenca':(x,d)=>absor(fab(d))-vari(fab(d)),
'variavel/margem':(x,d)=>d('Preço')*(1-d('Tributos')/100-d('Comissão')/100)-d('Custo var')-d('Embalagem'),
'equilibrio/contabil':(x,d)=>eq(d),'equilibrio/economico':(x,d)=>eq(d,d('Lucro')),'equilibrio/financeiro':(x,d)=>eq(d,-d('Depreciação')),
'equilibrio/receita':(x,d)=>(d('Custos')+d('Despesas'))/(d('Preço')-d('Gastos'))*d('Preço'),'equilibrio/seguranca':(x,d)=>100-100*eq(d)/d('Vendas'),
'dre/liquida':(x,d)=>d('Receita')-d('Devol')-d('Descontos inc')-d('Tributos'),
'dre/bruto':(x,d)=>d('Receita')-d('Deduções')-d('Estoque inicial')-d('Compras')+d('Estoque final'),
'dre/operacional':(x,d)=>d('Receita líq')-d('Custo')-d('Despesas de v')-d('Despesas adm')+d('Ganho')+d('Resultado pos'),
'dre/liquido':(x,d)=>(d('Lucro')-d('Despesas de')+d('Receitas')-d('Despesas fin'))*(1-pct(x.enun)),
'caixa/indireto':(x,d)=>{let v=d('Lucro')+d('Despesa');for(const[l,t]of x.dados){const n=num(t);if(l.startsWith('Ganho'))v-=n;if(l.startsWith('Perda'))v+=n;const s=l.startsWith('Aumento')?1:l.startsWith('Redução')?-1:0;v+=n*s*(l.endsWith('fornecedores')?1:-1)}return v},
'caixa/clientes':(x,d)=>d('Receita')-(d('Clientes no fim')-d('Clientes no in')),
'caixa/fornecedores':(x,d)=>d('Custo')+(d('Estoque final')-d('Estoque inicial'))-(d('Fornecedores no fim')-d('Fornecedores no in')),
'caixa/investimento':(x,d)=>d('Valor recebido')-d('Compra de máq')-d('Compra à vista'),
'caixa/financiamento':(x,d)=>d('Empréstimo')-d('Pagamento')+d('Aumento de capital em')-d('Dividendos pagos'),
'equivalencia/resultado':(x,d)=>d('Lucro')*pct(x.enun),
'equivalencia/saldo':(x,d)=>d('Saldo')+pct(x.enun)*(d('Lucro')+d('Outros')-d('Dividendos')),
'equivalencia/goodwill':(x,d)=>d('Valor pago')-pct(x.enun)*(d('Patrimônio')+d('Mais')),
'equivalencia/naorealizado':(x,d)=>pct(x.enun)*(d('Lucro líq')-d('Lucro da')*d('Mercadorias')/100)};
const conta=t=>{const e=t.replace(/\u00a0/g,' ').replace(/R\$ /g,'').replace(/\./g,'').replace(/,/g,'.').replace(/(\d)%/g,'$1/100').replace(/−/g,'-').replace(/×/g,'*').replace(/÷ (\d+)\/100/g,'/($1/100)').replace(/÷/g,'/');if(!/^[\d\s.()+*\/-]+$/.test(e))throw Error('conta ilegível: '+t);return Function('return '+e)()};
let total=0,contas=0,falhas=0;const diz=(k,m,x)=>{if(falhas++<15)console.log('FALHA',k,m,JSON.stringify(x))};
for(const T of C.temas)for(const[t]of T.tipos){const k=T.id+'/'+t,vistos=new Set(),cert=[0,0,0,0];if(!R[k]){diz(k,'sem conferência');continue}
  for(let i=0;i<QTD;i++){const x=C.gerar(T.id,t);total++;cert[x.c]++;vistos.add(x.enun+JSON.stringify(x.dados));
    const d=n=>{const l=x.dados.filter(l=>l[0].startsWith(n));if(l.length!==1)throw Error(k+': rótulo "'+n+'" achou '+l.length);return num(l[0][1])};
    const v=R[k](x,d);if(!(Math.abs(v-valor(x.certo))<.051))diz(k,'resposta '+v+' x '+x.certo,x);
    if(x.op.length!==4||new Set(x.op.map(o=>o[0])).size!==4||x.op[x.c][0]!==x.certo)diz(k,'alternativas',x);
    if(/NaN|undefined|Infinity/.test(JSON.stringify(x)))diz(k,'número inválido',x);
    if(x.dados.some(l=>l.slice(1).some(c=>/−/.test(c))))diz(k,'dado negativo',x);
    for(const[,c]of x.passos){if(!c.includes(' = ')){num(c);continue}const[a,b]=c.split(' = ');contas++;if(!(Math.abs(conta(a)-conta(b))<.006))diz(k,'conta '+c,x)}
    const fim=x.passos[x.passos.length-1][1].split(' = ').pop();if(Math.abs(conta(fim)*(/%$/.test(x.certo)?100:1)-valor(x.certo))>1e-6)diz(k,'último passo não é a resposta: '+fim,x)}
  if(vistos.size<QTD*.5)diz(k,'pouca variação: '+vistos.size);if(Math.min(...cert)<QTD*.15)diz(k,'posição da certa '+cert)}
console.log(`${total} exercícios, ${contas} contas conferidas, ${falhas} falhas`);process.exit(falhas?1:0);
