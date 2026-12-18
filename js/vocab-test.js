'use strict';

/* ============ 词汇量测评：分层抽样出四选一题，估算认识的六级词汇量 ============ */

var VT_STORE_KEY = 'cet6_vocab_test';
var VT_LEVELS = [['easy', '基础'], ['medium', '进阶'], ['hard', '高难']];
/* 每层各抽几题，共 20 题 */
var VT_QUOTA = { easy: 6, medium: 7, hard: 7 };
var vtState = null;

function vtEl(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
}

function vtLoad() {
    try {
        var list = JSON.parse(localStorage.getItem(VT_STORE_KEY) || '[]');
        return Array.isArray(list) ? list : [];
    } catch (e) {
        return [];
    }
}

function vtSave(list) {
    try { localStorage.setItem(VT_STORE_KEY, JSON.stringify(list.slice(0, 30))); } catch (e) {}
}

function vtPools() {
    var pools = { easy: [], medium: [], hard: [] }, i;
    for (i = 0; i < vocabulary.length; i++) pools[getDifficulty(vocabulary[i].word)].push(vocabulary[i]);
    return pools;
}

/* 从数组里不放回地抽 n 个 */
function vtSample(arr, n) {
    var copy = arr.slice(), out = [];
    while (out.length < n && copy.length) out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
    return out;
}

function vtLevelName(level) {
    for (var i = 0; i < VT_LEVELS.length; i++) if (VT_LEVELS[i][0] === level) return VT_LEVELS[i][1];
    return level;
}

/* 释义按标点拆成一个个意思，去掉结尾的「的 / 地」，用来比较两条释义 */
function vtSegments(def) {
    return String(def || '').split(/[；;，,、\/\s（）()]+/).map(function(s) { return s.replace(/[的地]+$/, ''); }).filter(function(s) { return s.length >= 2; });
}

/* 两条释义算不算近义：相同、互相包含，或者有一个意思分段相同（如「加强；加固」和「加强；增强」） */
function vtSimilar(a, b) {
    var sa = vtSegments(a), sb = vtSegments(b), i, j;
    if (!a || !b) return false;
    if (a.indexOf(b) !== -1 || b.indexOf(a) !== -1) return true;
    for (i = 0; i < sa.length; i++) for (j = 0; j < sb.length; j++) if (sa[i] === sb[j]) return true;
    return false;
}

function vtBuildQuestions() {
    var pools = vtPools(), questions = [], i, j, picked, entry, level, far, others;
    for (i = 0; i < VT_LEVELS.length; i++) {
        level = VT_LEVELS[i][0];
        picked = vtSample(pools[level], VT_QUOTA[level]);
        for (j = 0; j < picked.length; j++) {
            entry = picked[j];
            // 干扰项从同一难度层里取，并且不能和正确释义近义；挑不出 3 个时退回到只要求释义不重复
            far = pools[level].filter(function(w) { return w.word !== entry.word && !vtSimilar(w.definition, entry.definition); });
            others = pools[level].filter(function(w) { return w.word !== entry.word && w.definition !== entry.definition; });
            others = vtSample(others.length > far.length ? others : far, 3);
            if (others.length < 3) continue;
            questions.push({
                level: level,
                entry: entry,
                options: vtSample(others.concat([entry]), others.length + 1)
            });
        }
    }
    return vtSample(questions, questions.length);
}

/* 按层估算认识的词数：四个选项里猜，对一错三，所以按答错题数的三分之一扣掉蒙对的 */
function vtEstimate(answers, pools) {
    var by = {}, i, key, est = 0;
    for (i = 0; i < VT_LEVELS.length; i++) {
        key = VT_LEVELS[i][0];
        by[key] = { right: 0, wrong: 0, unknown: 0, asked: 0, pool: pools[key].length, est: 0 };
    }
    for (i = 0; i < answers.length; i++) {
        key = answers[i].level;
        by[key][answers[i].status]++;
        by[key].asked++;
    }
    for (i = 0; i < VT_LEVELS.length; i++) {
        key = VT_LEVELS[i][0];
        if (by[key].asked) by[key].est = by[key].pool * Math.max(0, by[key].right - by[key].wrong / 3) / by[key].asked;
        est += by[key].est;
    }
    return { by: by, est: Math.round(est / 10) * 10 };
}

function vtNum(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function vtDate(iso) {
    var d = new Date(iso);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

/* 估算值占词库的比例，文案是自编的 */
function vtComment(pct) {
    if (pct >= 85) return '覆盖面已经很全，重点放在错词和易混词上';
    if (pct >= 60) return '主体已经掌握，接着补高难层的词';
    if (pct >= 30) return '有了一定基础，按词库顺序系统过一遍';
    return '刚起步，先从基础层的词学起';
}

function vtShow(view) {
    $('vtHome').style.display = view === 'home' ? '' : 'none';
    $('vtQuiz').style.display = view === 'quiz' ? '' : 'none';
    $('vtResult').style.display = view === 'result' ? '' : 'none';
    if (view !== 'result') $('vtResult').innerHTML = '';
}

function vtOpen() {
    vtState = null;
    switchTab('vocabtest');
    vtShow('home');
    vtRenderHome();
    window.scrollTo(0, 0);
}

function vtBack() {
    vtState = null;
    switchTab('stats');
}

function vtRenderHome() {
    var history = vtLoad(), last = history[0], box = $('vtHistory'), i, rec, older, row, delta, pct;
    $('vtLastResult').innerHTML = '';
    if (last) {
        pct = Math.round(last.est / last.pool * 100);
        $('vtLastResult').appendChild(vtEl('div', 'text-sm text-gray-500 mt-2', '上次测评（' + vtDate(last.time) + '）：约 ' + vtNum(last.est) + ' 词，占词库 ' + pct + '%'));
    }
    box.innerHTML = '';
    $('vtHistoryCard').style.display = history.length ? '' : 'none';
    for (i = 0; i < history.length; i++) {
        rec = history[i];
        older = history[i + 1];
        pct = Math.round(rec.est / rec.pool * 100);
        row = vtEl('div', 'vt-history-row');
        row.appendChild(vtEl('span', 'vt-history-time', vtDate(rec.time)));
        row.appendChild(vtEl('span', 'vt-history-est', '约 ' + vtNum(rec.est) + ' 词 · ' + pct + '%'));
        if (older) {
            delta = rec.est - older.est;
            row.appendChild(vtEl('span', 'vt-history-delta' + (delta >= 0 ? ' vt-up' : ' vt-down'), (delta >= 0 ? '+' : '') + delta));
        }
        box.appendChild(row);
    }
}

function vtStart() {
    vtState = { questions: vtBuildQuestions(), index: 0, answers: [], answered: false };
    vtShow('quiz');
    vtRenderQuestion();
    window.scrollTo(0, 0);
}

function vtRenderQuestion() {
    var q = vtState.questions[vtState.index], n = vtState.questions.length, box = $('vtOptions'), i, btn;
    $('vtProgressText').textContent = (vtState.index + 1) + ' / ' + n;
    $('vtProgressFill').style.width = (vtState.index / n * 100) + '%';
    $('vtLevelTag').textContent = vtLevelName(q.level) + '层';
    $('vtWord').textContent = q.entry.word;
    box.innerHTML = '';
    for (i = 0; i < q.options.length; i++) {
        btn = vtEl('button', 'vt-option', q.options[i].definition);
        btn.type = 'button';
        btn.setAttribute('data-word', q.options[i].word);
        btn.onclick = (function(word) { return function() { vtAnswer(word); }; })(q.options[i].word);
        box.appendChild(btn);
    }
    $('vtUnknownBtn').disabled = false;
    $('vtNextBtn').style.display = 'none';
}

/* word 为 null 表示点了「不认识」 */
function vtAnswer(word) {
    var q, right, btns, i;
    if (!vtState || vtState.answered) return;
    q = vtState.questions[vtState.index];
    right = word !== null && word === q.entry.word;
    vtState.answered = true;
    vtState.answers.push({ level: q.level, status: word === null ? 'unknown' : (right ? 'right' : 'wrong') });
    btns = $('vtOptions').children;
    for (i = 0; i < btns.length; i++) {
        btns[i].disabled = true;
        if (btns[i].getAttribute('data-word') === q.entry.word) btns[i].className = 'vt-option vt-right';
        else if (btns[i].getAttribute('data-word') === word) btns[i].className = 'vt-option vt-wrong';
    }
    $('vtUnknownBtn').disabled = true;
    $('vtNextBtn').textContent = vtState.index + 1 >= vtState.questions.length ? '查看结果' : '下一题';
    $('vtNextBtn').style.display = '';
}

function vtUnknown() {
    vtAnswer(null);
}

function vtNext() {
    if (!vtState || !vtState.answered) return;
    vtState.answered = false;
    vtState.index++;
    if (vtState.index >= vtState.questions.length) { vtFinish(); return; }
    vtRenderQuestion();
    window.scrollTo(0, 0);
}

function vtSpeak() {
    if (vtState) speakWord(vtState.questions[vtState.index].entry.word);
}

function vtFinish() {
    var pools = vtPools(), tally = { right: 0, wrong: 0, unknown: 0 }, result = vtEstimate(vtState.answers, pools), history = vtLoad(), i;
    for (i = 0; i < vtState.answers.length; i++) tally[vtState.answers[i].status]++;
    var record = {
        time: new Date().toISOString(), est: result.est, pool: vocabulary.length,
        right: tally.right, wrong: tally.wrong, unknown: tally.unknown, count: vtState.answers.length, by: result.by
    };
    var prev = history.length ? history[0] : null;
    history.unshift(record);
    vtSave(history);
    vtState = null;
    vtShow('result');
    vtRenderResult(record, prev);
    vtRefreshStatsCard(record);
    window.scrollTo(0, 0);
}

function vtRenderResult(rec, prev) {
    var box = $('vtResult'), pct = Math.round(rec.est / rec.pool * 100), card, i, key, row, fill, delta;
    box.innerHTML = '';
    card = vtEl('div', 'card mb-4');
    card.appendChild(vtEl('div', 'text-sm text-gray-500', '估算认识的六级词汇'));
    card.appendChild(vtEl('div', 'vt-est', '约 ' + vtNum(rec.est) + ' 词'));
    card.appendChild(vtEl('div', 'text-sm text-gray-500', '占词库 ' + vtNum(rec.pool) + ' 词的 ' + pct + '% · ' + vtComment(pct)));
    card.appendChild(vtEl('div', 'text-xs text-gray-400 mt-2', '只抽了 ' + rec.count + ' 题，估算有抽样误差（大约上下几百个词），多测几次看趋势更可靠'));
    box.appendChild(card);

    card = vtEl('div', 'card mb-4');
    card.appendChild(vtEl('h3', 'font-semibold mb-2', '各难度层'));
    for (i = 0; i < VT_LEVELS.length; i++) {
        key = VT_LEVELS[i][0];
        row = vtEl('div', 'vt-row');
        row.appendChild(vtEl('span', 'vt-row-name', vtLevelName(key)));
        var bar = vtEl('span', 'vt-bar');
        fill = vtEl('span', 'vt-fill');
        fill.style.width = Math.min(100, rec.by[key].est / rec.by[key].pool * 100) + '%';
        bar.appendChild(fill);
        row.appendChild(bar);
        row.appendChild(vtEl('span', 'vt-row-num', Math.round(rec.by[key].est / rec.by[key].pool * 100) + '%'));
        card.appendChild(row);
    }
    card.appendChild(vtEl('div', 'text-sm text-gray-500 mt-3', '本次 ' + rec.count + ' 题：答对 ' + rec.right + ' · 答错 ' + rec.wrong + ' · 不认识 ' + rec.unknown));
    box.appendChild(card);

    card = vtEl('div', 'card mb-4');
    if (prev) {
        delta = rec.est - prev.est;
        card.appendChild(vtEl('div', 'text-sm', '比上次（' + vtDate(prev.time) + '）' + (delta >= 0 ? '多' : '少') + ' 约 ' + vtNum(Math.abs(delta)) + ' 词'));
    } else {
        card.appendChild(vtEl('div', 'text-sm text-gray-500', '这是第一次测评。过几天再测一次，这里会显示变化。'));
    }
    box.appendChild(card);

    var actions = vtEl('div', 'flex gap-2 flex-wrap');
    var again = vtEl('button', 'btn btn-primary', '再测一次');
    again.type = 'button';
    again.onclick = vtStart;
    actions.appendChild(again);
    var back = vtEl('button', 'btn btn-outline', '返回统计');
    back.type = 'button';
    back.onclick = vtBack;
    actions.appendChild(back);
    box.appendChild(actions);
}

/* 统计页那张卡片上的文字 */
function vtRefreshStatsCard(rec) {
    var el = $('vtStatsText');
    if (!el) return;
    if (!rec) rec = vtLoad()[0];
    el.textContent = rec ? '上次测评：约 ' + vtNum(rec.est) + ' 词，占词库 ' + Math.round(rec.est / rec.pool * 100) + '%。再测一次看变化' : '20 道四选一题，大约 3 分钟，估算你认识的六级词汇量';
}

vtRefreshStatsCard();
