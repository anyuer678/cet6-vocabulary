// js/literature.js 里六级词汇匹配（词形还原）的单元测试，用真实词库跑。
// 用法：node tools/test-matcher.js [仓库根目录，默认本文件的上上级]
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const gen = require('./gen-irregular.js');

const root = process.argv[2] || path.join(__dirname, '..');
const vocab = gen.loadList(path.join(root, 'data', 'cet6-words.js'));
const inList = new Set(vocab.map(x => x.word));

const ctx = {
  console,
  vocabulary: vocab,
  localStorage: { getItem: () => null, setItem() {} },
  $: () => null
};
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'literature.js'), 'utf8'), ctx);
const lemma = t => ctx.litLemma(t);

let pass = 0, fail = 0;
const eq = (token, want, why) => {
  const got = lemma(token);
  if (got === want) pass++;
  else { fail++; console.log('  FAIL ' + JSON.stringify(token) + ' -> ' + JSON.stringify(got) + ' (want ' + JSON.stringify(want) + ') ' + (why || '')); }
};
const self = w => eq(w, inList.has(w) ? w : '', 'basic word absent from list');
const back = (form, base) => { if (inList.has(base)) eq(form, base); else console.log('  (skip ' + form + ': ' + base + ' not in list)'); };

console.log('word list size:', vocab.length);

console.log('\n[1] exact forms, case-insensitive');
['abrupt', 'dawn', 'twilight', 'sorrow', 'bloom', 'frost', 'dew'].forEach(w => eq(w, w));
eq('Blossom', 'blossom'); eq('Twilight', 'twilight');

console.log('\n[2] plurals / -s / -es / -ies / -ves / -us');
back('blooms', 'bloom'); back('frosts', 'frost'); back('sorrows', 'sorrow');
back('promises', 'promise'); back('releases', 'release'); back('increases', 'increase');
back('crises', 'crisis'); back('criteria', 'criterion'); back('theses', 'thesis'); back('indices', 'index');
back('taxes', 'tax'); back('plateaus', 'plateau'); back('menus', 'menu'); back('skis', 'ski');
back('wolves', 'wolf'); back('leaves', 'leaf'); back('lives', 'life'); back('knives', 'knife');
back('relieves', 'relieve'); back('strives', 'strive'); back('studies', 'study');
console.log('  info: analyses -> ' + lemma('analyses') + ' (analysis in list: ' + inList.has('analysis') + ')');

console.log('\n[3] past / participle');
back('forbade', 'forbid'); back('forbidden', 'forbid'); back('froze', 'freeze'); back('frozen', 'freeze');
back('stole', 'steal'); back('stolen', 'steal'); back('shone', 'shine'); back('arose', 'arise'); back('crept', 'creep');
back('stuck', 'stick'); back('struck', 'strike'); back('wept', 'weep'); back('stunned', 'stun'); back('slipped', 'slip');
back('united', 'unite'); back('owed', 'owe'); back('agreed', 'agree'); back('exceeded', 'exceed');

console.log('\n[4] -ing');
back('stunning', 'stun'); back('slipping', 'slip'); back('summing', 'sum'); back('shining', 'shine');
back('sinking', 'sink'); back('freezing', 'freeze'); back('weeping', 'weep'); back('sweeping', 'sweep');
back('abounded', 'abound'); back('abounding', 'abound'); back('loving', 'love'); back('using', 'use');

console.log('\n[5] -ly adverbs');
back('abruptly', 'abrupt'); back('abundantly', 'abundant'); back('gently', 'gentle'); back('precisely', 'precise');
['hardly', 'barely', 'scarcely', 'merely'].forEach(w => self(w));

console.log('\n[6] possessive, hyphen, spelling variants');
eq('dawn\u2019s', 'dawn'); eq("dawn's", 'dawn'); eq('dawns\u2019', 'dawn');
eq('most-abrupt', 'abrupt'); eq('well-blooms', 'bloom');
back('theatre', 'theater'); back('theatres', 'theater'); back('behaviour', 'behavior');

console.log('\n[7] must NOT match: basic words absent from the list');
['the', 'and', 'of', 'moon', 'moonlight', 'MOONLIGHT', 'bright', 'water', 'sing', 'sang', 'sung', 'men', 'feet', 'better',
  'children', 'house', 'white', 'river', 'mountain', 'night', 'light', 'snow', 'wind', 'rain', 'cloud', 'tree', 'flowers',
  'class', 'across', 'don\u2019t', "don't", 'ring', 'thing', 'xyz', ''].forEach(w => self(w));

console.log('\n[8] must NOT match: unrelated short stems (regressions found by the sweep)');
['kings', 'things', 'notes'].forEach(w => eq(w, '', 'unrelated short stem'));

console.log('\n[8b] right base when both stem and stem+e are list words');
back('scared', 'scare'); back('shamed', 'shame'); back('scraped', 'scrape'); back('striped', 'stripe'); back('plumed', 'plume');
back('kited', 'kite'); back('coped', 'cope'); back('raged', 'rage'); back('rated', 'rate'); back('robed', 'robe');
back('waged', 'wage'); back('cubed', 'cube'); back('secreted', 'secrete');

console.log('\n[8c] short stems that never double, and regular doubling / multi-syllable stems');
back('taxed', 'tax'); back('taxing', 'tax'); back('vowed', 'vow'); back('vowing', 'vow'); back('towed', 'tow');
back('sewing', 'sew'); back('spying', 'spy'); back('frying', 'fry'); back('hoeing', 'hoe'); back('skiing', 'ski'); back('skied', 'ski');
back('visited', 'visit'); back('limited', 'limit'); back('founded', 'found'); back('slipped', 'slip'); back('stunned', 'stun');
back('kites', 'kite'); back('copes', 'cope'); back('coping', 'cope'); back('cubes', 'cube'); back('scenes', 'scene');
back('classes', 'class'); back('matches', 'match'); back('heroes', 'hero'); back('campuses', 'campus'); back('owes', 'owe');

console.log('\n[9] self-consistency: inflected forms of every list word map back to it');
const forms = w => {
  const out = [];
  if (/[sxz]$|(ch|sh)$/.test(w)) out.push([w + 'es', 'pl']);
  else if (/[bcdfghjklmnpqrstvwxyz]y$/.test(w)) out.push([w.slice(0, -1) + 'ies', 'pl']);
  else out.push([w + 's', 'pl']);
  if (/e$/.test(w)) out.push([w + 'd', 'past']);
  else if (/[bcdfghjklmnpqrstvwxyz]y$/.test(w)) out.push([w.slice(0, -1) + 'ied', 'past']);
  else out.push([w + 'ed', 'past']);
  if (/[^aeiou]e$/.test(w)) out.push([w.slice(0, -1) + 'ing', 'ing']);
  else out.push([w + 'ing', 'ing']);
  out.push([w + 'ly', 'adv']);
  return out;
};
const bad = {};
let checked = 0, skipped = 0;
for (const w of inList) {
  for (const [f, kind] of forms(w)) {
    if (inList.has(f)) { skipped++; continue; } // 形式本身是词条，原样命中是对的
    checked++;
    const got = lemma(f);
    // 剩余偏差只应来自生成器造出的非词，或"词干+e 才是原形"的 CVC 词干（scar→scarred 而非 scared）
    if (got !== w && got !== w + 'e') (bad[kind] = bad[kind] || []).push(f + '(' + w + ')->' + (got || 'none'));
  }
}
console.log('  forms checked:', checked, '| forms that are list words themselves:', skipped);
for (const kind of ['pl', 'past', 'ing', 'adv']) {
  const list = bad[kind] || [];
  console.log('  ' + kind + ': ' + list.length + ' mismatches' + (list.length ? '  e.g. ' + list.slice(0, 6).join(', ') : ''));
}

console.log('\n[10] end-to-end on a sample translation');
const sample = 'Before my bed the moonlight glows, like frost upon the ground;\nI raise my head: the bright moon. Bowing, in dreams I wander, and homesick thoughts abound.';
const re = new RegExp(ctx.LIT_TOKEN_RE.source, 'g');
let m; const hits = [];
while ((m = re.exec(sample)) !== null) { const l = lemma(m[0]); if (l) hits.push(m[0] + '\u2192' + l); }
console.log('  ' + hits.join('  '));

console.log('\n[11] LIT_IRREGULAR in source matches tools/gen-irregular.js');
const want = JSON.stringify(gen.buildIrregular(inList));
const have = JSON.stringify(ctx.LIT_IRREGULAR);
if (want === have) { pass++; console.log('  PASS table in sync (' + Object.keys(ctx.LIT_IRREGULAR).length + ' entries)'); }
else { fail++; console.log('  FAIL LIT_IRREGULAR 与生成器输出不一致，请运行 node tools/gen-irregular.js 并把输出粘贴回 js/literature.js'); }

console.log('\nRESULT: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
