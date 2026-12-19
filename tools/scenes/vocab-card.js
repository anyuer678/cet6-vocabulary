// 诗词页生词卡片：把一篇作品的待学词汇画成图片卡片，可预览、可保存。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/vocab-card.js
const fs = require('fs'), path = require('path');

module.exports = async a => {
  await a.sleep(1500);
  a.check('生词卡片模块已加载', await a.ev("typeof litToggleVocabCard === 'function' && typeof litCardDraw === 'function' && document.getElementById('litCardBtn') !== null && document.getElementById('litCardBox') !== null"));

  // 译文是自编的，与填空场景同一段：共 9 个六级词
  await a.ev(`(function() {
    errorWords = []; masteredWords = []; saveData();
    litWorks = [{ id: 'card-test', title: '静夜思', author: '李白',
      zh: ['床前明月光，疑是地上霜。', '举头望明月，低头思故乡。'],
      en: ['Moonlight spills before my bed like frost on the ground; I raise my head and gaze at the shining moon.',
           'Bowing, I am immersed in sorrow \\u2014 a wanderer\\u2019s abundant longing for home.'],
      time: Date.now(), model: '' }];
    litSave(); litOpts = { hideEn: false, onlyNew: false, vocab: false };
    switchTab('literature'); litOpenWork('card-test'); return true; })()`);
  await a.sleep(300);

  const words = JSON.parse(await a.ev("JSON.stringify(litCardWords(litFind('card-test')).map(function(w) { return { word: w.word, status: w.status }; }))"));
  console.log('  words: ' + words.map(w => w.word).join(','));
  a.check('待学词汇 = 译文里还没掌握的全部六级词（9 个）', words.length === 9 && words.every(w => w.status === 'new'), JSON.stringify(words));
  a.check('阅读页有「生词卡片」按钮，预览框默认收起', (await a.ev("document.getElementById('litCardBtn').textContent")) === '生词卡片' &&
    (await a.ev("getComputedStyle(document.getElementById('litCardBox')).display")) === 'none');

  // 把一个词标成错词、把一个词标成已掌握：错词留在卡片里，已掌握的不进卡片
  await a.ev("masteredWords = [" + JSON.stringify(words[0].word) + "]; errorWords = [{ word: " + JSON.stringify(words[1].word) + " }]; saveData(); litRenderReader(); true");
  const pending = JSON.parse(await a.ev("JSON.stringify(litCardWords(litFind('card-test')).map(function(w) { return w.word + '|' + w.status; }))"));
  a.check('已掌握的词不出现在卡片里，错词保留并标状态（8 个）', pending.length === 8 && pending.indexOf(words[0].word + '|new') === -1 &&
    pending.indexOf(words[1].word + '|wrong') !== -1 && pending.every(p => p.split('|')[0] !== words[0].word), JSON.stringify(pending));

  await a.click('#litCardBtn');
  await a.sleep(400);
  const card = JSON.parse(await a.ev(`(function() {
    var img = document.querySelector('#litCardBox img.report-card-img');
    var btn = document.querySelector('#litCardBox button');
    return JSON.stringify({ shown: img ? img.src.indexOf('data:image/png;base64,') === 0 : false, w: img ? img.naturalWidth : 0, h: img ? img.naturalHeight : 0,
      alt: img ? img.alt : '', saveText: btn ? btn.textContent : '', btnText: document.getElementById('litCardBtn').textContent,
      visible: getComputedStyle(document.getElementById('litCardBox')).display !== 'none' });
  })()`));
  console.log('  card: ' + JSON.stringify(card));
  a.check('点「生词卡片」出现卡片图片和保存按钮，按钮变成「收起卡片」', card.shown && card.visible && card.saveText === '保存图片' && card.btnText === '收起卡片' && card.alt === '《静夜思》生词卡片');
  a.check('卡片宽 400、高度随 8 个词撑开（每个词在 70~160 之间）', card.w === 400 && card.h > 112 + 8 * 70 && card.h < 112 + 8 * 160 + 60, card.w + 'x' + card.h);
  const dataUrl = await a.ev("document.querySelector('#litCardBox img.report-card-img').src");
  fs.writeFileSync(path.join(process.env.TEMP, 'cet6-shots', 'vocab-card.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
  await a.ev("document.getElementById('litCardBox').scrollIntoView(); true");
  await a.shot('vocab-card-view', true);

  // 保存流程
  await a.click('#litCardBox button');
  await a.sleep(500);
  a.check('点「保存图片」提示已保存', (await a.ev("[...document.querySelectorAll('.toast')].map(function(t) { return t.textContent; }).join('|')")) === '生词卡片已保存');

  // 再点一次收起
  await a.click('#litCardBtn');
  await a.sleep(200);
  a.check('再点「生词卡片」收起，预览内容清空、按钮复原', (await a.ev("getComputedStyle(document.getElementById('litCardBox')).display")) === 'none' &&
    (await a.ev("document.getElementById('litCardBox').innerHTML")) === '' && (await a.ev("document.getElementById('litCardBtn').textContent")) === '生词卡片');

  // 全部掌握 → 不生成
  await a.ev("masteredWords = " + JSON.stringify(words.map(w => w.word)) + "; errorWords = []; saveData(); litRenderReader(); true");
  await a.click('#litCardBtn');
  await a.sleep(200);
  a.check('词汇全部掌握时不生成卡片，提示没有待学词', (await a.ev("getComputedStyle(document.getElementById('litCardBox')).display")) === 'none' &&
    (await a.ev("[...document.querySelectorAll('.toast')].map(function(t) { return t.textContent; }).slice(-1)[0]")) === '本文词汇已全部掌握，没有待学词');
  await a.ev("masteredWords = []; errorWords = []; saveData(); litRenderReader(); true");

  // 没有译文 → 不生成
  await a.ev("litOpenWork('card-empty'); litWorks.push({ id: 'card-empty', title: '未翻译', author: '', zh: ['床前明月光'], en: [''], time: Date.now(), model: '' }); litSave(); litOpenWork('card-empty'); true");
  await a.sleep(200);
  await a.click('#litCardBtn');
  await a.sleep(200);
  a.check('没有译文时不生成卡片，提示先翻译', (await a.ev("getComputedStyle(document.getElementById('litCardBox')).display")) === 'none' &&
    (await a.ev("[...document.querySelectorAll('.toast')].map(function(t) { return t.textContent; }).slice(-1)[0]")) === '本文还没有可导出的六级词汇，请先翻译');

  // 打开卡片后再打开别的作品，卡片自动收起
  await a.ev("litOpenWork('card-test'); true");
  await a.sleep(200);
  await a.click('#litCardBtn');
  await a.sleep(200);
  await a.ev("litOpenWork('card-empty'); true");
  await a.sleep(200);
  a.check('切换作品时卡片自动收起', (await a.ev("getComputedStyle(document.getElementById('litCardBox')).display")) === 'none' &&
    (await a.ev("document.getElementById('litCardBtn').textContent")) === '生词卡片' && (await a.ev("litCurrentId")) === 'card-empty');

  // 超过 60 个词只画前 60 个（用词库里的真词拼一篇长文，自编数据）
  await a.ev(`(function() {
    var picks = vocabulary.slice(0, 70), en = [], zh = [], i, batch;
    for (i = 0; i < picks.length; i += 10) {
      batch = picks.slice(i, i + 10);
      en.push(batch.map(function(e) { return e.word; }).join(' ') + '.');
      zh.push('第 ' + (i / 10 + 1) + ' 行');
    }
    litWorks.push({ id: 'card-long', title: '长词汇表/测试:1', author: '', zh: zh, en: en, time: Date.now(), model: '' });
    litSave(); return true;
  })()`);
  const longInfo = JSON.parse(await a.ev(`(function() {
    var full = litFind('card-long'), all = litCardWords(full);
    var cut = { id: 'card-cut', title: 'x', zh: full.zh, en: [], time: Date.now(), model: '' };
    var re = new RegExp(LIT_TOKEN_RE.source, 'g'), need = {}, n = 0, i, m;
    for (i = 0; i < all.length && n < 60; i++) { need[all[i].word] = 1; n++; }
    for (i = 0; i < full.en.length; i++) {
      var kept = [];
      re.lastIndex = 0; var last = 0;
      while ((m = re.exec(full.en[i])) !== null) { if (need[m[0].toLowerCase()] || need[litLemma(m[0])]) kept.push(m[0]); }
      cut.en.push(kept.join(' ') + '.');
    }
    return JSON.stringify({ total: all.length, hLong: litCardDraw(full).height, hCut: litCardDraw(cut).height, cutCount: litCardWords(cut).length });
  })()`));
  console.log('  long: ' + JSON.stringify(longInfo));
  a.check('超过 60 个词时卡片只画前 60 个（高度与只含 60 个词的卡片一致）', longInfo.total > 60 && longInfo.cutCount === 60 && longInfo.hLong === longInfo.hCut, JSON.stringify(longInfo));

  // 文件名
  const fname = await a.ev("litCardFileName(litFind('card-long'))");
  a.check('文件名去掉非法字符并带日期', /^CET6_生词卡片_长词汇表_测试_1_\d{8}\.png$/.test(fname), fname);

  // 还原
  await a.ev("litWorks = []; litSave(); errorWords = []; masteredWords = []; saveData(); litShowShelf(); true");
};