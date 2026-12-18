import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'profile');
const config=JSON.parse(await fs.readFile(path.join(dir,'config.json'),'utf8'));
const palette={
  light:{bg:'#FBF3EC',border:'#EAD3CC',text:'#1E0B0C',muted:'#7A5E5A',levels:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'],accent:'#B90E18',portrait:['#47090D','#760E13','#A31118','#C83C40','#E56E69','#F2988F','#F8C6B9']},
  dark:{bg:'#140A0B',border:'#2E1A1C',text:'#FBF3EC',muted:'#A98F8B',levels:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'],accent:'#FF5A5E',portrait:['#56161B','#85212A','#AB2831','#D33D44','#F0595D','#FF887D','#FFC1AC']}
};
const esc=s=>String(s??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[v]));
const chr=(v)=>String(v).normalize('NFKC');
const fmt=n=>Number(n).toLocaleString('en-US');
const square=(x,y,s,fill,extra='')=>`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${Math.min(s*.19,5)}" fill="${fill}" ${extra}/>`;
const rect=(x,y,w,h,fill,stroke='none',r=12,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2" ${extra}/>`;
const ani=(type='pop',delay=0)=>`class="${type}" style="--d:${delay.toFixed(3)}s"`;
const group=(s,type='pop',delay=0)=>`<g ${ani(type,delay)}>${s}</g>`;
let chars=new Set();
function text(x,y,msg,size=24,fill='currentColor',weight=400,extra=''){
  msg=chr(msg); for(const c of msg)chars.add(c);
  return `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" ${extra}>${esc(msg)}</text>`;
}
const line=(x1,y1,x2,y2,stroke,w=2,extra='')=>`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
const wrap=(s,max)=>{let a=[],l='';for(const w of String(s).split(/\s+/)){if(l&&l.length+w.length+1>max){a.push(l);l=w}else l+=(l?' ':'')+w;}if(l)a.push(l);return a;};
const heading=(t,p,sub='')=>text(38,55,t,30,p.text,700)+(sub?text(38,85,sub,19,p.muted):'');
const sampleLabel=(p,w)=>data.sample?text(w-34,54,'Sample data',18,p.muted,400,'text-anchor="end"'):'';
const fonts={};
for(const w of [400,700])fonts[w]=await fs.readFile(path.join(root,'node_modules','@fontsource','jetbrains-mono','files',`jetbrains-mono-latin-${w}-normal.woff2`));
const duration=12;
const styles=`
svg {color:var(--fg)}
text {font-family:JetBrains,monospace}
.pop,.drop,.flip,.reveal,.draw,.highlight,.noise {transform-box:fill-box;transform-origin:center;animation-delay:var(--d,0s);animation-duration:${duration}s;animation-iteration-count:infinite;animation-fill-mode:both}
.pop {animation-name:pop}.drop {animation-name:drop}.flip {animation-name:flip}.reveal {animation-name:reveal}.draw {animation-name:draw;transform-origin:top}.highlight {animation-name:highlight}.noise {animation-name:noise}
.sweep {opacity:0;animation:sweep 12s infinite linear}
@keyframes pop {0%,2%{opacity:0;transform:scale(.48)} 11%,83%{opacity:1;transform:scale(1)} 93%,100%{opacity:0;transform:scale(.48)}}
@keyframes drop {0%,2%{opacity:0;transform:translateY(-28px)} 11%,83%{opacity:1;transform:translateY(0)} 93%,100%{opacity:0;transform:translateY(-10px)}}
@keyframes flip {0%,2%{opacity:0;transform:scaleX(.05)} 11%,83%{opacity:1;transform:scaleX(1)} 93%,100%{opacity:0;transform:scaleX(.05)}}
@keyframes reveal {0%,3%{opacity:0} 12%,83%{opacity:1} 93%,100%{opacity:0}}
@keyframes draw {0%,2%{opacity:0;transform:scaleY(.01)} 18%,84%{opacity:1;transform:scaleY(1)} 93%,100%{opacity:0;transform:scaleY(.01)}}
@keyframes highlight {0%,9%{opacity:0} 18%,84%{opacity:1} 93%,100%{opacity:0}}
@keyframes noise {0%,6%{fill:var(--noise)} 14%,85%{fill:var(--empty)} 96%,100%{fill:var(--noise)}}
@keyframes sweep {0%,22%{opacity:0;transform:translateX(-400px)} 27%{opacity:.48} 40%{opacity:.48;transform:translateX(760px)} 43%,100%{opacity:0;transform:translateX(760px)}}
@media (prefers-reduced-motion:reduce){.pop,.drop,.flip,.reveal,.draw,.highlight,.noise,.sweep{animation:none!important}.sweep{display:none!important}}
`;
async function save(name,w,h,p,mode,body,title,description=''){
  const used=[...chars].join('');
  const faces=[];
  for(const weight of [400,700]){
    const font=await subsetFont(fonts[weight],used,{targetFormat:'woff2'});
    faces.push(`@font-face{font-family:JetBrains;src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2');font-weight:${weight};font-style:normal;}`);
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc" style="--fg:${p.text};--empty:${p.levels[0]}">
<title id="title">${esc(title)}</title><desc id="desc">${esc(description||title)}</desc>
<style>${faces.join('')}${styles}</style>
${rect(1,1,w-2,h-2,p.bg,p.border,18)}
${body}</svg>\n`;
  await fs.writeFile(path.join(dir,'cards',name+'-'+mode+'.svg'),svg);
  chars=new Set();
}
const pixelFont={
 A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','11011','10001'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],' ':Array(7).fill('00000')
};
function seeded(seed){let n=seed>>>0;return()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);}
const rand=seeded(241);
function sample(){
  const r=seeded(243);const start=new Date('2025-12-19T00:00:00Z');
  const days=Array.from({length:365},(_,i)=>{const d=new Date(start);d.setUTCDate(d.getUTCDate()+i);const v=r();return {date:d.toISOString().slice(0,10),count:v<.47?0:1+Math.floor(r()*9)}});
  return {sample:true,stats:{commits:432,prs:37,issues:15,stars:94,repos:24,followers:38},days,total:days.reduce((n,d)=>n+d.count,0),range:{from:days[0].date,to:days.at(-1).date},languages:[{name:'Python',bytes:49,color:'#3776AB'},{name:'TypeScript',bytes:22,color:'#3178C6'},{name:'JavaScript',bytes:12,color:'#F1E05A'},{name:'HTML',bytes:8,color:'#E34C26'},{name:'CSS',bytes:5,color:'#563D7C'},{name:'Other',bytes:4,color:'#808080'}]};
}
let data;
try{data=JSON.parse(await fs.readFile(path.join(dir,'data','github.json'),'utf8'));if(data.username?.toLowerCase()!==config.username.toLowerCase()||!Array.isArray(data.days)||!data.stats||!Array.isArray(data.languages))throw new Error('Wrong user or invalid data');}
catch(e){if(e.code!=='ENOENT')console.warn('Using sample data: '+e.message);data=sample();}
let portrait;
try{
  let image=sharp(path.join(dir,config.avatar.file)).rotate();
  if(config.avatar.crop)image=image.extract(config.avatar.crop);
  const {data:raw,info}=await image.resize(40,40,{fit:'cover'}).removeAlpha().raw().toBuffer({resolveWithObject:true});
  portrait=Array.from({length:1600},(_,i)=>{const [r,g,b]=raw.subarray(i*info.channels,i*info.channels+3);return {r,g,b,l:.2126*r+.7152*g+.0722*b};});
}catch(e){throw new Error('Could not read profile portrait. Check avatar.file and crop in config.json: '+e.message);}
const photoMask=new Set();
if(config.avatar.removeBlueSky){
  const queue=[];const add=i=>{if(i<0||i>=1600||photoMask.has(i))return;const p=portrait[i];if(p.b>p.r+12&&p.g>p.r+5&&p.l>75){photoMask.add(i);queue.push(i)}};
  for(let i=0;i<40;i++){add(i);add(1560+i);add(i*40);add(i*40+39);}
  for(let j=0;j<queue.length;j++){const i=queue[j];if(i%40>0)add(i-1);if(i%40<39)add(i+1);add(i-40);add(i+40);}
}
function icon(name,p,x,y,s,fill=p.accent){
  const v=icons[name];
  if(v?.path)return `<g transform="translate(${x} ${y}) scale(${s/24})"><path d="${v.path}" fill="${fill}"/></g>`;
  let a='';
  if(name==='linkedin')a='<rect x="2" y="2" width="20" height="20" rx="3"/><path d="M7 10v8M7 6v.1M11 18v-8m0 3q0-3 3-3t3 4v4"/>';
  else if(name==='repo')a='<path d="M5 3h15v17H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm0 14h15M7 6h7"/>';
  else if(name==='web')a='<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-6 5-6 13 0 18M12 3c6 5 6 13 0 18"/>';
  else if(name==='java')a='<path d="M5 10h12v4a6 6 0 0 1-12 0Zm12 1h2a3 3 0 0 1 0 6h-3M3 21h18M10 8c-4-3 5-4 2-7M14 8c3-2 4-4 2-5"/>';
  else a='<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8M12 8v8"/>';
  return `<g transform="translate(${x} ${y}) scale(${s/24})" fill="none" stroke="${fill}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${a}</g>`;
}
function header(p){
  let b='';const pitch=8.75,side=7.35,px=36,py=35;
  for(let i=0;i<1600;i++){
    const x=px+i%40*pitch,y=py+Math.floor(i/40)*pitch;
    b+=square(x,y,side,p.levels[0]);
    if(!photoMask.has(i)){
      const lum=Math.max(0,Math.min(1,(portrait[i].l-12)/211));
      const shade=Math.round(lum*6);
      b+=square(x,y,side,p.portrait[shade],ani('pop',((i%40+Math.floor(i/40))/78)*1.15));
    }
  }
  b+=line(414,36,414,384,p.border,2);
  const name=config.name.toUpperCase().slice(0,8),cols=name.length*6-1;
  const np=Math.min(29,Math.floor(765/cols)),ns=np-4,nx=463,ny=105;
  let clip='',nameCells='';
  const rnd=seeded(241);
  for(let row=0;row<7;row++)for(let col=0;col<cols;col++){
    const x=nx+col*np,y=ny+row*np;
    const n=rnd(),level=n<.54?0:n<.77?1:n<.92?2:3;
    b+=square(x,y,ns,p.levels[0],`class="noise" style="--noise:${p.levels[level]};--d:${(col/cols*.18).toFixed(3)}s"`);
    if(col%6<5 && (pixelFont[name[Math.floor(col/6)]]||pixelFont[' '])[row][col%6]==='1'){
      nameCells+=square(x,y,ns,p.levels[3+(row+col)%2],ani('pop',.25+col/cols*.95));clip+=square(x,y,ns,'white');
    }
  }
  b+=nameCells;
  b+=`<defs><clipPath id="name-clip">${clip}</clipPath><linearGradient id="shine"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g clip-path="url(#name-clip)"><rect x="${nx-220}" y="${ny}" width="190" height="${7*np}" fill="url(#shine)" class="sweep"/></g>`;
  b+=text(nx,66,'@'+config.username,24,p.muted,700);
  b+=group(text(nx,ny+7*np+44,config.role,30,p.text,700), 'reveal',.8);
  b+=group(text(nx,ny+7*np+82,config.location+'  /  '+config.subtitle,19,p.muted), 'reveal',1);
  return b;
}
function about(p){
  let b=heading('git log --graph',p,'About me');
  const total=config.about.length,top=112;
  b+=line(58,top+20,58,top+20+(total-1)*66,p.levels[2],4,ani('draw',.05));
  for(const [i,a] of config.about.entries()){
    const y=top+i*66,hash=createHash('sha1').update(a.message).digest('hex').slice(0,7);
    let item=square(46,y+8,24,i===0?p.levels[4]:p.levels[3]);
    item+=text(92,y+28,hash,22,p.accent,700);
    if(i===0)item+=text(204,y+28,'(HEAD -> main)',19,p.accent,700);
    item+=text(i===0?400:204,y+28,a.message,i===0?23:24,p.text,700);
    item+=text(1202,y+28,a.when,19,p.muted,400,'text-anchor="end"');
    if(i<total-1)item+=line(92,y+49,1202,y+49,p.border,1);
    b+=group(item,'reveal',i*.20);
  }
  return b;
}
function stack(p){
  let b=heading('Tech stack',p);
  const tiles=config.stack.slice(0,16);for(const [i,t] of tiles.entries()){
    const x=35+i%8*152,y=82+Math.floor(i/8)*128;
    let tile=rect(x,y,144,116,p.levels[0],p.border,10);
    tile+=icon(t.icon,p,x+46,y+16,52,p.accent);
    tile+=text(x+72,y+95,t.name,t.name.length>11?17:20,p.text,700,'text-anchor="middle"');
    b+=group(tile,'flip',i*.075);
  }
  return b;
}
function stats(p){
  const metrics=[['Commits',data.stats.commits],['PRs',data.stats.prs],['Issues',data.stats.issues],['Stars',data.stats.stars],['Repos',data.stats.repos]];
  let b=heading('GitHub stats',p,'365-day activity / public totals')+sampleLabel(p,630);
  const max=Math.max(1,...metrics.map(x=>Math.log1p(x[1]))),bottom=348;
  for(const [i,[label,n]]of metrics.entries()){
    const x=45+i*110,blocks=n===0?0:Math.max(1,Math.round(10*Math.log1p(n)/max));
    for(let j=0;j<10;j++)for(let k=0;k<3;k++)b+=square(x+k*24,bottom-20-j*23,20,p.levels[0]);
    for(let j=0;j<blocks;j++)for(let k=0;k<3;k++)b+=square(x+k*24,bottom-20-j*23,20,p.levels[2+Math.min(2,Math.floor(j/3))],ani('drop',i*.11+j*.06+k*.025));
    b+=group(text(x+34,bottom-blocks*23-12,fmt(n),22,p.text,700,'text-anchor="middle"'),'reveal',.75);
    b+=text(x+34,385,label,20,p.muted,700,'text-anchor="middle"');
  }
  b+=line(35,355,595,355,p.border);
  b+=text(35,420,'Followers: '+fmt(data.stats.followers),19,p.muted);
  return b;
}
function allocate(langs){
  let all=langs.filter(v=>v.bytes>0).slice().sort((a,b)=>b.bytes-a.bytes);
  if(all.length>6){const rest=all.slice(5);all=all.slice(0,5).concat({name:'Other',bytes:rest.reduce((s,v)=>s+v.bytes,0),color:'#89818A'});}
  const sum=all.reduce((s,v)=>s+v.bytes,0);
  if(!sum)return[];
  const raw=all.map(v=>({...v,exact:100*v.bytes/sum,n:Math.floor(100*v.bytes/sum)}));
  const left=100-raw.reduce((s,v)=>s+v.n,0);
  const order=[...raw].sort((a,b)=>(b.exact-b.n)-(a.exact-a.n));
  for(let i=0;i<left;i++)order[i].n++;
  return raw;
}
function languages(p){
  let b=heading('Languages',p,'Public non-fork repo code')+sampleLabel(p,630);
  const langs=allocate(data.languages);
  const sizes=langs.flatMap(l=>Array(l.n).fill(l.color||p.accent));
  for(let i=0;i<100;i++){
    const x=36+i%10*24.5,y=116+Math.floor(i/10)*24.5;
    b+=square(x,y,21,p.levels[0]);if(sizes[i])b+=square(x,y,21,sizes[i],ani('pop',i*.012));
  }
  for(const [i,l] of langs.entries()){
    const y=128+i*40;
    b+=group(square(310,y-17,18,l.color||p.accent)+text(340,y,l.name.length>15?l.name.slice(0,14)+'…':l.name,19,p.text,700)+text(592,y,l.n+'%',20,p.text,700,'text-anchor="end"'),'reveal',i*.13);
  }
  if(!langs.length)b+=text(310,144,'No language data',20,p.muted);
  b+=text(36,389,'Each square = 1%',20,p.muted);
  b+=text(36,420,'Language share by bytes',19,p.muted);
  return b;
}
const dayNum=s=>Math.round(Date.parse(s+'T00:00:00Z')/86400000);
function streaks(days){
  let best=[],run=[],prev=null;for(const d of days){if(d.count>0){if(prev===null||dayNum(d.date)!==prev+1)run=[];run.push(d);if(run.length>best.length)best=[...run];}else run=[];prev=dayNum(d.date);}
  let end=days.length-1;if(end>=0&&days[end].count===0)end--;let current=[];for(let i=end;i>=0&&days[i].count>0;i--){if(current.length&&dayNum(current[0].date)-dayNum(days[i].date)!==1)break;current.unshift(days[i]);}
  return {best,current};
}
function streak(p){
  let b=heading('Contribution calendar',p,'Rolling 365 days')+sampleLabel(p,1280);
  const days=data.days,first=days[0],offset=first?new Date(first.date+'T00:00:00Z').getUTCDay():0;
  const {best,current}=streaks(days),bestSet=new Set(best.map(d=>d.date));
  const max=Math.max(1,...days.map(d=>d.count)),pitch=16,s=13;
  let lastMonth=-1;
  for(const [i,d] of days.entries()){
    const pos=offset+dayNum(d.date)-dayNum(first.date),col=Math.floor(pos/7),row=pos%7,x=53+col*pitch,y=139+row*pitch;
    const month=new Date(d.date+'T00:00:00Z').getUTCMonth();
    if(month!==lastMonth&&(i===0||row===0)){b+=text(x,125,new Date(d.date+'T00:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'}),16,p.muted);lastMonth=month;}
    const level=d.count===0?0:Math.min(4,Math.max(1,Math.ceil(4*Math.sqrt(d.count/max))));
    b+=square(x,y,s,p.levels[0]);if(level)b+=square(x,y,s,p.levels[level],ani('pop',col*.018));
    if(bestSet.has(d.date))b+=square(x,y,s,p.levels[4],`stroke="${p.text}" stroke-width="1.5" ${ani('highlight',.55+best.findIndex(v=>v.date===d.date)*Math.min(.06,1.6/Math.max(best.length,1)))}`);
  }
  b+=line(921,111,921,290,p.border);
  const stats=[['Contributions',fmt(data.total)],['Current streak',current.length+' days'],['Longest streak',best.length+' days']];
  for(let i=0;i<stats.length;i++){const y=119+i*59;b+=text(948,y,stats[i][0],18,p.muted)+group(text(948,y+30,stats[i][1],26,p.text,700),'reveal',i*.18);}
  const range=a=>a.length?a[0].date+' to '+a.at(-1).date:'No streak';
  b+=text(53,275,data.range.from+'  —  '+data.range.to,18,p.muted);
  b+=text(53,310,'Longest: '+range(best),18,p.accent,700);
  b+=text(53,341,'Current: '+range(current),18,p.muted);
  b+=text(740,306,'Less',17,p.muted);
  for(let i=0;i<5;i++)b+=square(796+i*21,291,17,p.levels[i]);
  b+=text(910,306,'More',17,p.muted);
  return b;
}
const languageColors={Python:'#3572A5',JavaScript:'#F1E05A',TypeScript:'#3178C6',Java:'#B07219'};
function project(p,v,i){
  const max=40;let b='';
  b+=group(icon('repo',p,32,30,43)+text(91,64,v.name,30,p.text,700),'reveal',.1);
  const lines=wrap(v.description,max).slice(0,3);
  for(let j=0;j<lines.length;j++)b+=group(text(34,110+j*28,lines[j],22,p.muted),'reveal',.3+j*.07);
  b+=group(square(35,185,16,languageColors[v.language]||p.accent)+text(61,201,v.language,20,p.text,700),'reveal',.55);
  let x=34;
  for(const [j,t] of v.tags.slice(0,3).entries()){
    const w=t.length*11+29;
    b+=group(rect(x,218,w,35,p.levels[0],p.border,7)+text(x+w/2,242,t,17,p.muted,700,'text-anchor="middle"'),'pop',.65+j*.10);
    x+=w+10;
  }
  // Simple contribution-square motif in the upper-right corner.
  for(let j=0;j<12;j++)b+=square(540+j%4*17,26+Math.floor(j/4)*17,13,p.levels[(i+j)%5],ani('pop',j*.035));
  return b;
}
function links(p,v){return group(icon(v.icon,p,25,28,38)+text(79,54,v.name,v.name.length>11?20:22,p.text,700),'flip',.08);}
function footer(p){
  let b=text(34,43,'git push origin main',26,p.text,700);
  for(let i=0;i<40;i++){
    b+=square(34+i*30.4,64,25,p.levels[0]);
    b+=square(34+i*30.4,64,25,p.levels[2+(i%3)],ani('pop',i*.033));
  }
  b+=group(text(34,126,'Everything up-to-date',23,p.accent,700),'reveal',1.4);
  return b;
}
await fs.mkdir(path.join(dir,'cards'),{recursive:true});
for(const [mode,p]of Object.entries(palette)){
  await save('header',1280,420,p,mode,header(p),config.fullName+' — '+config.role,config.location+'; '+config.subtitle);
  await save('about',1280,120+config.about.length*66,p,mode,about(p),'About '+config.fullName,config.about.map(a=>a.message).join('; '));
  await save('stack',1280,92+Math.ceil(config.stack.slice(0,16).length/8)*128,p,mode,stack(p),'Tech stack',config.stack.map(t=>t.name).join(', '));
  await save('stats',630,448,p,mode,stats(p),'GitHub stats'+(data.sample?' (sample data)':''),Object.entries(data.stats).map(([k,v])=>k+': '+v).join(', '));
  await save('languages',630,448,p,mode,languages(p),'Repository language share'+(data.sample?' (sample data)':''),allocate(data.languages).map(l=>l.name+': '+l.n+'%').join(', '));
  await save('streak',1280,370,p,mode,streak(p),'Contribution calendar'+(data.sample?' (sample data)':''),'Contributions: '+data.total+'; longest streak: '+streaks(data.days).best.length+' days');
  await save('projects',1280,91,p,mode,group(heading('Featured projects',p),'reveal',.12),'Featured projects');
  for(const [i,v] of config.projects.slice(0,4).entries())await save('project-'+(i+1),630,278,p,mode,project(p,v,i),v.name,v.description);
  for(const [i,v] of config.links.slice(0,4).entries())await save('link-'+(i+1),300,95,p,mode,links(p,v),v.name);
  await save('footer',1280,149,p,mode,footer(p),'git push origin main — Everything up-to-date');
}
const pic=(name,alt,width='100%',url)=>`${url?'<a href="'+esc(url)+'">':''}<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg">\n  <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg">\n  <img src="./profile/cards/${name}-dark.svg" width="${width}" alt="${esc(alt)}">\n</picture>${url?'</a>':''}`;
const content=[
  '<!-- Generated by profile/render.mjs; edit profile/config.json instead. -->',
  '<div align="center">',pic('header',config.fullName+' | '+config.role+' | '+config.location),
  pic('about','About me: '+config.about.map(a=>a.message).join('; ')),
  pic('stack','Tech stack: '+config.stack.map(t=>t.name).join(', ')),
  pic('stats','GitHub stats: commits, PRs, issues, stars and repos'+(data.sample?' (sample data)':''),'49%')+'\n'+pic('languages','Language usage by bytes'+(data.sample?' (sample data)':''),'49%'),
  pic('streak','Contribution calendar and streaks'+(data.sample?' (sample data)':'')),
  pic('projects','Featured projects'),
  ...Array.from({length:Math.ceil(config.projects.slice(0,4).length/2)},(_,r)=>config.projects.slice(r*2,r*2+2).map((v,j)=>pic('project-'+(r*2+j+1),v.name+': '+v.description,'49%',v.link)).join('\n')),
  config.links.slice(0,4).map((v,i)=>pic('link-'+(i+1),v.name,'23%',v.url)).join('\n'),
  pic('footer','git push origin main — Everything up-to-date'),
  '</div>',''
].join('\n\n');
await fs.writeFile(path.join(root,'README.md'),content);
console.log('Rendered light and dark cards ('+(data.sample?'sample':'live')+' data)');
