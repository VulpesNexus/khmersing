import {fold} from './variants.mjs';

// Preserve the original string and UTF-16 offsets, even where scripts touch.
// English phrase hints and proposed word breaks never rewrite input.
const token = /[Hh][Tt][Tt][Pp][Ss]?:\/\/[^\s]+|[Ww][Ww][Ww]\.[^\s]+|[\w.+-]+@[\w.-]+|[@#][^\s]+|&#x20;|\s+|[\u1780-\u17ff]+|[a-zA-Z0-9²³]+(?:[’‘´ʼ'][a-zA-Z0-9²³]+)*|./gsu;

export function tokenize(text) {
  return Array.from(text.matchAll(token), m => {
    const raw = m[0];
    let kind = 'boundary';
    if (/^\s+$|^&#x20;$/u.test(raw)) kind = 'space';
    else if (/^[\u1780-\u17ff]/u.test(raw)) kind = 'khmer';
    else if (/^[a-zA-Z0-9²³][a-zA-Z0-9²³’‘´ʼ']*$/u.test(raw)) {
      if (/^[0-9²³]+$/u.test(raw)) kind = 'number';
      else kind = /[0-9²³]/u.test(raw) ? 'mixedDigits' : 'latin';
    }
    return {start:m.index, end:m.index+raw.length, raw, kind};
  });
}

// Prefer the longest local phrase. The caller can separately flag uncertain
// singletons. A Khmer span, a number, and punctuation all terminate a phrase.
export function phraseHints(parts, phrases) {
  const spans = [];
  const keys = phrases.map(p => fold(p).trim().split(/\s+/)).filter(p => p.length > 1)
    .sort((a,b) => b.length-a.length);
  const words = parts.filter(p => p.kind !== 'space' || /[\r\n\u2028\u2029]/.test(p.raw));
  for (let i=0;i<words.length;i++) {
    const hit = keys.find(phrase => phrase.every((w,k) =>
      words[i+k]?.kind === 'latin' && fold(words[i+k].raw) === w));
    if (!hit) continue;
    spans.push({start:words[i].start, end:words[i+hit.length-1].end, form:hit.join(' ')});
    i += hit.length-1;
  }
  return spans;
}

// Only whole paths of attested pieces are eligible. A stretch can consume
// extra copies of the last letter in a run of three or more. No swaps,
// insertions, single-letter pieces, or silent edits during segmentation.
export function proposeBreaks(raw, forms) {
  const key = fold(raw);
  if (!/^[a-z]{6,64}$/.test(key) || forms.has(key)) return [];
  const paths = Array.from({length:key.length+1}, () => []);
  paths[0].push({pieces:[], removed:0});
  for (let i=0;i<key.length;i++) {
    for (const path of paths[i]) {
      for (let j=i+3;j<=key.length;j++) {
        const form = key.slice(i,j);
        if (!forms.has(form)) continue;
        for (let end=j;end<=key.length;end++) {
          if (end>j && key[end-1]!==form.at(-1)) break;
          if (end>j && key[end-3]!==key[end-1]) continue;
          const next = {pieces:[...path.pieces, {raw:raw.slice(i,end),form}],
            removed:path.removed+end-j};
          const options = paths[end];
          options.push(next);
          options.sort((a,b) => a.pieces.length-b.pieces.length || a.removed-b.removed);
          if (options.length>5) options.pop();
        }
      }
    }
  }
  // An attested whole-word stretch takes precedence over splitting.
  const result = paths.at(-1);
  return result.some(p => p.pieces.length===1) ? [] : result;
}
