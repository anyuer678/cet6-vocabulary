// 纯英文文章导入：诗词页导入时中文原文留空、只粘贴英文文章，按行（长段落按句）切分保存并圈出六级词汇。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/pure-en.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('纯英文导入相关函数已加载', await a.ev("typeof litSplitEn === 'function' && typeof litIsEnOnly === 'function' && typeof litSubmitImport === 'function'"));

  const split = JSON.parse(await a.ev("JSON.stringify(litSplitEn('  First line here.  \\n\\nSecond line!  ' + 'A'.repeat(180) + ' ends well. Next sentence follows. ' + 'B'.repeat(40)))"));
  a.check('litSplitEn 按行切分、去空行，超长行按句切分', split.length === 4 && split[0] === 'First line here.' && split[1] === 'Second line!', JSON.stringify(split).slice(0, 200));

  // 自编英文短文，仅用于场景演示
  const line1 = 'The researcher found abundant evidence in the abnormal report.';
  const line2 = 'Visitors aboard the ship caught a brief glimpse of the shining coast.';
  const longTail = ' Many scholars immerse themselves in sorrow when they gaze at the silent moon.';

  await a.ev(`(function() {
    litWorks = []; litSave(); litView = 'shelf';
    switchTab('literature'); litShowShelf();
    return true; })()`);
  await a.sleep(200);
  a.check('空书架能看到「导入作品」入口', await a.ev("document.querySelector('#litShelf button.btn-primary').textContent.trim() === '导入作品'"));
  await a.click('#litShelf button.btn-primary');
  await a.sleep(200);
  const labels = await a.ev("JSON.stringify({ zh: document.querySelector('label[for=litZh]').textContent, en: document.querySelector('label[for=litEn]').textContent, enPh: document.getElementById('litEn').placeholder })");
  a.check('导入页提示可只贴纯英文文章', labels.indexOf('纯英文文章可留空') !== -1 && labels.indexOf('纯英文原文') !== -1 && labels.indexOf('纯英文文章直接粘贴') !== -1, labels);
  await a.shot('pure-en-import', false);

  // 1. 中文、英文都空：不导入，只提示
  await a.click('#litSubmitBtn');
  await a.sleep(200);
  const emptyToast = await a.ev("JSON.stringify({ n: litWorks.length, toast: (document.querySelector('.toast') || {}).textContent || '' })");
  a.check('中英都空时给出提示且不保存', emptyToast.indexOf('"n":0') !== -1 && emptyToast.indexOf('纯英文') !== -1, emptyToast);

  // 2. 只填英文，标题留空：默认取英文首句前几个词
  await a.type('#litEn', line1 + '\n' + line2);
  await a.sleep(100);
  await a.click('#litSubmitBtn');
  await a.sleep(300);
  const saved = await a.ev("JSON.stringify((function(){ var w = litWorks[0]; return { n: litWorks.length, view: litView, id: litCurrentId, title: w.title, author: w.author, zh: w.zh, en: w.en, model: w.model, enOnly: litIsEnOnly(w), store: JSON.parse(localStorage.getItem('cet6_literature') || '[]').length }; })())");
  const s = JSON.parse(saved);
  a.check('只填英文即可保存为一篇纯英文作品，并进入阅读页', s.n === 1 && s.view === 'read' && s.id.indexOf('w') === 0 && s.enOnly === true, saved);
  a.check('标题默认取首句前四个词', s.title === 'The researcher found abundant', saved);
  a.check('每行对应一条空的 zh 和一条英文，数据写入本机存储', s.zh.length === 2 && s.en.length === 2 && s.zh.every(function(x) { return x === ''; }) && s.en[0] === line1 && s.en[1] === line2 && s.model === '' && s.store === 1, saved);

  const reader = await a.ev("JSON.stringify({ title: document.getElementById('litReadTitle').textContent, lines: document.querySelectorAll('#litLines .lit-line').length, zhNodes: document.querySelectorAll('#litLines .lit-zh').length, text: document.getElementById('litLines').textContent, circled: document.querySelectorAll('#litLines .lit-word').length, summary: document.getElementById('litReadSummary').textContent, cloze: getComputedStyle(document.getElementById('litClozeBtn')).display, retr: getComputedStyle(document.getElementById('litRetranslateBtn')).display, study: document.getElementById('litStudyBtn').textContent, listen: getComputedStyle(document.getElementById('litListenBtn')).display, speak: document.querySelectorAll('#litLines .lit-speak').length })");
  const r = JSON.parse(reader);
  a.check('阅读页按行渲染英文且不出现空的原文行', r.lines === 2 && r.zhNodes === 0 && r.text.indexOf('abundant') !== -1 && r.text.indexOf('glimpse') !== -1 && r.speak === 2, reader);
  a.check('阅读页圈出英文里的六级词汇并统计待学', r.circled > 0 && /六级词汇 \d+ · 待学 \d+/.test(r.summary) && r.study.indexOf('学习本文生词') === 0, reader);
  a.check('纯英文作品隐藏填空练习和重新翻译，保留听音默写与学习生词', r.cloze === 'none' && r.retr === 'none' && r.listen !== 'none', reader);
  const lemmas = await a.ev("[...document.querySelectorAll('#litLines .lit-word')].map(function(e) { return e.getAttribute('data-lemma'); })");
  a.check('圈出的词包含短文里的六级词 abundant', lemmas.indexOf('abundant') !== -1, JSON.stringify(lemmas));
  await a.shot('pure-en-reader', true);

  // 圈出的词可点开详情，关掉后阅读页仍正常
  await a.ev("document.querySelector('#litLines .lit-word[data-lemma=abundant]').click()");
  await a.sleep(200);
  const pop = await a.ev("JSON.stringify({ shown: !!document.getElementById('wordDetailPopup') && getComputedStyle(document.getElementById('wordDetailPopup')).display !== 'none', word: document.getElementById('wdWord').textContent })");
  a.check('点圈出的词打开单词详情', pop.indexOf('"shown":true') !== -1 && pop.indexOf('"word":"abundant"') !== -1, pop);
  await a.ev("closeWordDetail()");
  await a.sleep(150);

  // 3. 超长一段自动按句切分，并填了自定义标题
  await a.ev("litShowShelf()");
  await a.sleep(200);
  const shelf1 = await a.ev("JSON.stringify({ meta: document.querySelector('#litShelfList .lit-work-meta').textContent, btns: [...document.querySelectorAll('#litShelfList .lit-work button')].map(function(b) { return b.textContent.trim(); }) })");
  a.check('书架标出「纯英文」且不出现翻译按钮', shelf1.indexOf('纯英文') !== -1 && shelf1.indexOf('翻译 (') === -1 && shelf1.indexOf('删除') !== -1, shelf1);
  await a.click('#litShelf button.btn-primary');
  await a.sleep(200);
  await a.ev("['litTitle','litAuthor','litZh','litEn'].forEach(function(id) { document.getElementById(id).value = ''; })");
  await a.type('#litTitle', 'Morning Reading');
  await a.type('#litEn', line1 + ' ' + line1 + ' ' + 'C'.repeat(150) + longTail);
  await a.sleep(100);
  await a.click('#litSubmitBtn');
  await a.sleep(300);
  const longWork = await a.ev("JSON.stringify((function(){ var w = litWorks[0]; return { n: litWorks.length, title: w.title, zh: w.zh, en: w.en, lines: document.querySelectorAll('#litLines .lit-line').length, summary: document.getElementById('litReadSummary').textContent }; })())");
  const lw = JSON.parse(longWork);
  a.check('自定义标题保留，超长首行按句切成多行保存', lw.n === 2 && lw.title === 'Morning Reading' && lw.en.length === 3 && lw.zh.length === 3 && lw.en[2].indexOf('CCCC') === 0 && lw.en[2].indexOf('Many scholars immerse') !== -1 && lw.lines === 3, longWork);
  a.check('按句切分后仍圈出六级词', lw.summary.indexOf('六级词汇') !== -1 && lw.summary.indexOf('待学 0') === -1, longWork);

  await a.ev("litShowShelf()");
  await a.sleep(200);
  await a.shot('pure-en-shelf', false);
  const shelfRows = await a.ev("document.querySelectorAll('#litShelfList .lit-work').length");
  a.check('书架列出两篇纯英文作品', shelfRows === 2);

  // 4. 原有中英对照流程不受影响
  await a.click('#litShelf button.btn-primary');
  await a.sleep(200);
  await a.ev("['litTitle','litAuthor','litZh','litEn'].forEach(function(id) { document.getElementById(id).value = ''; })");
  await a.type('#litTitle', '静夜思');
  await a.type('#litZh', '床前明月光，疑是地上霜。\n举头望明月，低头思故乡。');
  await a.type('#litEn', 'Moonlight spills before my bed like frost on the ground.\nBowing, I am immersed in sorrow.');
  await a.sleep(100);
  await a.click('#litSubmitBtn');
  await a.sleep(300);
  const mixed = await a.ev("JSON.stringify((function(){ var w = litWorks[0]; return { zh: w.zh, en: w.en, enOnly: litIsEnOnly(w), cloze: getComputedStyle(document.getElementById('litClozeBtn')).display, retr: getComputedStyle(document.getElementById('litRetranslateBtn')).display, zhNodes: document.querySelectorAll('#litLines .lit-zh').length }; })())");
  a.check('原有中英对照导入照旧：保留中文行、按钮都在', mixed.indexOf('"enOnly":false') !== -1 && mixed.indexOf('床前明月光') !== -1 && mixed.indexOf('"cloze":"none"') === -1 && mixed.indexOf('"retr":"none"') === -1 && mixed.indexOf('"zhNodes":2') !== -1, mixed);
};