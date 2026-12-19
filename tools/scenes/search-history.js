// 词典页最近搜索词：词典页搜索框下方列出最近搜过的关键词，点击再搜，可清空。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/search-history.js
module.exports = async a => {
  await a.sleep(1500);

  const old = await a.ev("localStorage.getItem('cet6_search_history')");
  await a.ev("localStorage.removeItem('cet6_search_history'); searchHistoryRender(); switchTab('overview'); document.getElementById('overviewSearch').value=''; renderOverview(); true");
  await a.sleep(200);

  const boxInfo = "JSON.stringify({ exists: document.getElementById('searchHistoryBox') !== null, afterInput: document.getElementById('searchHistoryBox') && document.getElementById('searchHistoryBox').previousElementSibling && document.getElementById('searchHistoryBox').previousElementSibling.id === 'overviewSearch', display: document.getElementById('searchHistoryBox') ? document.getElementById('searchHistoryBox').style.display : '', label: document.querySelector('#searchHistoryBox .search-history-label') ? document.querySelector('#searchHistoryBox .search-history-label').textContent : '', chips: [].map.call(document.querySelectorAll('#searchHistoryBox .search-history-chip'), function(b){ return b.textContent; }), tags: [].map.call(document.querySelectorAll('#searchHistoryBox .search-history-chip'), function(b){ return b.tagName + ':' + b.type; }), clear: document.querySelector('#searchHistoryBox .search-history-clear') ? document.querySelector('#searchHistoryBox .search-history-clear').textContent : '', stored: JSON.parse(localStorage.getItem('cet6_search_history') || '[]') })";
  const setVal = q => "(function(){ var i = document.getElementById('overviewSearch'); i.value = " + JSON.stringify(q) + "; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()";
  const pressEnter = "(function(){ var i = document.getElementById('overviewSearch'); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return true; })()";

  // 1. 初始无记录：容器紧跟在搜索框后且隐藏
  const b0 = JSON.parse(await a.ev(boxInfo));
  a.check('搜索框下方注入最近搜索容器，无记录时隐藏', b0.exists && b0.afterInput && b0.display === 'none' && b0.chips.length === 0 && b0.stored.length === 0, JSON.stringify(b0));

  // 2. 输入后停留片刻自动记录（防抖），显示标签和快捷词
  await a.ev(setVal('abandon'));
  await a.sleep(300);
  const mid = JSON.parse(await a.ev(boxInfo));
  a.check('刚输入时还没记录（防抖中）', mid.chips.length === 0 && mid.stored.length === 0, JSON.stringify(mid));
  await a.sleep(700);
  const b1 = JSON.parse(await a.ev(boxInfo));
  a.check('输入停住后自动记录关键词并在下方显示标签、词按钮和清空按钮', b1.display === 'flex' && b1.label === '最近搜索' && b1.chips.length === 1 && b1.chips[0] === 'abandon' && b1.tags[0] === 'BUTTON:button' && b1.clear === '清空' && b1.stored.length === 1 && b1.stored[0] === 'abandon', JSON.stringify(b1));

  // 3. 回车立即记录，首尾空白压缩，最新在前
  await a.ev(setVal('  ability  '));
  await a.ev(pressEnter);
  await a.sleep(150);
  const b2 = JSON.parse(await a.ev(boxInfo));
  a.check('回车立即记录并压掉多余空白，最新的排最前', b2.chips.length === 2 && b2.chips[0] === 'ability' && b2.chips[1] === 'abandon' && b2.stored[0] === 'ability', JSON.stringify(b2));
  await a.sleep(800);

  // 4. 空白与超长关键词不记录
  await a.ev(setVal('   '));
  await a.ev(pressEnter);
  await a.sleep(150);
  await a.ev(setVal('abcdefghijklmnopqrstuvwxyz'));
  await a.ev(pressEnter);
  await a.sleep(150);
  const b3 = JSON.parse(await a.ev(boxInfo));
  a.check('纯空白和超过 20 字符的关键词不记录', b3.chips.length === 2 && b3.stored.length === 2, JSON.stringify(b3));
  await a.sleep(800);

  // 5. 去重（不区分大小写，保留最新写法）并把旧记录提到最前
  await a.ev("searchHistoryPush('Abandon'); searchHistoryPush('abnormal'); searchHistoryPush('abandon'); true");
  await a.sleep(100);
  const b4 = JSON.parse(await a.ev(boxInfo));
  a.check('重复关键词不新增，只更新写法和顺序并提到最前', b4.chips.length === 3 && b4.chips[0] === 'abandon' && b4.chips[1] === 'abnormal' && b4.chips[2] === 'ability' && b4.stored.length === 3, JSON.stringify(b4));

  // 6. 最多保留 10 个，超出丢最旧的
  await a.ev("for (var i = 1; i <= 12; i++) searchHistoryPush('word' + i); true");
  await a.sleep(100);
  const b5 = JSON.parse(await a.ev(boxInfo));
  a.check('最多保留 10 个，最新的在最前、最旧的被挤掉', b5.chips.length === 10 && b5.stored.length === 10 && b5.chips[0] === 'word12' && b5.chips[1] === 'word11' && b5.chips[9] === 'word3', JSON.stringify(b5));

  // 7. 点快捷词：填入搜索框、触发筛选、把自己提到最前
  await a.ev("searchHistoryClear(); searchHistoryPush('ability'); searchHistoryPush('abandon'); document.getElementById('overviewSearch').value = ''; renderOverview(); true");
  await a.sleep(150);
  const beforeClick = await a.ev("document.getElementById('overviewCount').textContent");
  await a.ev("document.querySelectorAll('#searchHistoryBox .search-history-chip')[1].click(); true");
  await a.sleep(200);
  const b6 = JSON.parse(await a.ev(boxInfo));
  const afterState = await a.ev("JSON.stringify({ input: document.getElementById('overviewSearch').value, count: document.getElementById('overviewCount').textContent })");
  const s6 = JSON.parse(afterState);
  a.check('点快捷词把关键词填回搜索框并触发筛选，且该词提到最前', s6.input === 'ability' && s6.count !== beforeClick && b6.chips.length === 2 && b6.chips[0] === 'ability' && b6.chips[1] === 'abandon' && b6.stored[0] === 'ability', afterState + ' | ' + JSON.stringify(b6));
  await a.shot('search-history-list', false);

  // 8. 点了快捷词后防抖再触发也不会重复记录
  await a.sleep(900);
  const b7 = JSON.parse(await a.ev(boxInfo));
  a.check('点快捷词后不会因为输入事件重复记录', b7.chips.length === 2 && b7.stored.length === 2, JSON.stringify(b7));

  // 9. 清空：记录清掉、容器隐藏、提示已清空
  await a.ev("document.querySelector('#searchHistoryBox .search-history-clear').click(); true");
  await a.sleep(150);
  const b8 = JSON.parse(await a.ev(boxInfo));
  const toast = await a.ev("document.getElementById('toastContainer').textContent");
  a.check('点清空后记录清空、容器隐藏并提示', b8.display === 'none' && b8.chips.length === 0 && b8.stored.length === 0 && toast.indexOf('已清空最近搜索') >= 0, JSON.stringify(b8) + ' | ' + toast);

  // 10. 重载读取：写入本机存储后 searchHistoryLoad 能读回并过滤非法项
  await a.ev("localStorage.setItem('cet6_search_history', JSON.stringify(['gaze', '  gaze ', 123, '', 'abcdefghijklmnopqrstuvwxyz', 'evident'])); searchHistoryRender(); true");
  await a.sleep(100);
  const b9 = JSON.parse(await a.ev(boxInfo));
  a.check('从本机存储读回时去重并跳过非字符串和超长项', b9.chips.length === 2 && b9.chips[0] === 'gaze' && b9.chips[1] === 'evident' && b9.display === 'flex', JSON.stringify(b9));

  await a.ev((old === null ? "localStorage.removeItem('cet6_search_history');" : "localStorage.setItem('cet6_search_history', " + JSON.stringify(old) + ");") + " searchHistoryRender(); document.getElementById('overviewSearch').value = ''; renderOverview(); switchTab('memorize'); true");
};