import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
const base=path.dirname(fileURLToPath(import.meta.url));
const config=JSON.parse(await fs.readFile(path.join(base,'config.json'),'utf8'));
const esc=s=>String(s??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
async function card(name,mode,alt,href){const svg=await fs.readFile(path.join(base,'cards',name+'-'+mode+'.svg'));const img='<img src="data:image/svg+xml;base64,'+svg.toString('base64')+'" alt="'+esc(alt)+'">';return href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+img+'</a>':img;}
async function preview(mode){
  const full=(n,t)=>card(n,mode,t);
  const group=async(items,cls)=>'<div class="'+cls+'">'+(await Promise.all(items)).join('')+'</div>';
  const main=[
    await full('header',config.fullName+' — '+config.role),
    await full('about','About me'),await full('stack','Tech stack'),
    await group([full('stats','GitHub stats'),full('languages','Languages')],'pair'),
    await full('streak','Contribution calendar'),await full('projects','Featured projects'),
    await group(config.projects.slice(0,4).map((p,i)=>card('project-'+(i+1),mode,p.name,p.link)),'pair'),
    await group(config.links.slice(0,4).map((p,i)=>card('link-'+(i+1),mode,p.name,p.url)),'links'),
    await full('footer','git push origin main')
  ];
  return '<section class="theme '+mode+'" aria-label="'+mode+' mode"><div class="label">'+mode.toUpperCase()+' MODE</div><div class="readme">'+main.join('')+'</div></section>';
}
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark light"><title>${esc(config.fullName)} · Profile README preview</title>
<style>
*{box-sizing:border-box}body{margin:0;font:14px system-ui,sans-serif;background:#0d1117;color:#e6edf3}header{max-width:1580px;margin:auto;padding:26px 22px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}h1{font-size:21px;margin:0 0 5px}p{margin:0;color:#8b949e}button{font:inherit;background:#21262d;border:1px solid #30363d;border-radius:7px;color:#e6edf3;padding:8px 14px;cursor:pointer}button[aria-pressed=true]{background:#842029;border-color:#e3555a;color:white}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;padding:12px 22px 30px;max-width:1630px;margin:auto}.theme{padding:20px 18px;border:1px solid #30363d;border-radius:13px;min-width:0}.dark{background:#0d1117;color:#e6edf3}.light{background:#fff;color:#24292f;border-color:#d0d7de}.label{font-size:11px;font-weight:700;letter-spacing:.12em;margin:0 0 12px}.readme{max-width:768px;margin:0 auto;display:grid;gap:8px}.readme img{display:block;width:100%;height:auto;vertical-align:middle}.pair,.links{display:grid;gap:8px;grid-template-columns:repeat(2,minmax(0,1fr))}.links{grid-template-columns:repeat(4,minmax(0,1fr))}a{display:block;min-width:0}.theme[hidden]{display:none}main.single{grid-template-columns:minmax(0,808px);justify-content:center}@media(max-width:1000px){main{grid-template-columns:minmax(0,808px);justify-content:center;padding:10px}.theme{padding:12px}.readme{gap:6px}.pair,.links{gap:6px}header{padding:18px 12px}}
</style></head><body><header><div><h1>${esc(config.fullName)} — GitHub profile preview</h1><p>Both themes at README width. Animations repeat every 12 seconds.</p></div><div aria-label="Preview theme"><button data-mode="both" aria-pressed="true">Both</button> <button data-mode="dark" aria-pressed="false">Dark</button> <button data-mode="light" aria-pressed="false">Light</button></div></header><main>${await preview('dark')}${await preview('light')}</main>
<script>for(const button of document.querySelectorAll('button[data-mode]'))button.addEventListener('click',()=>{const mode=button.dataset.mode;for(const b of document.querySelectorAll('button[data-mode]'))b.setAttribute('aria-pressed',String(b===button));for(const t of document.querySelectorAll('.theme'))t.hidden=mode!=='both'&&!t.classList.contains(mode);document.querySelector('main').classList.toggle('single',mode!=='both');});</script></body></html>`;
await fs.writeFile(path.join(base,'preview.html'),html);
console.log('Wrote profile/preview.html (standalone, no internet required).');
if(!process.argv.includes('--write-only')){
  const port=Number(process.env.PORT||4173);
  http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);}).listen(port,'127.0.0.1',()=>console.log('Preview: http://localhost:'+port));
}
