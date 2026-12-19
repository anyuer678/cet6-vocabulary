var spellModeStats = { total: 0, correct: 0 };

function openSpellMode() {
    spellModeStats = { total: 0, correct: 0 };
    switchTab('spell');
    var recallTab = document.querySelector('.wd1-tabbar button[data-tab="recall"]');
    if (recallTab) recallTab.classList.add('active');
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
    document.addEventListener('DOMContentLoaded', renderSpellModeStats);
} else {
    renderSpellModeStats();
}