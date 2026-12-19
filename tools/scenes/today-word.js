// 今日一词：背诵页顶部按日期轮换展示一个词，未掌握的优先，可点开查详情。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/today-word.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('今日一词模块已加载', await a.ev("typeof todayWordPick === 'function' && typeof renderTodayWord === 'function' && document.getElementById('todayWordBar') !== null"));

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), r: localStorage.getItem('cet6_recent_words') })");
  await a.ev("errorWords = []; masteredWords = []; favoriteWords = []; saveData(); renderTodayWord(); true");
  await a.sleep(200);

  a.check('背诵页顶部显示今日一词卡片', await a.ev("document.getElementById('todayWordBar').getClientRects().length > 0"));
  const today = await a.ev("(function(){ var d = new Date(); var w = todayWordPick(vocabulary, masteredWords, d); return JSON.stringify({ word: w.word, date: todayWordDateKey(d), text: document.getElementById('todayWordText').textContent, shownDate: document.getElementById('todayWordDate').textContent, def: document.getElementById('todayWordDef').textContent }); })()");
  const t = JSON.parse(today);
  console.log('  today: ' + t.date + ' -> ' + t.word);
  a.check('卡片上的单词、日期、释义与当天选出的词一致', t.text === t.word && t.shownDate === t.date && t.date.indexOf('-') === 4 && t.def.length > 0, today);

  const pick = await a.ev("(function(){ var w = []; for (var i = 0; i < 50; i++) w.push(vocabulary[i]); var d1 = new Date(2026, 11, 19); var d2 = new Date(2026, 11, 20); var a1 = todayWordPickDate(w, [], todayWordDayNumber(d1), 'x'); var b1 = todayWordPickDate(w, [], todayWordDayNumber(d1), 'x'); var a2 = todayWordPickDate(w, [], todayWordDayNumber(d2), 'x'); return JSON.stringify({ same: a1.word === b1.word, a1: a1.word, a2: a2.word, n: w.length }); })()");
  const p = JSON.parse(pick);
  a.check('同一天选出的词固定，第二天顺延到下一个', p.same && p.a1 !== p.a2, pick);

  const prior = await a.ev("(function(){ var w = [{word:'aaa',definition:'a'},{word:'bbb',definition:'b'},{word:'ccc',definition:'c'}]; var m = ['aaa','bbb']; var out = []; for (var day = 1; day <= 12; day++) out.push(todayWordPickDate(w, m, day, 'd').word); return JSON.stringify(out); })()");
  const pr = JSON.parse(prior);
  a.check('已掌握的词会被跳过，未掌握的优先', pr.every(x => x === 'ccc'), prior);

  const allDone = await a.ev("(function(){ var w = [{word:'aaa',definition:'a'},{word:'bbb',definition:'b'}]; var r = todayWordPickDate(w, ['aaa','bbb'], 3, 'd'); return !!r && (r.word === 'aaa' || r.word === 'bbb'); })()");
  a.check('全部掌握时仍从整个词库轮换，不空白', allDone === true);

  const safe = await a.ev("(function(){ var old = vocabulary; var w = [{word:'zztest',phonetic:'/t/',pos:'n.',definition:'<b>加粗</b>'}]; vocabulary = w; renderTodayWord(new Date(2026, 11, 19)); var ok = document.getElementById('todayWordDef').textContent === '<b>加粗</b>' && document.getElementById('todayWordDef').children.length === 0 && document.getElementById('todayWordText').textContent === 'zztest'; vocabulary = old; renderTodayWord(); return ok; })()");
  a.check('词条文字用 textContent 写入，特殊字符不会被当成标签', safe === true);

  a.check('点卡片打开同一个词的详情弹窗', await a.ev("(function(){ document.getElementById('todayWordBar').click(); var pop = document.getElementById('wordDetailPopup'); var ok = !!pop && getComputedStyle(pop).display !== 'none' && document.getElementById('wdWord').textContent === todayWordCurrent.word; closeWordDetail(); return ok; })()") === true);

  const before = await a.ev("document.getElementById('todayWordText').textContent");
  const afterMaster = await a.ev("(function(){ var old = masteredWords.slice(); masteredWords.push(todayWordCurrent.word); switchTab('memorize'); var now = document.getElementById('todayWordText').textContent; masteredWords = old; switchTab('memorize'); return now; })()");
  a.check('把今天的词标为已掌握后回到背诵页，卡片会换一个未掌握的词', afterMaster !== before, before + ' -> ' + afterMaster);

  await a.shot('today-word-memorize', false);

  await a.ev("localStorage.removeItem('cet6_recent_words'); " + (JSON.parse(backup).d ? "localStorage.setItem('cet6_data', " + JSON.stringify(JSON.parse(backup).d) + ");" : "localStorage.removeItem('cet6_data');") + " loadData(); renderTodayWord(); true");
};