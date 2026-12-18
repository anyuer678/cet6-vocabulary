// 诗词填空练习：阅读页把译文里的六级词挖空，拼写填回并批改，答错的进错词本。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/cloze.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('填空练习模块已加载', await a.ev("typeof litOpenCloze === 'function' && typeof litClozeGrade === 'function'"));

  // 译文是自编的，与冒烟场景同一段：共 9 个六级词
  await a.ev(`(function() {
    errorWords = []; masteredWords = []; saveData();
    litWorks = [{ id: 'cloze-test', title: '静夜思', author: '李白',
      zh: ['床前明月光，疑是地上霜。', '举头望明月，低头思故乡。'],
      en: ['Moonlight spills before my bed like frost on the ground; I raise my head and gaze at the shining moon.',
           'Bowing, I am immersed in sorrow \u2014 a wanderer\u2019s abundant longing for home.'],
      time: Date.now(), model: '' }];
    litSave(); litOpts = { hideEn: false, onlyNew: false, vocab: false };
    switchTab('literature'); litOpenWork('cloze-test'); return true; })()`);
  await a.sleep(300);
  const circled = await a.ev("document.querySelectorAll('#litLines .lit-word').length");
  await a.click('#litClozeBtn');
  await a.sleep(300);
  a.check('阅读页点「填空练习」进入填空视图', (await a.ev("litView")) === 'cloze' &&
    (await a.ev("getComputedStyle(document.getElementById('litCloze')).display")) !== 'none' &&
    (await a.ev("getComputedStyle(document.getElementById('litReader')).display")) === 'none');

  const blanks = await a.ev("[...document.querySelectorAll('#litCloze .lit-blank')].map(function(el) { return { idx: +el.dataset.idx, lemma: el.dataset.lemma, answer: el.dataset.answer }; })");
  console.log('  blanks: ' + blanks.map(b => b.answer + ' \u2192 ' + b.lemma).join(' | '));
  a.check('每个圈出的六级词挖一个空（共 9 个）', circled === 9 && blanks.length === 9 && blanks.every((b, i) => b.idx === i), JSON.stringify(blanks));
  a.check('标题显示句数和空数', (await a.ev("document.getElementById('litClozeSummary').textContent")) === '《静夜思》 · 2 句 · 9 个空');
  a.check('中文句子作为提示显示', (await a.ev("document.querySelectorAll('#litClozeLines .lit-zh').length")) === 2 &&
    (await a.ev("document.getElementById('litClozeLines').textContent.indexOf('床前明月光')")) !== -1);
  a.check('默认不给首字母提示', await a.ev("[...document.querySelectorAll('#litCloze .lit-blank')].every(function(el) { return el.placeholder === ''; })") &&
    !(await a.ev("document.getElementById('litChipHint').classList.contains('active')")));
  await a.shot('cloze-blank', true);

  await a.click('#litChipHint');
  await a.sleep(200);
  a.check('开启首字母提示后空里显示首字母',
    (await a.ev("[...document.querySelectorAll('#litCloze .lit-blank')].map(function(el) { return el.placeholder; }).join(',')")) === blanks.map(b => b.answer.charAt(0) + '\u2026').join(',') &&
    (await a.ev("document.getElementById('litChipHint').classList.contains('active')")));

  const sel = i => '#litCloze .lit-blank[data-idx="' + i + '"]';
  const value = i => a.ev("document.querySelector(" + JSON.stringify(sel(i)) + ").value");
  await a.type(sel(0), blanks[0].answer);
  await a.click('#litChipHint');
  await a.sleep(200);
  a.check('切换提示重绘后，已输入的内容保留', (await value(0)) === blanks[0].answer &&
    (await a.ev("document.querySelector(" + JSON.stringify(sel(0)) + ").placeholder")) === '');
  await a.ev("document.querySelector(" + JSON.stringify(sel(0)) + ").dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); true");
  a.check('回车跳到下一空', String(await a.ev("document.activeElement && document.activeElement.dataset.idx")) === '1');

  // 第 1 空留空，第 3 空填错，其余填对；遇到变形词的那一空改填原形
  const inflected = blanks.findIndex(b => b.answer.toLowerCase() !== b.lemma);
  const lemmaUsed = inflected >= 0 && inflected !== 1 && inflected !== 3;
  const expectedOk = blanks.length - 2;
  const expectedWrongWords = [blanks[1].lemma, blanks[3].lemma].filter((v, i, arr) => arr.indexOf(v) === i).sort();
  for (let i = 0; i < blanks.length; i++) {
    if (i === 1) continue;
    if (i === 3) { await a.type(sel(3), 'zzz'); continue; }
    await a.type(sel(i), i === inflected ? blanks[i].lemma : blanks[i].answer);
  }
  await a.click('#litClozeCheck');
  await a.sleep(400);
  const summary = await a.ev("document.getElementById('litClozeSummary').textContent");
  a.check('批改后显示答对数（留空和填错各算错一次）', summary === '《静夜思》 · 答对 ' + expectedOk + ' / 9', summary);
  a.check('答对和答错的空分别标绿、标红', (await a.ev("document.querySelectorAll('#litCloze .lit-blank.ok').length")) === expectedOk &&
    (await a.ev("document.querySelectorAll('#litCloze .lit-blank.bad').length")) === 2);
  a.check('答错的空后面给出正确答案', await a.ev("[...document.querySelectorAll('#litCloze .lit-blank.bad')].every(function(el) { var n = el.nextSibling; return !!n && n.classList.contains('lit-blank-fix') && n.textContent === el.dataset.answer; })"));
  if (lemmaUsed) {
    a.check('填原形算对，并提示这句用的是变形（' + blanks[inflected].lemma + ' \u2192 ' + blanks[inflected].answer + '）',
      (await a.ev("document.querySelectorAll('#litCloze .lit-blank-form').length")) === 1 &&
      (await a.ev("(document.querySelector('#litCloze .lit-blank-form') || {}).textContent")) === '此处用 ' + blanks[inflected].answer);
  }
  const wrongWords = await a.ev("errorWords.map(function(e) { return e.word; }).sort().join(',')");
  a.check('留空和填错的词都进了错词本', wrongWords === expectedWrongWords.join(','), wrongWords);
  a.check('批改后输入框锁定', await a.ev("[...document.querySelectorAll('#litCloze .lit-blank')].every(function(el) { return el.readOnly; })"));
  a.check('「检查答案」隐藏、「重做」出现', (await a.ev("getComputedStyle(document.getElementById('litClozeCheck')).display")) === 'none' &&
    (await a.ev("getComputedStyle(document.getElementById('litClozeRedo')).display")) !== 'none');
  a.check('答错的词列成复习清单', (await a.ev("document.querySelectorAll('#litClozeReview .lit-vocab-row').length")) === expectedWrongWords.length &&
    (await a.ev("document.getElementById('litClozeReview').textContent.indexOf('已加入错词本')")) !== -1);
  await a.shot('cloze-graded', true);

  await a.click('#litCloze .lit-blank.bad + .lit-blank-fix');
  await a.sleep(300);
  a.check('点空后面的正确答案可以查词', (await a.ev("document.getElementById('wordDetailPopup').style.display")) === 'block' &&
    (await a.ev("document.getElementById('wdWord').textContent")) === blanks[1].lemma, await a.ev("document.getElementById('wdWord').textContent"));
  await a.ev("closeWordDetail()");

  await a.click('#litClozeRedo');
  await a.sleep(200);
  a.check('重做后清空、解锁、可以再检查', await a.ev("[...document.querySelectorAll('#litCloze .lit-blank')].every(function(el) { return el.value === '' && !el.readOnly; })") &&
    (await a.ev("document.getElementById('litClozeSummary').textContent")) === '《静夜思》 · 2 句 · 9 个空' &&
    (await a.ev("getComputedStyle(document.getElementById('litClozeCheck')).display")) !== 'none');

  await a.click('#litClozeBack');
  await a.sleep(300);
  a.check('返回阅读页，答错的词在阅读页变成红圈', (await a.ev("litView")) === 'read' &&
    (await a.ev("document.querySelectorAll('#litLines .lit-word.lit-wrong').length")) >= 1, await a.ev("document.getElementById('litReadSummary').textContent"));

  // 全部答对：答案不分大小写，最后一空按回车直接批改
  await a.click('#litClozeBtn');
  await a.sleep(200);
  for (let i = 0; i < blanks.length; i++) await a.type(sel(i), blanks[i].answer.toUpperCase());
  await a.ev("document.querySelector(" + JSON.stringify(sel(blanks.length - 1)) + ").dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); true");
  await a.sleep(400);
  a.check('答案不分大小写；最后一空按回车直接批改', (await a.ev("document.getElementById('litClozeSummary').textContent")) === '《静夜思》 · 答对 9 / 9' &&
    (await a.ev("document.querySelectorAll('#litCloze .lit-blank.ok').length")) === 9);
  a.check('全部答对时不出现复习清单，错词本不变', (await a.ev("getComputedStyle(document.getElementById('litClozeReview')).display")) === 'none' &&
    (await a.ev("errorWords.map(function(e) { return e.word; }).sort().join(',')")) === expectedWrongWords.join(','));
  await a.ev("switchTab('memorize')");
  await a.sleep(300);
  await a.ev("switchTab('literature')");
  await a.sleep(300);
  a.check('切到别的标签页再切回来，批改结果保留', (await a.ev("litView")) === 'cloze' &&
    (await a.ev("document.getElementById('litClozeSummary').textContent")) === '《静夜思》 · 答对 9 / 9' &&
    await a.ev("[...document.querySelectorAll('#litCloze .lit-blank')].every(function(el) { return el.readOnly && el.classList.contains('ok'); })"));

  await a.ev("masteredWords = [" + JSON.stringify(blanks[0].lemma) + "]; litOpts.onlyNew = true; saveData(); litOpenCloze()");
  await a.sleep(200);
  a.check('开了「只圈生词」时，已掌握的词不挖空', (await a.ev("document.querySelectorAll('#litCloze .lit-blank').length")) === 8 &&
    await a.ev("[...document.querySelectorAll('#litCloze .lit-blank')].every(function(el) { return el.dataset.lemma !== " + JSON.stringify(blanks[0].lemma) + "; })"));
  await a.ev("masteredWords = []; litOpts.onlyNew = false; saveData(); true");

  await a.ev("litWorks.push({ id: 'cloze-empty', title: '无译文', author: '', zh: ['空山新雨后'], en: [''], time: Date.now(), model: '' }); litSave(); litOpenWork('cloze-empty'); true");
  await a.sleep(200);
  await a.click('#litClozeBtn');
  await a.sleep(300);
  a.check('没有译文的作品不能进入填空', (await a.ev("litView")) === 'read' &&
    (await a.ev("getComputedStyle(document.getElementById('litCloze')).display")) === 'none');

  await a.ev("litWorks = []; litSave(); errorWords = []; masteredWords = []; litOpts = { hideEn: false, onlyNew: false, vocab: false }; litShowShelf(); saveData(); true");
};
