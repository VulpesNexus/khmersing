// Extract a single local spelling difference between forms of the same Khmer word.
// Require substantial unchanged material and a short, reversible replacement.
function change(base,form){
  let left=0,right=0;
  while(left<base.length&&base[left]===form[left])left++;
  while(right<Math.min(base.length,form.length)-left&&base.at(-1-right)===form.at(-1-right))right++;
  if(left+right<4)return;
  if(left+right===Math.min(base.length,form.length)){
    if(left)left--;
    else right--;
  }
  const a=base.slice(left,base.length-right),b=form.slice(left,form.length-right);
  if(a===b||!a||!b||a.length>3||b.length>3)return;
  return [a,b];
}

export function learnSpellings(index,dictionary,omit=()=>false){
  const ids=new Map(index.words.map((w,i)=>[w,i]));
  const bases=new Map(),pairs=new Map(),votes=new Map();
  for(const [key,values] of Object.entries(index.keys))for(const id of values){
    if(!bases.has(id))bases.set(id,[]);
    bases.get(id).push(key);
  }
  for(const row of dictionary.split(/\r?\n/)){
    const match=/^([\u1780-\u17ff]+): ([a-z]{4,32})$/.exec(row.trim());
    if(!match)continue;
    const [,word,form]=match,id=ids.get(word);
    if(Object.hasOwn(index.keys,form)||(id!==undefined&&omit(id)))continue;
    if(!pairs.has(form))pairs.set(form,new Set());
    pairs.get(form).add(id??-1);
    if(id===undefined)continue;
    for(const base of bases.get(id)||[]){
      const rule=change(base,form);
      if(!rule)continue;
      const key=rule.join(' ');
      if(!votes.has(key))votes.set(key,new Set());
      votes.get(key).add(id);
    }
  }
  const rules=[...votes].filter(([,s])=>s.size>=30)
    .sort((a,b)=>b[1].size-a[1].size).slice(0,48)
    .map(([rule,s])=>[...rule.split(' '),s.size]);
  // Discard conflicts rather than picking a homophone from this source.
  const listed=Object.fromEntries([...pairs]
    .map(([k,s])=>[k,s.size===1?[...s][0]:-1]));
  return {listed,rules};
}
