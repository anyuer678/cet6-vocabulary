// 词根词缀拆解：单词弹窗里显示常见的前缀 / 词根 / 后缀及简短含义。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/word-roots.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('词根词缀模块已加载', await a.ev("typeof wordRootsAnalyze === 'function' && typeof renderWordRoots === 'function'"));
  a.check('自编小表约 80 条以上（前缀 / 后缀 / 词根三张表）', await a.ev("ROOT_PREFIX.length >= 30 && ROOT_SUFFIX.length >= 30 && ROOT_BASE.length >= 60"),
    await a.ev("ROOT_PREFIX.length + '/' + ROOT_SUFFIX.length + '/' + ROOT_BASE.length"));

  const stats = await a.ev("(function() { var n = 0; vocabulary.forEach(function(v) { if (wordRootsAnalyze(v.word)) n++; }); return { matched: n, total: vocabulary.length }; })()");
  console.log('  matched: ' + JSON.stringify(stats));
  a.check('词库里能拆出一批词（250 到 600 个）', stats.matched >= 250 && stats.matched <= 600, JSON.stringify(stats));

  const imp = await a.ev("wordRootsAnalyze('import').map(function(s) { return s.text + '(' + s.kind + ')'; }).join(' ')");
  a.check('import 拆成 im- + port', imp === 'im-(prefix) port(root)', imp);
  const vis = await a.ev("wordRootsAnalyze('visible').map(function(s) { return s.text + '(' + s.meaning + ')'; }).join(' ')");
  a.check('visible 拆成 vis + -ible', vis === 'vis(看) -ible(可…的)', vis);
  const tra = await a.ev("wordRootsAnalyze('transport').map(function(s) { return s.text; }).join(' ')");
  a.check('transport 拆成 trans- + port', tra === 'trans- port', tra);

  const alone = await a.ev("wordRootsAnalyze('norm') === null && wordRootsAnalyze('probe') === null");
  a.check('拆不出两段以上时不出结果（norm / probe）', alone);
  const stop = await a.ev("wordRootsAnalyze('anticipate') === null && wordRootsAnalyze('invite') === null && wordRootsAnalyze('face') === null");
  a.check('排除表生效：anticipate / invite / face 不拆', stop);
  a.check('非纯小写字母或太短的词不处理', await a.ev("wordRootsAnalyze('a') === null && wordRootsAnalyze('Import') === null && wordRootsAnalyze('') === null"));

  await a.ev("errorWords = []; masteredWords = []; saveData(); true");
  await a.ev("showWordDetail('inspect')");
  await a.sleep(300);
  a.check('单词弹窗出现「词根词缀」一栏', (await a.ev("getComputedStyle(document.getElementById('wdRoots')).display")) !== 'none' &&
    (await a.ev("(document.querySelector('#wdRoots .roots-title') || {}).textContent")) === '词根词缀');
  a.check('弹窗里显示三段：in- + spect + 无后缀', (await a.ev("document.querySelectorAll('#wdRoots .roots-seg').length")) === 2 &&
    (await a.ev("document.getElementById('wdRoots').textContent")).indexOf('in-') !== -1 &&
    (await a.ev("document.getElementById('wdRoots').textContent")).indexOf('spect') !== -1,
    await a.ev("document.getElementById('wdRoots').textContent"));
  a.check('有「仅供参考」说明', (await a.ev("(document.querySelector('#wdRoots .roots-note') || {}).textContent || ''")).indexOf('仅供记词参考') !== -1);
  await a.shot('roots-popup', true);

  await a.ev("showWordDetail('invisible')");
  await a.sleep(300);
  a.check('换词后拆解跟着变：in- + vis + -ible', (await a.ev("Array.prototype.map.call(document.querySelectorAll('#wdRoots .roots-seg .roots-text'), function(e) { return e.textContent; }).join(' ')")) === 'in- vis -ible',
    await a.ev("document.getElementById('wdRoots').textContent"));
  a.check('前缀 / 词根 / 后缀三种样式类都在', await a.ev("document.querySelectorAll('#wdRoots .roots-prefix').length === 1 && document.querySelectorAll('#wdRoots .roots-root').length === 1 && document.querySelectorAll('#wdRoots .roots-suffix').length === 1"));

  const plain = await a.ev("(function() { for (var i = 0; i < vocabulary.length; i++) if (!wordRootsAnalyze(vocabulary[i].word)) return vocabulary[i].word; return ''; })()");
  await a.ev("showWordDetail(" + JSON.stringify(plain) + ")");
  await a.sleep(300);
  a.check('拆不出来的词不显示这一栏', !!plain && (await a.ev("getComputedStyle(document.getElementById('wdRoots')).display")) === 'none' && (await a.ev("document.getElementById('wdRoots').textContent")) === '', plain);

  await a.ev("closeWordDetail(); errorWords = []; masteredWords = []; saveData(); true");
};