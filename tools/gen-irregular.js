// 生成 js/literature.js 里的不规则形式对照表 LIT_IRREGULAR（只保留原形在词库中的词）。
// 用法：node tools/gen-irregular.js [词库文件，默认 data/cet6-words.js]
// 输出与 js/literature.js 里的表不一致时（tools/test-matcher.js 会报出来），把输出粘贴回 LIT_IRREGULAR。
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const verbs = `arise:arose:arisen|awake:awoke:awoken|bear:bore:born|beat:beat:beaten|become:became:become|begin:began:begun|bend:bent:bent|bind:bound:bound|bite:bit:bitten|bleed:bled:bled|blow:blew:blown|break:broke:broken|breed:bred:bred|bring:brought:brought|build:built:built|burn:burnt:burnt|burst:burst:burst|buy:bought:bought|catch:caught:caught|choose:chose:chosen|come:came:come|creep:crept:crept|deal:dealt:dealt|dig:dug:dug|do:did:done|draw:drew:drawn|dream:dreamt:dreamt|drink:drank:drunk|drive:drove:driven|eat:ate:eaten|fall:fell:fallen|feed:fed:fed|feel:felt:felt|fight:fought:fought|find:found:found|fly:flew:flown|forbid:forbade:forbidden|forget:forgot:forgotten|forgive:forgave:forgiven|freeze:froze:frozen|get:got:gotten|give:gave:given|go:went:gone|grow:grew:grown|hang:hung:hung|have:had:had|hear:heard:heard|hide:hid:hidden|hold:held:held|keep:kept:kept|kneel:knelt:knelt|know:knew:known|lay:laid:laid|lead:led:led|lean:leant:leant|learn:learnt:learnt|leave:left:left|lend:lent:lent|lie:lay:lain|light:lit:lit|lose:lost:lost|make:made:made|mean:meant:meant|meet:met:met|pay:paid:paid|ride:rode:ridden|ring:rang:rung|rise:rose:risen|run:ran:run|say:said:said|see:saw:seen|seek:sought:sought|sell:sold:sold|send:sent:sent|sew:sewed:sewn|shake:shook:shaken|shine:shone:shone|shoot:shot:shot|show:showed:shown|shrink:shrank:shrunk|sing:sang:sung|sink:sank:sunk|sit:sat:sat|sleep:slept:slept|slide:slid:slid|sow:sowed:sown|speak:spoke:spoken|speed:sped:sped|spend:spent:spent|spin:spun:spun|split:split:split|spring:sprang:sprung|stand:stood:stood|steal:stole:stolen|stick:stuck:stuck|sting:stung:stung|stink:stank:stunk|strike:struck:struck|string:strung:strung|strive:strove:striven|swear:swore:sworn|sweep:swept:swept|swell:swelled:swollen|swim:swam:swum|swing:swung:swung|take:took:taken|teach:taught:taught|tear:tore:torn|tell:told:told|think:thought:thought|throw:threw:thrown|understand:understood:understood|undertake:undertook:undertaken|wake:woke:woken|wear:wore:worn|weave:wove:woven|weep:wept:wept|win:won:won|wind:wound:wound|withdraw:withdrew:withdrawn|wring:wrung:wrung|write:wrote:written`;

const plural = `men:man|women:woman|feet:foot|teeth:tooth|geese:goose|mice:mouse|children:child|oxen:ox|criteria:criterion|phenomena:phenomenon|analyses:analysis|crises:crisis|theses:thesis|bases:basis|axes:axis|indices:index|appendices:appendix|matrices:matrix|vertices:vertex|fungi:fungus|nuclei:nucleus|radii:radius|stimuli:stimulus|syllabi:syllabus|alumni:alumnus|corpora:corpus|curricula:curriculum|formulae:formula|larvae:larva|nebulae:nebula|cacti:cactus|foci:focus|loci:locus|media:medium|data:datum|bacteria:bacterium|memoranda:memorandum|oases:oasis|diagnoses:diagnosis|emphases:emphasis|hypotheses:hypothesis|parentheses:parenthesis|syntheses:synthesis`;

// 规则还原会得到错误原形的形式
const extra = `united:unite|skiing:ski|skied:ski`;

function buildIrregular(list) {
  const table = {};
  // -s 形式（arises、seeks）已由规则处理，不收
  const add = (form, base) => {
    form = form.toLowerCase(); base = base.toLowerCase();
    if (!list.has(base)) return;
    if (list.has(form)) return; // 形式本身是词条时原样命中更准
    table[form] = base;
  };
  verbs.split('|').forEach(v => { const p = v.split(':'); add(p[1], p[0]); add(p[2], p[0]); });
  plural.split('|').forEach(v => { const p = v.split(':'); add(p[0], p[1]); });
  extra.split('|').forEach(v => { const p = v.split(':'); add(p[0], p[1]); });
  return table;
}

function loadList(file) {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync(file, 'utf8') + ';this.__v=EMBEDDED_VOCABULARY', ctx);
  return ctx.__v;
}

module.exports = { buildIrregular, loadList };

if (require.main === module) {
  const words = loadList(process.argv[2] || path.join(__dirname, '..', 'data', 'cet6-words.js')).map(x => x.word);
  const table = buildIrregular(new Set(words));
  console.log('// ' + Object.keys(table).length + ' entries');
  console.log(JSON.stringify(table));
}
