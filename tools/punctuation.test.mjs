import assert from 'node:assert/strict';
import {createReader,render,retainChoices,selected} from './reader.mjs';

// Synthetic dictionary with deliberate traps for false promotions.
const dict='phum|ភូមិ\ndaem|ដើម\nsrok|ស្រុក\nte|ទេ\nhz|ហើយ\ndae der dea|ដែរ\npg|ផង\nnh nhom knhom knyom khnhom|ខ្ញុំ';
const index={words:['ឈឺ','ឈើ','ដើមឈើ','ប្រាសាទ'],common:4,
  keys:{chheu:[0,1],prasat:[3],movie:[3],plan:[3],green:[3],tae:[3],even:[3]}};
const model=createReader(dict,index);
const off={punctuationAware:false};
const unchanged=s=>assert.deepEqual(model.read(s),model.read(s,off),s);
for(const s of ['phum daem,chheu','phum,daem chheu']){
  const parts=model.read(s),prior=model.read(s,off);
  assert.equal(selected(prior.at(-1)).kind,'unknown');
  assert.equal(selected(parts.at(-1)).text,'ឈើ');
  assert.equal(selected(parts.at(-1)).paired,true);
  assert.equal(selected(model.read(s,{rerank:false}).at(-1)).text,'ឈឺ');
  assert.equal(parts.map(p=>p.raw).join(''),s);
  assert.deepEqual(parts.map(p=>[p.kind,p.start,p.end]),prior.map(p=>[p.kind,p.start,p.end]));
  assert.equal(render(parts),s.replace('phum','ភូមិ').replace('daem','ដើម').replace('chheu','ឈើ').replace(' ',''));
  const word=parts.at(-1);
  word.selected=word.choices.findIndex(c=>c.text===word.raw);
  word.changed=true;
  const again=model.read(s);
  retainChoices(parts,again);
  assert.equal(selected(again.at(-1)).text,'chheu');
}
for(const end of ['dae','der','dea','pg'])unchanged('phum daem '+end+',prasat');
for(const start of ['nhom','knhom','knyom','khnhom'])unchanged('phum daem,'+start+' prasat');
for(const gap of [', ',' ,',' , ', ',\n',',\t',',\u2028','.',':',';','!','?','។','៖','，','…',',,',',🙂',' 1,000 ',' ១,០០០ '])
  unchanged('phum daem'+gap+'chheu');
for(const s of [
  'phum daem te,chheu','phum daem hz,chheu','phum daem,tae chheu','phum daem,nh chheu',
  'phum daem srok,chheu phum srok','phum,daem,chheu','phum daem,prasat,srok',
  'phum daem,Chheu','phum daem,plan','phum daem,movie','phum daem,even',
  'phum daem,green tea','phum daem chheu,hello','I mean,phum daem chheu',
  'phum daem,@chheu','phum daem,#chheu','phum daem,https://example.com/chheu',
  'phum daem,\nchheu','phum\ndaem,chheu','phum។daem,chheu','phum daem,ឈើ',
  'daem,chheu','phum daem,1,000','phum daem,១,០០០','phum daem,chheú',
])unchanged(s);
assert.equal(render(model.read('🙂 phum daem,chheu! phum daem,prasat.')),'🙂 ភូមិដើម,ឈើ! ភូមិដើម,ប្រាសាទ.');
// An alternative pair cannot depend on an exact neighbor changing too.
const fixed=createReader(dict+'\nsom|សុំ\nkhan|ខាន់',{...index,words:[...index.words,'ឈើសំ']});
const conflict='phum chheu som,khan';
assert.equal(selected(fixed.read(conflict,off)[2]).text,'ឈឺ');
assert.deepEqual(fixed.read(conflict),fixed.read(conflict,off));
const bare=createReader(dict);
assert.deepEqual(bare.read('phum daem,chheu'),bare.read('phum daem,chheu',off));
export default 'Punctuation, English barriers, contextual ranking and retained choices passed.';
