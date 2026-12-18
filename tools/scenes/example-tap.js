// 例句点词查义：背诵卡片、单词弹窗、词典详情里的英文例句，六级词汇可点。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/example-tap.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('例句点词模块已加载', await a.ev("typeof setExampleText === 'function' && typeof tapRenderExamples === 'function'"));

  // 找一个例句里含有「另一个」六级词的词条，用来验证点词会切换弹窗
  const pair = await a.ev(`(function() {
    var re = new RegExp(LIT_TOKEN_RE.source, 'g'), m;
    for (var i = 0; i < vocabulary.length; i++) {
      var ex = vocabulary[i].example;
      if (!ex) continue;
      re.lastIndex = 0;
      while ((m = re.exec(ex)) !== null) {
        var l = litLemma(m[0]);
        if (l && l !== vocabulary[i].word) return { word: vocabulary[i].word, other: l, surface: m[0], example: ex };
      }
    }
    return null;
  })()`);
  console.log('  test pair: ' + JSON.stringify(pair));
  a.check('词库里存在例句含其它六级词的词条', !!pair);

  await a.ev("masteredWords = []; errorWords = []; saveData(); true");
  await a.ev("filteredWords = vocabulary.filter(function(w) { return w.word === 'abundant'; }); currentIndex = 0; updateWordCard(); true");
  await a.sleep(300);
  a.check('背诵卡片例句文字保持原样', (await a.ev("document.getElementById('exampleDisplay').textContent")) === 'China has abundant resources.');
  a.check('背诵卡片例句里的六级词带可点标记', await a.ev("document.querySelector('#exampleDisplay .tap-word[data-lemma=\"abundant\"]') !== null"),
    await a.ev("document.getElementById('exampleDisplay').innerHTML"));
  a.check('可点词按学习状态着色（未学）', await a.ev("document.querySelector('#exampleDisplay .tap-word[data-lemma=\"abundant\"]').classList.contains('tap-new')"));
  await a.shot('tap-card');

  await a.click('#exampleDisplay .tap-word[data-lemma="abundant"]');
  await a.sleep(300);
  a.check('点卡片例句里的词打开单词弹窗', (await a.ev("document.getElementById('wordDetailPopup').style.display")) === 'block' && (await a.ev("document.getElementById('wdWord').textContent")) === 'abundant');
  a.check('弹窗例句里的词也可点', (await a.ev("document.querySelectorAll('#wdExample .tap-word').length")) >= 1, await a.ev("document.getElementById('wdExample').innerHTML"));
  a.check('弹窗例句文字保持原样', (await a.ev("document.getElementById('wdExample').textContent")) === 'China has abundant resources.');
  await a.shot('tap-popup');

  if (pair) {
    await a.ev("showWordDetail(" + JSON.stringify(pair.word) + ")");
    await a.sleep(200);
    a.check('例句里的另一个六级词也可点（' + pair.word + ' → ' + pair.other + '）', await a.ev("document.querySelector('#wdExample .tap-word[data-lemma=\"" + pair.other + "\"]') !== null"), await a.ev("document.getElementById('wdExample').innerHTML"));
    await a.click('#wdExample .tap-word[data-lemma="' + pair.other + '"]');
    await a.sleep(300);
    a.check('点弹窗例句里的词，弹窗切换到那个词', (await a.ev("document.getElementById('wdWord').textContent")) === pair.other);
    a.check('弹窗仍然打开', (await a.ev("document.getElementById('wordDetailPopup').style.display")) === 'block');
  }

  // 标记不认识 → 关闭弹窗 → 卡片例句里的下划线变红（经过 onWordDetailClosed 钩子链）
  await a.ev("showWordDetail('abundant')");
  await a.sleep(200);
  await a.ev("wdMarkWrong()");
  await a.sleep(400);
  a.check('标记不认识后卡片例句里的词变为错词样式', await a.ev("document.querySelector('#exampleDisplay .tap-word[data-lemma=\"abundant\"]').classList.contains('tap-wrong')"),
    await a.ev("document.querySelector('#exampleDisplay .tap-word[data-lemma=\"abundant\"]').className"));

  // 钩子链没有断：诗词页的圈在弹窗关闭后仍然会刷新
  await a.ev(`(function() {
    litWorks = [{ id: 'tap-test', title: '静夜思', author: '李白',
      zh: ['床前明月光，疑是地上霜。'], en: ['Moonlight spills before my bed like frost on the ground.'],
      time: Date.now(), model: '' }];
    litSave(); switchTab('literature'); litOpenWork('tap-test'); errorWords = []; saveData(); return true; })()`);
  await a.sleep(300);
  a.check('例句点词不影响诗词页的圈', (await a.ev("document.querySelectorAll('#litLines .lit-word').length")) >= 2);
  await a.click('#litLines .lit-word[data-lemma="gaze"], #litLines .lit-word[data-lemma="frost"]');
  await a.sleep(300);
  await a.ev("wdMarkWrong()");
  await a.sleep(400);
  a.check('弹窗关闭后诗词页的圈变红（钩子链完整）', (await a.ev("document.querySelectorAll('#litLines .lit-word.lit-wrong').length")) === 1, await a.ev("document.getElementById('wdWord').textContent"));
  await a.ev("litWorks = []; litSave(); errorWords = []; saveData(); true");

  // 词典页详情行
  await a.click('.wd1-tabbar button[data-tab="overview"]');
  await a.sleep(600);
  await a.type('#overviewSearch', 'abundant');
  await a.sleep(500);
  a.check('词典详情行的例句已渲染成可点的词', await a.ev("document.querySelector('#overviewList .overview-example .tap-word[data-lemma=\"abundant\"]') !== null"),
    await a.ev("(document.querySelector('#overviewList .overview-example') || {}).textContent"));
  a.check('词典详情行文字保持原样', await a.ev("(document.querySelector('#overviewList .overview-example') || {}).textContent") === '例句：China has abundant resources.');
  if (pair) {
    await a.ev("filteredWords = vocabulary.filter(function(w) { return w.word === " + JSON.stringify(pair.word) + "; }); currentIndex = 0; updateWordCard(); true");
    await a.ev("document.getElementById('overviewSearch').value = ''; renderOverview(); true");
    await a.sleep(500);
    await a.click('#overviewList .overview-word-item[data-word="' + pair.word + '"] .overview-example .tap-word[data-lemma="' + pair.other + '"]');
    await a.sleep(300);
    a.check('点词典详情例句里的词，打开的是被点的词而不是整行的词', (await a.ev("document.getElementById('wdWord').textContent")) === pair.other);
  }

  await a.ev("closeWordDetail(); errorWords = []; saveData(); true");
};
