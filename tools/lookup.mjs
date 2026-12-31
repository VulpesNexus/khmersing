// Rank by Khmeroman frequency within each tier. A spelling can change once.
export function readingKey(text){
  return text.toLowerCase().normalize('NFD').replace(/[\p{M}ʻʼ‘’´' .-]/gu,'');
}
const soundPairs=[
  ['chh','ch'],['kh','k'],['ph','p'],['th','t'],['ch','j'],
  ['nh','ny'],['ou','u'],['aa','a'],['ae','e'],['oeu','eu'],['v','w']
];
export function soundKeys(key){
  const keys=new Set();
  if(key.length>=4&&key.length<=32)for(const pair of soundPairs){
    for(const [a,b] of [pair,[pair[1],pair[0]]]){
      for(let i=key.indexOf(a);i>=0;i=key.indexOf(a,i+1)){
        const other=key.slice(0,i)+b+key.slice(i+a.length);
        if(other.length>=4)keys.add(other);
      }
    }
  }
  return keys;
}

export function readingOptions(index,raw,phonetic=true){
  const key=readingKey(raw);
  if(!/^[a-z]{3,64}$/.test(key))return [];
  const ids=k=>Object.hasOwn(index.keys,k)?index.keys[k]:[];
  const direct=ids(key);
  const results=direct.map(i=>({text:index.words[i],kind:'review',dictionary:true,reason:'From a dictionary, by its sound. Check that it fits.'}));
  if(phonetic&&results.length<5){
    const extra=new Set();
    for(const k of soundKeys(key))for(const id of ids(k))if(!direct.includes(id))extra.add(id);
    for(const id of [...extra].sort((a,b)=>a-b).slice(0,5-results.length)){
      results.push({text:index.words[id],kind:'review',dictionary:true,reason:'From a dictionary, by a similar sound. Check that it fits.',phonetic:true});
    }
  }
  return results;
}

// Only try a single learned replacement. Never compose guesses recursively.
export function inferredId(index,key){
  if(!index.rules||!/^[a-z]{5,32}$/.test(key))return;
  let result;
  for(const [base,variant] of index.rules){
    for(let i=key.indexOf(variant);i>=0;i=key.indexOf(variant,i+1)){
      const k=key.slice(0,i)+base+key.slice(i+variant.length);
      if(!Object.hasOwn(index.keys,k))continue;
      for(const id of index.keys[k]){
        if(result!==undefined&&result!==id)return;
        result=id;
      }
    }
  }
  return result;
}

function supplemental(index,key,learned){
  if(!index.listed||!learned||!/^[a-z]{4,32}$/.test(key))return;
  const listed=Object.hasOwn(index.listed,key);
  const id=listed?index.listed[key]:learned==='listed'?undefined:inferredId(index,key);
  if(id===undefined||id<0)return;
  return {text:index.words[id],kind:'review',dictionary:true,evidence:listed?'listed':'inferred',
    suggestOnly:!listed&&!(id<index.common),
    reason:listed?'From a dictionary, by a known spelling. Check that it fits.':
      'From a dictionary, by a common change of spelling. Check that it fits.'};
}

export const keepLatin=new Set('plan plans planned planning bad run hey jean chop slang sour hang save song first team bus nice late open stay stop show home cost cash role play best game safe pair rain sell pass pink part long gift'.split(' '));

// Match an entire Khmeroman headword across one boundary. Only a unique
// winner may displace the frequency default. Never cross reading tiers.
function preferPair(options,left,right,heads,direct,frequent){
  if(!heads||options.length<2||(!left&&!right))return;
  const tier=options.filter(c=>!!c.phonetic===!!options[0].phonetic);
  if(tier.length<2)return;
  const score=c=>Number(!!left&&heads.has(left+c.text))+
    Number(!!right&&(!direct||direct.includes(c.text))&&heads.has(c.text+right));
  const scores=tier.map(score),best=Math.max(...scores),at=scores.indexOf(best);
  if(at<=0||scores.lastIndexOf(best)!==at)return;
  const pick=tier[at];
  // A rare chat spelling also needs direct transliteration support.
  if(frequent&&!frequent.has(pick.text)&&!direct.includes(pick.text))return;
  options.splice(options.indexOf(pick),1);
  options.unshift({...pick,paired:true,reason:'Forms a dictionary word with the adjacent reading. Check the meaning.'});
}

// Two exact spellings, never recursive edits. Keep the whole input first.
function compoundOptions(key,index,{lex,english,heads},learned){
  const half=k=>{
    if(english.has(k)||keepLatin.has(k))return [];
    if(lex.has(k))return lex.get(k).slice(0,2);
    if(Object.hasOwn(index.keys,k))return index.keys[k].slice(0,2).map(id=>index.words[id]);
    const id=learned&&index.listed&&Object.hasOwn(index.listed,k)?index.listed[k]:-1;
    return id>=0?[index.words[id]]:[];
  };
  const found=new Map();
  for(let i=2;i<=key.length-2;i++){
    const a=key.slice(0,i),b=key.slice(i),lhs=half(a);
    if(!lhs.length)continue;
    const rhs=half(b);
    for(const x of lhs)for(const y of rhs){
      const text=x+y;
      const weight=4*Number(heads.has(text))+Number(lex.has(a))+Number(lex.has(b))+
        Number(lhs.length===1&&rhs.length===1);
      if(weight>(found.get(text)?.weight??0))found.set(text,{text,weight,reason:a+' · '+b});
    }
  }
  return [...found.values()].sort((a,b)=>b.weight-a.weight).slice(0,3)
    .map(({text,reason})=>({text,kind:'split',reason,compound:true}));
}

export function addReadings(words,index,{khmer=false,phonetic=true,learned=true,
  contextual=true,rerank=true,compounds=true}={},context){
  // Freeze all evidence before changing any menu. A guess cannot license another.
  const first=words.map(w=>w.choices[0]);
  const anchors=words.map((w,i)=>{
    const {text,kind}=first[i];
    if(kind==='english'||w.phrase||keepLatin.has(w.key))return -1;
    if(w.phraseOnly||w.raw.length<2||kind==='swap'||kind==='split'||!/[ក-ឳ]/u.test(text))return 0;
    return kind==='context'||kind==='exact'?2:1;
  });
  const total=anchors.filter(a=>a===2).length;
  const strongClause=total>=2&&total*2>=words.length&&first.filter(c=>c.kind==='english').length*4<=words.length;
  // An English word also separates the evidence on either side.
  const localStrength=new Array(words.length);
  if(strongClause)for(let start=0;start<words.length;){
    let end=start,n=0;
    while(end<words.length&&anchors[end]>=0){
      if(anchors[end]===2)n++;
      end++;
    }
    if(n>=2&&n*2>=end-start)localStrength.fill(true,start,end);
    start=end+1;
  }
  const neighbor=j=>anchors[j]===2?first[j].text:'';
  for(const [i,w] of words.entries()){
    if(w.kind!=='latin'||anchors[i]===-1)continue;
    const left=neighbor(i-1),right=neighbor(i+1);
    const clear=anchors[i-1]!==-1&&anchors[i+1]!==-1;
    const rank=rerank&&clear&&context&&(left||right)&&/^[a-z]{3,32}$/.test(w.raw)&&!context.english.has(w.key);
    if(w.choices.length!==1||first[i].kind!=='unknown'){
      // Only plain ambiguous lexicon entries. Contextual rules stay authoritative.
      const entries=context?.lex.get(w.key);
      if(rank&&!w.phraseOnly&&!w.compound&&entries?.length>1&&
         entries.every((t,j)=>w.choices[j]?.text===t&&w.choices[j].kind==='review'&&
           w.choices[j].reason===context.review)){
        const options=w.choices.slice(0,entries.length);
        // A following word alone often misreads a leading particle as a
        // compound prefix. Require two direct readings for lookahead.
        const direct=Object.hasOwn(index.keys,w.key)?index.keys[w.key].map(id=>index.words[id]):[];
        preferPair(options,left,direct.includes(entries[0])?right:'',context.heads,direct,context.frequent);
        if(options[0].paired)w.choices.splice(0,entries.length,...options);
      }
      continue;
    }
    let count=0,strong=false;
    for(const d of [-1,1]){
      for(let j=i+d;words[j]&&Math.abs(w.start-words[j].start)<=24;j+=d){
        if(anchors[j]<0)break;
        if(anchors[j])count++;
        if(anchors[j]===2)strong=true;
      }
    }
    const supported=count>=2&&strong&&clear;
    const eligible=contextual&&clear&&localStrength[i]&&!context?.english.has(w.key)&&/^[a-z]{4,32}$/.test(w.raw);
    const split=compounds&&context&&clear&&(khmer||localStrength[i]||left||right)&&
      !context.english.has(w.key)&&/^[a-z]{5,16}$/.test(w.raw);
    if(!khmer&&!supported&&!eligible&&!split)continue;
    const options=readingOptions(index,w.raw,phonetic);
    if(!options.length){
      const candidate=supplemental(index,w.raw,phonetic&&learned);
      if(candidate){
        if(supported&&!candidate.suggestOnly)w.choices.unshift(candidate);
        else if(khmer||supported)w.choices.push(candidate);
      }else if(split)w.choices.push(...compoundOptions(w.key,index,context,phonetic&&learned));
      continue;
    }
    if(!khmer&&!supported&&!eligible)continue;
    const trusted=options.length===1||index.keys[readingKey(w.raw)]?.[0]<index.common;
    const safe=options[0].phonetic?options.length===1&&/^[a-z]{5,}$/.test(w.raw):/^[a-z]{4,}$/.test(w.raw);
    // A four-letter spelling with several uncommon readings is review-only.
    const promote=eligible&&(w.raw.length>4||trusted);
    if(rank)preferPair(options,left,right,context.heads);
    if(khmer||promote||(safe&&trusted))w.choices.unshift(...options);
    else w.choices.push(...options);
  }
}
