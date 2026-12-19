// 词典页随机抽词自测：词典页工具栏新增「随机一词」按钮，从当前筛选与搜索结果里随机挑一个词打开详情弹窗。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/random-word.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), r: localStorage.getItem('cet6_recent_words') })");
  const state = "JSON.stringify({ btn: !!document.getElementById('randomWordBtn'), text: document.getElementById('randomWordBtn') ? document.getElementById('randomWordBtn').textContent : '', tag: document.getElementById('randomWordBtn') ? document.getElementById('randomWordBtn').tagName + ':' + document.getElementById('randomWordBtn').type : '', beforeSpeak: (function(){ var b = document.getElementById('randomWordBtn'); var s = document.querySelector('#overview button[onclick=\"speakOverviewWord()\"]'); return !!(b && s && b.nextElementSibling === s && b.parentNode === s.parentNode); })(), popup: getComputedStyle(document.getElementById('wordDetailPopup')).display !== 'none', wd: document.getElementById('wdWord').textContent, toast: document.getElementById('toastContainer').textContent, recent: localStorage.getItem('cet6_recent_words') || '', len: (typeof overviewFilteredData !== 'undefined' && overviewFilteredData) ? overviewFilteredData.length : -1, first: (typeof overviewFilteredData !== 'undefined' && overviewFilteredData && overviewFilteredData.length) ? overviewFilteredData[0].word : '', second: (typeof overviewFilteredData !== 'undefined' && overviewFilteredData && overviewFilteredData.length > 1) ? overviewFilteredData[1].word : '', last: (typeof overviewFilteredData !== 'undefined' && overviewFilteredData && overviewFilteredData.length) ? overviewFilteredData[overviewFilteredData.length - 1].word : '', search: document.getElementById('overviewSearch').value })";

  // 1. 按钮已注入词典页工具栏，在「发音」前，与「打印生词表」同一组
  await a.ev("switchTab('overview'); true");
  await a.sleep(300);
  await a.ev("localStorage.removeItem('cet6_recent_words'); randomWordLast = ''; window._overviewStatus = 'all'; document.getElementById('overviewSearch').value = ''; renderOverview(); true");
  await a.sleep(150);
  const b1 = JSON.parse(await a.ev(state));
  a.check('词典页工具栏出现「随机一词」按钮，位于发音按钮前、与其同组，弹窗默认关闭', b1.btn && b1.text === '随机一词' && b1.tag === 'BUTTON:button' && b1.beforeSpeak && !b1.popup, JSON.stringify(b1));
  await a.shot('random-word-toolbar', false);

  // 2. 搜索 ab 后筛选结果多于 1 个；Math.random 固定 0 抽到第一个词，弹窗打开、提示、记入最近查看
  await a.ev("window._randomWordOrigRandom = Math.random; Math.random = function() { return 0; }; var si = document.getElementById('overviewSearch'); si.value = 'ab'; renderOverview(); true");
  await a.sleep(150);
  const f1 = JSON.parse(await a.ev(state));
  a.check('搜索 ab 后筛选结果有多个词', f1.len > 1 && f1.search === 'ab' && f1.first.length > 0 && f1.last.length > 0 && f1.first !== f1.last, JSON.stringify(f1));

  // 用真实随机点一次，确认抽到的词在筛选结果里
  await a.ev("Math.random = window._randomWordOrigRandom; document.getElementById('randomWordBtn').click(); true");
  await a.sleep(150);
  const r1 = JSON.parse(await a.ev(state));
  const inFiltered = await a.ev("overviewFilteredData.some(function(w){ return w.word === document.getElementById('wdWord').textContent; })");
  a.check('点「随机一词」打开详情弹窗，抽到的词在当前筛选结果里，提示随机抽到该词并记入最近查看', r1.popup && inFiltered && r1.toast.indexOf('随机抽到 ' + r1.wd) >= 0 && r1.recent.indexOf(r1.wd) >= 0, JSON.stringify(r1) + ' inFiltered=' + inFiltered);
  await a.shot('random-word-popup', false);

  // 3. 固定随机数为 0 时抽到筛选结果的第一个词（不是上次那个）
  await a.ev("closeWordDetail(); randomWordLast = ''; Math.random = function() { return 0; }; document.getElementById('randomWordBtn').click(); true");
  await a.sleep(150);
  const p1 = JSON.parse(await a.ev(state));
  a.check('随机数为 0 时抽到筛选结果的第一个词并打开弹窗', p1.popup && p1.wd === p1.first && p1.toast.indexOf('随机抽到 ' + p1.first) >= 0, JSON.stringify(p1));

  // 4. 固定随机数接近 1 时抽到最后一个词
  await a.ev("closeWordDetail(); Math.random = function() { return 0.999999; }; document.getElementById('randomWordBtn').click(); true");
  await a.sleep(150);
  const p2 = JSON.parse(await a.ev(state));
  a.check('随机数接近 1 时抽到筛选结果的最后一个词', p2.popup && p2.wd === p2.last && p2.wd !== p2.first, JSON.stringify(p2));

  // 5. 连续抽时不会立刻重复同一个词：上次是第一个，随机数仍为 0 就顺延到第二个
  await a.ev("closeWordDetail(); randomWordLast = overviewFilteredData[0].word; Math.random = function() { return 0; }; document.getElementById('randomWordBtn').click(); true");
  await a.sleep(150);
  const p3 = JSON.parse(await a.ev(state));
  a.check('上次抽到的词这次又被随机到时不重复，顺延到下一个词', p3.popup && p3.wd === p3.second && p3.wd !== p3.first, JSON.stringify(p3));

  // 6. 筛选结果为空时点击：不打开弹窗，提示没有可抽的单词
  await a.ev("closeWordDetail(); document.getElementById('toastContainer').innerHTML = ''; var si = document.getElementById('overviewSearch'); si.value = 'zzzzzzzz'; renderOverview(); true");
  await a.sleep(150);
  await a.ev("document.getElementById('randomWordBtn').click(); true");
  await a.sleep(150);
  const p4 = JSON.parse(await a.ev(state));
  a.check('当前筛选没有结果时点击不打开弹窗，提示没有可抽的单词', p4.len === 0 && !p4.popup && p4.toast.indexOf('当前筛选下没有可抽的单词') >= 0, JSON.stringify(p4));
  await a.shot('random-word-empty', false);

  // 7. 只抽当前筛选结果：切到「最近查看」只有 1 条记录时抽到的就是那一个词
  await a.ev("recentWordsSave([{ word: 'abrupt', time: 2 }]); window._overviewStatus = 'recent'; document.getElementById('overviewSearch').value = ''; renderOverview(); randomWordLast = ''; Math.random = function() { return 0; }; document.getElementById('randomWordBtn').click(); true");
  await a.sleep(150);
  const p5 = JSON.parse(await a.ev(state));
  a.check('切到最近查看且只有 1 条记录时抽到的就是该记录里的词', p5.len === 1 && p5.popup && p5.wd === 'abrupt', JSON.stringify(p5));

  await a.ev("closeWordDetail(); Math.random = window._randomWordOrigRandom; delete window._randomWordOrigRandom; randomWordLast = ''; document.getElementById('overviewSearch').value = ''; window._overviewStatus = 'all'; renderOverview(); true");
  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.r === null) localStorage.removeItem('cet6_recent_words'); else localStorage.setItem('cet6_recent_words', b.r); return true; })()");
};