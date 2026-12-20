// 今日一词近七天回顾：背诵页「今日一词」卡片底部多一个「近七天」小按钮，点开在卡片下方列出最近七天每天按日期轮换的今日词，今天标「今天」，点某一行打开该词详情。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/today-word-history.js
//   测 www 副本加 --url=http://127.0.0.1:8765/www/index.html
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), s: localStorage.getItem('cet6_today_word_swap') })");
  await a.ev("errorWords = []; masteredWords = []; favoriteWords = []; saveData(); localStorage.removeItem('cet6_today_word_swap'); renderTodayWord(); true");
  await a.sleep(200);

  const btnInfo = "JSON.stringify((function(){ var b = document.getElementById('todayWordHistoryBtn'); var bar = document.getElementById('todayWordBar'); var p = document.getElementById('todayWordHistory'); return { has: !!b, tag: b ? b.tagName + ':' + b.type : '', text: b ? b.textContent : '', inBar: !!(b && bar && bar.contains(b)), afterDef: !!(b && document.getElementById('todayWordDef') && document.getElementById('todayWordDef').compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING), panel: !!p, afterBar: !!(p && bar && bar.nextElementSibling === p), hidden: p ? getComputedStyle(p).display === 'none' : false, popup: getComputedStyle(document.getElementById('wordDetailPopup')).display }; })())";
  const panelState = "JSON.stringify((function(){ var p = document.getElementById('todayWordHistory'); if (!p) return { none: true }; var rows = Array.prototype.slice.call(p.querySelectorAll('.today-word-history-item')); return { shown: getComputedStyle(p).display !== 'none', n: rows.length, dates: rows.map(function(r){ return r.getAttribute('data-date'); }), words: rows.map(function(r){ return r.querySelector('.today-word-history-word').textContent; }), labels: rows.map(function(r){ return r.querySelector('.today-word-history-date').textContent; }), todayCls: rows.map(function(r){ return r.className.indexOf('today-word-history-today') !== -1; }), tags: rows.map(function(r){ return r.tagName + ':' + r.type; }), defs: rows.map(function(r){ return r.querySelector('.today-word-history-def').textContent; }), tip: p.querySelector('.today-word-history-tip') ? p.querySelector('.today-word-history-tip').textContent : '', card: document.getElementById('todayWordText').textContent, cardDate: document.getElementById('todayWordDate').textContent, toast: document.getElementById('toastContainer').textContent, popup: getComputedStyle(document.getElementById('wordDetailPopup')).display, swap: localStorage.getItem('cet6_today_word_swap') }; })())";

  // 独立的期望值：已掌握清空后词池就是全词库，按日期序号取模（当天没换词时偏移为 0）
  const expected = JSON.parse(await a.ev("JSON.stringify((function(){ var now = new Date(); var out = []; for (var back = 6; back >= 0; back--) { var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back); var item = vocabulary[todayWordDayNumber(d) % vocabulary.length]; out.push({ key: todayWordDateKey(d), word: item.word, def: item.definition || '' }); } return out; })())"));

  // 1. 入口按钮在卡片内、面板紧跟在卡片之后且默认隐藏
  const b = JSON.parse(await a.ev(btnInfo));
  a.check('卡片底部有「近七天」按钮（BUTTON:button），在 #todayWordBar 内且在释义之后；回顾面板紧跟卡片之后、默认隐藏、弹窗关闭', b.has && b.tag === 'BUTTON:button' && b.text === '近七天' && b.inBar && b.afterDef && b.panel && b.afterBar && b.hidden && b.popup === 'none', JSON.stringify(b));

  // 2. 点「近七天」展开：7 行、从 6 天前到今天、每行是按钮、词与日期轮换一致
  await a.click('#todayWordHistoryBtn');
  await a.sleep(250);
  const p1 = JSON.parse(await a.ev(panelState));
  await a.shot('today-word-history-open', false);
  const datesOk = p1.dates && p1.dates.length === 7 && p1.dates.every((d, i) => d === expected[i].key);
  const wordsOk = p1.words && p1.words.length === 7 && p1.words.every((w, i) => w === expected[i].word);
  const defsOk = p1.defs && p1.defs.every((d, i) => d === expected[i].def);
  a.check('点「近七天」展开面板：7 行按钮，日期从 6 天前到今天，每天的词与释义都等于按日期轮换的原词，点按钮不打开详情弹窗、不改换词记录', p1.shown && p1.n === 7 && p1.tags.every(t => t === 'BUTTON:button') && datesOk && wordsOk && defsOk && p1.popup === 'none' && p1.swap === null && p1.toast === '', JSON.stringify(p1));

  // 3. 只有最后一行标「今天」，日期标签带「今天」，其余行只有月-日；今天行词就是卡片上的词
  const labelsOk = p1.labels.length === 7 && p1.labels.slice(0, 6).every((l, i) => l === expected[i].key.slice(5)) && p1.labels[6] === expected[6].key.slice(5) + ' 今天';
  const todayOk = p1.todayCls.length === 7 && p1.todayCls.slice(0, 6).every(v => v === false) && p1.todayCls[6] === true;
  a.check('只有最后一行标「今天」并高亮，标签为「月-日 今天」，其余 6 行只写月-日；今天行的词与卡片一致，底部有说明文字', labelsOk && todayOk && p1.words[6] === p1.card && p1.cardDate === expected[6].key && p1.tip.indexOf('按日期轮换') !== -1, JSON.stringify({ labels: p1.labels, todayCls: p1.todayCls, tip: p1.tip }));

  // 4. 点过去某一行（第 2 行）打开该词详情，不是今天的词，也不改卡片
  await a.click('.today-word-history-item[data-date="' + expected[1].key + '"]');
  await a.sleep(250);
  const d1 = JSON.parse(await a.ev("JSON.stringify({ popup: getComputedStyle(document.getElementById('wordDetailPopup')).display, wd: document.getElementById('wdWord').textContent, card: document.getElementById('todayWordText').textContent, date: document.getElementById('todayWordDate').textContent, swap: localStorage.getItem('cet6_today_word_swap') })"));
  a.check('点过去某一行打开该词的详情弹窗（不是今天的词），今日一词卡片不变、不记换词', d1.popup !== 'none' && d1.wd === expected[1].word && d1.wd !== p1.card && d1.card === p1.card && d1.date === expected[6].key && d1.swap === null, JSON.stringify(d1));
  await a.ev("closeWordDetail(); true");
  await a.sleep(150);

  // 5. 当天点「换一个」后，面板里今天行跟着变成换过的词，过去 6 天不变；还原后回到原词
  await a.click('#todayWordSwap');
  await a.sleep(250);
  const p2 = JSON.parse(await a.ev(panelState));
  const swappedPast = p2.words.slice(0, 6).every((w, i) => w === expected[i].word);
  a.check('当天换一个后，面板里今天行显示换过的词且与卡片一致，过去 6 天不变，面板保持展开', p2.shown && swappedPast && p2.words[6] !== expected[6].word && p2.words[6] === p2.card && p2.dates[6] === expected[6].key, JSON.stringify(p2));
  await a.click('#todayWordReset');
  await a.sleep(250);
  const p3 = JSON.parse(await a.ev(panelState));
  a.check('点还原后，面板里今天行也回到今天的按日期轮换原词', p3.shown && p3.words[6] === expected[6].word && p3.card === expected[6].word && p3.words[6] === p3.card, JSON.stringify(p3));

  // 6. 再点「近七天」收起面板并清空内容
  await a.click('#todayWordHistoryBtn');
  await a.sleep(200);
  const p4 = JSON.parse(await a.ev(panelState));
  a.check('再点「近七天」收起面板，内容清空', !p4.shown && p4.n === 0, JSON.stringify(p4));

  // 7. 词库为空（卡片隐藏）时，即使面板是展开状态也不显示；词库恢复后跟着卡片出现
  await a.click('#todayWordHistoryBtn');
  await a.sleep(150);
  const p5 = JSON.parse(await a.ev("(function(){ var v = vocabulary; var r = 'err'; try { vocabulary = []; renderTodayWord(); var p = document.getElementById('todayWordHistory'); var bar = document.getElementById('todayWordBar'); r = JSON.stringify({ barHidden: getComputedStyle(bar).display === 'none', panelHidden: getComputedStyle(p).display === 'none' }); } catch (e) { r = 'err:' + e.message; } vocabulary = v; renderTodayWord(); return r; })()"));
  const visBack = JSON.parse(await a.ev(panelState));
  a.check('词库为空时卡片隐藏、回顾面板也隐藏；词库恢复后卡片与面板都回来', p5.barHidden && p5.panelHidden && visBack.shown && visBack.n === 7, p5 + ' | ' + JSON.stringify({ shown: visBack.shown, n: visBack.n }));
  await a.click('#todayWordHistoryBtn');
  await a.sleep(150);

  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.s === null) localStorage.removeItem('cet6_today_word_swap'); else localStorage.setItem('cet6_today_word_swap', b.s); renderTodayWord(); return true; })()");
};