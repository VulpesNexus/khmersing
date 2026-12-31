import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createReader,selected,render,reviewMessages,retainChoices} from './reader.mjs';

const dict=readFileSync(new URL('../data/reader.txt',import.meta.url),'utf8');
const index={keys:{hai:[0]},words:['ហៃ'],common:1};
for(const readings of [null,index]){
  const {read,reviewSuggestion}=createReader(dict,readings);
  const find=(s,key)=>read(s).find(p=>p.key===key);
  for(const [key,alt,texts] of [
    ['pg','ផង',['rated PG','Pg rating','rating pg','PG-13','pg - 13','pg 13','nh sl rated PG','PG movie','pg movies','Pg film','PG films']],
    ['sos','សោះ',['send SOS','sent sos','sending SOS','an SOS signal','nh dg. send SOS',
      'Emergency SOS','satellite sos','SOS only','sos mode','SOS feature','SOS button','SOS icon',
      'sos call','SOS calls','sos message','SOS messages']]
  ]){
    for(const s of texts){
      const p=find(s,key);
      assert.equal(selected(p).text,p.raw,s);
      assert.equal(selected(p).kind,'english',s);
      assert(p.choices.some(c=>c.text===alt),s);
    }
  }
  for(const [s,key] of [['érated pg','pg'],['résend sos','sos'],['sos signalé','sos'],['pg movieé','pg'],['sos featureé','sos']])
    assert.notEqual(selected(find(s,key)).kind,'english',s);
  for(const sep of [',',', ','. ','! ','? ','។ ','\n','\nB: ','; ',' / ','🙂',' @tag ',' https://example.org/ ']){
    for(const [s,key] of [['send'+sep+'sos','sos'],['rated'+sep+'pg','pg'],['pg'+sep+'13','pg']])
      assert.notEqual(selected(find(s,key)).kind,'english',s);
    for(const [s,key,target] of [['nh mok dol'+sep+'hai','hai','ហើយ'],['nh mok'+sep+'dol hai','hai','ហើយ'],
        ['nh kor'+sep+'jg tv del','del','ដែរ'],['nh kor jg tv'+sep+'del','del','ដែរ']]){
      assert(!find(s,key).choices.some(c=>c.text===target),s);
    }
  }
  for(const [s,key,original,target] of [
    ['nh nham bay hai','hai','hai','ហើយ'],['nh mok dol hai.','hai','hai','ហើយ'],
    ...['mix del','kor jg del','kor nik ke del','kor os jit del'].map(s=>[s,'del','ដែល','ដែរ']),
    ['nh kor jg tv del','del','ដែល','ដែរ'],['nh kor tver ka del','del','ដែល','ដែរ']
  ]){
    const parts=read(s),word=parts.find(p=>p.key===key);
    const option=reviewSuggestion(parts,word);
    assert.equal(option?.text,target,s);
    assert.equal(selected(word).text,original);
    assert(!read(s,{suggestions:false}).find(p=>p.key===key).choices.some(c=>c.text===target));
    assert.equal(word.choices.filter(c=>c.text===target).length,1);
    word.selected=word.choices.indexOf(option);word.changed=true;
    const fresh=read(s);
    retainChoices(parts,fresh);
    assert.equal(selected(fresh.find(p=>p.key===key)).text,target);
    assert(!reviewSuggestion(parts,word));
    const other=read(s);
    other[other.findIndex(p=>p.key===key)-2].changed=true;
    const stale=other.find(p=>p.key===key);
    assert(!reviewSuggestion(other,stale));
    reviewMessages(other);
    assert(!stale.choices.some(c=>c.text===target));
    parts[parts.indexOf(word)-2].changed=true;
    reviewMessages(parts);
    assert.equal(selected(word).text,target);
    assert.equal(selected(word).kind,'custom');
  }
  for(const s of ['hai bong','nh mok dol Hai','nh mok dol hai bong','hello hai','nh mok dol, hai','nh mok dol hai, hello'])
    assert(!read(s).find(w=>w.key==='hai').choices.some(c=>c.text==='ហើយ'),s);
  assert.equal(selected(find('nh ot del tv te','del')).text,'ដែល');
  assert.equal(selected(find('nh kor jg tv dae','dae')).text,'ដែរ');
  assert.equal(render(read('nh rean pg tver ka pg')),'ខ្ញុំរៀនផងធ្វើការផង');
  assert.equal(render(read('nh min dg')),'ខ្ញុំមិនដឹង');
  assert.equal(render(read('nh min dg te')),'ខ្ញុំមិនដឹងទេ');
  assert.equal(render(read('nh dg ot')),'ខ្ញុំដឹងអត់');
  assert.equal(render(read('nh ot dg sos')),'ខ្ញុំអត់ដឹងសោះ');
  const reasons=s=>reviewMessages(read(s)).flatMap(r=>[...r.hints.values()]);
  assert(reasons('nh ot dg sos').some(x=>x.includes('at all')));
  assert(!reasons('nh ot. dg sos').some(x=>x.includes('at all')));
  for(const s of ['b sl o','o nik b','b somtus o'])
    assert.equal(reasons(s).filter(x=>x.includes('two speakers')).length,2);
  for(const s of ['b sl. o','b sl,o','b sl b','o sl o','B sl O','b sl\no'])
    assert(!reasons(s).some(x=>x.includes('two speakers')),s);
  // Additional hints must leave each flagged word visible for review.
  for(const [s,flags] of [['B nik o','B o'],['O somtus b','O b'],['b sl o ot','b sl o'],
      ['o nik b nas','o b'],['B nik o ot','B o']]){
    const [row]=reviewMessages(read(s));
    assert.equal(row.level,'review',s);
    assert.equal([...row.flags.keys()].map(p=>p.raw).join(' '),flags,s);
    assert.equal([...row.hints.values()].filter(t=>t.includes('two speakers')).length,2,s);
  }
  for(const s of ['B sl b','O Nik b','b sl O ot','b sl o ot nas','B sl o today','B sl o they'])
    assert(!reasons(s).some(t=>t.includes('two speakers')),s);
  for(const s of ['ot skol sos','min som sos te','ot chob sos b','ot dg sos b'])
    assert(reasons(s).some(t=>t.includes('at all')),s);
  for(const s of ['ot skol sos b te','ot som sos pg','som sos','ot skol SOS'])
    assert(!reasons(s).some(t=>t.includes('at all')),s);
  for(const s of ['jg nham del','mix del today','mix Del','nh ot del','del it'])
    assert(!find(s,'del').choices.some(c=>c.text==='ដែរ'),s);
  // The preexisting nonfinal construction still wins directly.
  assert.equal(selected(find('kor jg del ke','del')).text,'ដែរ');
  for(const [s,key,expected] of [
    ['nh pg movie','pg','ផង'],['som muy pg and thank you','pg','ផង'],
    ['som muy pg or ot','pg','ផង'],['ot dg sos only','sos','សោះ'],
    ['ខ្ញុំ pg film','pg','ផង'],['PG','pg','ផង'],['SOS','sos','សោះ']
  ])assert.equal(selected(find(s,key)).text,expected,s);
  for(const sep of [',',', ','. ','! ','? ','។ ','; ',': ','\n','\t','🙂',' @tag ',' https://example.org/ ',' the ',' 1,000 ']){
    for(const [l,r,key] of [['pg','movie','pg'],['pg','films','pg'],['emergency','sos','sos'],
        ['satellite','sos','sos'],['sos','only','sos'],['sos','mode','sos'],['sos','button','sos'],['sos','call','sos']]){
      const s=l+sep+r;
      assert.notEqual(selected(find(s,key)).kind,'english',s);
    }
    for(const s of ['B nik'+sep+'o','b'+sep+'sl o ot'])
      assert(!reasons(s).some(t=>t.includes('two speakers')),s);
    for(const s of ['ot'+sep+'skol sos','ot som'+sep+'sos'])
      assert(!reasons(s).some(t=>t.includes('at all')),s);
    for(const s of ['kor'+sep+'jg del','mix'+sep+'del'])
      assert(!find(s,'del').choices.some(c=>c.text==='ដែរ'),s);
  }
  for(const s of ['an SOS call','send SOS messages','emergency SOS signal'])
    assert.equal(selected(find(s,'sos')).reason,'Possible distress signal in English.',s);
  for(const [s,key,kind] of [['X\tY\nPG-13','pg','english'],['X\tY\nsend SOS','sos','english']])
    assert.equal(selected(find(s,key)).kind,kind,s);
  assert.equal(selected(find('X\tY\nPG movie','pg')).text,'ផង');
  assert(reasons('X\tY\nB nik o').some(t=>t.includes('two speakers')));
  for(const [s,key,meaning] of [['B nik o','nik','two speakers'],['ot skol sos','skol','at all']]){
    const parts=read(s);
    parts.find(p=>p.key===key).changed=true;
    assert(!reviewMessages(parts).some(row=>[...row.hints.values()].some(t=>t.includes(meaning))),s);
  }
  // SOs and SOS are case-sensitive. The surrounding English can vary in case.
  for(const who of ['my','your','Our','their','his','her']){
    const s=who+' SOs',word=find(s,'sos');
    assert.equal(selected(word).text,'SOs',s);
    assert.equal(selected(word).kind,'english',s);
    assert(word.choices.some(c=>c.text==='សោះ'));
    for(const other of ['sos','SOS','Sos'])assert.equal(selected(find(who+' '+other,'sos')).text,'សោះ');
  }
  for(const s of ['International SOS','SOS International','international  SOS','nh tv International SOS']){
    const word=find(s,'sos');
    assert.equal(selected(word).text,'SOS',s);
    assert.equal(selected(word).kind,'english',s);
    assert(word.choices.some(c=>c.text==='សោះ'));
  }
  for(const s of ['International sos','sos International','International SOs','their sos',
      'ot dg SOS International','ខ្ញុំ SOS International','SOs','our own SOs','my other SOs',
      'my SOs\nx\ty','my&#x20;SOs','SOS internationalé','@my SOs','https://example.org/my SOs']){
    assert.equal(selected(find(s,'sos')).text,'សោះ',s);
  }
  for(const gap of [',',', ','. ','! ','? ','។ ','; ',': ','\n','\t','\u2028','🙂',' @tag ',' https://example.org/ ',' the ',' 1,000 ']){
    for(const [l,r] of [['my','SOs'],['their','SOs'],['International','SOS'],['SOS','International']]){
      const s=l+gap+r;
      assert.equal(selected(find(s,'sos')).text,'សោះ',s);
    }
  }
  // A preceding turn must not veto a complete phrase in the next turn.
  for(const sep of ['. ','។ ','\n','\r\n','\u2028','\u2029']){
    const s='nh'+sep+'SOS International';
    assert.equal(selected(find(s,'sos')).text,'SOS',s);
  }
  assert.equal(selected(find('International SOS signal','sos')).reason,'Possible distress signal in English.');
  assert.equal(selected(find('my SOs call','sos')).reason,'English emergency or phone status term.');
  for(const s of ['nh dg my SOs. ot skol sos','nh tv International SOS, ot som sos b']){
    const parts=read(s),words=parts.filter(p=>p.key==='sos');
    assert.deepEqual(words.map(p=>selected(p).text),[words[0].raw,'សោះ']);
    const rows=reviewMessages(parts);
    assert(rows.some(row=>row.hints.get(words[1])?.includes('at all')));
    words[0].selected=words[0].choices.findIndex(c=>c.text==='សោះ');
    words[0].changed=true;
    const fresh=read(s);
    retainChoices(parts,fresh);
    assert.equal(selected(fresh.find(p=>p.key==='sos')).text,'សោះ');
  }
  for(const s of ['plan b or plan a','vitamin b','watch TV','working OT','PG13'])
    assert.equal(render(read(s)),s);
}

{
  // An early English decision used to drop a Khmeroman-only neighbor.
  const {read}=createReader(dict,{keys:{kheunh:[0]},words:['ឃើញ'],common:1});
  for(const [s,target] of [['nh kheunh International SOS','SOS'],['nh kheunh SOS International','សោះ']]){
    const parts=read(s);
    assert.equal(selected(parts.find(p=>p.key==='kheunh')).text,'ឃើញ',s);
    assert.equal(selected(parts.find(p=>p.key==='sos')).text,target,s);
  }
}
