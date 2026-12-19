// 最近查看：在单词弹窗里查过的词会被记下，词典页可按「最近查看」筛选（最新的在前）。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/recent-words.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('最近查看模块已加载', await a.ev("typeof recentWordsRecord === 'function' && typeof recentWordsOrder === 'function' && typeof recentWordsGet === 'function'"));
  a.check('词典页筛选里有「最近查看」chip', await a.ev("(function() { var el = document.querySelector('#overviewStatusChips span[onclick*=\"recent\"]'); return !!el && el.textContent === '最近查看'; })()"));

  const backup = await a.ev("JSON.stringify({ r: localStorage.getItem('cet6_recent_words'), d: localStorage.getItem('cet6_data'), f: localStorage.getItem('cet6_favorite') })");
  await a.ev("localStorage.removeItem('cet6_recent_words'); errorWords = []; masteredWords = []; favoriteWords = []; window._overviewStatus = 'all'; window._overviewDiff = 'all'; window._overviewLetter = 'all'; window._overviewSort = 'abc'; toggleOverviewFilter(); true");

  await a.click('.wd1-tabbar button[data-tab="overview"]');
  await a.sleep(400);

  // 还没有记录时切到最近查看
  await a.click('#overviewStatusChips span[onclick*="recent"]');
  await a.sleep(300);
  a.check('没有记录时「最近查看」显示空提示和 0 词', (await a.ev("document.getElementById('overviewCount').textContent")) === '(0词)' &&
    (await a.ev("document.getElementById('overviewList').textContent")).indexOf('还没有查看记录，点开任意单词弹窗后就会出现在这里') !== -1);

  const ws = JSON.parse(await a.ev("JSON.stringify([vocabulary[0].word, vocabulary[1].word, vocabulary[2].word])"));
  console.log('  words: ' + ws.join(', '));

  // 在弹窗里依次查三个词：记录按最新在前
  for (const w of ws) {
    await a.ev("showWordDetail(" + JSON.stringify(w) + "); true");
    await a.sleep(60);
    await a.ev("closeWordDetail(); true");
  }
  const rec1 = JSON.parse(await a.ev("localStorage.getItem('cet6_recent_words') || 'null'"));
  a.check('弹窗里查过的词按最新在前记在本机', Array.isArray(rec1) && rec1.length === 3 && rec1[0].word === ws[2] && rec1[1].word === ws[1] && rec1[2].word === ws[0] &&
    rec1.every(r => typeof r.time === 'number' && r.time > 0), JSON.stringify(rec1));

  // 再查一次最早的词：提到最前，不重复
  await a.ev("showWordDetail(" + JSON.stringify(ws[0]) + "); closeWordDetail(); true");
  a.check('重复查看只提到最前、不重复记录', JSON.parse(await a.ev("JSON.stringify(recentWordsGet())")).join('|') === [ws[0], ws[2], ws[1]].join('|') &&
    (await a.ev("recentWordsCount()")) === 3, await a.ev("recentWordsGet().join('|')"));

  // 查一个不存在的词：报错且不记录
  await a.ev("showWordDetail('zz-not-a-word'); true");
  await a.sleep(100);
  a.check('不存在的词不会记进最近查看', (await a.ev("recentWordsCount()")) === 3 && (await a.ev("document.getElementById('wdWord').textContent")) !== 'zz-not-a-word');

  // 词典页「最近查看」筛选：3 个词，最新的在前（不受 A-Z 排序影响）
  await a.ev("renderOverview(); true");
  await a.sleep(200);
  const listed = JSON.parse(await a.ev("JSON.stringify([...document.querySelectorAll('#overviewList .overview-word-item')].map(function(el) { return el.getAttribute('data-word'); }))"));
  a.check('「最近查看」列出 3 个词，按最近查看顺序而不是字母序', listed.join('|') === [ws[0], ws[2], ws[1]].join('|') && (await a.ev("document.getElementById('overviewCount').textContent")) === '(3词)', listed.join('|'));
  await a.shot('recent-words-list', true);

  // 在列表里点开另一个词（ws[1]）：弹窗打开并把它提到最前，重新筛选后排第一
  await a.ev("document.querySelector('#overviewList .overview-word-item[data-word=" + JSON.stringify(ws[1]) + "]').click(); true");
  await a.sleep(150);
  a.check('从词典列表点开的词也会记录并提到最前', (await a.ev("document.getElementById('wordDetailPopup').style.display")) === 'block' &&
    (await a.ev("document.getElementById('wdWord').textContent")) === ws[1] && (await a.ev("recentWordsGet()[0]")) === ws[1]);
  await a.ev("closeWordDetail(); renderOverview(); true");
  await a.sleep(150);
  const listed2 = JSON.parse(await a.ev("JSON.stringify([...document.querySelectorAll('#overviewList .overview-word-item')].map(function(el) { return el.getAttribute('data-word'); }))"));
  a.check('再次查看后排序更新为最新在前', listed2.join('|') === [ws[1], ws[0], ws[2]].join('|'), listed2.join('|'));

  // 搜索与最近查看可以叠加
  await a.type('#overviewSearch', ws[2]);
  await a.sleep(200);
  const listed3 = JSON.parse(await a.ev("JSON.stringify([...document.querySelectorAll('#overviewList .overview-word-item')].map(function(el) { return el.getAttribute('data-word'); }))"));
  a.check('搜索框和「最近查看」叠加过滤', listed3.length === 1 && listed3[0] === ws[2] && (await a.ev("document.getElementById('overviewCount').textContent")) === '(1词)', listed3.join('|'));
  await a.ev("document.getElementById('overviewSearch').value = ''; renderOverview(); true");

  // 切到其他状态筛选：不受最近查看影响
  await a.click('#overviewStatusChips span[onclick*="favorite"]');
  await a.sleep(200);
  a.check('切回其他筛选（已收藏）不受最近查看记录影响', (await a.ev("document.getElementById('overviewCount').textContent")) === '(0词)');
  await a.click('#overviewStatusChips span[onclick*="recent"]');
  await a.sleep(200);

  // 最多保留 50 个，超过后丢掉最旧的
  const cap2 = JSON.parse(await a.ev(`(function() {
    recentWordsClear();
    var i;
    for (i = 0; i < 55; i++) recentWordsRecord(vocabulary[i].word);
    var list = recentWordsGet();
    return JSON.stringify({ n: list.length, first: list[0], last: list[list.length - 1], w0: vocabulary[0].word, w54: vocabulary[54].word, w4: vocabulary[4].word, w5: vocabulary[5].word });
  })()`));
  a.check('记录上限 50：最新的是最后记的，最旧的第 0~4 个被挤掉', cap2.n === 50 && cap2.first === cap2.w54 && cap2.last === cap2.w5 && cap2.w0 !== cap2.last && cap2.w4 !== cap2.last, JSON.stringify(cap2));

  // 还原
  await a.ev("(function() { var b = " + JSON.stringify(backup) + "; if (b.r === null) localStorage.removeItem('cet6_recent_words'); else localStorage.setItem('cet6_recent_words', b.r); if (b.d !== null) localStorage.setItem('cet6_data', b.d); errorWords = []; masteredWords = []; favoriteWords = []; switchTab('memorize'); return true; })()");
};