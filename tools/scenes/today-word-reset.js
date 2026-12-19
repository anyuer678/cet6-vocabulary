// 今日一词换一个后回到今天原词：背诵页「今日一词」卡片头部在换过词后多出「还原」小按钮，点一下清掉当天换词次数、回到按日期轮换的今日原词。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/today-word-reset.js
//   测 www 副本加 --url=http://127.0.0.1:8765/www/index.html
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), s: localStorage.getItem('cet6_today_word_swap') })");
  await a.ev("errorWords = []; masteredWords = []; favoriteWords = []; saveData(); localStorage.removeItem('cet6_today_word_swap'); renderTodayWord(); true");
  await a.sleep(200);

  const state = "JSON.stringify({ word: document.getElementById('todayWordText').textContent, cur: todayWordCurrent ? todayWordCurrent.word : '', swap: localStorage.getItem('cet6_today_word_swap'), toast: document.getElementById('toastContainer').textContent, popup: getComputedStyle(document.getElementById('wordDetailPopup')).display, visible: (function(){ var b = document.getElementById('todayWordReset'); if (!b) return false; return getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().height > 0; })(), text: document.getElementById('todayWordReset') ? document.getElementById('todayWordReset').textContent : '', tag: document.getElementById('todayWordReset') ? document.getElementById('todayWordReset').tagName + ':' + document.getElementById('todayWordReset').type : '', inHead: (function(){ var b = document.getElementById('todayWordReset'); var h = document.querySelector('#todayWordBar .today-word-head'); return !!(b && h && h.contains(b) && b.previousElementSibling && b.previousElementSibling.id === 'todayWordFav' && b.nextElementSibling && b.nextElementSibling.className.indexOf('today-word-more') !== -1); })() })";
  const layout = "(function(){ var h = document.querySelector('#todayWordBar .today-word-head'); var kids = Array.prototype.slice.call(h.children); var vis = kids.filter(function(k){ return getComputedStyle(k).display !== 'none'; }); var tops = vis.map(function(k){ return Math.round(k.getBoundingClientRect().top); }); var right = Math.max.apply(null, vis.map(function(k){ return k.getBoundingClientRect().right; })); var hr = h.getBoundingClientRect(); var tag = h.querySelector('.today-word-tag').getBoundingClientRect(); var date = h.querySelector('.today-word-date').getBoundingClientRect(); return JSON.stringify({ n: vis.length, oneLine: hr.height <= 48, fits: right <= hr.right + 1 && h.scrollWidth <= h.clientWidth + 1 && date.left >= tag.right + 2, gap: Math.round(date.left - tag.right), over: Math.round(right - hr.right), sw: h.scrollWidth, cw: h.clientWidth, hh: Math.round(hr.height) }); })()";

  // 1. 初始：按钮存在但在卡片头部隐藏，位置在「收藏」之后、「详情」之前
  const b1 = JSON.parse(await a.ev(state));
  a.check('初始没换过词：「还原」按钮存在于卡片头部（紧跟「收藏」、「详情」之前），文字「还原」，处于隐藏状态，弹窗关闭', b1.tag === 'BUTTON:button' && b1.text === '还原' && b1.inHead && !b1.visible && b1.popup === 'none' && b1.word.length > 0 && b1.swap === null, JSON.stringify(b1));
  await a.shot('today-word-reset-hidden', false);

  // 2. 点「换一个」：换成新词，还原按钮显示，头部一行排下
  const orig = b1.word;
  await a.click('#todayWordSwap');
  await a.sleep(250);
  const s1 = JSON.parse(await a.ev(state));
  const l1 = JSON.parse(await a.ev(layout));
  a.check('点「换一个」后换成新词，「还原」按钮显示出来，弹窗未打开，提示已换到新词', s1.word !== orig && s1.visible && s1.popup === 'none' && s1.toast.indexOf('已换到 ' + s1.word) !== -1 && s1.swap !== null, JSON.stringify(s1));
  a.check('换词后卡片头部 7 个可见元素在 400px 下排在同一行且不溢出', l1.oneLine && l1.fits && l1.n === 7, JSON.stringify(l1));
  await a.shot('today-word-reset-shown', false);

  // 3. 点「还原」：回到今日原词，清掉换词次数，按钮隐藏，提示已回到今日原词
  await a.click('#todayWordReset');
  await a.sleep(250);
  const s2 = JSON.parse(await a.ev(state));
  a.check('点「还原」回到今日原词，清掉当天换词次数，按钮隐藏，提示已回到今日原词，不打开弹窗', s2.word === orig && s2.cur === orig && s2.swap === null && !s2.visible && s2.toast.indexOf('已回到今日原词 ' + orig) !== -1 && s2.popup === 'none', JSON.stringify(s2));
  await a.shot('today-word-reset-done', false);

  // 4. 连换两次再还原，也回到同一个今日原词；换两次后模拟刷新仍显示还原按钮
  await a.click('#todayWordSwap');
  await a.sleep(200);
  await a.click('#todayWordSwap');
  await a.sleep(200);
  const s3 = JSON.parse(await a.ev(state));
  await a.ev("renderTodayWord(); true");
  await a.sleep(150);
  const s4 = JSON.parse(await a.ev(state));
  a.check('连换两次后换词次数为 2、还原按钮显示；重新渲染后保持换过的词与按钮', s3.word !== orig && JSON.parse(s3.swap).count === 2 && s3.visible && s4.word === s3.word && s4.visible && JSON.parse(s4.swap).count === 2, JSON.stringify(s3) + ' | ' + JSON.stringify(s4));
  await a.click('#todayWordReset');
  await a.sleep(250);
  const s5 = JSON.parse(await a.ev(state));
  a.check('连换两次后点「还原」回到今日原词，存储清空，按钮隐藏', s5.word === orig && s5.swap === null && !s5.visible && s5.toast.indexOf('已回到今日原词 ' + orig) !== -1, JSON.stringify(s5));

  // 5. 没换过词时直接调用 todayWordReset 不做任何事
  const s6 = JSON.parse(await a.ev("(function(){ document.getElementById('toastContainer').innerHTML = ''; todayWordReset(); return JSON.stringify({ word: document.getElementById('todayWordText').textContent, swap: localStorage.getItem('cet6_today_word_swap'), toast: document.getElementById('toastContainer').textContent, visible: (function(){ var b = document.getElementById('todayWordReset'); return getComputedStyle(b).display !== 'none'; })() }); })()"));
  a.check('没换过词时调用 todayWordReset 不改词、不写存储、不提示、按钮仍隐藏', s6.word === orig && s6.swap === null && s6.toast === '' && !s6.visible, JSON.stringify(s6));

  // 6. 跨天：当天换过词后渲染明天的卡片，「还原」按钮不显示
  await a.click('#todayWordSwap');
  await a.sleep(200);
  const s7 = JSON.parse(await a.ev("(function(){ var t = new Date(); t.setDate(t.getDate() + 1); renderTodayWord(t); var b = document.getElementById('todayWordReset'); return JSON.stringify({ visible: getComputedStyle(b).display !== 'none', date: document.getElementById('todayWordDate').textContent, word: document.getElementById('todayWordText').textContent }); })()"));
  a.check('当天换过词后渲染明天的今日一词，「还原」按钮不显示（明天的卡片是日期轮换的原词）', !s7.visible && s7.word !== orig, JSON.stringify(s7));

  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.s === null) localStorage.removeItem('cet6_today_word_swap'); else localStorage.setItem('cet6_today_word_swap', b.s); return true; })()");
};