// 默写本轮错词清单：默写页把本轮还没练对的错词列在范围按钮下方，点词打开单词详情弹窗，划掉后从清单移除。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/spell-round-list.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('本轮错词清单容器存在且初始隐藏', await a.ev("(function(){ var el = document.getElementById('spellRoundList'); return el !== null && el.style.display === 'none' && el.children.length === 0 && el.previousElementSibling && el.previousElementSibling.id === 'spellModeScope' && typeof spellModeRenderRoundList === 'function'; })()"));

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), r: localStorage.getItem('cet6_recent_words') })");
  await a.ev("masteredWords = []; errorWords = []; favoriteWords = []; saveData(); localStorage.removeItem('cet6_recent_words'); if (typeof recentWords !== 'undefined') recentWords = []; switchTab('recall'); openSpellMode(); true");
  await a.sleep(250);

  const verify = "(function(){ document.getElementById('spellInput').value = " + JSON.stringify('zzzz') + "; var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return true; })()";
  const verifyRight = "(function(){ document.getElementById('spellInput').value = spellWord.word; var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return true; })()";
  const pressEnter = "(function(){ var input = document.getElementById('spellInput'); input.focus(); input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return true; })()";

  // 1. 答错一题后清单出现一个词
  await a.ev(verify);
  await a.sleep(150);
  const one = await a.ev("JSON.stringify({ display: document.getElementById('spellRoundList').style.display, label: document.querySelector('#spellRoundList .spell-round-label') ? document.querySelector('#spellRoundList .spell-round-label').textContent : '', items: [].map.call(document.querySelectorAll('#spellRoundList .spell-round-item'), function(b){ return b.textContent; }), words: [].map.call(document.querySelectorAll('#spellRoundList .spell-round-item'), function(b){ return b.getAttribute('data-word'); }), tags: [].map.call(document.querySelectorAll('#spellRoundList .spell-round-item'), function(b){ return b.tagName + ':' + b.type; }), cur: spellWord.word })");
  const o1 = JSON.parse(one);
  a.check('答错一题后清单显示，含提示文字和一个词的按钮', o1.display === 'flex' && o1.label === '本轮错词（点词看详情）' && o1.items.length === 1 && o1.items[0] === o1.cur && o1.words[0] === o1.cur && o1.tags[0] === 'BUTTON:button', one);

  // 2. 再答错一个不同的词，清单按顺序两个
  await a.ev(pressEnter);
  await a.sleep(120);
  for (let i = 0; i < 12; i++) {
    if (!(await a.ev("spellWord.word === spellModeRoundWrong[0]"))) break;
    await a.ev(pressEnter);
    await a.sleep(80);
  }
  await a.ev(verify);
  await a.sleep(150);
  const two = await a.ev("JSON.stringify({ items: [].map.call(document.querySelectorAll('#spellRoundList .spell-round-item'), function(b){ return b.textContent; }), list: spellModeRoundWrong.slice() })");
  const t1 = JSON.parse(two);
  a.check('再答错一个不同的词，清单按顺序列出两个', t1.items.length === 2 && t1.items[0] === t1.list[0] && t1.items[1] === t1.list[1] && t1.list[0] !== t1.list[1], two);

  // 3. 切到只练本轮错词后清单仍在，点清单里的词打开单词详情弹窗且不改变题目和范围
  await a.click('#spellScopeRound');
  await a.sleep(150);
  const beforeClick = await a.ev("JSON.stringify({ word: spellWord.word, scope: spellModeScope, stats: document.getElementById('spellModeStats').textContent, items: document.querySelectorAll('#spellRoundList .spell-round-item').length })");
  const b1 = JSON.parse(beforeClick);
  a.check('切到只练本轮错词后清单仍显示两个词', b1.scope === 'round' && b1.items === 2, beforeClick);
  await a.ev("document.querySelectorAll('#spellRoundList .spell-round-item')[1].click(); true");
  await a.sleep(150);
  const popup = await a.ev("JSON.stringify({ popup: document.getElementById('wordDetailPopup').style.display, wdWord: document.getElementById('wdWord').textContent, wdDef: document.getElementById('wdDef').textContent, wantWord: spellModeRoundWrong[1], wantDef: vocabulary.filter(function(v){ return v.word === spellModeRoundWrong[1]; })[0].definition, word: spellWord.word, scope: spellModeScope, stats: document.getElementById('spellModeStats').textContent, items: document.querySelectorAll('#spellRoundList .spell-round-item').length })");
  const p1 = JSON.parse(popup);
  a.check('点清单里的词打开单词详情弹窗，显示该词和释义，不影响当前题目与范围', p1.popup === 'block' && p1.wdWord === p1.wantWord && p1.wdDef === p1.wantDef && p1.word === b1.word && p1.scope === 'round' && p1.stats === b1.stats && p1.items === 2, popup);
  await a.shot('spell-round-detail', false);
  await a.ev("closeWordDetail(); true");
  await a.sleep(120);

  // 4. 答对后清单少一个，划掉的词不在清单里
  const answeredWord = await a.ev("spellWord.word");
  await a.ev(verifyRight);
  await a.sleep(150);
  const af = await a.ev("JSON.stringify({ items: [].map.call(document.querySelectorAll('#spellRoundList .spell-round-item'), function(b){ return b.textContent; }), list: spellModeRoundWrong.slice(), answered: " + JSON.stringify(answeredWord) + ", display: document.getElementById('spellRoundList').style.display })");
  const a1 = JSON.parse(af);
  a.check('答对后划掉的词从清单移除，剩下那个还在', a1.items.length === 1 && a1.list.length === 1 && a1.items[0] === a1.list[0] && a1.list.indexOf(a1.answered) === -1 && a1.display === 'flex', af);
  await a.shot('spell-round-list', false);

  // 5. 全部划掉后清单隐藏并清空
  await a.ev(pressEnter);
  await a.sleep(150);
  await a.ev(verifyRight);
  await a.sleep(150);
  const gone = await a.ev("JSON.stringify({ display: document.getElementById('spellRoundList').style.display, children: document.getElementById('spellRoundList').children.length, list: spellModeRoundWrong.length })");
  const g1 = JSON.parse(gone);
  a.check('本轮错词全部练对后清单隐藏并清空', g1.display === 'none' && g1.children === 0 && g1.list === 0, gone);
  await a.ev(pressEnter);
  await a.sleep(150);

  // 6. 重新进入默写模式清单为空并隐藏
  await a.ev("spellModeRoundWrong = ['apple']; spellModeRenderRoundList(); true");
  const manual = await a.ev("document.getElementById('spellRoundList').children.length");
  a.check('手动写入错词渲染后显示', manual === 3);
  await a.ev("switchTab('recall'); openSpellMode(); true");
  await a.sleep(150);
  const reopen = await a.ev("JSON.stringify({ display: document.getElementById('spellRoundList').style.display, children: document.getElementById('spellRoundList').children.length, list: spellModeRoundWrong.length })");
  const r1 = JSON.parse(reopen);
  a.check('重新进入默写模式后清单隐藏并清空', r1.display === 'none' && r1.children === 0 && r1.list === 0, reopen);

  const clean = JSON.parse(backup);
  await a.ev((clean.d ? "localStorage.setItem('cet6_data', " + JSON.stringify(clean.d) + ");" : "localStorage.removeItem('cet6_data');") + (clean.r ? "localStorage.setItem('cet6_recent_words', " + JSON.stringify(clean.r) + ");" : "localStorage.removeItem('cet6_recent_words');") + " loadData(); switchTab('memorize'); true");
};