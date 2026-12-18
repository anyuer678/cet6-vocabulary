// 回归冒烟测试：所有标签页能打开、底栏图标在、诗词页完整走一遍。改动界面后每次都要跑。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/smoke.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('词库已加载（5053 词）', await a.ev("typeof vocabulary !== 'undefined' && vocabulary.length === 5053"),
    await a.ev("typeof vocabulary === 'undefined' ? 'vocabulary 未定义' : vocabulary.length"));
  a.check('诗词页模块已加载', await a.ev("typeof litLemma === 'function' && litLemma('shining') === 'shine'"));

  const tabs = await a.ev("[...document.querySelectorAll('.wd1-tabbar button')].map(function(b) { return b.dataset.tab; })");
  a.check('底栏有 8 个标签', tabs.length === 8, tabs);
  a.check('底栏图标都有背景图', await a.ev("[...document.querySelectorAll('.wd1-tabbar .tb-icon')].every(function(el) { return getComputedStyle(el).backgroundImage !== 'none'; })"));
  for (const tab of tabs) {
    await a.click('.wd1-tabbar button[data-tab="' + tab + '"]');
    await a.sleep(500);
    a.check('标签页可打开：' + tab, (await a.ev("document.querySelector('.tab-content.active') && document.querySelector('.tab-content.active').id")) === tab);
    await a.shot('smoke-' + tab);
  }

  await a.ev("litWorks = []; litSave(); litShowShelf(); true");
  await a.sleep(200);
  a.check('书架空状态列出 4 首内置示例', (await a.ev("document.querySelectorAll('#litShelfList .lit-work').length")) === 4);
  await a.click('#litShelfList .lit-work button');
  await a.sleep(300);
  a.check('示例填入导入表单', (await a.ev("document.getElementById('litTitle').value")) === '静夜思' && (await a.ev("document.getElementById('litZh').value")) !== '');
  await a.type('#litEn', 'Moonlight spills before my bed like frost on the ground; I raise my head and gaze at the shining moon.\nBowing, I am immersed in sorrow \u2014 a wanderer\u2019s abundant longing for home.');
  await a.click('#litSubmitBtn');
  await a.sleep(500);
  a.check('阅读页打开', (await a.ev("litView")) === 'read' && (await a.ev("getComputedStyle(document.getElementById('litReader')).display")) !== 'none');
  a.check('译文圈出 9 个六级词汇（含词形还原）', (await a.ev("document.querySelectorAll('#litLines .lit-word').length")) === 9,
    await a.ev("[...document.querySelectorAll('#litLines .lit-word')].map(function(e) { return e.textContent + '\u2192' + e.dataset.lemma; }).join(' | ')"));
  await a.shot('smoke-literature-reader', true);

  await a.click('#litLines .lit-word[data-lemma="gaze"]');
  await a.sleep(300);
  a.check('点圈中的词弹出单词详情', (await a.ev("document.getElementById('wordDetailPopup').style.display")) === 'block' && (await a.ev("document.getElementById('wdWord').textContent")) === 'gaze');
  await a.ev("wdMarkWrong()");
  await a.sleep(400);
  a.check('标记不认识后该词的圈变为错词样式', await a.ev("document.querySelector('#litLines .lit-word[data-lemma=\"gaze\"]').classList.contains('lit-wrong')") && (await a.ev("errorWords.some(function(e) { return e.word === 'gaze'; })")));

  await a.click('#litChipVocab');
  await a.sleep(300);
  a.check('词汇表列出本文词汇', (await a.ev("document.querySelectorAll('#litVocab .lit-vocab-row').length")) === 9);
  await a.click('#litChipVocab');
  await a.click('#litStudyBtn');
  await a.sleep(500);
  a.check('学习本文生词进入背诵卡片流', (await a.ev("document.querySelector('.tab-content.active').id")) === 'memorize' && (await a.ev("document.getElementById('reviewModeLabel').textContent")) === '《静夜思》生词');
  await a.ev("exitReviewMode(); litWorks = []; litSave(); errorWords = errorWords.filter(function(e) { return e.word !== 'gaze'; }); saveData(); true");
};
