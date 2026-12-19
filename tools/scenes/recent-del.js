// 最近查看单个删除：词典页「最近查看」筛选下每条记录旁有一个小「×」，点一下只删掉这个词的查看记录并提示。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/recent-del.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), r: localStorage.getItem('cet6_recent_words') })");
  const state = "JSON.stringify({ status: window._overviewStatus, items: document.querySelectorAll('#overviewList .overview-word-item').length, delBtns: document.querySelectorAll('#overviewList .recent-del-btn').length, delWords: Array.prototype.map.call(document.querySelectorAll('#overviewList .recent-del-btn'), function(b){ return b.getAttribute('aria-label'); }), raw: localStorage.getItem('cet6_recent_words'), tip: document.getElementById('recentClearTip').textContent, bar: document.getElementById('recentClearBar').style.display, count: document.getElementById('overviewCount').textContent, listText: document.getElementById('overviewList').textContent.trim().slice(0, 30), toast: document.getElementById('toastContainer').textContent, popup: getComputedStyle(document.getElementById('wordDetailPopup')).display })";

  await a.ev("switchTab('overview'); true");
  await a.sleep(300);
  await a.ev("recentWordsSave([{ word: 'abrupt', time: 2 }, { word: 'abolish', time: 1 }]); window._overviewStatus = 'recent'; renderOverview(); true");
  await a.sleep(150);

  const s1 = JSON.parse(await a.ev(state));
  const btnInfo = JSON.parse(await a.ev("JSON.stringify(Array.prototype.map.call(document.querySelectorAll('#overviewList .recent-del-btn'), function(b){ var row = b.parentNode; var item = row.closest('.overview-word-item'); return { text: b.textContent, tag: b.tagName + ':' + b.type, word: item.getAttribute('data-word'), inRow: row.classList.contains('items-center'), title: b.title }; }))"));
  a.check('最近查看有 2 条记录时每条旁各有一个「×」按钮，顺序与记录一致', s1.status === 'recent' && s1.items === 2 && s1.delBtns === 2 && btnInfo[0].word === 'abrupt' && btnInfo[1].word === 'abolish' && btnInfo[0].text === '×' && btnInfo[1].text === '×' && btnInfo.every(x => x.tag === 'BUTTON:button' && x.inRow && x.title.indexOf('删除最近查看 ') === 0), JSON.stringify(s1) + ' ' + JSON.stringify(btnInfo));
  await a.shot('recent-del-list', false);

  await a.ev("document.querySelectorAll('#overviewList .recent-del-btn')[1].click(); true");
  await a.sleep(200);
  const s2 = JSON.parse(await a.ev(state));
  const raw2 = JSON.parse(s2.raw || '[]').map(x => x.word);
  a.check('点第二个词的「×」只删掉该词，其余记录和顺序不变，提示已删除', raw2.length === 1 && raw2[0] === 'abrupt' && s2.items === 1 && s2.delBtns === 1 && s2.tip === '最近查看 1 个词' && s2.bar === '' && s2.toast.indexOf('已删除最近查看 abolish') >= 0, JSON.stringify(s2));
  a.check('点「×」不会打开单词详情弹窗', s2.popup === 'none', s2.popup);
  await a.shot('recent-del-done', false);

  await a.ev("document.querySelector('#overviewList .recent-del-btn').click(); true");
  await a.sleep(200);
  const s3 = JSON.parse(await a.ev(state));
  a.check('删掉最后一个后存储清空、清空条隐藏、列表恢复空提示', s3.raw === null && s3.items === 0 && s3.delBtns === 0 && s3.bar === 'none' && s3.count === '(0词)' && s3.listText.indexOf('还没有查看记录') === 0 && s3.toast.indexOf('已删除最近查看 abrupt') >= 0, JSON.stringify(s3));

  const miss = await a.ev("(function(){ recentWordsSave([{ word: 'abrupt', time: 2 }, { word: 'abolish', time: 1 }]); var before = localStorage.getItem('cet6_recent_words'); var r1 = recentWordsRemove('zzz'); var r2 = recentWordsRemove(''); var same = localStorage.getItem('cet6_recent_words') === before; var r3 = recentWordsRemove('ABRUPT'); var after = JSON.parse(localStorage.getItem('cet6_recent_words')).map(function(x){ return x.word; }); return JSON.stringify({ r1: r1, r2: r2, same: same, r3: r3, after: after }); })()");
  a.check('删不存在的词或空词返回 false 且不改存储；不分大小写匹配并只删该词', miss === JSON.stringify({ r1: false, r2: false, same: true, r3: true, after: ['abolish'] }), miss);

  await a.ev("document.querySelectorAll('#overviewStatusChips span')[0].click(); true");
  await a.sleep(150);
  const s4 = JSON.parse(await a.ev(state));
  a.check('切到「全部」筛选时列表里不出现删除按钮', s4.status === 'all' && s4.delBtns === 0 && s4.items > 2, JSON.stringify(s4));

  await a.ev("window._overviewStatus = 'all'; renderOverview(); (function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.r === null) localStorage.removeItem('cet6_recent_words'); else localStorage.setItem('cet6_recent_words', b.r); return true; })()");
};