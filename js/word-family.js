'use strict';

/* ============ 词族关联：单词弹窗里列出同词族的其它词（只从词库里找） ============ */

/* 直接加在词尾的后缀 */
var FAM_SUFFIXES = ['ly', 'ness', 'ment', 'ion', 'ition', 'ing', 'ed', 'er', 'or', 'al', 'ial', 'ally', 'ive', 'ous',
    'able', 'ible', 'ful', 'less', 'ish', 'ic', 'ate', 'ist', 'ism', 'dom', 'ship', 'hood', 'ure', 'ance', 'ence',
    'th', 'eer', 'ee', 'ery', 'y', 'fy', 'ize', 'ify', 'en', 'ature', 'ity'];

/* 词尾是 tail 时换成 add（如 abundant → abundance、sincere → sincerity） */
var FAM_ALT = [
    ['ant', 'ance'], ['ant', 'ancy'], ['ant', 'ate'], ['ant', 'ation'],
    ['ent', 'ence'], ['ent', 'ency'],
    ['ate', 'ation'], ['ate', 'ator'], ['ate', 'ative'], ['ive', 'ate'], ['acy', 'ate'],
    ['y', 'ic'], ['y', 'ical'], ['y', 'ial'], ['y', 'ize'], ['y', 'ify'], ['y', 'ist'], ['y', 'ety'], ['y', 'ious'],
    ['y', 'ily'], ['y', 'ihood'], ['ty', 'fy'],
    ['ic', 'ical'], ['ic', 'ify'], ['ical', 'ally'], ['al', 'ally'], ['al', 'ity'],
    ['ics', 'ical'], ['ics', 'icist'],
    ['le', 'ility'], ['le', 'licity'], ['le', 'ify'], ['le', 'lize'], ['le', 'ilize'], ['le', 'ly'], ['le', 'lly'],
    ['le', 'ulate'], ['le', 'lance'],
    ['ous', 'osity'], ['erous', 'erity'], ['ious', 'iety'],
    ['de', 'sion'], ['d', 'sion'], ['t', 'sion'], ['d', 'tion'], ['mit', 'mission'], ['ish', 'iture'],
    ['ce', 'tial'], ['ce', 'cial'], ['sm', 'cal'], ['um', 'imize'], ['is', 'yze'], ['is', 'yse'], ['is', 'ize'],
    ['or', 'ify'], ['or', 'ery'], ['re', 'rity'],
    ['e', 'en'], ['e', 'dom'], ['e', 'th'], ['de', 'dth']
];

/* 按规则能拼出来、但实际不是一族的，人工排除（自编数据，逐对核对过）：
   多数是拼写巧合、词义无关；少数只同词根、词义相去太远（verse/version、grave/gravity） */
var FAM_STOP = {
    cape: ['capable'], core: ['coral'], cult: ['culture'], mate: ['mature'], miner: ['mineral'], mist: ['mission'],
    pace: ['pacify'], pole: ['polish'], rat: ['ration', 'rating'], rip: ['ripen'], boo: ['booth'], ham: ['hammer'],
    sand: ['sandal'], mire: ['mirth'], grate: ['grateful', 'gratify'], complex: ['complexion'], format: ['formation'],
    brand: ['brandish', 'brandy'], diverse: ['diversion'], poll: ['pollen'], pond: ['ponder'], process: ['procession'],
    surge: ['surgery'], trait: ['traitor'], wit: ['witness'], gut: ['gutter'], lad: ['laden'], log: ['logic'],
    mode: ['modify'], paste: ['pasture'], rot: ['rotate'], rub: ['ruby'], sob: ['sober'], tact: ['tactic'],
    van: ['vanish', 'vanity'], verse: ['version'], cord: ['cordial'], fig: ['figure'], flour: ['flourish'],
    fore: ['forth'], hoe: ['hoist'], hum: ['humor'], intern: ['internal'], marsh: ['marshal'], opt: ['optic'],
    pan: ['panic'], sew: ['sewer'], sire: ['siren'], tend: ['tension', 'tender'], tin: ['tiny'], ware: ['wary'],
    whisk: ['whisky'], buff: ['buffer'], convent: ['convention'], converse: ['conversion'], crate: ['crater'],
    den: ['denial', 'deny'], bull: ['bully'], char: ['charity'], colon: ['colonial', 'colony'], fin: ['finance'],
    fur: ['fury'], inn: ['inner', 'innate'], liter: ['literal'], vent: ['venture'], universe: ['university'],
    casual: ['casualty'], hospital: ['hospitality'], instant: ['instance'], station: ['stationery'], dear: ['dearth'],
    tide: ['tidy'], feat: ['feature'], stock: ['stocking'], sauce: ['saucer'], advent: ['adventure'],
    integral: ['integrity'], grave: ['gravity'], temper: ['temperate'], subside: ['subsidy'],
    republic: ['republ']
};

/* 无原型的空对象：词库里的 constructor 这类词不会误命中 Object.prototype 上的成员 */
function famMap() {
    return Object.create(null);
}

function famHas(map, key) {
    return Object.prototype.hasOwnProperty.call(map, key);
}

function famStopped(a, b) {
    return (famHas(FAM_STOP, a) && FAM_STOP[a].indexOf(b) !== -1) || (famHas(FAM_STOP, b) && FAM_STOP[b].indexOf(a) !== -1);
}

var famIndex = null;
var famPos = null;
var famSize = -1;

/* 词尾是不是「辅音 + 元音 + 辅音」：加后缀时要双写最后一个字母（run → runner） */
function famIsCvc(word) {
    var n = word.length;
    return n >= 3 && !/[aeiou]/.test(word.charAt(n - 3)) && /[aeiou]/.test(word.charAt(n - 2)) &&
        !/[aeiouwxy]/.test(word.charAt(n - 1));
}

/* base 加后缀 sfx 的几种拼法：直接加、去 e 再加、y 变 i、双写辅音 */
function famForms(base, sfx) {
    var out = [base + sfx], n = base.length, last = base.charAt(n - 1);
    if (last === 'e') out.push(base.slice(0, -1) + sfx);
    if (last === 'y' && n >= 2 && !/[aeiou]/.test(base.charAt(n - 2)) && /^(ed|er|es)$/.test(sfx)) out.push(base.slice(0, -1) + 'i' + sfx);
    if (famIsCvc(base) && /^(ed|er|ing|ery)$/.test(sfx)) out.push(base + last + sfx);
    return out;
}

/* word 在词库里能按规则连到的同族词 */
function famPartners(word, set) {
    var out = [], i, j, forms, tail;
    for (i = 0; i < FAM_SUFFIXES.length; i++) {
        forms = famForms(word, FAM_SUFFIXES[i]);
        for (j = 0; j < forms.length; j++) if (forms[j] !== word && famHas(set, forms[j])) out.push(forms[j]);
    }
    for (i = 0; i < FAM_ALT.length; i++) {
        tail = FAM_ALT[i][0];
        if (word.length - tail.length < 3 || word.slice(-tail.length) !== tail) continue;
        var head = word.slice(0, word.length - tail.length) + FAM_ALT[i][1];
        if (head !== word && famHas(set, head)) out.push(head);
    }
    return out;
}

function famBuild() {
    var set = famMap(), words = [], parent = famMap(), groups = famMap(), i, j, partners, a, b;
    famPos = famMap();
    for (i = 0; i < vocabulary.length; i++) {
        set[vocabulary[i].word] = true;
        words.push(vocabulary[i].word);
        parent[vocabulary[i].word] = vocabulary[i].word;
        famPos[vocabulary[i].word] = vocabulary[i].pos || '';
    }
    function root(x) {
        while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }
    for (i = 0; i < words.length; i++) {
        partners = famPartners(words[i], set);
        for (j = 0; j < partners.length; j++) {
            if (famStopped(words[i], partners[j])) continue;
            a = root(words[i]);
            b = root(partners[j]);
            if (a !== b) parent[b] = a;
        }
    }
    for (i = 0; i < words.length; i++) {
        a = root(words[i]);
        if (!groups[a]) groups[a] = [];
        groups[a].push(words[i]);
    }
    famIndex = famMap();
    for (a in groups) {
        if (groups[a].length < 2) continue;
        groups[a].sort();
        for (j = 0; j < groups[a].length; j++) famIndex[groups[a][j]] = groups[a];
    }
    famSize = vocabulary.length;
    return famIndex;
}

/* 一个词的整个词族（含它自己，按字母序）；词库变了会重算 */
function wordFamily(word) {
    if (!famIndex || famSize !== vocabulary.length) famBuild();
    return famHas(famIndex, word) ? famIndex[word] : null;
}

function famStatus(word) {
    var i;
    for (i = 0; i < errorWords.length; i++) if (errorWords[i].word === word) return 'wrong';
    return masteredWords.indexOf(word) !== -1 ? 'mastered' : 'new';
}

function famEl(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
}

/* 单词弹窗里的「同族词」一栏 */
function renderWordFamily(word) {
    var box = $('wdFamily'), family = wordFamily(word), i, chip, current;
    if (!box) return;
    box.innerHTML = '';
    if (!family) { box.style.display = 'none'; return; }
    box.appendChild(famEl('div', 'fam-title', '同族词'));
    var list = famEl('div', 'fam-list');
    for (i = 0; i < family.length; i++) {
        current = family[i] === word;
        chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'fam-chip fam-' + famStatus(family[i]) + (current ? ' fam-current' : '');
        chip.appendChild(document.createTextNode(family[i]));
        if (famPos[family[i]]) chip.appendChild(famEl('span', 'fam-pos', famPos[family[i]]));
        if (!current) {
            chip.onclick = (function(w) {
                return function(e) { e.stopPropagation(); showWordDetail(w); };
            })(family[i]);
        }
        list.appendChild(chip);
    }
    box.appendChild(list);
    box.style.display = '';
}
