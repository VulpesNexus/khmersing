import assert from 'node:assert/strict';
import {createReader,render,selected,reviewMessages,retainChoices} from './reader.mjs';

const lex='pay|បាយ\nphum|ភូមិ\nsrok|ស្រុក\ndaem|ដើម';
const index={words:['ទី','ទឹក','ដើមឈើ','ឈឺ','ឈើ'],common:5,
  keys:{tii:[0],zzq:[0,1],the:[0],git:[0],hey:[0],lol:[0],api:[0],win:[0],chheu:[3,4]}};
const {read,reviewSuggestion}=createReader(lex,index);
function suggest(s){
  const parts=read(s),word=parts.find(p=>p.key==='tii');
  const row=reviewMessages(parts).find(r=>r.words.includes(word));
  return row&&reviewSuggestion(row.parts,word);
}
for(const s of ['phum srok tii','tii phum srok','phum  tii srok','A: phum tii srok']){
  assert.equal(suggest(s)?.text,'ទី',s);
}
for(const s of ['phum pay tii','phum srok tii pay'])assert.equal(suggest(s),undefined,s);
for(const separator of [',',', ',' , ','. ',': ','; ','? ','! ','។ ','៖ ',' / ','\n','\nB: ','\t','🙂',' the ',' @tag ',' 1,000 ',' https://example.org/ ']){
  for(const s of ['phum srok'+separator+'tii','tii'+separator+'phum srok','phum'+separator+'srok tii','phum tii'+separator+'srok']){
    assert.equal(suggest(s),undefined,s);
  }
}
for(const s of ['tii','phum tii','phum srok tii the','hello tii phum srok','phum srok TII',
    'phum srok Tii','phum srok ti','phum srok t','phum srok zzq','phum srok the',
    'phum srok git','phum srok hey','phum srok lol','phum srok api','phum srok win']){
  const parts=read(s);
  assert(!parts.some(w=>reviewSuggestion(parts,w)),s);
}
const s='phum srok tii',parts=read(s),word=parts.at(-1);
const original=JSON.stringify(parts),output=render(parts);
const option=reviewSuggestion(parts,word);
assert.equal(option,word.choices[1]);
assert.equal(selected(word).text,'tii');
assert.equal(JSON.stringify(parts),original);
assert.equal(render(parts),output);
assert.equal(reviewSuggestion(read(s),word),undefined);
parts[0].changed=true;
assert.equal(reviewSuggestion(parts,word),undefined);
parts[0].changed=false;
word.choices.push({text:'ទឹក',kind:'review'});
assert.equal(reviewSuggestion(parts,word),undefined);
word.choices.pop();
word.changed=true;
assert.equal(reviewSuggestion(parts,word),undefined);
word.selected=word.choices.indexOf(option);
const next=read(s);
retainChoices(parts,next);
assert.equal(selected(next.at(-1)).text,'ទី');
assert.equal(reviewSuggestion(next,next.at(-1)),undefined);
const plain=createReader(lex);
assert.equal(plain.reviewSuggestion(parts,word),undefined);
export default 'Passed short-form review, unchanged defaults, selection, English and boundary checks.';
