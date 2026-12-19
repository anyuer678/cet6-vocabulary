var spellModeStats = { total: 0, correct: 0 };
var spellModeScope = 'new';
var spellModeRoundWrong = [];
var spellModeRoundPrev = 'new';

function spellModeHasScope(scope) {
    return !!spellModePoolFor(scope, vocabulary).length;
}

function spellModePoolFor(scope, all) {
    var list = all || [], out = [], i, j, word;
    if (scope === 'round') {
        for (i = 0; i < list.length; i++) {
            if (spellModeRoundWrong.indexOf(list[i].word) !== -1) out.push(list[i]);
        }
        return out;
    }
    if (scope === 'wrong') {
        for (i = 0; i < list.length; i++) {
            word = list[i].word;
            for (j = 0; j < errorWords.length; j++) {
                if (errorWords[j] && errorWords[j].word === word) { out.push(list[i]); break; }
            }
        }
        return out;
    }
    if (scope === 'favorite') {
        for (i = 0; i < list.length; i++) {
            if (favoriteWords.indexOf(list[i].word) !== -1) out.push(list[i]);
        }
        return out;
    }
    for (i = 0; i < list.length; i++) {
        if (masteredWords.indexOf(list[i].word) === -1) out.push(list[i]);
    }
    return out;
}

function spellModeLeaveRound() {
    var prev = spellModeRoundPrev;
    if (prev !== 'new' && prev !== 'wrong' && prev !== 'favorite') prev = 'new';
    if (!spellModeHasScope(prev)) prev = 'new';
    spellModeScope = prev;
    spellModeRoundPrev = 'new';
    spellModeStats = { total: 0, correct: 0 };
    spellModeRenderScope();
    spellModeRenderRoundList();
    renderSpellModeStats();
    showToast('本轮错词都练对了，已回到原范围', 'success');
}

function spellModePool(all) {
    if (spellModeScope === 'round') {
        var roundPool = spellModePoolFor('round', all);
        if (!roundPool.length) {
            spellModeLeaveRound();
            return spellModePoolFor(spellModeScope, all);
        }
        return roundPool;
    }
    return spellModePoolFor(spellModeScope, all);
}

function spellModeOpenRoundWord(word) {
    if (typeof showWordDetail === 'function') showWordDetail(word);
}

function spellModeRenderRoundList() {
    var el = document.getElementById('spellRoundList');
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
    if (!spellModeRoundWrong.length) {
        el.style.display = 'none';
        return;
    }
    el.style.display = 'flex';
    var label = document.createElement('span');
    label.className = 'spell-round-label';
    label.textContent = '本轮错词（点词看详情）';
    el.appendChild(label);
    for (var i = 0; i < spellModeRoundWrong.length; i++) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'spell-round-item';
        btn.textContent = spellModeRoundWrong[i];
        btn.setAttribute('data-word', spellModeRoundWrong[i]);
        (function(w) {
            btn.addEventListener('click', function() { spellModeOpenRoundWord(w); });
        })(spellModeRoundWrong[i]);
        el.appendChild(btn);
    }
    var favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'spell-round-fav';
    favBtn.textContent = '全部收藏';
    favBtn.disabled = spellModeRoundUnfav().length === 0;
    favBtn.addEventListener('click', spellModeFavoriteRound);
    el.appendChild(favBtn);
}

function spellModeRoundUnfav() {
    var out = [], i;
    for (i = 0; i < spellModeRoundWrong.length; i++) {
        if (favoriteWords.indexOf(spellModeRoundWrong[i]) === -1) out.push(spellModeRoundWrong[i]);
    }
    return out;
}

function spellModeFavoriteRound() {
    var todo = spellModeRoundUnfav(), i;
    if (!todo.length) {
        showToast('本轮错词都已收藏', 'info');
        return;
    }
    for (i = 0; i < todo.length; i++) favoriteWords.push(todo[i]);
    if (typeof saveData === 'function') saveData();
    showToast('已收藏本轮错词 ' + todo.length + ' 个', 'success');
    spellModeRenderRoundList();
}

function spellModeRenderScope() {
    var ids = { 'new': 'spellScopeNew', 'wrong': 'spellScopeWrong', 'favorite': 'spellScopeFavorite', 'round': 'spellScopeRound' };
    for (var key in ids) {
        var el = document.getElementById(ids[key]);
        if (el) el.classList.toggle('active', key === spellModeScope);
    }
}

function spellModeSetScope(scope) {
    if (scope !== 'new' && scope !== 'wrong' && scope !== 'favorite' && scope !== 'round') return;
    if (scope === spellModeScope) return;
    if (!spellModeHasScope(scope)) {
        if (scope === 'wrong') showToast('错词本里还没有单词', 'info');
        else if (scope === 'favorite') showToast('收藏里还没有单词', 'info');
        else if (scope === 'round') showToast('本轮还没有答错的词', 'info');
        return;
    }
    if (spellModeScope !== 'round') spellModeRoundPrev = spellModeScope;
    spellModeScope = scope;
    spellModeStats = { total: 0, correct: 0 };
    spellModeRenderScope();
    renderSpellModeStats();
    nextSpell();
    var input = document.getElementById('spellInput');
    if (input) input.focus();
    if (scope === 'wrong') showToast('已切到：只默写错词本', 'info');
    else if (scope === 'favorite') showToast('已切到：只默写收藏', 'info');
    else if (scope === 'round') showToast('已切到：只练本轮错词', 'info');
    else showToast('已切到：全部未掌握', 'info');
}

function openSpellMode() {
    spellModeStats = { total: 0, correct: 0 };
    spellModeScope = 'new';
    spellModeRoundWrong = [];
    spellModeRoundPrev = 'new';
    switchTab('spell');
    var recallTab = document.querySelector('.wd1-tabbar button[data-tab="recall"]');
    if (recallTab) recallTab.classList.add('active');
    spellModeRenderScope();
    spellModeRenderRoundList();
    renderSpellModeStats();
}

function spellModeBack() {
    switchTab('recall');
}

function spellModeRecord(ok) {
    var word = (typeof spellWord !== 'undefined' && spellWord) ? spellWord.word : '';
    if (word) {
        var idx = spellModeRoundWrong.indexOf(word);
        if (!ok && idx === -1) spellModeRoundWrong.push(word);
        if (ok && idx !== -1) spellModeRoundWrong.splice(idx, 1);
    }
    spellModeStats.total++;
    if (ok) spellModeStats.correct++;
    spellModeRenderRoundList();
    renderSpellModeStats();
}

function renderSpellModeStats() {
    var el = document.getElementById('spellModeStats');
    if (!el) return;
    var rate = spellModeStats.total > 0 ? Math.round(spellModeStats.correct / spellModeStats.total * 100) + '%' : '0%';
    var text = '本轮已默写 ' + spellModeStats.total + ' 题 · 正确 ' + spellModeStats.correct + ' · 正确率 ' + rate;
    if (spellModeScope === 'round') text += ' · 本轮错词剩 ' + spellModePoolFor('round', vocabulary).length + ' 个';
    el.textContent = text;
}

document.addEventListener('keydown', function(e) {
    if (e.key !== 'Enter') return;
    var active = document.querySelector('.tab-content.active');
    if (!active || active.id !== 'spell') return;
    var result = document.getElementById('spellResult');
    if (result && result.textContent.trim()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        nextSpell();
        var input = document.getElementById('spellInput');
        if (input) input.focus();
    }
}, true);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        spellModeRenderScope();
        spellModeRenderRoundList();
        renderSpellModeStats();
    });
} else {
    spellModeRenderScope();
    spellModeRenderRoundList();
    renderSpellModeStats();
}