// Candidate generation for completed tokens. The caller supplies the evidence.
export const fold = value => value.normalize('NFC').toLowerCase().replace(/[’‘´ʼ]/gu, "'");

export function swaps(word) {
  if (!/^[a-z]{4,32}$/.test(word)) return [];
  const result = [];
  for (let i = 1; i < word.length; i++) {
    if (word[i-1] === word[i]) continue;
    result.push(word.slice(0,i-1) + word[i] + word[i-1] + word.slice(i+1));
  }
  return result;
}

// A word drawn out for emphasis, with each long run cut back to two letters or to one. The nearest spelling comes first.
export function shortened(word) {
  const runs = [...word.matchAll(/([a-z])\1{2,}/g)];
  if (!runs.length || runs.length > 3 || word.length > 64 || runs[0][0] === word) return [];
  let forms = [''], from = 0;
  for (const run of runs) {
    const before = word.slice(from, run.index);
    forms = [2,1].flatMap(keep => forms.map(f => f + before + run[1].repeat(keep)));
    from = run.index + run[0].length;
  }
  return forms.map(f => f + word.slice(from)).sort((a,b) => b.length-a.length);
}

export function createMatcher(rows) {
  const lexicon = new Map();
  for (const {latin, khmer, source} of rows) {
    const key = fold(latin);
    if (!key || !khmer || !source) throw new Error('Incomplete evidence');
    if (!lexicon.has(key)) lexicon.set(key, new Map());
    const readings = lexicon.get(key);
    if (!readings.has(khmer)) readings.set(khmer, new Set());
    readings.get(khmer).add(source);
  }

  return function suggest(raw) {
    const key = fold(raw);
    const candidates = [];
    function add(form, rule) {
      if (!lexicon.has(form) || candidates.some(c => c.form === form)) return;
      const readings = Array.from(lexicon.get(form), ([khmer, sources]) =>
        ({khmer, sources: [...sources]}));
      candidates.push({form, rule, readings});
    }
    add(key, 'exact');
    // A shorter or competing valid spelling must never silently replace an exact one.
    if (!candidates.length && /^[a-z']{3,64}$/.test(key)) {
      if (/^[a-z]+'[a-z]+$/.test(key)) add(key.replace("'", ''), 'apostrophe');
      for (const match of key.matchAll(/([a-z])\1+/g)) {
        const run = match[0], end = match.index + run.length;
        // One letter repeated and nothing else, as in “ttt”, says too little.
        if (run === key || run.length === 2 && end !== key.length) continue;
        for (let keep = run.length-1; keep >= 1; keep--) {
          const form = key.slice(0,match.index) + run.slice(0,keep) + key.slice(end);
          if (form.length >= 2) add(form, run.length === 2 ? 'possible-stretch' : 'stretch');
        }
      }
      if (!candidates.length) for (const form of shortened(key)) add(form, 'stretch');
      for (const form of swaps(key)) add(form, 'swap');
    }
    return {raw, candidates};
  };
}
