import assert from 'node:assert/strict';
import {savedReadings as file} from './saved.mjs';

const first={word:'jit',text:'ជិត'};
const second={word:'jit',text:'ចិត្ត'};
const entries=[first,second,{word:'chip-mong',text:'mall'},{word:'bkk 1',text:'area'},
  {word:'ko hk',text:'lie'},{word:'som rok',text:'reduce'},{word:'pon marn',text:'how much'},{word:'Jit',text:'ជិត'},{word:'1royak',text:'១រយៈ'},
  {word:'idk',text:"I don't know"},{word:"k'pleang",text:'កំផ្លៀង'}];
const preferred={...first,preferred:true};
const switched={...second,preferred:true};
assert.deepEqual(file.merge([first],[preferred,second,switched]),[switched]);
assert.deepEqual(file.decode(file.encode([preferred])),[preferred]);
// What is in the list for its star alone is marked. Saving it as well, before or after, takes the mark away.
for(const mark of ['suggested','written']){
  const starOnly={...preferred,[mark]:true};
  assert.deepEqual(file.merge([first],[starOnly]),[preferred]);
  assert.deepEqual(file.merge([starOnly],[first]),[preferred]);
  assert.deepEqual(file.merge([starOnly],[starOnly]),[starOnly]);
  assert.deepEqual(file.decode(file.encode([starOnly])),[starOnly]);
}
assert.deepEqual(file.decode(file.encode([{...preferred,suggested:true}])),[{...preferred,suggested:true}]);
assert.deepEqual(file.merge([],[{...first,suggested:true}]),[first]);
assert.deepEqual(file.merge([preferred],[first]),[preferred]);
const json=file.encode(entries);
assert.deepEqual(file.decode('\uFEFF'+json),entries);
assert.deepEqual(file.merge(entries,[first]),entries);
assert.deepEqual(file.merge([first],[second,first]),[first,second]);
assert.equal(file.encode([{...first,source:'private',speaker:'label'}]),file.encode([first]));
assert.deepEqual(file.decode(file.encode([{word:'constructor',text:'<svg>'}])),[{word:'constructor',text:'<svg>'}]);
for(const raw of ['{','null','[]','{"words":{},"splits":{}}',json.replace('"version": 1','"version": 2')])
  assert.throws(()=>file.decode(raw));
for(const bad of [null,{},42,[],{word:'one two',text:'word'},{word:'@name',text:'word'},
    {word:'2024',text:'number'},{word:'a'.repeat(65),text:'word'},
    ...['',' ','\u200b','abc\nxyz','\u202Eabc','x'.repeat(161),42,{}].map(text=>({word:'jit',text}))]){
  const data=JSON.parse(json);
  data.readings.push(bad);
  assert.throws(()=>file.decode(JSON.stringify(data)));
}
const full=Array.from({length:2000},(_,i)=>({word:'a'+i,text:'ក'.repeat(160)}));
assert(Buffer.byteLength(file.encode(full))<=file.maxBytes);
assert.throws(()=>file.merge(full,[first]));
assert.equal(full.length,2000);
