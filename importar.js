'use strict';
/* Lê, no próprio aparelho, o PDF oficial de uma norma (resolução da CVM) e separa por item.
   Nada é enviado nem publicado: o texto dos CPCs tem direitos autorais e fica só no navegador de quem abriu. */
(function(G){
const CAB=/^(COMISSÃO DE VALORES MOBILIÁRIOS$|Rua Sete de Setembro|Rua Cincinato|SCN Q|www\.(gov\.br\/)?cvm|https?:\/\/www\.(gov\.br\/)?cvm|RESOLUÇÃO CVM Nº \d+, DE|\d{1,3}$)/i;
const ITEM=/^((?:B|C)?\d{1,3}(?:\.\d{1,2}){0,2}[A-Z]{0,2})\.?(?:\s+|$)(.*)$/;
const ord=i=>{const m=i.match(/^([BC]?)(\d+)(?:\.(\d+))?(?:\.(\d+))?([A-Z]*)$/);return m?[m[1]?m[1].charCodeAt(0):0,+m[2],+(m[3]||0),+(m[4]||0),m[5]?m[5].length*100+m[5].charCodeAt(m[5].length-1):0]:null};
const maior=(a,b)=>{for(let i=0;i<5;i++)if(a[i]!==b[i])return a[i]>b[i];return false};
async function linhas(doc,aviso){const L=[];for(let p=1;p<=doc.numPages;p++){const pg=await doc.getPage(p),tc=await pg.getTextContent(),g=[];
  for(const it of tc.items){if(!it.str.trim())continue;const x=it.transform[4],y=it.transform[5],h=Math.abs(it.transform[3])||it.height||10;let l=g.find(l=>Math.abs(l.y-y)<Math.max(2.5,h*.3));if(!l){l={y,h,p:[]};g.push(l)}l.p.push([x,it.str,it.width]);l.h=Math.max(l.h,h)}
  g.sort((a,b)=>b.y-a.y);for(const l of g){l.p.sort((a,b)=>a[0]-b[0]);let t='',fim=null;for(const[x,s,w]of l.p){if(fim!=null&&x-fim>l.h*.18&&!/\s$/.test(t)&&!/^\s/.test(s))t+=' ';t+=s;fim=x+w}
    t=t.replace(/\s+/g,' ').trim();const mr=p<3&&!L.res&&t.match(/RESOLU[ÇC][ÃA]O CVM N\S*\s*(\d+)/i);if(mr)L.res=+mr[1];if(t&&!CAB.test(t))L.push({t,x:l.p[0][0],y:l.y,p,h:l.h})}
  pg.cleanup();aviso&&p%10===0&&aviso(p,doc.numPages)}return L}
/* devolve {res, artigos}. Um número só vira item se estiver na margem e seguir a ordem */
function separa(L){const corpo=(()=>{let k=L.findIndex((l,i)=>i>5&&/^Anexo\s+.?A/i.test(l.t));return k<0?0:k})(),C=L.slice(corpo);
  const xs=C.map(l=>Math.round(l.x)).sort((a,b)=>a-b),mar=xs[Math.floor(xs.length*.03)]||0;
  const A=[];const pontos=C.filter(l=>l.x<mar+22&&/^\d{1,2}\.\d{1,2}(\.\d+)?[A-Z]{0,2}\s+[A-ZÀ-Ú]/.test(l.t)).length>50;let at=null,ult=null,cap='',ap=false,pend=null;
  for(const l of C){const t=l.t,m=t.match(ITEM),o=m&&ord(m[1]);
    if(/^AP[ÊE]NDICE\s+[A-Z]\s*(?:$|[–—.:-])/i.test(t)&&A.length>10&&l.x<mar+260&&t.length<90&&!/\d$/.test(t)){ap=true;at=null;cap=t;continue}
    if(o&&l.x<mar+22&&(!pontos||/\./.test(m[1]))&&!(ap&&!o[0])&&(m[2]===''||/^[A-ZÀ-Ú(“"]/.test(m[2]))){
      const pr=!ult,salto=!pr&&(o[0]!==ult[0]?o[1]===1:o[1]-ult[1]<=(pontos?1:12));
      if((pr?o[1]===1:maior(o,ult)&&salto)&&!/^\s*\d+\s*$/.test(m[2])){at={n:m[1],c:pend||cap,t:m[2]?[m[1]+'. '+m[2]]:[m[1]+'.'],p:l.p};if(pend)cap=pend;pend=null;A.push(at);ult=o;continue}}
    // título curto, sem ponto final, logo antes de um item
    if(t.length<95&&/^[A-ZÀ-Ú]/.test(t)&&!/[.;:,)]$/.test(t)&&l.x<mar+12&&at&&/[.;:)]$/.test(at.t[at.t.length-1])){pend=pend?pend+' '+t:t;continue}
    if(pend){if(at)at.t.push(pend);pend=null}
    if(!at)continue;
    if(/^\((?:[a-z]{1,2}|[ivx]+)\)/.test(t))at.t.push(t);else{const u=at.t.length-1;at.t[u]+=/[A-Za-zÀ-ú]-$/.test(at.t[u])&&/^[a-zà-ú]/.test(t)?t:' '+t}}
  // anexos e modelos colados no fim de um item ficam só no PDF
  const corta=t=>{let n=0;const o=[];for(const x of t){if(n+x.length>8000){o.push((n<3000?x.slice(0,3000)+'... ':'')+'[Continua no PDF oficial]');break}o.push(x);n+=x.length}return o};
  return{res:L.res||null,artigos:A.map(a=>({n:a.n,c:a.c||'',t:corta(a.t.map(x=>x.replace(/\s+/g,' ').trim()))}))}}
G.IMPORTAR={linhas,separa};if(typeof module!=='undefined')module.exports=G.IMPORTAR;
})(typeof window!=='undefined'?window:globalThis);
