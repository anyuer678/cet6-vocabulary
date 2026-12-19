// 打印生词表：错词本 / 已收藏 / 待学三种范围，释义可留空当默写纸，打印样式只输出白纸内容。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/print-list.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('打印生词表模块已加载', await a.ev("typeof printListOpen === 'function' && typeof printListPrint === 'function' && typeof printListCollect === 'function'"));
  a.check('错词本与词典页都有「打印生词表」入口', await a.ev("(function(){ var b1 = document.querySelector('#errors button[onclick*=\"printListOpen\"], #errors .btn[onclick*=\"printListOpen\"]'); var b2 = document.querySelector('#overview .btn[onclick*=\"printListOpen\"]'); return !!b1 && b1.textContent.indexOf('打印生词表') !== -1 && !!b2 && b2.textContent.indexOf('打印生词表') !== -1; })()"));
  a.check('打印样式表已加载', await a.ev("(function(){ for (var i = 0; i < document.styleSheets.length; i++) { var ss = document.styleSheets[i]; if (ss.href && ss.href.indexOf('print-list.css') !== -1) { try { return ss.cssRules.length > 0; } catch (e) { return false; } } } return false; })()"));

  await a.ev("(function(){ window.__printed = 0; window.print = function(){ window.__printed++; }; var v = vocabulary; errorWords = [v[0], v[1], v[2]].map(function(w){ return { word: w.word, phonetic: w.phonetic, pos: w.pos, definition: w.definition, count: 1 }; }); masteredWords = [v[3].word, v[4].word]; favoriteWords = [v[6].word, v[5].word]; return true; })()");

  // 从错词本按钮进入：默认错词本范围，按字母序
  await a.click('.wd1-tabbar button[data-tab="errors"]');
  await a.sleep(300);
  await a.ev("document.querySelector('#errors .btn[onclick*=\"printListOpen\"]').click(); true");
  await a.sleep(250);
  const expWrong = JSON.parse(await a.ev("JSON.stringify([vocabulary[0], vocabulary[1], vocabulary[2]].map(function(w){ return w.word; }).sort())"));
  a.check('点错词本入口打开白纸预览，默认错词本范围', (await a.ev("getComputedStyle(document.getElementById('printListOverlay')).display")) === 'flex' &&
    (await a.ev("document.querySelector('.print-list-chip.active').getAttribute('data-range')")) === 'wrong' &&
    (await a.ev("document.getElementById('printListTitle').textContent")) === 'CET-6 错词表');
  const wrongRows = JSON.parse(await a.ev("JSON.stringify([...document.querySelectorAll('#printListBody tr')].map(function(tr){ var td = tr.querySelectorAll('td'); return { w: td[1].querySelector('.print-word').textContent, def: td[3].textContent, pos: td[2].textContent }; }))"));
  a.check('错词本列出 3 个词，按字母序，释义与词条一致', wrongRows.length === 3 && wrongRows.map(r => r.w).join('|') === expWrong.join('|') &&
    wrongRows[0].def === (await a.ev("vocabulary.find(function(w){ return w.word === '" + expWrong[0] + "'; }).definition")) &&
    (await a.ev("document.getElementById('printListCount').textContent")) === '共 3 个词', JSON.stringify(wrongRows));
  a.check('表头是 # / 单词 / 词性 / 释义', (await a.ev("[...document.querySelectorAll('#printListTable thead th')].map(function(th){ return th.textContent; }).join('|')")) === '#|单词|词性|释义');
  await a.shot('print-list-wrong', false);

  // 释义留空（默写自测）
  await a.click('#printListBlankCheck');
  await a.sleep(200);
  a.check('勾选释义留空后释义列变成下划线空位，标题行有提示', (await a.ev("document.querySelectorAll('#printListBody tr')[0].querySelectorAll('td')[3].querySelector('.print-blank') !== null")) &&
    (await a.ev("document.querySelectorAll('#printListBody tr')[0].querySelectorAll('td')[3].textContent")) === '' &&
    (await a.ev("document.getElementById('printListMeta').textContent")).indexOf('释义已留空') !== -1);

  // 切到已收藏：2 个词按字母序，取消留空后释义恢复
  await a.ev("document.querySelector('.print-list-chip[data-range=\"favorite\"]').click(); true");
  await a.sleep(200);
  const expFav = JSON.parse(await a.ev("JSON.stringify([vocabulary[5].word, vocabulary[6].word].sort())"));
  const favWords = JSON.parse(await a.ev("JSON.stringify([...document.querySelectorAll('#printListBody tr')].map(function(tr){ return tr.querySelectorAll('td')[1].querySelector('.print-word').textContent; }))"));
  a.check('已收藏范围列出 2 个词并排序，标题切换', favWords.join('|') === expFav.join('|') && (await a.ev("document.getElementById('printListTitle').textContent")) === 'CET-6 收藏词表' && favWords.indexOf('zz-not-a-word') === -1);
  await a.click('#printListBlankCheck');
  await a.sleep(150);
  a.check('取消留空后释义回来', (await a.ev("document.querySelectorAll('#printListBody tr')[0].querySelectorAll('td')[3].textContent")).length > 0);

  // 切到待学：词库去掉已掌握
  await a.ev("document.querySelector('.print-list-chip[data-range=\"todo\"]').click(); true");
  await a.sleep(600);
  const todoCount = await a.ev("document.querySelectorAll('#printListBody tr').length");
  a.check('待学范围 = 词库去掉已掌握的词', todoCount === (await a.ev("vocabulary.length")) - 2 && (await a.ev("document.getElementById('printListCount').textContent")) === '共 ' + todoCount + ' 个词' &&
    (await a.ev("document.getElementById('printListTitle').textContent")) === 'CET-6 待学生词表', String(todoCount));
  a.check('待学范围不包含已掌握的词', await a.ev("(function(){ var ws = [...document.querySelectorAll('#printListBody .print-word')].map(function(e){ return e.textContent; }); return ws.indexOf(masteredWords[0]) === -1 && ws.indexOf(masteredWords[1]) === -1; })()"));

  // 打印按钮调用 window.print
  await a.ev("document.getElementById('printListPrintBtn').click(); true");
  a.sleep(100);
  a.check('点打印按钮调用浏览器打印（非空词表）', (await a.ev("window.__printed")) === 1);

  // 回到错词本并清空：空提示，不触发打印
  await a.ev("document.querySelector('.print-list-chip[data-range=\"wrong\"]').click(); errorWords = []; printListSetRange('wrong'); true");
  await a.sleep(250);
  a.check('空范围显示空提示并隐藏表格', (await a.ev("getComputedStyle(document.getElementById('printListEmpty')).display")) === 'block' &&
    (await a.ev("getComputedStyle(document.getElementById('printListTable')).display")) === 'none' &&
    (await a.ev("document.getElementById('printListCount').textContent")) === '共 0 个词');
  await a.ev("document.getElementById('printListPrintBtn').click(); true");
  await a.sleep(250);
  a.check('空范围点打印不调用浏览器打印，并给出提示', (await a.ev("window.__printed")) === 1 &&
    (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('换个范围再打印') !== -1);

  // 恢复有词状态，验证打印样式：只显示白纸，工具栏和其余页面隐藏
  await a.ev("errorWords = [vocabulary[0], vocabulary[1], vocabulary[2]].map(function(w){ return { word: w.word, phonetic: w.phonetic, pos: w.pos, definition: w.definition, count: 1 }; }); printListSetRange('wrong'); true");
  await a.sleep(200);
  const simCss = await a.ev("(function(){ var css = ''; for (var i = 0; i < document.styleSheets.length; i++) { var ss = document.styleSheets[i]; var rules; try { rules = ss.cssRules; } catch (e) { continue; } if (!rules) continue; for (var j = 0; j < rules.length; j++) { var r = rules[j]; if (r.type === 4 && /print/.test(r.conditionText || '')) { for (var k = 0; k < r.cssRules.length; k++) { if (r.cssRules[k].cssText.indexOf('@page') !== 0) css += r.cssRules[k].cssText + '\\n'; } } } } var s = document.createElement('style'); s.id = 'printListSim'; s.textContent = css; document.head.appendChild(s); return css.length; })()");
  a.check('存在 @media print 规则并能在页面里模拟生效', simCss > 200, String(simCss));
  await a.sleep(250);
  const printState = JSON.parse(await a.ev("JSON.stringify({ bar: getComputedStyle(document.querySelector('.print-list-toolbar')).display, overlayPos: getComputedStyle(document.getElementById('printListOverlay')).position, tabbarHidden: document.querySelector('.wd1-tabbar').getClientRects().length === 0, paperBg: getComputedStyle(document.querySelector('.print-list-paper')).backgroundColor, paperW: document.querySelector('.print-list-paper').getBoundingClientRect().width })"));
  a.check('打印样式下工具栏与底栏隐藏、预览层回到文档流、白底黑字', printState.bar === 'none' && printState.tabbarHidden && printState.overlayPos === 'static' && printState.paperBg === 'rgb(255, 255, 255)', JSON.stringify(printState));
  const r0 = JSON.parse(await a.ev("JSON.stringify((function(){ var r = document.querySelector('#printListBody tr').getBoundingClientRect(); return { l: r.left, r: r.right, w: window.innerWidth }; })())"));
  a.check('打印样式下表格铺满页面宽度，不再受 400px 手机宽度限制', r0.r - r0.l > 300, JSON.stringify(r0));
  await a.shot('print-list-printview', true);

  // 深色模式下打印样式同样压成白底黑字
  await a.ev("document.documentElement.setAttribute('data-color-mode', 'dark'); true");
  await a.sleep(200);
  const darkState = JSON.parse(await a.ev("JSON.stringify({ paperBg: getComputedStyle(document.querySelector('.print-list-paper')).backgroundColor, paperColor: getComputedStyle(document.querySelector('.print-list-paper')).color, bodyBg: getComputedStyle(document.body).backgroundColor })"));
  a.check('深色模式下模拟打印仍是白底黑字', darkState.paperBg === 'rgb(255, 255, 255)' && darkState.paperColor === 'rgb(0, 0, 0)', JSON.stringify(darkState));
  await a.ev("document.documentElement.removeAttribute('data-color-mode'); var s = document.getElementById('printListSim'); if (s) s.remove(); true");
  await a.sleep(150);

  // 关闭
  await a.ev("document.getElementById('printListCloseBtn').click(); true");
  await a.sleep(150);
  a.check('点关闭按钮收起预览层并恢复页面滚动', (await a.ev("getComputedStyle(document.getElementById('printListOverlay')).display")) === 'none' && (await a.ev("document.body.style.overflow")) === '');
};