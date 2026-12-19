// 诗词页听音默写：阅读页进入听音默写，逐句播放英文朗读，把句中的六级词写下来，批改、进错词本、下一句、汇总。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/lit-listen.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('听音默写模块已加载', await a.ev("typeof litOpenListen === 'function' && typeof litRenderListen === 'function' && typeof litListenQueue === 'function' && document.getElementById('litListen') !== null"));

  // 译文是自编的，与填空、冒烟场景同一段：共 9 个六级词
  await a.ev(`(function() {
    errorWords = []; masteredWords = []; saveData();
    litWorks = [{ id: 'listen-test', title: '静夜思', author: '李白',
      zh: ['床前明月光，疑是地上霜。', '举头望明月，低头思故乡。'],
      en: ['Moonlight spills before my bed like frost on the ground; I raise my head and gaze at the shining moon.',
           'Bowing, I am immersed in sorrow \u2014 a wanderer\u2019s abundant longing for home.'],
      time: Date.now(), model: '' }];
    litSave(); litOpts = { hideEn: false, onlyNew: false, vocab: false };
    window._origSpeak = speakWord; window._spoken = [];
    speakWord = function(t) { window._spoken.push(t); };
    switchTab('literature'); litOpenWork('listen-test'); return true; })()`);
  await a.sleep(300);
  const circled = await a.ev("document.querySelectorAll('#litLines .lit-word').length");
  a.check('阅读页有「听音默写」按钮', await a.ev("(function(){ var b = document.getElementById('litListenBtn'); return b.getClientRects().length > 0 && b.textContent.trim() === '听音默写'; })()"));

  await a.shot('lit-listen-reader', false);
  await a.click('#litListenBtn');
  await a.sleep(300);
  const opened = await a.ev("JSON.stringify({ view: litView, listen: getComputedStyle(document.getElementById('litListen')).display, reader: getComputedStyle(document.getElementById('litReader')).display, title: document.getElementById('litListenTitle').textContent, summary: document.getElementById('litListenSummary').textContent, spoken: window._spoken.slice(), zh: document.getElementById('litListenBody').textContent.indexOf('床前明月光') !== -1, n: document.querySelectorAll('#litListen .lit-listen-input').length })");
  const o = JSON.parse(opened);
  a.check('点「听音默写」进入听音视图', o.view === 'listen' && o.listen !== 'none' && o.reader === 'none' && o.title === '听音默写', opened);
  a.check('进入后自动朗读第一句英文', o.spoken.length === 1 && o.spoken[0].indexOf('Moonlight spills') === 0, opened);
  const q = JSON.parse(await a.ev("JSON.stringify((function(){ var w = litWorks[0]; var q = litListenQueue(w); return { lines: q.length, first: q[0].tokens.length, total: q[0].tokens.length + q[1].tokens.length }; })())"));
  a.check('显示句数和中文提示，按句中词数给出输入框', o.summary === '《静夜思》 · 第 1 / 2 句' && o.zh && o.n === q.first && q.total === circled && q.lines === 2, opened + ' q=' + JSON.stringify(q));

  const first = await a.ev("[...document.querySelectorAll('#litListen .lit-listen-input')].map(function(el) { return { lemma: el.dataset.lemma, answer: el.dataset.answer, ro: el.readOnly }; })");
  a.check('输入框全为空且可编辑，带应有的答案信息', first.length > 1 && first.every(function(x) { return x.answer && x.lemma && !x.ro; }));

  await a.click('#litListenPlayBtn');
  await a.sleep(150);
  a.check('点「播放朗读」再读一次这一句', await a.ev("window._spoken.length === 2 && window._spoken[1] === window._spoken[0]"));

  const sel = i => '#litListen .lit-listen-input:nth-of-type(1)';
  void sel;
  const mark = async i => { await a.ev("(function(){ document.querySelectorAll('#litListen .lit-listen-input')[" + i + "].value = 'zzzz'; return true; })()"); };
  await a.type('#litListen [data-answer="' + first[0].answer + '"]', first[0].answer);
  await mark(1);
  await a.click('#litListenCheckBtn');
  await a.sleep(250);
  const checked = await a.ev("JSON.stringify({ inputs: [...document.querySelectorAll('#litListen .lit-listen-input')].map(function(el) { return { cls: el.className, ro: el.readOnly, v: el.value }; }), chips: [...document.querySelectorAll('#litListen .lit-blank-fix')].map(function(el) { return el.textContent; }), next: (document.getElementById('litListenNextBtn') || {}).textContent || '', check: !!document.getElementById('litListenCheckBtn'), err: errorWords.map(function(e) { return e.word; }) })");
  const c1 = JSON.parse(checked);
  a.check('第一个词写对是绿色，第二个写错标红并给出正确答案', c1.inputs[0].cls.indexOf('ok') >= 0 && c1.inputs[1].cls.indexOf('bad') >= 0 && c1.inputs.every(function(x) { return x.ro; }), checked);
  a.check('写错和留空的词显示「应为 …」并加入错词本，写对的不进错词本', c1.chips.length === first.length - 1 && c1.chips[0] === '应为 ' + first[1].answer && c1.err.indexOf(first[1].lemma) !== -1 && c1.err.indexOf(first[0].lemma) === -1 && c1.err.indexOf(first[first.length - 1].lemma) !== -1, checked);
  a.check('批改后「检查」换成「下一句」', c1.next === '下一句' && !c1.check, checked);
  await a.shot('lit-listen-checked', true);

  const chipOpen = await a.ev("(function(){ document.querySelector('#litListen .lit-blank-fix').click(); var pop = document.getElementById('wordDetailPopup'); var ok = !!pop && getComputedStyle(pop).display !== 'none' && document.getElementById('wdWord').textContent === document.querySelector('#litListen .lit-blank-fix').previousElementSibling.getAttribute('data-lemma'); closeWordDetail(); return ok; })()");
  a.check('点正确答案能打开这个词的详情弹窗', chipOpen === true);

  await a.click('#litListenNextBtn');
  await a.sleep(250);
  const second = await a.ev("JSON.stringify({ summary: document.getElementById('litListenSummary').textContent, n: document.querySelectorAll('#litListen .lit-listen-input').length, empty: [...document.querySelectorAll('#litListen .lit-listen-input')].every(function(el) { return el.value === '' && !el.readOnly; }), spoken: window._spoken[window._spoken.length - 1], zh: document.getElementById('litListenBody').textContent.indexOf('低头思故乡') !== -1, check: !!document.getElementById('litListenCheckBtn') })");
  const s2 = JSON.parse(second);
  a.check('点「下一句」进入第 2 句并自动朗读，输入框清空', s2.summary === '《静夜思》 · 第 2 / 2 句' && s2.empty && s2.check && s2.zh && s2.spoken.indexOf('Bowing') === 0, second);

  const toks2 = await a.ev("[...document.querySelectorAll('#litListen .lit-listen-input')].map(function(el) { return { lemma: el.dataset.lemma, answer: el.dataset.answer }; })");
  await a.ev("(function(items){ var inputs = document.querySelectorAll('#litListen .lit-listen-input'); for (var i = 0; i < inputs.length; i++) inputs[i].value = items[i].lemma; return true; })(" + JSON.stringify(toks2) + ")");
  const errBefore = await a.ev("errorWords.length");
  await a.click('#litListenCheckBtn');
  await a.sleep(250);
  const allOk = await a.ev("[...document.querySelectorAll('#litListen .lit-listen-input')].every(function(el) { return el.classList.contains('ok') && el.readOnly; })");
  a.check('第 2 句填原形也算对（可写成句中变形或原形），不再新增错词', allOk && (await a.ev("errorWords.length")) === errBefore && (await a.ev("document.querySelectorAll('#litListen .lit-blank-fix').length")) === 0);
  a.check('最后一句的按钮变成「完成」', (await a.ev("document.getElementById('litListenNextBtn').textContent")) === '完成');

  await a.click('#litListenNextBtn');
  await a.sleep(250);
  const done = await a.ev("JSON.stringify({ summary: document.getElementById('litListenSummary').textContent, text: document.getElementById('litListenBody').textContent, redo: !!document.getElementById('litListenRedoBtn'), back: document.querySelectorAll('#litListenBody .btn').length, review: document.querySelectorAll('#litListen .lit-vocab-row').length })");
  const d1 = JSON.parse(done);
  const wantOk = 1 + toks2.length;
  const st = JSON.parse(await a.ev("JSON.stringify([litListenWrong.length, litListenCorrect, litListenTotal])"));
  console.log('  summary: ok=' + wantOk + ' wrong=' + st[0] + ' correct=' + st[1] + ' total=' + st[2]);
  a.check('完成后显示汇总：答对数和答错的词（去重）', d1.summary === '《静夜思》 · 听写完成' && d1.text.indexOf('共 2 句、' + circled + ' 个词') !== -1 && d1.text.indexOf('答对 ' + wantOk + ' 个') !== -1 && d1.review === st[0] && st[1] === wantOk && st[2] === circled && d1.redo, done);
  await a.shot('lit-listen-done', true);

  await a.click('#litListenRedoBtn');
  await a.sleep(250);
  const redo = await a.ev("JSON.stringify({ summary: document.getElementById('litListenSummary').textContent, empty: [...document.querySelectorAll('#litListen .lit-listen-input')].every(function(el) { return el.value === '' && !el.readOnly; }), done: litListenDone })");
  const r1 = JSON.parse(redo);
  a.check('点「重来」回到第 1 句重新开始', r1.summary === '《静夜思》 · 第 1 / 2 句' && r1.empty && !r1.done, redo);

  await a.click('#litListenBack');
  await a.sleep(200);
  a.check('点「返回」回到阅读页', (await a.ev("litView")) === 'read' && (await a.ev("getComputedStyle(document.getElementById('litReader')).display")) !== 'none' && (await a.ev("getComputedStyle(document.getElementById('litListen')).display")) === 'none');

  await a.ev("litWorks.push({ id: 'listen-empty', title: '无译文', author: '', zh: ['空山新雨后'], en: [''], time: Date.now(), model: '' }); litSave(); litOpenWork('listen-empty'); true");
  await a.sleep(200);
  await a.click('#litListenBtn');
  await a.sleep(200);
  a.check('没有译文的作品不能进入听音默写', (await a.ev("litView")) === 'read' && (await a.ev("getComputedStyle(document.getElementById('litListen')).display")) === 'none');

  await a.ev("speakWord = window._origSpeak; litListenList = null; litWorks = []; litSave(); errorWords = []; masteredWords = []; litOpts = { hideEn: false, onlyNew: false, vocab: false }; litShowShelf(); saveData(); true");
};