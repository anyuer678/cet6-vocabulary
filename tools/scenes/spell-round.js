// 默写模式「只练本轮错词」：本轮答错的词能当场集中再默写，答对后从本轮错词里划掉，全部练对回到原范围。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/spell-round.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('本轮错词范围按钮存在', await a.ev("(function(){ var b = document.getElementById('spellScopeRound'); var chips = document.getElementById('spellModeScope').querySelectorAll('button.filter-chip'); return typeof spellModeLeaveRound === 'function' && b !== null && b.textContent === '只练本轮错词' && chips.length === 4 && chips[3] === b; })()"));

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), mode: localStorage.getItem('cet6_recallMode') })");
  await a.ev("masteredWords = []; errorWords = []; favoriteWords = []; saveData(); switchTab('recall'); openSpellMode(); true");
  await a.sleep(250);

  const verify = "(function(){ document.getElementById('spellInput').value = " + JSON.stringify('zzzz') + "; var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return true; })()";
  const verifyRight = "(function(){ document.getElementById('spellInput').value = spellWord.word; var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return true; })()";
  const pressEnter = "(function(){ var input = document.getElementById('spellInput'); input.focus(); input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return true; })()";

  // 1. 本轮还没错词时点击，提示并保持原范围
  await a.click('#spellScopeRound');
  await a.sleep(150);
  const emptyTry = await a.ev("JSON.stringify({ scope: spellModeScope, newActive: document.getElementById('spellScopeNew').classList.contains('active'), roundActive: document.getElementById('spellScopeRound').classList.contains('active'), toast: document.getElementById('toastContainer').textContent })");
  const e0 = JSON.parse(emptyTry);
  a.check('本轮没有错词时点「只练本轮错词」提示并保持原范围', e0.scope === 'new' && e0.newActive && !e0.roundActive && e0.toast.indexOf('本轮还没有答错的词') >= 0, emptyTry);

  // 2. 在默认范围答错第一题，错词进入本轮错词
  await a.ev(verify);
  await a.sleep(120);
  const afterWrong = await a.ev("JSON.stringify({ list: spellModeRoundWrong.slice(), word: spellWord.word, stats: document.getElementById('spellModeStats').textContent, scope: spellModeScope })");
  const w1 = JSON.parse(afterWrong);
  a.check('答错后该词记入本轮错词', w1.list.length === 1 && w1.list[0] === w1.word && w1.stats === '本轮已默写 1 题 · 正确 0 · 正确率 0%' && w1.scope === 'new', afterWrong);

  // 3. 回车出下一题，再答错一个不同的词，本轮错词有 2 个
  await a.ev(pressEnter);
  await a.sleep(120);
  for (let i = 0; i < 12; i++) {
    const same = await a.ev("spellWord.word === spellModeRoundWrong[0]");
    if (!same) break;
    await a.ev(pressEnter);
    await a.sleep(80);
  }
  const secondWord = await a.ev("spellWord.word");
  await a.ev(verify);
  await a.sleep(120);
  const two = await a.ev("JSON.stringify({ list: spellModeRoundWrong.slice(), word: spellWord.word, stats: document.getElementById('spellModeStats').textContent })");
  const t1 = JSON.parse(two);
  a.check('本轮两个不同错词都记入列表', t1.list.length === 2 && t1.list.indexOf(t1.word) >= 0 && t1.list[0] !== secondWord && t1.stats === '本轮已默写 2 题 · 正确 0 · 正确率 0%', two);

  // 4. 切到「只练本轮错词」：只出这两个词，统计清零，按钮高亮
  await a.click('#spellScopeRound');
  await a.sleep(150);
  const inRound = await a.ev("JSON.stringify({ scope: spellModeScope, roundActive: document.getElementById('spellScopeRound').classList.contains('active'), newActive: document.getElementById('spellScopeNew').classList.contains('active'), word: spellWord.word, list: spellModeRoundWrong.slice(), poolLen: spellModePoolFor('round', vocabulary).length, stats: document.getElementById('spellModeStats').textContent, toast: document.getElementById('toastContainer').textContent, result: document.getElementById('spellResult').textContent, input: document.getElementById('spellInput').value })");
  const r1 = JSON.parse(inRound);
  a.check('切到「只练本轮错词」后统计清零、只出错过的词、按钮高亮', r1.scope === 'round' && r1.roundActive && !r1.newActive && r1.list.indexOf(r1.word) >= 0 && r1.poolLen === 2 && r1.stats === '本轮已默写 0 题 · 正确 0 · 正确率 0% · 本轮错词剩 2 个' && r1.result === '' && r1.input === '' && r1.toast.indexOf('已切到：只练本轮错词') >= 0, inRound);
  await a.shot('spell-round-start', false);

  // 5. 在错词范围里再答错，仍留在列表里
  const firstWord = await a.ev("spellWord.word");
  await a.ev(verify);
  await a.sleep(120);
  const wrongAgain = await a.ev("JSON.stringify({ list: spellModeRoundWrong.slice(), stats: document.getElementById('spellModeStats').textContent, scope: spellModeScope })");
  const wa = JSON.parse(wrongAgain);
  a.check('错词范围里再答错不重复记、不划掉，统计累加', wa.list.length === 2 && wa.stats === '本轮已默写 1 题 · 正确 0 · 正确率 0% · 本轮错词剩 2 个' && wa.scope === 'round', wrongAgain);

  // 6. 答对后从本轮错词里划掉，剩 1 个
  await a.ev(verifyRight);
  await a.sleep(120);
  const oneLeft = await a.ev("JSON.stringify({ list: spellModeRoundWrong.slice(), word: spellWord.word, mastered: masteredWords.indexOf(spellWord.word) !== -1, stats: document.getElementById('spellModeStats').textContent, scope: spellModeScope, pool: spellModePoolFor('round', vocabulary).map(function(w){ return w.word; }) })");
  const o1 = JSON.parse(oneLeft);
  a.check('错词范围里答对后从本轮错词划掉，统计 2 题 1 对，剩 1 个', o1.list.length === 1 && o1.list.indexOf(o1.word) === -1 && o1.mastered && o1.stats === '本轮已默写 2 题 · 正确 1 · 正确率 50% · 本轮错词剩 1 个' && o1.scope === 'round' && o1.pool.length === 1 && o1.pool[0] === o1.list[0], oneLeft);

  // 7. 回车出下一题：只剩的那个错词，仍在错词范围
  await a.ev(pressEnter);
  await a.sleep(150);
  const nextOne = await a.ev("JSON.stringify({ word: spellWord.word, expect: spellModeRoundWrong[0], scope: spellModeScope, result: document.getElementById('spellResult').textContent, input: document.getElementById('spellInput').value })");
  const n1 = JSON.parse(nextOne);
  a.check('回车出下一题只出剩下的那个错词', n1.word === n1.expect && n1.scope === 'round' && n1.result === '' && n1.input === '', nextOne);

  // 8. 跳过不划掉错词、不换范围
  await a.ev("(function(){ var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('跳过') >= 0) { btns[i].click(); break; } } return true; })()");
  await a.sleep(120);
  const skip = await a.ev("JSON.stringify({ word: spellWord.word, list: spellModeRoundWrong.slice(), scope: spellModeScope, stats: document.getElementById('spellModeStats').textContent })");
  const s1 = JSON.parse(skip);
  a.check('点「跳过」不划掉错词、仍留在错词范围', s1.list.length === 1 && s1.word === s1.list[0] && s1.scope === 'round' && s1.stats.indexOf('本轮错词剩 1 个') >= 0, skip);

  // 9. 最后一个错词也答对：错词清空；再回车自动回到进入前的范围（全部未掌握）
  await a.ev(verifyRight);
  await a.sleep(120);
  const cleared = await a.ev("JSON.stringify({ list: spellModeRoundWrong.slice(), stats: document.getElementById('spellModeStats').textContent, scope: spellModeScope })");
  const c1 = JSON.parse(cleared);
  a.check('最后一个错词答对后本轮错词清空，提示剩 0 个', c1.list.length === 0 && c1.stats === '本轮已默写 3 题 · 正确 2 · 正确率 67% · 本轮错词剩 0 个' && c1.scope === 'round', cleared);
  await a.ev(pressEnter);
  await a.sleep(150);
  const left = await a.ev("JSON.stringify({ scope: spellModeScope, newActive: document.getElementById('spellScopeNew').classList.contains('active'), roundActive: document.getElementById('spellScopeRound').classList.contains('active'), stats: document.getElementById('spellModeStats').textContent, toast: document.getElementById('toastContainer').textContent, word: spellWord.word, mastered: masteredWords.indexOf(spellWord.word) !== -1 })");
  const l1 = JSON.parse(left);
  a.check('错词清空后再出题自动回到原范围，统计清零并提示', l1.scope === 'new' && l1.newActive && !l1.roundActive && l1.stats === '本轮已默写 0 题 · 正确 0 · 正确率 0%' && l1.toast.indexOf('本轮错词都练对了') >= 0 && l1.word.length > 0 && !l1.mastered, left);

  // 10. 在其他范围答对也会从本轮错词划掉；清空后进入范围按钮禁用
  await a.ev("errorWords = []; favoriteWords = []; saveData(); true");
  await a.ev(verify);
  await a.sleep(120);
  const newWrongWord = await a.ev("spellWord.word");
  await a.click('#spellScopeWrong');
  await a.sleep(150);
  const inWrong = await a.ev("JSON.stringify({ scope: spellModeScope, word: spellWord.word, expect: " + JSON.stringify(newWrongWord) + ", list: spellModeRoundWrong.slice(), stats: document.getElementById('spellModeStats').textContent })");
  const iw = JSON.parse(inWrong);
  a.check('切到「只默写错词本」时本轮错词仍保留，题目是刚答错的词', iw.scope === 'wrong' && iw.word === iw.expect && iw.list.indexOf(iw.expect) >= 0 && iw.stats === '本轮已默写 0 题 · 正确 0 · 正确率 0%', inWrong);
  await a.ev(verifyRight);
  await a.sleep(120);
  const otherRight = await a.ev("JSON.stringify({ list: spellModeRoundWrong.slice(), scope: spellModeScope, stats: document.getElementById('spellModeStats').textContent })");
  const or1 = JSON.parse(otherRight);
  a.check('在错词本范围答对同一个词也会从本轮错词划掉，范围不变', or1.list.length === 0 && or1.scope === 'wrong' && or1.stats === '本轮已默写 1 题 · 正确 1 · 正确率 100%', otherRight);
  await a.click('#spellScopeRound');
  await a.sleep(150);
  const guard = await a.ev("JSON.stringify({ scope: spellModeScope, wrongActive: document.getElementById('spellScopeWrong').classList.contains('active'), roundActive: document.getElementById('spellScopeRound').classList.contains('active'), toast: document.getElementById('toastContainer').textContent })");
  const g1 = JSON.parse(guard);
  a.check('本轮错词已被划完后点「只练本轮错词」提示并保持原范围', g1.scope === 'wrong' && g1.wrongActive && !g1.roundActive && g1.toast.indexOf('本轮还没有答错的词') >= 0, guard);

  // 11. 重新进入默写模式清空本轮错词
  await a.ev("switchTab('recall'); openSpellMode(); true");
  await a.sleep(150);
  const reopen = await a.ev("JSON.stringify({ scope: spellModeScope, list: spellModeRoundWrong.slice(), stats: document.getElementById('spellModeStats').textContent, prev: spellModeRoundPrev })");
  const rp = JSON.parse(reopen);
  a.check('重新进入默写模式后本轮错词清空、范围回到全部未掌握', rp.scope === 'new' && rp.list.length === 0 && rp.stats === '本轮已默写 0 题 · 正确 0 · 正确率 0%' && rp.prev === 'new', reopen);

  // 12. 从「只默写收藏」进入本轮错词，练完回到收藏
  await a.ev("favoriteWords = [vocabulary[2].word]; errorWords = []; saveData(); openSpellMode(); spellWord = vocabulary[2]; document.getElementById('spellDef').textContent = spellWord.definition; true");
  await a.click('#spellScopeFavorite');
  await a.sleep(120);
  await a.ev(verify);
  await a.sleep(120);
  const favWrong = await a.ev("JSON.stringify({ scope: spellModeScope, list: spellModeRoundWrong.slice(), word: spellWord.word })");
  const fw = JSON.parse(favWrong);
  a.check('收藏范围答错记入本轮错词', fw.scope === 'favorite' && fw.list.length === 1 && fw.list[0] === fw.word, favWrong);
  await a.click('#spellScopeRound');
  await a.sleep(150);
  await a.ev(verifyRight);
  await a.sleep(120);
  await a.ev(pressEnter);
  await a.sleep(150);
  const backFav = await a.ev("JSON.stringify({ scope: spellModeScope, favActive: document.getElementById('spellScopeFavorite').classList.contains('active'), roundActive: document.getElementById('spellScopeRound').classList.contains('active'), stats: document.getElementById('spellModeStats').textContent, toast: document.getElementById('toastContainer').textContent })");
  const bf = JSON.parse(backFav);
  a.check('从收藏进的本轮错词练对后回到收藏范围', bf.scope === 'favorite' && bf.favActive && !bf.roundActive && bf.stats === '本轮已默写 0 题 · 正确 0 · 正确率 0%' && bf.toast.indexOf('本轮错词都练对了') >= 0, backFav);

  const clean = JSON.parse(backup);
  await a.ev((clean.d ? "localStorage.setItem('cet6_data', " + JSON.stringify(clean.d) + ");" : "localStorage.removeItem('cet6_data');") + " loadData(); " + (clean.mode ? "localStorage.setItem('cet6_recallMode', " + JSON.stringify(clean.mode) + ");" : "localStorage.removeItem('cet6_recallMode');") + " switchTab('memorize'); true");
};