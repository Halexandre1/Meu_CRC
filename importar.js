'use strict';
/* Lê, no próprio aparelho, o PDF oficial de uma norma (resolução da CVM) e separa por item.
   Nada é enviado nem publicado: o texto dos CPCs tem direitos autorais e fica só no navegador de quem abriu. */
(function(G){
const CAB=/^(COMISSÃO DE VALORES MOBILIÁRIOS$|Rua Sete de Setembro|Rua Cincinato|SCN Q|www\.(gov\.br\/)?cvm|https?:\/\/www\.(gov\.br\/)?cvm|RESOLUÇÃO CVM Nº \d+, DE|\d{1,3}$)/i;
const ITEM=/^((?:B|C)?\d{1,3}(?:\.\d{1,2}){0,2}[A-Z]{0,2})(?:\.(?=[A-ZÀ-Ú][a-zà-ú ])|\.?(?:\s+|$))(.*)$/;
const ord=i=>{const m=i.match(/^([BC]?)(\d+)(?:\.(\d+))?(?:\.(\d+))?([A-Z]*)$/);return m?[m[1]?m[1].charCodeAt(0):0,+m[2],+(m[3]||0),+(m[4]||0),m[5]?m[5].length*100+m[5].charCodeAt(m[5].length-1):0]:null};
const maior=(a,b)=>{for(let i=0;i<5;i++)if(a[i]!==b[i])return a[i]>b[i];return false};
async function linhas(doc,aviso){const L=[];for(let p=1;p<=doc.numPages;p++){const pg=await doc.getPage(p),tc=await pg.getTextContent(),g=[];
  for(const it of tc.items){if(!it.str.trim())continue;const x=it.transform[4],y=it.transform[5],h=Math.abs(it.transform[3])||it.height||10;let l=g.find(l=>Math.abs(l.y-y)<Math.max(2.5,h*.3));if(!l){l={y,h,p:[]};g.push(l)}l.p.push([x,it.str,it.width]);l.h=Math.max(l.h,h)}
  g.sort((a,b)=>b.y-a.y);for(const l of g){l.p.sort((a,b)=>a[0]-b[0]);let t='',fim=null;for(const[x,s,w]of l.p){if(fim!=null&&x-fim>l.h*.18&&!/\s$/.test(t)&&!/^\s/.test(s))t+=' ';t+=s;fim=x+w}
    t=t.replace(/\s+/g,' ').trim();const mr=p<3&&!L.res&&t.match(/RESOLU[ÇC][ÃA]O CVM N\S*\s*(\d+)/i);if(mr)L.res=+mr[1];if(t&&!CAB.test(t))L.push({t,x:l.p[0][0],y:l.y,p,h:l.h})}
  pg.cleanup();aviso&&p%10===0&&aviso(p,doc.numPages)}return L}
/* aviso de licença da Fundação IFRS, em inglês e português lado a lado: tem itens 1 a 7 próprios, que não são da norma */
function semLicenca(L){const o=[];for(let i=0;i<L.length;i++){if(!/OPEN LICEN[CS]E AGREEMENT|^Copyright © IFRS Foundation/i.test(L[i].t)){o.push(L[i]);continue}
    let f=-1;for(let j=i+1;j<L.length&&L[j].p<=L[i].p+4;j++)if(/negligence|neglig[êe]ncia|mediante solicita|from the Licensor|permissions@ifrs/i.test(L[j].t))f=j;
    if(f<0){o.push(L[i]);continue}while(f+1<L.length&&L[f+1].p===L[f].p&&/^(outra forma|otherwise|solicita[çc][ãa]o|request)\b/i.test(L[f+1].t))f++;i=f}return o}
/* devolve {res, artigos}. Um número só vira item se estiver na margem e seguir a ordem */
function separa(L0){const L=semLicenca(L0);L.res=L0.res;const corpo=(()=>{let k=L.findIndex((l,i)=>i>5&&/^Anexo\s+.?A/i.test(l.t));return k<0?0:k})(),C=L.slice(corpo);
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
/* qual norma é: a primeira citada no começo do arquivo. Devolve {id, rev} no padrão do catálogo */
function identifica(txt){const t=txt.replace(/\s+/g,' ').slice(0,9000),A=[],poe=(i,id,rev)=>i>=0&&A.push({i,id,rev:rev?+rev:0});let m;
  const R=/\b(?:NBC|ITP)\b[\s\/-]*(TSP|TASP|TAS|TDS|TA|TI|TP|PP|PG|PA|PO|TG)?[\s\/-]*(?:\(\s*R\s*(\d)\s*\)\s*)?(?:N\s*[.ºo°]+\s*)?(ESTRUTURA CONCEITUAL|\d{1,4}(?:\.\d{3})?)\s*(?:\(\s*R\s*(\d)\s*\))?/gi;
  while(m=R.exec(t)){const itp=/^ITP/i.test(m[0]),sg=itp?'itp':(m[1]||'').toLowerCase();if(!sg)continue;const n=/^E/i.test(m[3])?'ec':String(+m[3].replace('.','')).padStart(2,'0');poe(m.index,sg+n,m[4]||m[2])}
  const rc=/RESOLU[ÇC][ÃA]O\s+(?:CFC\s+)?N\s*[.ºo°]*\s*(\d\.?\d{3}|\d{3})/gi;while(m=rc.exec(t)){const n=m[1].replace('.','');poe(m.index,{986:'ti01',1221:'ta520'}[n]||'res'+n)}
  m=t.match(/Manual de Contabilidade\s+Aplicada ao Setor P[úu]blico/i);if(m){const e=(t.match(/(\d{1,2})\s*ª\s*Edi[çc][ãa]o/i)||[])[1];A.push({i:m.index,id:'mcasp',rev:0,ed:e?+e:null})}
  A.sort((x,y)=>x.i-y.i);return A}
/* normas sem item padronizado ficam por página */
function paginas(L){const P=new Map();for(const l of L){if(!P.has(l.p))P.set(l.p,[]);const a=P.get(l.p),u=a.length-1;if(u>=0&&!/[.;:!?)]$/.test(a[u])&&a[u].length<1500&&!/^(\d+[.)]|\([a-z]{1,2}\)|Art\.|§)/.test(l.t))a[u]+=(/-$/.test(a[u])?'':' ')+l.t;else a.push(l.t)}
  return{uni:'página',artigos:[...P].map(([p,t])=>{const b=Math.floor((p-1)/20)*20;return{n:String(p),c:`Páginas ${b+1} a ${b+20}`,t}})}}
/* Word (.docx): zip com o texto em word/document.xml */
async function docx(buf){const b=new Uint8Array(buf),v=new DataView(buf),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);let f=b.length-22;while(f>=0&&u32(f)!==0x06054b50)f--;if(f<0)throw Error('não é um arquivo do Word válido');
  let o=u32(f+16);for(let k=u16(f+10);k>0;k--){const nl=u16(o+28),nome=new TextDecoder().decode(b.subarray(o+46,o+46+nl));if(nome==='word/document.xml'){const q=u32(o+42),ini=q+30+u16(q+26)+u16(q+28),z=b.subarray(ini,ini+u32(o+20));
      const x=u16(o+10)===0?new TextDecoder().decode(z):await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      const par=[...x.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map(p=>[...p[0].matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:(?:tab|br)\b[^>]*\/>/g)].map(t=>t[1]??' ').join('').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()).filter(Boolean);
      const A=[];let t=[],n=0;const fecha=()=>{if(t.length){const k=A.length+1,c=Math.floor((k-1)/20)*20;A.push({n:String(k),c:`Trechos ${c+1} a ${c+20}`,t});t=[];n=0}};for(const p of par){t.push(p);n+=p.length;if(n>2500)fecha()}fecha();return{uni:'trecho',txt:par.slice(0,80).join(' '),artigos:A}}
    o+=46+nl+u16(o+30)+u16(o+32)}throw Error('não achei o texto dentro do arquivo')}
/* a publicação do CFC com todas as NBC TA (634 páginas, 2012) só serve para a TA 520: as outras mudaram depois */
function coletanea(L){if(!/NBC TA 200 a 810/i.test(L.slice(0,160).map(l=>l.t).join(' ')))return null;const acha=n=>L.findIndex(l=>new RegExp('^RESOLU[ÇC][ÃA]O CFC N\\W{0,4}\\s*'+n+'/(20)?09','i').test(l.t)),a=acha('1\\.?221'),b=acha('1\\.?222');return a<0?[]:b>a?L.slice(a,b):L.slice(a).filter(l=>l.p<L[a].p+8)}
G.IMPORTAR={coletanea,semLicenca,linhas,separa,identifica,paginas,docx};if(typeof module!=='undefined')module.exports=G.IMPORTAR;
})(typeof window!=='undefined'?window:globalThis);
