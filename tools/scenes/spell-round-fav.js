// 本轮错词一键全部收藏：默写页本轮错词清单旁「全部收藏」按钮，只收藏还没收藏的错词并提示新增数量。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/spell-round-fav.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), r: localStorage.getItem('cet6_recent_words') })");
  await a.ev("masteredWords = []; errorWords = []; favoriteWords = []; saveData(); localStorage.removeItem('cet6_recent_words'); if (typeof recentWords !== 'undefined') recentWords = []; switchTab('recall'); openSpellMode(); true");
  await a.sleep(250);

  const verify = "(function(){ document.getElementById('spellInput').value = 'zzzz'; var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return true; })()";
  const verifyRight = "(function(){ document.getElementById('spellInput').value = spellWord.word; var btns = document.querySelectorAll('#spell button'); for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('验证') >= 0) { btns[i].click(); break; } } return true; })()";
  const pressEnter = "(function(){ var input = document.getElementById('spellInput'); input.focus(); input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return true; })()";
  const favInfo = "JSON.stringify({ exists: document.querySelector('#spellRoundList .spell-round-fav') !== null, text: document.querySelector('#spellRoundList .spell-round-fav') ? document.querySelector('#spellRoundList .spell-round-fav').textContent : '', disabled: document.querySelector('#spellRoundList .spell-round-fav') ? document.querySelector('#spellRoundList .spell-round-fav').disabled : null, tag: document.querySelector('#spellRoundList .spell-round-fav') ? document.querySelector('#spellRoundList .spell-round-fav').tagName + ':' + document.querySelector('#spellRoundList .spell-round-fav').type : '', itemCount: document.querySelectorAll('#spellRoundList .spell-round-item').length, favs: favoriteWords.slice(), list: spellModeRoundWrong.slice(), saved: (JSON.parse(localStorage.getItem('cet6_data') || '{}').favoriteWords || []).slice() })";

  // 1. 无错词时按钮不出现
  const none = await a.ev("JSON.stringify({ display: document.getElementById('spellRoundList').style.display, fav: document.querySelector('#spellRoundList .spell-round-fav') })");
  const n0 = JSON.parse(none);
  a.check('没有本轮错词时清单隐藏且没有全部收藏按钮', n0.display === 'none' && n0.fav === null, none);

  // 2. 答错一个词后清单里出现「全部收藏」按钮（不计入词按钮）
  await a.ev(verify);
  await a.sleep(150);
  const f1 = JSON.parse(await a.ev(favInfo));
  a.check('答错一题后清单出现「全部收藏」按钮且可用，不作为错词按钮', f1.exists && f1.text === '全部收藏' && f1.tag === 'BUTTON:button' && f1.disabled === false && f1.itemCount === 1 && f1.list.length === 1 && f1.favs.length === 0, JSON.stringify(f1));

  // 3. 只有一个错词时点击：加入收藏、提示 1 个、写入存储、按钮变禁用
  await a.ev("var fb = document.querySelector('#spellRoundList .spell-round-fav'); fb.click(); true");
  await a.sleep(150);
  const f2 = JSON.parse(await a.ev(favInfo));
  const toast2 = await a.ev("document.getElementById('toastContainer').textContent");
  a.check('点全部收藏把唯一错词加入收藏并提示 1 个，按钮随即禁用', f2.favs.length === 1 && f2.favs[0] === f2.list[0] && f2.disabled === true && f2.text === '全部收藏' && toast2.indexOf('已收藏本轮错词 1 个') >= 0 && f2.saved.indexOf(f2.list[0]) >= 0, JSON.stringify(f2) + ' | ' + toast2);

  // 4. 已全部收藏时再调用：不重复加、提示已收藏
  await a.ev("spellModeFavoriteRound(); true");
  await a.sleep(120);
  const f3 = JSON.parse(await a.ev(favInfo));
  const toast3 = await a.ev("document.getElementById('toastContainer').textContent");
  a.check('已全部收藏时再调用不重复添加并提示都已收藏', f3.favs.length === 1 && toast3.indexOf('本轮错词都已收藏') >= 0, JSON.stringify(f3) + ' | ' + toast3);

  // 5. 第二个错词（未收藏）与已收藏的一个错词：点全部收藏只新增未收藏的那个
  await a.ev(pressEnter);
  await a.sleep(120);
  for (let i = 0; i < 12; i++) {
    if (!(await a.ev("spellWord.word === spellModeRoundWrong[0]"))) break;
    await a.ev(pressEnter);
    await a.sleep(80);
  }
  await a.ev(verify);
  await a.sleep(150);
  const before = JSON.parse(await a.ev(favInfo));
  a.check('再答错一个词后清单两个词，按钮重新可用', before.list.length === 2 && before.itemCount === 2 && before.disabled === false && before.favs.length === 1 && before.favs[0] === before.list[0], JSON.stringify(before));
  await a.ev("var fb2 = document.querySelector('#spellRoundList .spell-round-fav'); fb2.click(); true");
  await a.sleep(150);
  const after = JSON.parse(await a.ev(favInfo));
  const toast4 = await a.ev("document.getElementById('toastContainer').textContent");
  a.check('只把未收藏的那个错词加入收藏并提示 1 个，不产生重复', after.favs.length === 2 && after.favs[0] === after.list[0] && after.favs[1] === after.list[1] && after.saved.length === 2 && after.disabled === true && toast4.indexOf('已收藏本轮错词 1 个') >= 0, JSON.stringify(after) + ' | ' + toast4);
  await a.shot('spell-round-fav', false);

  // 6. 答对划掉词后按钮状态刷新：先取消第二个词收藏，再答对它，按钮变禁用
  await a.ev("var w = spellModeRoundWrong[1]; favoriteWords.splice(favoriteWords.indexOf(w), 1); saveData(); spellModeRenderRoundList(); true");
  await a.sleep(80);
  const mid = JSON.parse(await a.ev(favInfo));
  a.check('取消其中一个错词的收藏后按钮恢复可用', mid.disabled === false && mid.favs.length === 1, JSON.stringify(mid));
  await a.click('#spellScopeRound');
  await a.sleep(150);
  const target = await a.ev("spellModeRoundWrong[1]");
  for (let i = 0; i < 12; i++) {
    const cur = await a.ev("spellWord.word");
    if (cur === target) break;
    await a.ev("nextSpell(); true");
    await a.sleep(120);
  }
  if (await a.ev("spellWord.word") === target) {
    await a.ev(verifyRight);
    await a.sleep(150);
  }
  const last = JSON.parse(await a.ev(favInfo));
  a.check('剩下的错词答对划掉后清单只剩已收藏的词，按钮变禁用', last.list.length === 1 && last.favs.length === 1 && last.disabled === true, JSON.stringify(last));

  // 7. 重新进入默写模式后已收藏状态保留在存储里
  await a.ev("switchTab('recall'); openSpellMode(); true");
  await a.sleep(150);
  const saved = JSON.parse(await a.ev("JSON.stringify(JSON.parse(localStorage.getItem('cet6_data') || '{}').favoriteWords || [])"));
  a.check('收藏结果写入本机存储，重新进入默写后仍在', saved.length === 1 && last.list.indexOf(saved[0]) >= 0, JSON.stringify(saved));

  const clean = JSON.parse(backup);
  await a.ev((clean.d ? "localStorage.setItem('cet6_data', " + JSON.stringify(clean.d) + ");" : "localStorage.removeItem('cet6_data');") + (clean.r ? "localStorage.setItem('cet6_recent_words', " + JSON.stringify(clean.r) + ");" : "localStorage.removeItem('cet6_recent_words');") + " loadData(); switchTab('memorize'); true");
};