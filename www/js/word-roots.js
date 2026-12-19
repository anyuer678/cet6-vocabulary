'use strict';

/* ============ 词根词缀拆解：单词弹窗里显示常见前缀 / 词根 / 后缀 ============ */

/* 下面三张表是自编数据：只收常见的英语构词成分和简短的汉语含义，不是完整词典，也不作词源考证 */
var ROOT_PREFIX = [
    ['counter', '反；对应'], ['contra', '相反'], ['super', '上；超过'], ['inter', '在…之间'], ['intra', '在…之内'],
    ['trans', '穿过；转变'], ['under', '在下；不足'], ['extra', '在外；超出'], ['micro', '微小'], ['macro', '宏大'],
    ['multi', '多'], ['semi', '半'], ['tele', '远'], ['anti', '反对'], ['auto', '自己'],
    ['over', '过度；在上'], ['post', '后'], ['fore', '前；预先'], ['non', '非'], ['mis', '错；坏'],
    ['pre', '前；预先'], ['pro', '向前；支持'], ['sub', '下；次'], ['dis', '不；分开'], ['out', '外；超过'],
    ['uni', '单一'], ['mono', '单一'], ['mal', '坏；恶'], ['bene', '好'], ['mid', '中间'],
    ['bio', '生命'], ['co', '共同'], ['com', '共同；一起'], ['con', '共同；一起'], ['col', '共同'],
    ['cor', '共同'], ['ex', '向外；出'], ['de', '向下；去除'], ['re', '再；回'], ['in', '不；向内'],
    ['im', '不；向内'], ['il', '不'], ['ir', '不'], ['en', '使…'], ['em', '使…'], ['bi', '二；双'],
    ['tri', '三']
];

var ROOT_SUFFIX = [
    ['ology', '学科'], ['ation', '行为；过程'], ['ition', '行为；状态'], ['ment', '行为；结果'], ['ness', '性质；状态'],
    ['ship', '身份；状态'], ['hood', '身份；状态'], ['ward', '朝…方向'], ['wise', '以…方式'], ['less', '无…的'],
    ['able', '能…的；可…的'], ['ible', '可…的'], ['ance', '性质；行为'], ['ence', '性质；行为'], ['tion', '行为；状态'],
    ['sion', '行为；状态'], ['ious', '多…的'], ['ical', '…的'], ['logy', '学科'], ['dom', '状态；领域'],
    ['ist', '…者；人'], ['ism', '主义；学说'], ['ity', '性质；状态'], ['ful', '充满…的'], ['ous', '多…的；有…性质的'],
    ['ive', '有…性质的'], ['ize', '使…化'], ['ise', '使…化'], ['ify', '使…'], ['ate', '使…；…的'],
    ['ant', '…的；…者'], ['ent', '…的；…者'], ['ary', '与…有关的'], ['ory', '与…有关的'], ['ure', '行为；结果'],
    ['age', '行为；状态'], ['ish', '略…的'], ['ial', '与…有关的'], ['ion', '行为；状态'], ['fy', '使…'],
    ['ly', '以…方式；…的'], ['al', '与…有关的'], ['ic', '与…有关的'], ['en', '使…'], ['ty', '性质；状态'],
    ['er', '…者；…的'], ['or', '…者；…物']
];

var ROOT_BASE = [
    ['struct', '建造'], ['spect', '看'], ['dict', '说'], ['duct', '引导'], ['duc', '引导'], ['port', '运；拿'],
    ['form', '形状'], ['miss', '送；派'], ['script', '写'], ['scrib', '写'], ['ject', '投；扔'],
    ['tract', '拉；拖'], ['vert', '转'], ['vers', '转'], ['volv', '滚；转'], ['graph', '写；画'],
    ['gram', '写；画'], ['phon', '声音'], ['log', '说；学问'], ['geo', '地；地球'], ['cred', '相信'],
    ['fect', '做；制造'], ['fact', '做；制造'], ['fic', '做；制造'], ['fac', '做；制造'], ['manu', '手'],
    ['mort', '死'], ['nat', '出生'], ['pend', '悬挂；称量'], ['pens', '悬挂；称量'], ['rupt', '破；裂'],
    ['sect', '切；割'], ['sent', '感觉'], ['sens', '感觉'], ['sequ', '跟随'], ['secut', '跟随'],
    ['sist', '站立'], ['stit', '站立；设立'], ['spir', '呼吸'], ['tain', '持；握'], ['tent', '持；容纳'],
    ['terr', '地'], ['vac', '空'], ['vent', '来'], ['ven', '来'], ['voc', '叫；声音'],
    ['vok', '叫；声音'], ['mot', '动'], ['mov', '动'], ['cogn', '知道'], ['gnos', '知道'],
    ['cept', '拿；抓'], ['capt', '拿；抓'], ['cip', '拿；抓'], ['cap', '拿；抓'], ['grad', '走；步'],
    ['gress', '走；步'], ['lect', '读；选'], ['leg', '读；选'], ['luc', '光'], ['lum', '光'],
    ['mand', '命令'], ['mend', '委托'], ['path', '感觉；病'], ['plic', '折；叠'], ['ply', '折；叠'],
    ['prim', '第一'], ['solv', '松开'], ['solut', '松开'], ['son', '声音'], ['term', '界限；结束'],
    ['tort', '扭'], ['nov', '新'], ['cid', '切；落'], ['cis', '切'], ['clud', '关闭'],
    ['clus', '关闭'], ['cur', '跑；流'], ['curs', '跑'], ['fer', '带；拿'], ['flu', '流'],
    ['gener', '出生；产生'], ['gen', '出生；产生'], ['hospit', '客人'], ['liber', '自由'], ['liter', '文字'], ['loc', '地方'],
    ['loqu', '说'], ['magn', '大'], ['mar', '海'], ['med', '中间'], ['memor', '记忆'],
    ['meter', '测量'], ['migr', '迁移'], ['mir', '惊奇'], ['nect', '连接'], ['nom', '名字'],
    ['norm', '规范'], ['not', '标记'], ['nounce', '说；报告'], ['oper', '工作'], ['opt', '选择'],
    ['ora', '说；嘴'], ['orig', '起源'], ['pater', '父亲'], ['patri', '祖国'], ['ped', '脚'],
    ['pel', '推'], ['puls', '推'], ['photo', '光'], ['polit', '城市；政治'], ['popul', '人民'],
    ['pos', '放置'], ['posit', '放置'], ['pot', '能力'], ['press', '压'], ['priv', '私人'],
    ['prob', '证明'], ['psych', '心理'], ['quir', '问'], ['quest', '问'], ['rect', '直；正'],
    ['reg', '统治；规则'], ['rog', '问；要求'], ['sacr', '神圣'], ['sal', '盐'], ['sat', '足够'],
    ['sci', '知道'], ['scope', '看；范围'], ['simil', '相似'], ['soci', '社会；同伴'], ['sol', '太阳；独自'],
    ['spec', '看'], ['string', '拉紧'], ['techn', '技术'], ['tempor', '时间'], ['tend', '伸展'],
    ['tens', '伸展'], ['terra', '地'], ['test', '证明'], ['text', '编织'], ['theo', '神'],
    ['toler', '忍受'], ['urb', '城市'], ['val', '价值；强'], ['verb', '词'], ['vest', '衣服'],
    ['via', '路'], ['vinc', '征服'], ['viv', '活'], ['vol', '意愿'], ['vor', '吃'],
    ['zo', '动物'], ['numer', '数'], ['pract', '做；实践'], ['put', '思考；计算'], ['cid', '落；切'],
    ['cad', '落'], ['cas', '落'], ['dyn', '力'], ['hydr', '水'], ['mob', '动'],
    ['mut', '改变'], ['nov', '新'], ['paci', '和平'], ['par', '相等；准备'], ['pass', '感情；通过'],
    ['pat', '感情；忍受'], ['phil', '爱'], ['poli', '城市'], ['port', '运；拿'], ['preci', '价值'],
    ['sper', '希望'], ['stell', '星'], ['tail', '切'], ['tact', '接触'], ['twin', '二'],
    ['vac', '空'], ['vad', '走'], ['vas', '走'], ['vent', '风；来'], ['ver', '真实'], ['vid', '看'],
    ['vis', '看'], ['vit', '生命'], ['voc', '叫；声音']
];

/* 规则能拆开、但实际不是这个意思的词，人工排除（自编数据） */
var ROOT_STOP = {
    anticipate: 1, decade: 1, delegate: 1, depot: 1, devise: 1, face: 1, interface: 1, inventory: 1,
    invitation: 1, legation: 1, medal: 1, optical: 1, parish: 1, practitioner: 1, preface: 1,
    revere: 1, roger: 1, optic: 1, spiral: 1, terrify: 1, console: 1, input: 1, output: 1, upset: 1,
    indeed: 1, inner: 1, invite: 1, interest: 1, internal: 1, interval: 1, into: 1, issue: 1,
    island: 1, item: 1, idea: 1, direct: 1, direction: 1, director: 1, dinner: 1, differ: 1,
    difficult: 1, digest: 1, digital: 1, distant: 1, distinct: 1, district: 1, disturb: 1,
    diverse: 1, offer: 1, office: 1, officer: 1, often: 1, order: 1, organ: 1, other: 1,
    cover: 1, discover: 1, reveal: 1, deliver: 1, develop: 1, device: 1, devil: 1, devote: 1,
    prevent: 1, invent: 1, student: 1, studio: 1, study: 1, stupid: 1, style: 1, major: 1,
    minor: 1, manner: 1, matter: 1, mature: 1, native: 1, person: 1, parent: 1, proper: 1,
    purpose: 1, suppose: 1, pretty: 1, price: 1, pride: 1, prime: 1, print: 1, prison: 1,
    prize: 1, problem: 1, process: 1, promise: 1, public: 1, result: 1, reduce: 1, refuse: 1,
    relax: 1, remain: 1, remark: 1, remind: 1, repair: 1, request: 1, require: 1, rescue: 1,
    research: 1, resource: 1, reward: 1, rhythm: 1, robot: 1, romantic: 1, rubber: 1, rural: 1,
    season: 1, second: 1, secure: 1, seldom: 1, sentence: 1, series: 1, serious: 1, serve: 1,
    service: 1, settle: 1, several: 1, simple: 1, single: 1, sister: 1, solid: 1, solve: 1,
    sorrow: 1, source: 1, species: 1, sponsor: 1, stable: 1, standard: 1, start: 1, station: 1,
    statue: 1, status: 1, steady: 1, stomach: 1, strange: 1, strategy: 1, stress: 1, strict: 1,
    strong: 1, struggle: 1, stubborn: 1, suffer: 1, suggest: 1, summary: 1, summer: 1, supply: 1,
    surface: 1, surprise: 1, surround: 1, survey: 1, survive: 1, talent: 1, target: 1, teacher: 1,
    tell: 1, temple: 1, tender: 1, terrible: 1, terror: 1, theater: 1, theory: 1, therapy: 1,
    therefore: 1, thick: 1, thunder: 1, ticket: 1, tiger: 1, timber: 1, title: 1, tomato: 1,
    tomorrow: 1, tongue: 1, total: 1, touch: 1, tower: 1, town: 1, trade: 1, tradition: 1,
    traffic: 1, tragedy: 1, train: 1, trap: 1, travel: 1, treasure: 1, treat: 1, treaty: 1,
    tremble: 1, trend: 1, trial: 1, tribe: 1, trick: 1, trip: 1, triumph: 1, troop: 1, trouble: 1,
    trust: 1, truth: 1, tunnel: 1, turn: 1, twice: 1, twin: 1, type: 1, typical: 1, ugly: 1,
    uniform: 1, union: 1, unique: 1, unit: 1, unite: 1, universe: 1, university: 1, until: 1,
    unusual: 1, urge: 1, urgent: 1, useful: 1, usual: 1, usually: 1, valley: 1, value: 1,
    various: 1, variety: 1, vegetable: 1, vehicle: 1, venture: 1, version: 1, vertical: 1,
    vessel: 1, victory: 1, video: 1, view: 1, village: 1, violence: 1, violent: 1, virtue: 1,
    virus: 1, vocabulary: 1, voice: 1, volcano: 1, volume: 1, voluntary: 1, vote: 1, voyage: 1,
    wage: 1, wait: 1, wake: 1, walk: 1, wall: 1, wander: 1, want: 1, war: 1, warm: 1, warn: 1,
    wash: 1, waste: 1, watch: 1, water: 1, wave: 1, weak: 1, wealth: 1, weapon: 1, wear: 1,
    weather: 1, weave: 1, wedding: 1, week: 1, weight: 1, welcome: 1, welfare: 1, west: 1, wet: 1,
    wheel: 1, while: 1, whisper: 1, whistle: 1, white: 1, whole: 1, wide: 1, widow: 1, width: 1,
    wild: 1, will: 1, win: 1, wind: 1, window: 1, wine: 1, wing: 1, winter: 1, wipe: 1, wire: 1,
    wise: 1, wish: 1, wolf: 1, woman: 1, wonder: 1, wood: 1, wool: 1, word: 1, work: 1, world: 1,
    worm: 1, worry: 1, worse: 1, worship: 1, worth: 1, wound: 1, wrap: 1, wreck: 1, wrist: 1,
    write: 1, wrong: 1, yard: 1, year: 1, yellow: 1, yesterday: 1, yield: 1, young: 1, youth: 1,
    zebra: 1, zero: 1, zone: 1, zoom: 1, feel: 1, feet: 1, food: 1, good: 1, green: 1, group: 1,
    hand: 1, head: 1, hear: 1, help: 1, here: 1, high: 1, home: 1, hope: 1, hour: 1, house: 1,
    huge: 1, human: 1, hunt: 1, idea: 1, join: 1, joke: 1, keep: 1, kick: 1, kind: 1, king: 1,
    knee: 1, knife: 1, know: 1, lack: 1, lady: 1, lake: 1, land: 1, large: 1, last: 1, late: 1,
    laugh: 1, lead: 1, leaf: 1, lean: 1, learn: 1, leave: 1, left: 1, lend: 1, less: 1, life: 1,
    light: 1, like: 1, line: 1, link: 1, list: 1, live: 1, load: 1, loan: 1, lock: 1, long: 1,
    look: 1, lose: 1, loss: 1, loud: 1, love: 1, luck: 1, lunch: 1, machine: 1, mail: 1, main: 1,
    make: 1, male: 1, manage: 1, many: 1, mark: 1, market: 1, marry: 1, mass: 1, match: 1,
    meal: 1, mean: 1, meat: 1, meet: 1, member: 1, memory: 1, mend: 1, menu: 1, mess: 1, middle: 1,
    might: 1, mile: 1, milk: 1, mind: 1, mine: 1, minute: 1, miss: 1, mistake: 1, mix: 1, model: 1,
    modern: 1, moment: 1, money: 1, month: 1, mood: 1, moon: 1, more: 1, most: 1, mother: 1,
    mouth: 1, move: 1, movie: 1, much: 1, music: 1, must: 1, name: 1, near: 1, neck: 1, need: 1,
    never: 1, news: 1, next: 1, nice: 1, night: 1, nine: 1, noise: 1, none: 1, noon: 1, north: 1,
    nose: 1, note: 1, nothing: 1, notice: 1, now: 1, number: 1, nurse: 1, obey: 1, object: 1,
    ocean: 1, odd: 1, off: 1, oil: 1, old: 1, once: 1, one: 1, only: 1, open: 1, or: 1, order: 1,
    our: 1, out: 1, oven: 1, owe: 1, own: 1, page: 1, pain: 1, paint: 1, pair: 1, palace: 1,
    pale: 1, palm: 1, paper: 1, park: 1, part: 1, party: 1, pass: 1, past: 1, pay: 1, peace: 1,
    pen: 1, pencil: 1, people: 1, pepper: 1, per: 1, pet: 1, phone: 1, photo: 1, piano: 1,
    pick: 1, picture: 1, pie: 1, piece: 1, pig: 1, pink: 1, pipe: 1, place: 1, plan: 1, plant: 1,
    plate: 1, play: 1, please: 1, plenty: 1, pocket: 1, poem: 1, point: 1, police: 1, policy: 1,
    polite: 1, pool: 1, poor: 1, popular: 1, pork: 1, position: 1, possible: 1, tomato: 1, and: 1
};function rootFind(list, word, atStart) {
    var i, best = null;
    for (i = 0; i < list.length; i++) {
        var t = list[i][0];
        if (t.length > word.length - 3) continue;
        if (atStart ? word.indexOf(t) === 0 : word.slice(-t.length) === t) {
            if (!best || t.length > best[0].length) best = list[i];
        }
    }
    return best;
}

function rootMatchBase(stem) {
    var i, t, plain = stem.charAt(stem.length - 1) === 'e' ? stem.slice(0, -1) : '';
    for (i = 0; i < ROOT_BASE.length; i++) {
        t = ROOT_BASE[i][0];
        if (stem === t || (plain && plain === t)) return { text: stem, meaning: ROOT_BASE[i][1], kind: 'root' };
    }
    return null;
}

/* 把一个词拆成前缀 + 词根 / 词身 + 后缀；拆不出来返回 null */
function wordRootsAnalyze(word) {
    if (!word || word.length < 4 || /[^a-z]/.test(word)) return null;
    if (ROOT_STOP[word] === 1) return null;
    var rest = word, segs = [], i, hit, n = 0;
    for (i = 0; i < 2; i++) {
        hit = rootFind(ROOT_PREFIX, rest, true);
        if (!hit) break;
        segs.push({ text: rest.slice(0, hit[0].length) + '-', meaning: hit[1], kind: 'prefix' });
        rest = rest.slice(hit[0].length);
        n++;
    }
    var sfx = [];
    for (i = 0; i < 3; i++) {
        if (rootMatchBase(rest)) break;
        hit = rootFind(ROOT_SUFFIX, rest, false);
        if (!hit) break;
        sfx.unshift({ text: '-' + hit[0], meaning: hit[1], kind: 'suffix' });
        rest = rest.slice(0, rest.length - hit[0].length);
    }
    segs = segs.concat(sfx);
    if (!rest || rest.length < 3) return null;
    var base = rootMatchBase(rest);
    if (!base || segs.length < 1) return null;
    segs.splice(n, 0, base);
    return segs;
}

function rootEl(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
}

/* 单词弹窗里的「词根词缀」一栏 */
function renderWordRoots(word) {
    var box = $('wdRoots'), segs, i, row, chip;
    if (!box) return;
    box.innerHTML = '';
    segs = wordRootsAnalyze(word);
    if (!segs) { box.style.display = 'none'; return; }
    box.appendChild(rootEl('div', 'roots-title', '词根词缀'));
    row = rootEl('div', 'roots-row');
    for (i = 0; i < segs.length; i++) {
        if (i > 0) row.appendChild(rootEl('span', 'roots-plus', '+'));
        chip = rootEl('div', 'roots-seg roots-' + segs[i].kind);
        chip.appendChild(rootEl('span', 'roots-text', segs[i].text));
        chip.appendChild(rootEl('span', 'roots-meaning', segs[i].meaning));
        row.appendChild(chip);
    }
    box.appendChild(row);
    box.appendChild(rootEl('div', 'roots-note', '拆解为常见构词成分，仅供记词参考'));
    box.style.display = '';
}