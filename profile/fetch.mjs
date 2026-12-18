import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const base=path.dirname(fileURLToPath(import.meta.url));
const config=JSON.parse(await fs.readFile(path.join(base,'config.json'),'utf8'));
const token=process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is missing. Existing data will be preserved; render will use clearly labelled sample data if none exists.');
  process.exit(0);
}
const endpoint='https://api.github.com/graphql';
async function graphql(query, variables) {
  const res=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','User-Agent':'profile-cards'},body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(60000)});
  if(!res.ok) throw new Error('GitHub GraphQL HTTP '+res.status);
  const payload=await res.json();
  if(payload.errors?.length) throw new Error(payload.errors.map(x=>x.message).join('; '));
  if(!payload.data) throw new Error('GitHub GraphQL returned no data');
  return payload.data;
}
const until=new Date();
const since=new Date(until); since.setUTCDate(since.getUTCDate()-364); since.setUTCHours(0,0,0,0);
const variables={login:config.username,from:since.toISOString(),to:until.toISOString()};
const data=await graphql(`query Profile($login:String!,$from:DateTime!,$to:DateTime!){
  user(login:$login){
    login followers{totalCount}
    contributionsCollection(from:$from,to:$to){
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar{totalContributions weeks{contributionDays{date contributionCount weekday}}}
    }
    repositories(privacy:PUBLIC,ownerAffiliations:[OWNER]){totalCount}
  }
}`,variables);
const user=data.user;
if(!user) throw new Error('GitHub user not found');
const contribution=user.contributionsCollection;
const days=contribution.contributionCalendar.weeks.flatMap(w=>w.contributionDays)
  .filter(d=>d.date>=since.toISOString().slice(0,10)&&d.date<=until.toISOString().slice(0,10))
  .map(d=>({date:d.date,count:d.contributionCount})).sort((a,b)=>a.date.localeCompare(b.date));
let cursor=null, stars=0;
const languages=new Map();
do {
  const r=await graphql(`query Repos($login:String!,$cursor:String){
    user(login:$login){repositories(first:50,after:$cursor,privacy:PUBLIC,ownerAffiliations:[OWNER],orderBy:{field:NAME,direction:ASC}){
      pageInfo{hasNextPage endCursor}
      nodes{id name isFork stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}){
        pageInfo{hasNextPage endCursor} edges{size node{name color}}
      }}
    }}
  }`,{login:config.username,cursor});
  const page=r.user.repositories;
  for(const repo of page.nodes){
    stars+=repo.stargazerCount;
    if(repo.isFork||repo.name.toLowerCase()===config.username.toLowerCase()) continue;
    let langs=repo.languages;
    while(langs){
      for(const edge of langs.edges){
        const l=languages.get(edge.node.name)||{name:edge.node.name,color:edge.node.color||null,bytes:0};
        l.bytes+=edge.size; languages.set(l.name,l);
      }
      if(!langs.pageInfo.hasNextPage) break;
      const next=await graphql(`query MoreLanguages($id:ID!,$cursor:String){node(id:$id){... on Repository{languages(first:100,after:$cursor,orderBy:{field:SIZE,direction:DESC}){pageInfo{hasNextPage endCursor} edges{size node{name color}}}}}}`,{id:repo.id,cursor:langs.pageInfo.endCursor});
      langs=next.node.languages;
    }
  }
  cursor=page.pageInfo.hasNextPage?page.pageInfo.endCursor:null;
}while(cursor);
const out={
  sample:false,
  username:user.login,
  range:{from:since.toISOString().slice(0,10),to:until.toISOString().slice(0,10)},
  stats:{commits:contribution.totalCommitContributions,prs:contribution.totalPullRequestContributions,issues:contribution.totalIssueContributions,stars,repos:user.repositories.totalCount,followers:user.followers.totalCount},
  days,
  total:days.reduce((n,d)=>n+d.count,0),
  languages:[...languages.values()].sort((a,b)=>b.bytes-a.bytes||a.name.localeCompare(b.name))
};
const dir=path.join(base,'data'); await fs.mkdir(dir,{recursive:true});
await fs.writeFile(path.join(dir,'github.tmp'),JSON.stringify(out,null,2)+'\n');
await fs.rename(path.join(dir,'github.tmp'),path.join(dir,'github.json'));
console.log('Fetched '+out.days.length+' calendar days and '+out.languages.length+' languages for '+out.username);
