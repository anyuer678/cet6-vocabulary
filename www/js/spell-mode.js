var spellModeStats = { total: 0, correct: 0 };
var spellModeScope = 'new';

function spellModeHasScope(scope) {
    return !!spellModePoolFor(scope, vocabulary).length;
}

function spellModePoolFor(scope, all) {
    var list = all || [], out = [], i, j, word;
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

function spellModePool(all) {
    return spellModePoolFor(spellModeScope, all);
}

function spellModeRenderScope() {
    var ids = { 'new': 'spellScopeNew', 'wrong': 'spellScopeWrong', 'favorite': 'spellScopeFavorite' };
    for (var key in ids) {
        var el = document.getElementById(ids[key]);
        if (el) el.classList.toggle('active', key === spellModeScope);
    }
}

function spellModeSetScope(scope) {
    if (scope !== 'new' && scope !== 'wrong' && scope !== 'favorite') return;
    if (scope === spellModeScope) return;
    if (!spellModeHasScope(scope)) {
        if (scope === 'wrong') showToast('错词本里还没有单词', 'info');
        else showToast('收藏里还没有单词', 'info');
        return;
    }
    spellModeScope = scope;
    spellModeStats = { total: 0, correct: 0 };
    spellModeRenderScope();
    renderSpellModeStats();
    nextSpell();
    var input = document.getElementById('spellInput');
    if (input) input.focus();
    if (scope === 'wrong') showToast('已切到：只默写错词本', 'info');
    else if (scope === 'favorite') showToast('已切到：只默写收藏', 'info');
    else showToast('已切到：全部未掌握', 'info');
}

function openSpellMode() {
    spellModeStats = { total: 0, correct: 0 };
    spellModeScope = 'new';
    switchTab('spell');
    var recallTab = document.querySelector('.wd1-tabbar button[data-tab="recall"]');
    if (recallTab) recallTab.classList.add('active');
    spellModeRenderScope();
    renderSpellModeStats();
}

function spellModeBack() {
    switchTab('recall');
}

function spellModeRecord(ok) {
    spellModeStats.total++;
    if (ok) spellModeStats.correct++;
    renderSpellModeStats();
}

function renderSpellModeStats() {
    var el = document.getElementById('spellModeStats');
    if (!el) return;
    var rate = spellModeStats.total > 0 ? Math.round(spellModeStats.correct / spellModeStats.total * 100) + '%' : '0%';
    el.textContent = '本轮已默写 ' + spellModeStats.total + ' 题 · 正确 ' + spellModeStats.correct + ' · 正确率 ' + rate;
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
        renderSpellModeStats();
    });
} else {
    spellModeRenderScope();
    renderSpellModeStats();
}