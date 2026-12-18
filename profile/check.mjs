import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOMParser } from '@xmldom/xmldom';
const base=path.dirname(fileURLToPath(import.meta.url));
const config=JSON.parse(await fs.readFile(path.join(base,'config.json'),'utf8'));
const names=['header','about','stack','stats','languages','streak','projects','footer',
  ...config.projects.slice(0,4).map((_,i)=>'project-'+(i+1)),
  ...config.links.slice(0,4).map((_,i)=>'link-'+(i+1))];
const readme=await fs.readFile(path.join(base,'..','README.md'),'utf8');
for(const name of names)for(const mode of ['light','dark']){
  const filename=name+'-'+mode+'.svg';
  const raw=await fs.readFile(path.join(base,'cards',filename),'utf8');
  const errors=[];
  const doc=new DOMParser({onError:(level,msg)=>errors.push(level+': '+msg)}).parseFromString(raw,'image/svg+xml');
  if(errors.length||doc.documentElement.localName!=='svg'||doc.getElementsByTagName('parsererror').length)throw new Error(filename+' invalid XML '+errors.join('; '));
  if(!doc.documentElement.getAttribute('viewBox')||!raw.includes('data:font/woff2;base64,')||!raw.includes('prefers-reduced-motion'))throw new Error(filename+' missing SVG requirements');
  if(/<script\b|<foreignObject\b|\son[a-z]+\s*=|(?:href|src)\s*=\s*["']https?:/i.test(raw))throw new Error(filename+' contains prohibited active or external content');
  if(!readme.includes('profile/cards/'+filename))throw new Error(filename+' is missing from README');
}
console.log('Passed: '+(names.length*2)+' SVGs; XML, embedded fonts, local-only assets, reduced motion, README references.');
