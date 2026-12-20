// 今日一词跨天自动刷新：应用一直开着跨过零点后，定时检查、切回页面或窗口获得焦点时发现日期变了，就把今日一词换成新一天的按日期轮换词。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/today-word-check.js
//   测 www 副本加 --url=http://127.0.0.1:8765/www/index.html
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), s: localStorage.getItem('cet6_today_word_swap') })");
  await a.ev("errorWords = []; masteredWords = []; favoriteWords = []; saveData(); localStorage.removeItem('cet6_today_word_swap'); renderTodayWord(); true");
  await a.sleep(200);

  const state = "JSON.stringify({ word: document.getElementById('todayWordText').textContent, date: document.getElementById('todayWordDate').textContent, cur: todayWordCurrent ? todayWordCurrent.word : '', shown: todayWordShownKey, today: todayWordDateKey(new Date()), swap: localStorage.getItem('cet6_today_word_swap'), toast: document.getElementById('toastContainer').textContent, reset: getComputedStyle(document.getElementById('todayWordReset')).display !== 'none', popup: getComputedStyle(document.getElementById('wordDetailPopup')).display })";
  const nextKey = "todayWordDateKey((function(){ var t = new Date(); t.setDate(t.getDate() + 1); return t; })())";

  // 1. 初始：卡片显示今天的词，记录已显示的日期；同一天再检查不刷新也不提示
  const s0 = JSON.parse(await a.ev(state));
  a.check('初始卡片日期为今天、已记录显示日期，检查函数与事件监听已就绪', s0.date === s0.today && s0.shown === s0.today && s0.word.length > 0 && s0.popup === 'none' && await a.ev("typeof todayWordCheckDate === 'function' && typeof todayWordAutoStart === 'function'"), JSON.stringify(s0));
  const r0 = JSON.parse(await a.ev("(function(){ document.getElementById('toastContainer').innerHTML = ''; var r = todayWordCheckDate(); return JSON.stringify({ r: r, toast: document.getElementById('toastContainer').textContent, date: document.getElementById('todayWordDate').textContent }); })()"));
  a.check('同一天调用检查不刷新卡片也不提示', r0.r === false && r0.toast === '' && r0.date === s0.today, JSON.stringify(r0));

  // 2. 先算出明天的日期轮换词（算完恢复今天的卡片），再模拟跨过零点调用检查
  const expectedNext = await a.ev("(function(){ var t = new Date(); t.setDate(t.getDate() + 1); var w = todayWordPick(vocabulary, masteredWords, t).word; renderTodayWord(); return w; })()");
  await a.sleep(150);
  const nextK = await a.ev(nextKey);
  await a.ev("document.getElementById('toastContainer').innerHTML = ''; true");
  const c1 = JSON.parse(await a.ev("(function(){ var t = new Date(); t.setDate(t.getDate() + 1); var r = todayWordCheckDate(t); return JSON.stringify({ r: r }); })()"));
  await a.sleep(300);
  const s1 = JSON.parse(await a.ev(state));
  await a.shot('today-word-check-next', false);
  a.check('跨过零点后检查触发刷新：卡片日期变成明天、单词换成明天的按日期轮换词、提示新一天的今日一词、不打开弹窗', c1.r === true && s1.date === nextK && s1.shown === nextK && s1.word === expectedNext && s1.word !== s0.word && s1.toast.indexOf('新的一天，今日一词换成了 ' + expectedNext) !== -1 && s1.popup === 'none', JSON.stringify(c1) + ' ' + JSON.stringify(s1) + ' expected=' + expectedNext);

  // 3. 同一天（已经是明天）再检查不重复刷新、不重复提示
  await a.ev("document.getElementById('toastContainer').innerHTML = ''; true");
  const r1 = JSON.parse(await a.ev("(function(){ var t = new Date(); t.setDate(t.getDate() + 1); var r = todayWordCheckDate(t); return JSON.stringify({ r: r, toast: document.getElementById('toastContainer').textContent }); })()"));
  a.check('已经显示明天后再检查返回 false，不提示', r1.r === false && r1.toast === '', JSON.stringify(r1));

  // 4. 今天换过词的场景：卡片停在换过的词、显示「还原」；跨天后自动回到新一天的原词，还原按钮隐藏
  await a.ev("renderTodayWord(); true");
  await a.sleep(100);
  await a.click('#todayWordSwap');
  await a.sleep(200);
  const s2 = JSON.parse(await a.ev(state));
  await a.ev("(function(){ var t = new Date(); t.setDate(t.getDate() + 1); todayWordCheckDate(t); return true; })()");
  await a.sleep(250);
  const s3 = JSON.parse(await a.ev(state));
  a.check('今天换过词后跨天自动刷新：变回明天的原词、日期为明天、「还原」按钮隐藏、当天换词记录原样保留', s2.reset && s2.date === s2.today && s2.word !== s0.word && s3.date === (await a.ev(nextKey)) && s3.word === expectedNext && !s3.reset && s3.swap !== null && JSON.parse(s3.swap).date === s0.today, JSON.stringify(s3));

  // 5. 切回页面（visibilitychange）或窗口获得焦点（focus）也会检查日期（先清掉当天换词记录，卡片回到今天的原词）
  await a.ev("localStorage.removeItem('cet6_today_word_swap'); renderTodayWord(); true");
  await a.sleep(100);
  const base = JSON.parse(await a.ev(state));
  const hidden = await a.ev("document.hidden");
  await a.ev("(function(){ var t = new Date(); t.setDate(t.getDate() + 1); renderTodayWord(t); document.getElementById('toastContainer').innerHTML = ''; return true; })()");
  await a.sleep(100);
  const s4 = JSON.parse(await a.ev(state));
  await a.ev("window.dispatchEvent(new Event('focus')); true");
  await a.sleep(250);
  const s5 = JSON.parse(await a.ev(state));
  a.check('卡片停在别的日期时，窗口获得焦点自动刷新回今天并提示', s4.date === nextK && s5.date === base.today && s5.shown === base.today && s5.word === base.word && !s5.reset && s5.toast.indexOf('新的一天，今日一词换成了 ' + base.word) !== -1, JSON.stringify(s4) + ' | ' + JSON.stringify(s5));

  await a.ev("(function(){ var t = new Date(); t.setDate(t.getDate() + 1); renderTodayWord(t); document.getElementById('toastContainer').innerHTML = ''; return true; })()");
  await a.sleep(100);
  await a.ev("document.dispatchEvent(new Event('visibilitychange')); true");
  await a.sleep(250);
  const s6 = JSON.parse(await a.ev(state));
  a.check('切回页面（visibilitychange）后自动刷新回今天' + (hidden ? '（无头页面处于隐藏态，监听不触发，保持原样）' : ''), hidden ? (s6.date === nextK) : (s6.date === base.today && s6.word === base.word && s6.shown === base.today && !s6.reset), JSON.stringify(s6));

  // 6. 切回背诵页也会刷新为今天（沿用 switchTab）
  await a.ev("(function(){ var t = new Date(); t.setDate(t.getDate() + 1); renderTodayWord(t); return true; })()");
  await a.sleep(100);
  await a.ev("switchTab('memorize'); true");
  await a.sleep(200);
  const s7 = JSON.parse(await a.ev(state));
  a.check('停在别的日期时切回背诵页，卡片恢复为今天', s7.date === base.today && s7.word === base.word && s7.shown === base.today && !s7.reset, JSON.stringify(s7));

  // 7. 词库为空时检查不抛错
  const r2 = JSON.parse(await a.ev("(function(){ var v = vocabulary; var r = 'err'; try { vocabulary = []; renderTodayWord(); var h = todayWordShownKey; todayWordCheckDate(new Date()); r = 'ok:' + h; } catch (e) { r = 'err:' + e.message; } vocabulary = v; renderTodayWord(); return JSON.stringify({ r: r }); })()"));
  a.check('词库为空时渲染隐藏卡片、显示日期清空，调用检查不抛错', r2.r === 'ok:null', JSON.stringify(r2));

  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.s === null) localStorage.removeItem('cet6_today_word_swap'); else localStorage.setItem('cet6_today_word_swap', b.s); renderTodayWord(); return true; })()");
};