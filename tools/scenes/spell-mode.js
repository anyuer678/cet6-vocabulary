// 默写模式入口：练习页的「默写模式」按钮接入已有 #spell 页面，带本轮统计和返回按钮，答完按回车出下一题。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/spell-mode.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('默写模式模块已加载', await a.ev("typeof openSpellMode === 'function' && typeof spellModeRecord === 'function' && document.getElementById('btnRecallSpell') !== null && document.getElementById('spellModeStats') !== null"));
  a.check('练习页有「默写模式」入口按钮', await a.ev("(function(){ switchTab('recall'); var b = document.getElementById('btnRecallSpell'); return b.getClientRects().length > 0 && b.textContent.trim() === '默写模式'; })()"));

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), mode: localStorage.getItem('cet6_recallMode') })");
  await a.ev("errorWords = []; masteredWords = []; favoriteWords = []; saveData(); true");
  await a.sleep(150);

  await a.click('#btnRecallSpell');
  await a.sleep(200);
  const opened = await a.ev("JSON.stringify({ active: (document.querySelector('.tab-content.active') || {}).id, pw: document.getElementById('spell').style.display, def: document.getElementById('spellDef').textContent, word: (typeof spellWord !== 'undefined' && spellWord) ? spellWord.word : '', stats: document.getElementById('spellModeStats').textContent, tabActive: document.querySelector('.wd1-tabbar button[data-tab=\"recall\"]').classList.contains('active'), back: document.getElementById('btnSpellBack').getClientRects().length > 0 })");
  const o = JSON.parse(opened);
  a.check('点入口进入默写页并出了题目', o.active === 'spell' && o.pw === 'block' && o.word.length > 0 && o.def.length > 0, opened);
  a.check('进入后底栏「练习」保持高亮，顶部有返回练习和统计条', o.tabActive && o.back && o.stats.indexOf('本轮已默写 0 题') === 0, opened);
  await a.shot('spell-mode-start', false);

  const wrong = await a.ev("(function(){ var w = spellWord.word; document.getElementById('spellInput').value = 'zzzz'; document.getElementById('spellInput').dispatchEvent(new Event('input', {bubbles:true})); var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return JSON.stringify({ shown: document.getElementById('spellCorrect').textContent, display: document.getElementById('spellCorrect').style.display, result: document.getElementById('spellResult').textContent, err: errorWords.some(function(e){ return e.word === w; }), stats: document.getElementById('spellModeStats').textContent }); })()");
  const w1 = JSON.parse(wrong);
  a.check('答错时显示正确答案、记入错词本，统计变成 1 题 0 对', w1.shown === o.word && w1.display === 'block' && w1.result.indexOf('错误') >= 0 && w1.err && w1.stats === '本轮已默写 1 题 · 正确 0 · 正确率 0%', wrong);
  await a.shot('spell-mode-wrong', false);

  await a.ev("(function(){ var input = document.getElementById('spellInput'); input.focus(); input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return true; })()");
  await a.sleep(150);
  const afterEnter = await a.ev("JSON.stringify({ input: document.getElementById('spellInput').value, result: document.getElementById('spellResult').textContent, stats: document.getElementById('spellModeStats').textContent, word: spellWord.word })");
  const e1 = JSON.parse(afterEnter);
  a.check('答完按回车直接出下一题（清空输入和反馈，统计不重复加）', e1.input === '' && e1.result === '' && e1.stats === '本轮已默写 1 题 · 正确 0 · 正确率 0%', afterEnter);

  const right = await a.ev("(function(){ var w = spellWord.word; document.getElementById('spellInput').value = w; document.getElementById('spellInput').dispatchEvent(new Event('input', {bubbles:true})); var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return JSON.stringify({ result: document.getElementById('spellResult').textContent, mastered: masteredWords.indexOf(w) !== -1, stats: document.getElementById('spellModeStats').textContent }); })()");
  const r1 = JSON.parse(right);
  a.check('答对时记为已掌握，统计变成 2 题 1 对、正确率 50%', r1.result.indexOf('正确') >= 0 && r1.mastered && r1.stats === '本轮已默写 2 题 · 正确 1 · 正确率 50%', right);
  await a.shot('spell-mode-right', false);

  await a.ev("(function(){ document.getElementById('spellInput').focus(); document.getElementById('spellInput').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return true; })()");
  await a.sleep(150);
  await a.click('#btnSpellBack');
  await a.sleep(200);
  const back = await a.ev("JSON.stringify({ active: (document.querySelector('.tab-content.active') || {}).id, pw: document.getElementById('spell').style.display, outShown: document.getElementById('recallReverseMode').getClientRects().length > 0, tabActive: document.querySelector('.wd1-tabbar button[data-tab=\"recall\"]').classList.contains('active') })");
  const b1 = JSON.parse(back);
  a.check('点「返回练习」回到练习页原模式', b1.active === 'recall' && b1.pw === 'none' && b1.outShown && b1.tabActive, back);

  await a.click('#btnRecallSpell');
  await a.sleep(150);
  const again = await a.ev("document.getElementById('spellModeStats').textContent");
  a.check('重新进入时统计从 0 开始', again === '本轮已默写 0 题 · 正确 0 · 正确率 0%', again);

  const clean = JSON.parse(backup);
  await a.ev((clean.d ? "localStorage.setItem('cet6_data', " + JSON.stringify(clean.d) + ");" : "localStorage.removeItem('cet6_data');") + " loadData(); " + (clean.mode ? "localStorage.setItem('cet6_recallMode', " + JSON.stringify(clean.mode) + ");" : "localStorage.removeItem('cet6_recallMode');") + " switchTab('memorize'); true");
};