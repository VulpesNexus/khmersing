// Asks the English Wiktionary for the Khmer translations of common English words, for build-english.mjs.
// Usage: node tools/fetch-english.mjs words.txt translations.json (one English word a line). It waits between requests, as
// Wiktionary asks, and takes a few minutes. What is already in the second file is not asked for again.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';

const [list,out]=process.argv.slice(2);
const wanted=new Set(readFileSync(list,'utf8').split(/\s+/).filter(Boolean));
const found=existsSync(out)?JSON.parse(readFileSync(out,'utf8')):{};
const pause=seconds=>new Promise(resolve=>setTimeout(resolve,seconds*1000));
async function ask(query){
  for(let turn=1;turn<9;turn++){
    try {
      const answer=await fetch('https://en.wiktionary.org/w/api.php?'+new URLSearchParams({format:'json',formatversion:2,maxlag:5,...query}),
        {headers:{'user-agent':'dictionary-build/1.0 (data build script)'}});
      const data=answer.ok&&await answer.json();
      if(data&&!data.error)return data;
      await pause(Number(answer.headers.get('retry-after'))||20*turn);
    } catch {await pause(20*turn)}
  }
  throw Error('Wiktionary does not answer');
}
// The parts of speech and senses under which a page gives Khmer.
function khmer(text){
  const rows=[];
  let part='',sense='',language='';
  for(const line of text.split('\n')){
    const head=line.match(/^(={2,6})\s*(.*?)\s*\1\s*$/);
    if(head){
      if(head[1].length===2)language=head[2];
      else if(/^(Noun|Verb|Adjective|Adverb|Pronoun|Preposition|Conjunction|Interjection|Determiner|Numeral|Number|Particle|Phrase|Proper noun|Article|Contraction)$/.test(head[2]))part=head[2];
      else if(/^Etymology/.test(head[2]))part='';
      continue;
    }
    const top=line.match(/\{\{(?:trans-top|trans-top-also|checktrans-top)(?:\|([^{}]*))?/);
    if(top)sense=line.includes('checktrans')?'?':(top[1]||'').split('|').filter(x=>!/^\w+=/.test(x))[0]||'';
    if(language&&language!=='English'||!/^\*:?\s*Khmer\s*:/.test(line))continue;
    const words=[...line.matchAll(/\{\{tt?\+?\|km\|([^|}]+)/g)].map(m=>m[1].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').trim());
    if(words.length)rows.push([part,sense,...words]);
  }
  return rows;
}
const titles=new Set();
let next={};
do {
  const data=await ask({action:'query',list:'categorymembers',cmtitle:'Category:Terms with Khmer translations',cmlimit:500,cmnamespace:0,...next});
  for(const {title} of data.query.categorymembers)titles.add(title);
  next=data.continue;
  await pause(3);
} while(next);
const rest=[...titles].filter(title=>wanted.has(title.replace(/\/translations$/,''))&&!Object.hasOwn(found,title));
console.log(titles.size,'pages with Khmer,',rest.length,'to ask for');
for(let i=0;i<rest.length;i+=40){
  let more={};
  do {
    const data=await ask({action:'query',prop:'revisions',rvprop:'content',rvslots:'main',titles:rest.slice(i,i+40).join('|'),...more});
    for(const page of data.query.pages)if(page.revisions)found[page.title]=khmer(page.revisions[0].slots.main.content);
    more=data.continue;
    await pause(6);
  } while(more);
  writeFileSync(out,JSON.stringify(found));
}
console.log('done,',Object.keys(found).length,'pages');
