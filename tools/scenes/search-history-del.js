// 最近搜索词单个删除：词典页每个最近搜索标签旁有小「×」，点一下只删这一个，删光后整行隐藏并提示。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/search-history-del.js
module.exports = async a => {
  await a.sleep(1500);

  const old = await a.ev("localStorage.getItem('cet6_search_history')");
  await a.ev("localStorage.removeItem('cet6_search_history'); searchHistoryRender(); switchTab('overview'); document.getElementById('overviewSearch').value=''; renderOverview(); true");
  await a.sleep(200);

  const info = "JSON.stringify({ display: document.getElementById('searchHistoryBox').style.display, chips: [].map.call(document.querySelectorAll('#searchHistoryBox .search-history-chip'), function(b){ return b.textContent; }), dels: [].map.call(document.querySelectorAll('#searchHistoryBox .search-history-del'), function(b){ return b.tagName + ':' + b.type + ':' + b.textContent; }), items: document.querySelectorAll('#searchHistoryBox .search-history-item').length, lastIsClear: document.getElementById('searchHistoryBox').lastElementChild && document.getElementById('searchHistoryBox').lastElementChild.className === 'search-history-clear', stored: JSON.parse(localStorage.getItem('cet6_search_history') || '[]'), input: document.getElementById('overviewSearch').value, count: document.getElementById('overviewCount').textContent, toast: document.getElementById('toastContainer').textContent })";

  // 1. 三个记录各有一个「×」删除按钮，每个词标签和删除按钮包在一组里
  await a.ev("searchHistoryPush('ability'); searchHistoryPush('abandon'); searchHistoryPush('abnormal'); document.getElementById('overviewSearch').value = ''; renderOverview(); true");
  await a.sleep(150);
  const d0 = JSON.parse(await a.ev(info));
  a.check('每个最近搜索词旁有一个「×」删除按钮，清空按钮仍在行尾', d0.display === 'flex' && d0.chips.length === 3 && d0.chips[0] === 'abnormal' && d0.dels.length === 3 && d0.dels[0] === 'BUTTON:button:×' && d0.items === 3 && d0.lastIsClear, JSON.stringify(d0));

  // 2. 点第二个词的「×」：只删这一个，其他顺序不变，写入存储，提示已删除，不改搜索框
  const beforeCount = d0.count;
  await a.ev("document.querySelectorAll('#searchHistoryBox .search-history-del')[1].click(); true");
  await a.sleep(150);
  const d1 = JSON.parse(await a.ev(info));
  a.check('点某个词的「×」只删掉这个词，其余标签顺序不变并提示已删除', d1.chips.length === 2 && d1.chips[0] === 'abnormal' && d1.chips[1] === 'ability' && d1.stored.length === 2 && d1.stored[0] === 'abnormal' && d1.stored[1] === 'ability' && d1.toast.indexOf('已删除最近搜索 abandon') >= 0, JSON.stringify(d1));
  a.check('点「×」不会把词填回搜索框也不会改变筛选结果', d1.input === '' && d1.count === beforeCount, JSON.stringify(d1));

  // 3. 不区分大小写删除
  await a.ev("searchHistoryPush('Ability'); true");
  await a.sleep(100);
  const d2a = JSON.parse(await a.ev(info));
  await a.ev("document.querySelectorAll('#searchHistoryBox .search-history-del')[0].click(); true");
  await a.sleep(150);
  const d2 = JSON.parse(await a.ev(info));
  a.check('删除时不分大小写，写法和旧记录一起删掉', d2a.chips[0] === 'Ability' && d2a.chips.length === 2 && d2a.chips[1] === 'abnormal' && d2.chips.length === 1 && d2.chips.indexOf('ability') === -1 && d2.chips.indexOf('Ability') === -1 && d2.chips[0] === 'abnormal' && d2.stored.length === 1 && d2.stored[0] === 'abnormal', JSON.stringify(d2a) + ' | ' + JSON.stringify(d2));

  // 4. 删不存在的词：列表不变也不弹提示（此时只剩 abnormal 一条）
  await a.ev("document.getElementById('toastContainer').innerHTML = ''; searchHistoryRemove('zzz'); true");
  await a.sleep(120);
  const d3 = JSON.parse(await a.ev(info));
  a.check('删除不存在的词时列表不变也不弹提示', d3.display === 'flex' && d3.chips.length === 1 && d3.chips[0] === 'abnormal' && d3.stored.length === 1 && d3.toast.indexOf('已删除') === -1, JSON.stringify(d3));

  // 5. 删掉最后一个：整行隐藏并提示
  await a.ev("document.querySelectorAll('#searchHistoryBox .search-history-del')[0].click(); true");
  await a.sleep(150);
  const d5 = JSON.parse(await a.ev(info));
  a.check('删掉最后一个后整行隐藏、存储清空并提示已删除', d5.display === 'none' && d5.chips.length === 0 && d5.stored.length === 0 && d5.chips.length === 0 && d5.toast.indexOf('已删除最近搜索 abnormal') >= 0, JSON.stringify(d5));

  // 6. 删除后重新搜词，列表正常恢复且没有重复
  await a.ev("searchHistoryPush('gaze'); searchHistoryPush('evident'); searchHistoryPush('gaze'); true");
  await a.sleep(120);
  const d6 = JSON.parse(await a.ev(info));
  a.check('删除后继续记录仍正常，去重和最新在前不变', d6.display === 'flex' && d6.chips.length === 2 && d6.chips[0] === 'gaze' && d6.chips[1] === 'evident' && d6.dels.length === 2, JSON.stringify(d6));

  await a.ev("(function(){ var old = " + JSON.stringify(old) + "; if (old === null) localStorage.removeItem('cet6_search_history'); else localStorage.setItem('cet6_search_history', old); searchHistoryRender(); document.getElementById('overviewSearch').value = ''; renderOverview(); switchTab('memorize'); return true; })()");
};