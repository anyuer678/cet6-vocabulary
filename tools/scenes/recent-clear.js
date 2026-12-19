// 最近查看清空入口：词典页切到「最近查看」筛选且有记录时，列表上方出现「最近查看 N 个词」和「清空最近查看」按钮，点一下清掉记录并提示。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/recent-clear.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), r: localStorage.getItem('cet6_recent_words') })");
  const chipRecent = "document.querySelectorAll('#overviewStatusChips span')[5].click(); true";
  const chipAll = "document.querySelectorAll('#overviewStatusChips span')[0].click(); true";
  const barState = "JSON.stringify({ exists: !!document.getElementById('recentClearBar'), display: document.getElementById('recentClearBar') ? document.getElementById('recentClearBar').style.display : null, beforeList: (function(){ var b = document.getElementById('recentClearBar'), l = document.getElementById('overviewList'); return !!(b && l && b.nextElementSibling === l); })(), tip: document.getElementById('recentClearTip') ? document.getElementById('recentClearTip').textContent : '', btn: document.getElementById('recentClearBtn') ? document.getElementById('recentClearBtn').textContent : '', btnTag: document.getElementById('recentClearBtn') ? document.getElementById('recentClearBtn').tagName + ':' + document.getElementById('recentClearBtn').type : '', count: document.getElementById('overviewCount').textContent, items: document.querySelectorAll('#overviewList > *').length, listText: document.getElementById('overviewList').textContent.trim().slice(0, 40), toast: document.getElementById('toastContainer').textContent, raw: localStorage.getItem('cet6_recent_words'), status: window._overviewStatus })";

  // 1. 清空条已注入在列表正上方，默认隐藏，按钮文字正确
  await a.ev("switchTab('overview'); true");
  await a.sleep(300);
  await a.ev("localStorage.removeItem('cet6_recent_words'); window._overviewStatus = 'all'; renderOverview(); true");
  const b1 = JSON.parse(await a.ev(barState));
  a.check('清空条在列表正上方、默认隐藏，含「清空最近查看」按钮和计数文字', b1.exists && b1.beforeList && b1.display === 'none' && b1.btn === '清空最近查看' && b1.btnTag === 'BUTTON:button' && b1.tip === '', JSON.stringify(b1));

  // 2. 切到「最近查看」且没有记录：清空条隐藏，列表显示空提示
  await a.ev(chipRecent);
  await a.sleep(150);
  const s1 = JSON.parse(await a.ev(barState));
  a.check('切到最近查看且无记录时清空条隐藏，列表提示还没有查看记录', s1.status === 'recent' && s1.display === 'none' && s1.count === '(0词)' && s1.listText.indexOf('还没有查看记录') === 0, JSON.stringify(s1));

  // 3. 有记录时清空条出现，显示条数和列表
  await a.ev("recentWordsSave([{ word: 'abrupt', time: 2 }, { word: 'abolish', time: 1 }]); renderOverview(); true");
  await a.sleep(150);
  const s2 = JSON.parse(await a.ev(barState));
  a.check('最近查看有 2 条记录时清空条出现，显示条数且按钮可用', s2.display === '' && s2.tip === '最近查看 2 个词' && s2.count === '(2词)' && s2.items === 2 && s2.listText.indexOf('abrupt') === 0 && s2.beforeList, JSON.stringify(s2));
  await a.shot('recent-clear-bar', false);

  // 4. 点「清空最近查看」：记录清空、提示、清空条隐藏、列表恢复空提示
  await a.ev("document.getElementById('recentClearBtn').click(); true");
  await a.sleep(200);
  const s3 = JSON.parse(await a.ev(barState));
  a.check('点清空后记录清空并提示，清空条隐藏，列表恢复空提示', s3.raw === null && s3.toast.indexOf('已清空最近查看记录') >= 0 && s3.display === 'none' && s3.count === '(0词)' && s3.listText.indexOf('还没有查看记录') === 0 && s3.status === 'recent', JSON.stringify(s3));
  await a.shot('recent-clear-done', false);

  // 5. 切回「全部」筛选时不显示清空条（即使有记录）
  await a.ev("recentWordsSave([{ word: 'abrupt', time: 3 }, { word: 'abolish', time: 2 }]); " + chipAll);
  await a.sleep(150);
  const s4 = JSON.parse(await a.ev(barState));
  a.check('切回全部筛选时清空条隐藏', s4.status === 'all' && s4.display === 'none' && s4.items > 2, JSON.stringify(s4));

  // 6. 清空后从单词弹窗查词又能重新记录并显示清空条
  await a.ev("recentWordsClear(); window._overviewStatus = 'recent'; showWordDetail('abrupt'); closeWordDetail(); renderOverview(); true");
  await a.sleep(150);
  const s5 = JSON.parse(await a.ev(barState));
  a.check('清空后再查词能重新记录，清空条重新出现并显示 1 个词', s5.display === '' && s5.tip === '最近查看 1 个词' && s5.items === 1 && s5.raw !== null && JSON.parse(s5.raw).length === 1, JSON.stringify(s5));

  // 7. 带搜索词时清空：记录清空并提示，搜索词保留，列表显示没有匹配
  await a.ev("recentWordsSave([{ word: 'abrupt', time: 3 }, { word: 'abolish', time: 2 }]); var si = document.getElementById('overviewSearch'); si.value = 'ab'; renderOverview(); true");
  await a.sleep(150);
  const s6 = JSON.parse(await a.ev(barState));
  await a.ev("document.getElementById('recentClearBtn').click(); true");
  await a.sleep(200);
  const s7 = JSON.parse(await a.ev(barState + "" ));
  const searchKept = await a.ev("document.getElementById('overviewSearch').value");
  a.check('带搜索词时有记录显示清空条（条数为记录总数），清空后搜索词保留、记录清空并提示', s6.display === '' && s6.tip === '最近查看 2 个词' && s7.raw === null && s7.display === 'none' && s7.toast.indexOf('已清空最近查看记录') >= 0 && s7.listText.indexOf('没有匹配的单词') === 0 && searchKept === 'ab', JSON.stringify(s6) + ' ' + JSON.stringify(s7) + ' ' + searchKept);

  await a.ev("document.getElementById('overviewSearch').value = ''; window._overviewStatus = 'all'; renderOverview(); true");
  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.r === null) localStorage.removeItem('cet6_recent_words'); else localStorage.setItem('cet6_recent_words', b.r); return true; })()");
};