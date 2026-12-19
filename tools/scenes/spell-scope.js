// 默写模式范围选择：默写页可在「全部未掌握 / 只默写错词本 / 只默写收藏」之间切换，切换后本轮统计清零并立刻出该范围的题。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/spell-scope.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('默写范围模块已加载', await a.ev("typeof spellModeSetScope === 'function' && typeof spellModePool === 'function' && document.getElementById('spellScopeNew') !== null && document.getElementById('spellScopeWrong') !== null && document.getElementById('spellScopeFavorite') !== null"));
  a.check('默写页有四个范围按钮', await a.ev("(function(){ var box = document.getElementById('spellModeScope'); var chips = box.querySelectorAll('button.filter-chip'); return chips.length === 4 && chips[0].textContent === '全部未掌握' && chips[1].textContent === '只默写错词本' && chips[2].textContent === '只默写收藏' && chips[3].textContent === '只练本轮错词'; })()"));

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), mode: localStorage.getItem('cet6_recallMode') })");
  await a.ev("masteredWords = []; errorWords = [vocabulary[0]]; favoriteWords = [vocabulary[1].word]; saveData(); true");

  await a.ev("switchTab('recall'); true");
  await a.click('#btnRecallSpell');
  await a.sleep(200);
  const opened = await a.ev("JSON.stringify({ scope: spellModeScope, active: document.getElementById('spellScopeNew').classList.contains('active'), others: document.getElementById('spellScopeWrong').classList.contains('active') || document.getElementById('spellScopeFavorite').classList.contains('active'), word: spellWord.word, poolOk: masteredWords.indexOf(spellWord.word) === -1, stats: document.getElementById('spellModeStats').textContent })");
  const o = JSON.parse(opened);
  a.check('进入默写默认「全部未掌握」范围且出未掌握词', o.scope === 'new' && o.active && !o.others && o.word.length > 0 && o.poolOk && o.stats.indexOf('本轮已默写 0 题') === 0, opened);

  await a.click('#spellScopeWrong');
  await a.sleep(150);
  const sw = await a.ev("JSON.stringify({ scope: spellModeScope, active: document.getElementById('spellScopeWrong').classList.contains('active'), newActive: document.getElementById('spellScopeNew').classList.contains('active'), word: spellWord.word, v0: vocabulary[0].word, def: document.getElementById('spellDef').textContent, v0def: vocabulary[0].definition, stats: document.getElementById('spellModeStats').textContent, input: document.getElementById('spellInput').value })");
  const s1 = JSON.parse(sw);
  a.check('切到「只默写错词本」后只出错词本里的词，按钮高亮切换', s1.scope === 'wrong' && s1.active && !s1.newActive && s1.word === s1.v0 && s1.def === s1.v0def && s1.stats === '本轮已默写 0 题 · 正确 0 · 正确率 0%' && s1.input === '', sw);

  await a.ev("(function(){ document.getElementById('spellInput').value = spellWord.word; var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return true; })()");
  await a.sleep(120);
  const right = await a.ev("JSON.stringify({ stats: document.getElementById('spellModeStats').textContent, mastered: masteredWords.indexOf(vocabulary[0].word) !== -1 })");
  const r1 = JSON.parse(right);
  a.check('错词范围里答对记已掌握，统计 1 题 1 对', r1.stats === '本轮已默写 1 题 · 正确 1 · 正确率 100%' && r1.mastered, right);

  await a.ev("(function(){ var input = document.getElementById('spellInput'); input.focus(); input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return true; })()");
  await a.sleep(150);
  const enter = await a.ev("JSON.stringify({ word: spellWord.word, v0: vocabulary[0].word, scope: spellModeScope, result: document.getElementById('spellResult').textContent, input: document.getElementById('spellInput').value })");
  const e1 = JSON.parse(enter);
  a.check('错词范围里回车出下一题仍留在错词本范围（只有一个错词时还是它）', e1.word === e1.v0 && e1.scope === 'wrong' && e1.result === '' && e1.input === '', enter);

  await a.click('#spellScopeFavorite');
  await a.sleep(150);
  const fav = await a.ev("JSON.stringify({ scope: spellModeScope, active: document.getElementById('spellScopeFavorite').classList.contains('active'), word: spellWord.word, v1: vocabulary[1].word, stats: document.getElementById('spellModeStats').textContent, result: document.getElementById('spellResult').textContent })");
  const f1 = JSON.parse(fav);
  a.check('切到「只默写收藏」统计清零，只出收藏里的词', f1.scope === 'favorite' && f1.active && f1.word === f1.v1 && f1.stats === '本轮已默写 0 题 · 正确 0 · 正确率 0%' && f1.result === '', fav);
  await a.shot('spell-scope-favorite', false);

  const skip = await a.ev("(function(){ var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('跳过') >= 0) { btns[i].click(); break; } } return JSON.stringify({ word: spellWord.word, v1: vocabulary[1].word }); })()");
  a.check('收藏范围点「跳过」换的题仍在收藏范围', JSON.parse(skip).word === JSON.parse(skip).v1, skip);

  const wrongAns = await a.ev("(function(){ document.getElementById('spellInput').value = 'zzzz'; var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return JSON.stringify({ stats: document.getElementById('spellModeStats').textContent, err: errorWords.some(function(e){ return e && e.word === vocabulary[1].word; }), scope: spellModeScope }); })()");
  const w1 = JSON.parse(wrongAns);
  a.check('收藏范围答错记入错词本，统计 1 题 0 对且不换范围', w1.stats === '本轮已默写 1 题 · 正确 0 · 正确率 0%' && w1.err && w1.scope === 'favorite', wrongAns);

  await a.click('#spellScopeNew');
  await a.sleep(150);
  const backNew = await a.ev("JSON.stringify({ scope: spellModeScope, active: document.getElementById('spellScopeNew').classList.contains('active'), stats: document.getElementById('spellModeStats').textContent, word: spellWord.word, mastered: masteredWords.slice(), poolOk: spellModePool(vocabulary).every(function(w){ return masteredWords.indexOf(w.word) === -1; }), poolLen: spellModePool(vocabulary).length, total: vocabulary.length })");
  const n1 = JSON.parse(backNew);
  a.check('切回「全部未掌握」统计清零，词池排除已掌握词', n1.scope === 'new' && n1.active && n1.stats === '本轮已默写 0 题 · 正确 0 · 正确率 0%' && n1.mastered.indexOf(n1.word) === -1 && n1.poolOk && n1.poolLen === n1.total - n1.mastered.length, backNew);

  const guard = await a.ev("(function(){ errorWords = []; favoriteWords = []; saveData(); document.getElementById('spellScopeWrong').click(); var r1 = JSON.stringify({ scope: spellModeScope, activeNew: document.getElementById('spellScopeNew').classList.contains('active'), wrongActive: document.getElementById('spellScopeWrong').classList.contains('active') }); document.getElementById('spellScopeFavorite').click(); var r2 = JSON.stringify({ scope: spellModeScope, activeNew: document.getElementById('spellScopeNew').classList.contains('active'), favActive: document.getElementById('spellScopeFavorite').classList.contains('active') }); return r1 + '|' + r2; })()");
  const g = guard.split('|').map(function(s) { return JSON.parse(s); });
  a.check('错词本或收藏为空时点对应范围会提示并保持原范围', g[0].scope === 'new' && g[0].activeNew && !g[0].wrongActive && g[1].scope === 'new' && g[1].activeNew && !g[1].favActive, guard);

  await a.ev("favoriteWords = [vocabulary[1].word]; saveData(); true");
  await a.ev("spellModeSetScope('favorite'); true");
  await a.ev("switchTab('recall'); openSpellMode(); true");
  await a.sleep(150);
  const reopen = await a.ev("JSON.stringify({ scope: spellModeScope, active: document.getElementById('spellScopeNew').classList.contains('active'), favActive: document.getElementById('spellScopeFavorite').classList.contains('active'), stats: document.getElementById('spellModeStats').textContent })");
  const rp = JSON.parse(reopen);
  a.check('重新进入默写模式时范围回到默认「全部未掌握」', rp.scope === 'new' && rp.active && !rp.favActive && rp.stats.indexOf('本轮已默写 0 题') === 0, reopen);

  const clean = JSON.parse(backup);
  await a.ev((clean.d ? "localStorage.setItem('cet6_data', " + JSON.stringify(clean.d) + ");" : "localStorage.removeItem('cet6_data');") + " loadData(); " + (clean.mode ? "localStorage.setItem('cet6_recallMode', " + JSON.stringify(clean.mode) + ");" : "localStorage.removeItem('cet6_recallMode');") + " switchTab('memorize'); true");
};