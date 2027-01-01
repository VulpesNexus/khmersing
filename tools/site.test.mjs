// What the published page and its documents say of themselves.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createContext,runInContext} from 'node:vm';
import {createReader} from './reader.mjs';
import {commonReadings,reviewedLabels} from './pronunciations.mjs';
import {joinDictionaries} from './dictionaries.mjs';
import './pack.mjs?check';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFileSync(join(root,name),'utf8');
const html=read('index.html'),readme=read('README.md'),data=read('docs/DATA.md');

// A link to the page shows a picture, its name, and what it does.
const meta=name=>html.match(new RegExp('<meta '+(name.startsWith('og:')?'property':'name')+'="'+name+'" content="([^"]+)">'))?.[1];
const address=readme.match(/\*\*\[Open Khmersing\]\(([^)]+)\)\*\*/)[1];
assert.equal(meta('og:title'),html.match(/<title>([^<]+)<\/title>/)[1]);
assert.equal(meta('og:description'),meta('description'));
assert.deepEqual([meta('og:type'),meta('og:url'),meta('twitter:card')],['website',address,'summary_large_image']);
assert.equal(html.match(/<link rel="canonical" href="([^"]+)">/)[1],address);
assert.equal(meta('og:image'),address+'docs/preview.png');
const png=readFileSync(join(root,'docs/preview.png'));
assert.deepEqual([png.toString('latin1',1,4),png.readUInt32BE(16),png.readUInt32BE(20)],['PNG',1200,630]);

// The version in the footer is the newest of the changelog, and the figures are those of the data.
assert.equal(html.match(/id="version">([^<]+)</)[1],read('CHANGELOG.md').match(/^## (\S+) — \d{4}-\d\d-\d\d$/m)[1]);
const spellings=createReader(read('data/reader.txt')).size.toLocaleString('en');
assert.equal(html.match(/id="spellings">([^<]+)</)[1],spellings);
assert.ok(data.includes('for '+spellings+' Latin spellings'));
// The dictionaries: each file names its license, and the figures of the page are theirs.
const parts=createContext({});
for(const name of ['order','wiktionary','google','chuon-nath','spellings','english']){
  const text=read('data/lookup/'+name+'.js');
  assert.match(text.slice(0,700),/^\/\/ .*(CC BY-SA 4\.0|CC BY 4\.0|LGPL 2\.1|MIT)\b/,name);
  runInContext(text,parts);
}
const lookup=joinDictionaries(parts.KhmersingParts),figure=n=>n.toLocaleString('en');
assert.equal(html.match(/id="lookup">([^<]+)</)[1],figure(lookup.words.length));
for(const [name,count] of [['English Wiktionary',parts.KhmersingParts.wiktionary.words],['Google Khmer lexicon',parts.KhmersingParts.google.words],
  ['Chuon Nath v2 (Buddhist Institute, 2009)',parts.KhmersingParts['chuon-nath'].words],['Khmer Text Transliteration',Object.values(lookup.listed).filter(id=>id>=0).length]])
  assert.ok(html.includes('>'+name+'</a><span class="source-note"><span data-slot="n">'+figure(count)+'</span> ')&&data.includes('| '+figure(count)+' |'),name+' '+count);
const words=Object.values(lookup.english).filter(e=>!e.name),names=Object.values(lookup.english).filter(e=>e.name);
for(const [count,after] of [[names.length,'names, which are words of neither language'],[words.length,'common English words'],[words.filter(e=>e.free).length,'are spelled like no Khmer word'],[words.filter(e=>e.khmer||e.of).length,'words have a Khmer translation']])
  assert.ok(data.includes(figure(count)+' '+after),after+' '+count);
// The English words are an extra: without them, the dictionaries work as before.
assert.equal(joinDictionaries({...parts.KhmersingParts,english:undefined}).words.length,lookup.words.length);
// Without them, the page still reads with its own list.
assert.equal(joinDictionaries(undefined),null);
const mixed={...parts.KhmersingParts,order:{...parts.KhmersingParts.order,files:'9g'}};
assert.equal(joinDictionaries(mixed),null);
const labels=commonReadings.size+reviewedLabels.size;
assert.ok(data.includes('holds '+figure(labels)+' pronunciations'));
assert.equal([...data.slice(0,data.indexOf('## The dictionaries')).matchAll(/ \| (\d+) \| /g)].reduce((sum,m)=>sum+Number(m[1]),0),labels);

// The page loads nothing from elsewhere, and its scripts send nothing.
const refs=[...html.matchAll(/<(script|link|img|iframe|source)\b[^>]*\b(?:src|href)="([^"]+)"/g)]
  .filter(m=>!m[0].startsWith('<link rel="canonical"')).map(m=>m[2]);
assert.ok(refs.length>7);
for(const [,name] of read('js/app.js').match(/\['order'[^\]]+\]/)[0].matchAll(/'([^']+)'/g))assert.ok(existsSync(join(root,'data/lookup',name+'.js')),name);
for(const ref of refs)assert.ok(!/^[a-z]+:|^\/\//i.test(ref)&&existsSync(join(root,ref)),ref);
for(const [,url] of read('css/style.css').matchAll(/url\("?([^")]+)"?\)/g))assert.ok(existsSync(join(root,'css',url)),url);
for(const name of ['js/app.js','js/reader.js','js/wordmark.js'])
  assert.doesNotMatch(read(name),/\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts/,name);

// A document links only to files that are published with it.
let tracked=null;
try {tracked=new Set(execFileSync('git',['ls-files','-co','--exclude-standard'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).split('\n'))} catch {}
for(const name of ['README.md','DESIGN.md','CHANGELOG.md','docs/DATA.md'])
  for(const [,link] of read(name).matchAll(/\]\(([^)#]+)[^)]*\)/g)){
    if(/^[a-z]+:/i.test(link))continue;
    const path=join(dirname(name),link).replace(/\\/g,'/');
    assert.ok(existsSync(join(root,path)),name+' links to '+path);
    if(tracked?.size>1)assert.ok(tracked.has(path)||[...tracked].some(file=>path.endsWith('/')&&file.startsWith(path)),name+' links to '+path+', which is not published');
  }
// The masked address is given once, and never in clear.
const mail=html.match(/class="project-address">([^<]+)</)[1];
assert.match(mail,/^[a-z.]+☆gmail\.com$/);
assert.ok(!html.includes(mail.replace('☆','@')));
export default 'Site checks passed.';
