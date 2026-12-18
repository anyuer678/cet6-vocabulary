// 词汇量测评：统计页入口 → 20 道四选一 → 估算词汇量 → 历史记录与上次对比。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/vocab-test.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('测评模块已加载', await a.ev("typeof vtStart === 'function' && document.getElementById('vocabtest') !== null"));
  await a.ev("localStorage.removeItem('cet6_vocab_test'); vtRefreshStatsCard(); true");

  // 统计页入口
  await a.click('.wd1-tabbar button[data-tab="stats"]');
  await a.sleep(500);
  a.check('统计页有「词汇量测评」卡片和默认说明', await a.ev("document.getElementById('vtStatsText').textContent.indexOf('20 道') === 0"),
    await a.ev("document.getElementById('vtStatsText').textContent"));
  await a.shot('vt-stats');
  await a.click('#vtStatsBtn');
  await a.sleep(300);
  a.check('点「开始测评」进入测评页', (await a.ev("document.querySelector('.tab-content.active').id")) === 'vocabtest' &&
    (await a.ev("getComputedStyle(document.getElementById('vtHome')).display")) !== 'none');
  a.check('测评页没有底栏入口，底栏没有高亮的标签', (await a.ev("document.querySelectorAll('.wd1-tabbar button[data-tab=\"vocabtest\"]').length")) === 0 &&
    (await a.ev("document.querySelectorAll('.wd1-tabbar button.active').length")) === 0);
  a.check('还没有记录时不显示历史卡片', (await a.ev("getComputedStyle(document.getElementById('vtHistoryCard')).display")) === 'none');

  // 出题
  await a.click('#vtStartBtn');
  await a.sleep(200);
  const meta = JSON.parse(await a.ev(`(function() {
    var n = { easy: 0, medium: 0, hard: 0 }, ok = true, i, defs;
    for (i = 0; i < vtState.questions.length; i++) {
      var q = vtState.questions[i];
      n[q.level]++;
      defs = q.options.map(function(o) { return o.definition; });
      if (q.options.length !== 4 || !q.options.some(function(o) { return o.word === q.entry.word; }) || new Set(defs).size !== 4) ok = false;
      if (getDifficulty(q.entry.word) !== q.level) ok = false;
    }
    return JSON.stringify({ n: n, total: vtState.questions.length, ok: ok, pools: { easy: vtPools().easy.length, medium: vtPools().medium.length, hard: vtPools().hard.length } });
  })()`));
  console.log('  questions: ' + JSON.stringify(meta));
  const quota = { easy: 6, medium: 7, hard: 7 };
  a.check('共 20 题，三层各 6 / 7 / 7 题', meta.total === 20 && quota.easy === meta.n.easy && quota.medium === meta.n.medium && quota.hard === meta.n.hard, JSON.stringify(meta.n));
  a.check('每题 4 个选项：含正确释义、释义不重复、难度层与词长一致', meta.ok === true);
  a.check('题目里不重复抽同一个词', await a.ev("new Set(vtState.questions.map(function(q) { return q.entry.word; })).size === 20"));
  a.check('干扰项不与正确释义近义（如「加强；加固」旁边不会出现「加强；增强」）',
    await a.ev("vtState.questions.every(function(q) { return q.options.filter(function(o) { return o.word !== q.entry.word; }).every(function(o) { return !vtSimilar(o.definition, q.entry.definition); }); })"));
  a.check('近义判断本身正确', await a.ev("vtSimilar('加强；加固', '加强；增强') === true && vtSimilar('丰富的', '丰富；丰盛') === true && vtSimilar('加强；加固', '瓷器') === false"));
  a.check('进度和层名显示', (await a.ev("document.getElementById('vtProgressText').textContent")) === '1 / 20' && /\u5c42$/.test(await a.ev("document.getElementById('vtLevelTag').textContent")));
  a.check('没作答时不显示「下一题」', (await a.ev("getComputedStyle(document.getElementById('vtNextBtn')).display")) === 'none');
  await a.shot('vt-quiz', true);

  const answer = pick => a.ev(`(function() {
    var q = vtState.questions[vtState.index], word = q.entry.word;
    if ("${pick}" === 'unknown') { vtUnknown(); return 'unknown'; }
    if ("${pick}" === 'wrong') word = q.options.filter(function(o) { return o.word !== q.entry.word; })[0].word;
    vtAnswer(word); vtAnswer(q.entry.word);
    return 'answered';
  })()`);
  const last = () => a.ev("JSON.parse(localStorage.getItem('cet6_vocab_test'))[0]");

  // 第一轮：全部答对
  await answer('right');
  await a.sleep(200);
  a.check('作答后选项锁定，正确项标绿，「下一题」出现', await a.ev("[...document.getElementById('vtOptions').children].every(function(b) { return b.disabled; }) && document.querySelectorAll('#vtOptions .vt-right').length === 1 && getComputedStyle(document.getElementById('vtNextBtn')).display !== 'none'"));
  a.check('同一题重复作答只算一次', (await a.ev("vtState.answers.length")) === 1);
  await a.shot('vt-quiz-answered', true);
  for (let i = 1; i < 20; i++) { await a.ev("vtNext(); true"); await answer('right'); }
  a.check('最后一题的按钮变成「查看结果」', (await a.ev("document.getElementById('vtNextBtn').textContent")) === '查看结果');
  await a.ev("vtNext(); true");
  await a.sleep(300);
  const allRight = Math.round((meta.pools.easy + meta.pools.medium + meta.pools.hard) / 10) * 10;
  let rec = await last();
  a.check('全部答对：估算值等于整份词库（取整到 10）', rec.est === allRight && rec.right === 20 && rec.wrong === 0 && rec.unknown === 0, JSON.stringify({ est: rec.est, allRight }));
  a.check('结果显示估算词汇量和占比', (await a.ev("getComputedStyle(document.getElementById('vtResult')).display")) !== 'none' &&
    (await a.ev("document.getElementById('vtResult').textContent")).indexOf('约 ' + String(allRight).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' 词') !== -1,
    await a.ev("document.getElementById('vtResult').textContent.slice(0, 80)"));
  a.check('第一次测评显示引导语', (await a.ev("document.getElementById('vtResult').textContent")).indexOf('第一次测评') !== -1);
  a.check('统计页卡片同步显示上次结果', (await a.ev("document.getElementById('vtStatsText').textContent")).indexOf('上次测评') === 0);
  await a.shot('vt-result', true);

  // 第二轮：全部不认识
  await a.click('#vtResult button.btn-primary');
  await a.sleep(200);
  for (let i = 0; i < 20; i++) { await answer('unknown'); await a.ev("vtNext(); true"); }
  await a.sleep(300);
  rec = await last();
  a.check('全部不认识：估算为 0，历史里有两条', rec.est === 0 && rec.unknown === 20 && (await a.ev("JSON.parse(localStorage.getItem('cet6_vocab_test')).length")) === 2);
  a.check('和上一次对比：少了约整份词库的词', (await a.ev("document.getElementById('vtResult').textContent")).indexOf('少 约 ' + String(allRight).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' 词') !== -1,
    await a.ev("document.getElementById('vtResult').textContent"));

  // 第三轮：第一题答错，其余答对
  await a.click('#vtResult button.btn-primary');
  await a.sleep(200);
  await answer('wrong');
  await a.sleep(200);
  a.check('答错时正确项标绿、所选标红', (await a.ev("document.querySelectorAll('#vtOptions .vt-right').length")) === 1 && (await a.ev("document.querySelectorAll('#vtOptions .vt-wrong').length")) === 1);
  for (let i = 1; i < 20; i++) { await a.ev("vtNext(); true"); await answer('right'); }
  await a.ev("vtNext(); true");
  await a.sleep(300);
  rec = await last();
  const wrongLevel = Object.keys(rec.by).filter(k => rec.by[k].wrong === 1);
  const expect = Math.round(Object.keys(rec.by).reduce((s, k) => s + rec.by[k].est, 0) / 10) * 10;
  a.check('答错一题：按「对一错三」扣掉蒙对的部分，估算值略低于全对', wrongLevel.length === 1 && rec.est === expect && rec.est < allRight && rec.est > allRight * 0.9,
    JSON.stringify({ est: rec.est, expect, allRight, level: wrongLevel }));
  a.check('第三条记录与上一条（0）对比显示增加', (await a.ev("document.getElementById('vtResult').textContent")).indexOf('多 约 ' + String(rec.est).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' 词') !== -1);

  // 返回与历史
  await a.click('#vtBackBtn');
  await a.sleep(300);
  a.check('「返回」回到统计页并清掉进行中的测评', (await a.ev("document.querySelector('.tab-content.active').id")) === 'stats' && (await a.ev("vtState")) === null);
  await a.click('#vtStatsBtn');
  await a.sleep(200);
  a.check('首页显示上次结果和三条历史（最新的在前）', (await a.ev("document.getElementById('vtLastResult').textContent")).indexOf('上次测评') !== -1 &&
    (await a.ev("document.querySelectorAll('#vtHistory .vt-history-row').length")) === 3 &&
    (await a.ev("document.querySelector('#vtHistory .vt-history-est').textContent")).indexOf('约 ' + String(rec.est).replace(/\B(?=(\d{3})+(?!\d))/g, ',')) === 0,
    await a.ev("document.getElementById('vtHistory').textContent"));
  await a.shot('vt-home', true);

  await a.click('#vtStartBtn');
  await a.sleep(150);
  await answer('right');
  await a.click('#vtBackBtn');
  await a.sleep(200);
  a.check('做到一半返回：不产生记录', (await a.ev("vtState")) === null && (await a.ev("JSON.parse(localStorage.getItem('cet6_vocab_test')).length")) === 3);

  await a.ev("localStorage.removeItem('cet6_vocab_test'); vtRefreshStatsCard(); switchTab('memorize'); true");
};
