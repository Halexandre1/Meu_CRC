// Confere os arquivos do site antes de publicar. Uso: node testes/site.js [--grava]
const fs=require('fs'),path=require('path'),cr=require('crypto'),R=path.join(__dirname,'..'),le=p=>fs.readFileSync(path.join(R,p),'utf8'),erros=[];
const ok=(c,m)=>c||erros.push(m);
// a versão no endereço é a impressão digital do arquivo: mudou o arquivo, o navegador baixa de novo
let h=le('index.html');const novo=h.replace(/src="(\w+\.js)\?v=(\w+)"/g,(_,f)=>`src="${f}?v=${cr.createHash('sha256').update(le(f)).digest('hex').slice(0,8)}"`);
if(novo!==h){if(process.argv.includes('--grava')){fs.writeFileSync(path.join(R,'index.html'),novo);console.log('versões atualizadas')}else erros.push('versão dos .js desatualizada: rode node testes/site.js --grava')}
ok(/Content-Security-Policy/.test(h),'sem CSP');ok(!/<script>/.test(h),'script dentro do index.html não roda com a CSP');
const J={};for(const d of ['dados','dados/leis'])for(const f of fs.readdirSync(path.join(R,d)).filter(f=>f.endsWith('.json')))try{J[d+'/'+f]=JSON.parse(le(d+'/'+f))}catch(e){erros.push(`${d}/${f}: ${e.message}`)}
const links=(o,onde)=>{if(Array.isArray(o))o.forEach(x=>links(x,onde));else if(o&&typeof o==='object')for(const[k,v]of Object.entries(o)){if(['url','pdf','gab'].includes(k)&&v)ok(/^https:\/\/[^\s"'<>]+$/.test(v),`${onde}: link estranho ${v}`);else links(v,onde)}};
for(const[k,v]of Object.entries(J))links(v,k);
for(const p of J['dados/provas.json']||[]){ok(/^[A-D*]{50}$/.test(p.resp),`prova ${p.ed}: gabarito com formato errado`);ok(p.mat.length===50,`prova ${p.ed}: matérias`);ok(p.pdf&&p.gab,`prova ${p.ed}: falta link`)}
ok(new Set((J['dados/provas.json']||[]).map(p=>p.pdf)).size===(J['dados/provas.json']||[]).length,'duas provas com o mesmo caderno');
for(const k of Object.keys(J['dados/status.json']?.leis||{})){const l=J[`dados/leis/${k}.json`];ok(l&&l.artigos.length&&l.artigos.every(a=>a.n&&Array.isArray(a.t)&&a.t.length),`lei ${k}: arquivo ausente ou com artigo vazio`)}
if(erros.length){console.error(erros.join('\n'));process.exit(1)}console.log(Object.keys(J).length+' arquivos de dados e versões conferidos');
