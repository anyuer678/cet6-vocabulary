// 今日一词手动换一个：点「换一个」当天顺延到词池里的下一个词，同一天刷新保持不变，次日回到按日期轮换的词。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/today-word-swap.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), s: localStorage.getItem('cet6_today_word_swap') })");
  await a.ev("errorWords = []; masteredWords = []; favoriteWords = []; saveData(); localStorage.removeItem('cet6_today_word_swap'); renderTodayWord(); true");
  await a.sleep(200);

  a.check('今日一词模块与「换一个」按钮存在', await a.ev("typeof todayWordSwap === 'function' && !!document.getElementById('todayWordSwap') && document.getElementById('todayWordSwap').textContent === '换一个' && document.getElementById('todayWordSwap').type === 'button' && document.getElementById('todayWordBar').contains(document.getElementById('todayWordSwap'))"));

  const base = await a.ev("(function(){ var d = new Date(); var key = todayWordDateKey(d); var day = todayWordDayNumber(d); var out = { key: key, day: day, base: todayWordPickDate(vocabulary, masteredWords, day, key, 0).word, next: todayWordPickDate(vocabulary, masteredWords, day, key, 1).word, next2: todayWordPickDate(vocabulary, masteredWords, day, key, 2).word, tmKey: todayWordDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)), tmDay: todayWordDayNumber(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) }; renderTodayWord(d); return JSON.stringify(out); })()");
  const b = JSON.parse(base);
  a.check('当天初始词与按日期轮换的词一致，存储里没有换词记录', b.base !== b.next && (await a.ev("document.getElementById('todayWordText').textContent")) === b.base && (await a.ev("localStorage.getItem('cet6_today_word_swap')")) === null, base);

  await a.click('#todayWordSwap');
  await a.sleep(200);
  const r1 = await a.ev("JSON.stringify({ word: document.getElementById('todayWordText').textContent, cur: todayWordCurrent.word, store: JSON.parse(localStorage.getItem('cet6_today_word_swap')), popup: getComputedStyle(document.getElementById('wordDetailPopup')).display, toast: document.getElementById('toastContainer').textContent })");
  const s1 = JSON.parse(r1);
  a.check('点「换一个」换成词池里的下一个词并记为 1 次', s1.word === b.next && s1.cur === b.next && s1.store.date === b.key && s1.store.count === 1, r1);
  a.check('点「换一个」不会打开单词详情弹窗，并提示已换到新词', s1.popup === 'none' && s1.toast.indexOf('已换到 ' + b.next) >= 0, r1);

  await a.ev("renderTodayWord(); true");
  a.check('同一天重新渲染（模拟刷新）后仍是换过的词，次数不变', (await a.ev("document.getElementById('todayWordText').textContent")) === b.next && (await a.ev("JSON.parse(localStorage.getItem('cet6_today_word_swap')).count")) === 1);
  a.check('todayWordPick 读当天存储的换词次数', (await a.ev("todayWordPick(vocabulary, masteredWords, new Date()).word")) === b.next);

  await a.click('#todayWordSwap');
  await a.sleep(150);
  a.check('再点一次换到词池里的再下一个词，次数记为 2', (await a.ev("document.getElementById('todayWordText').textContent")) === b.next2 && (await a.ev("JSON.parse(localStorage.getItem('cet6_today_word_swap')).count")) === 2);

  await a.shot('today-word-swap-memorize', false);

  await a.ev("renderTodayWord(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 1)); true");
  const tm = await a.ev("(function(){ var d = new Date(); var t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); var key = todayWordDateKey(t); return JSON.stringify({ word: document.getElementById('todayWordText').textContent, expect: todayWordPickDate(vocabulary, masteredWords, todayWordDayNumber(t), key, 0).word, shown: document.getElementById('todayWordDate').textContent, key: key }); })()");
  const t = JSON.parse(tm);
  a.check('到了第二天自动回到按日期轮换的词，卡片日期也跟着变', t.word === t.expect && t.shown === t.key, tm);
  a.check('看第二天不会清掉当天已换 2 次的记录', (await a.ev("JSON.parse(localStorage.getItem('cet6_today_word_swap')).count")) === 2);

  await a.ev("renderTodayWord(); true");
  a.check('切回当天仍是换过两次的词', (await a.ev("document.getElementById('todayWordText').textContent")) === b.next2);

  const bad = await a.ev("(function(){ var out = []; localStorage.setItem('cet6_today_word_swap', 'not-json'); renderTodayWord(); out.push(document.getElementById('todayWordText').textContent); localStorage.setItem('cet6_today_word_swap', JSON.stringify({ date: todayWordDateKey(new Date()), count: -5 })); renderTodayWord(); out.push(document.getElementById('todayWordText').textContent); localStorage.setItem('cet6_today_word_swap', JSON.stringify({ date: '1999-01-01', count: 9 })); renderTodayWord(); out.push(document.getElementById('todayWordText').textContent); return JSON.stringify(out); })()");
  a.check('存储内容损坏、次数非法或是别的日期时按当天未换处理', bad === JSON.stringify([b.base, b.base, b.base]), bad);

  await a.ev("localStorage.removeItem('cet6_today_word_swap'); " + (JSON.parse(backup).s ? "localStorage.setItem('cet6_today_word_swap', " + JSON.stringify(JSON.parse(backup).s) + ");" : "") + (JSON.parse(backup).d ? "localStorage.setItem('cet6_data', " + JSON.stringify(JSON.parse(backup).d) + ");" : "localStorage.removeItem('cet6_data');") + " loadData(); renderTodayWord(); true");
};