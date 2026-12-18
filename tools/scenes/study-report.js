// 学习报告：统计页的周报 / 月报（学习量、新掌握、错词、打卡），可生成分享卡片。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/study-report.js
const fs = require('fs'), path = require('path');

module.exports = async a => {
  await a.sleep(1500);
  a.check('学习报告模块已加载', await a.ev("typeof renderStudyReport === 'function' && typeof recordDailyMastered === 'function' && document.getElementById('reportCard') !== null"));

  // 记下原来的数据，结束后还原
  const backup = JSON.parse(await a.ev("JSON.stringify({ h: localStorage.getItem('cet6_daily_history'), c: localStorage.getItem('cet6_checkin'), m: localStorage.getItem('cet6_daily_mastered'), d: localStorage.getItem('cet6_data') })"));

  // 造数据（自编数据）：本周每天 10、0、30、40…，上周同期每天 5；本周开始前一天已掌握 100，现在 130
  const info = JSON.parse(await a.ev(`(function() {
    var r = reportRange('week', new Date()), h = {}, c = {}, log = {}, i, d;
    errorWords = [
      { word: 'zz-in-1', time: new Date(r.start.getTime() + 2 * 86400000 + 3600000).toISOString() },
      { word: 'zz-prev', time: new Date(r.prevStart.getTime() + 3600000).toISOString() },
      { word: 'zz-in-2', time: new Date(r.end.getTime() + 3600000).toISOString() },
      { word: 'zz-notime' }
    ];
    todayLearned = 0;
    saveData();
    for (i = 0; i < r.days; i++) { d = new Date(r.start); d.setDate(d.getDate() + i); h[reportDayKey(d)] = i === 1 ? 0 : (i + 1) * 10; }
    for (i = 0; i < r.days; i++) { d = new Date(r.prevStart); d.setDate(d.getDate() + i); h[reportDayKey(d)] = 5; }
    h[reportDayKey(r.end)] = 7;
    c[reportDayKey(r.start)] = { time: 'x', words: 1 };
    c[reportDayKey(r.end)] = { time: 'x', words: 1 };
    d = new Date(r.start); d.setDate(d.getDate() - 1); log[reportDayKey(d)] = 100;
    d = new Date(r.start); d.setDate(d.getDate() + 1); log[reportDayKey(d)] = 110;
    log[reportDayKey(r.end)] = 130;
    localStorage.setItem('cet6_daily_history', JSON.stringify(h));
    localStorage.setItem('cet6_checkin', JSON.stringify(c));
    localStorage.setItem('cet6_daily_mastered', JSON.stringify(log));
    renderStudyReport();
    return JSON.stringify({ start: r.start.toISOString(), prevStart: r.prevStart.toISOString(), days: r.days, history: h });
  })()`));

  // 在场景里独立算一遍期望值
  const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const at = (iso, i) => { const d = new Date(iso); d.setDate(d.getDate() + i); return d; };
  const n = info.days, start = info.start, prev = info.prevStart;
  let learned = 0, active = 0, prevLearned = 0, best = 0, bestKey = '';
  for (let i = 0; i < n; i++) {
    const cnt = info.history[key(at(start, i))] || 0;
    learned += cnt;
    if (cnt > 0) active++;
    if (cnt > best) { best = cnt; bestKey = key(at(start, i)); }
    prevLearned += info.history[key(at(prev, i))] || 0;
  }
  const cells = () => a.ev("[...document.querySelectorAll('#reportBody .report-cell')].map(function(c) { return c.querySelector('.report-num').textContent + '|' + c.querySelector('.report-label').textContent; }).join(' ; ')");
  const bodyText = sel => a.ev("(document.querySelector(" + JSON.stringify(sel) + ") || {}).textContent");

  await a.click('.wd1-tabbar button[data-tab="stats"]');
  await a.sleep(500);
  const got = await cells();
  console.log('  expected: learned ' + learned + ', active ' + active + ', prev ' + prevLearned + ', best ' + best + ' @ ' + bestKey + ' | cells: ' + got);
  a.check('周报四个数字：学习量、新掌握、新进错词、打卡', got === [learned + '|学习（词）', '30|新掌握', '2|新进错词', '2|打卡（天）'].join(' ; '), got);
  a.check('标题写明区间和天数', (await bodyText('#reportBody > div:first-child')).slice(-('（周一到今天，共 ' + n + ' 天）').length) === '（周一到今天，共 ' + n + ' 天）', await bodyText('#reportBody > div:first-child'));
  const insight = '共学习 ' + learned + ' 词，日均 ' + Math.round(learned / n) + ' 词，' + active + ' / ' + n + ' 天有学习记录，最多的一天是 ' + (+bestKey.slice(5, 7)) + ' 月 ' + (+bestKey.slice(8, 10)) + ' 日（' + best + ' 词）';
  a.check('小结', (await bodyText('#reportBody > div:nth-child(3)')) === insight, await bodyText('#reportBody > div:nth-child(3)'));
  a.check('和上周同期对比、错词本总数', (await bodyText('#reportBody > div:nth-child(4)')) === '比上周同期多 ' + (learned - prevLearned) + ' 词；错词本现有 4 个词', await bodyText('#reportBody > div:nth-child(4)'));
  a.check('每天一根柱子，没学习的是灰柱，今天的高亮', (await a.ev("document.querySelectorAll('#reportBody .report-col').length")) === n &&
    (await a.ev("document.querySelectorAll('#reportBody .report-zero').length")) === (n > 1 ? 1 : 0) &&
    (await a.ev("document.querySelectorAll('#reportBody .report-col.report-today').length")) === 1);
  const tallest = await a.ev("Math.max.apply(null, [...document.querySelectorAll('#reportBody .report-bar')].map(function(b) { return parseFloat(b.style.height); }))");
  a.check('最多的那天柱子最高', (await a.ev("(document.querySelector(" + JSON.stringify('#reportBody .report-col[title*="' + bestKey + '"] .report-bar') + ") || {}).style.height")) === '100%' && tallest === 100);
  a.check('柱子下标星期，最后一根是今天', (await a.ev("document.querySelector('#reportBody .report-col .report-label').textContent")) === '一' &&
    (await a.ev("[...document.querySelectorAll('#reportBody .report-col .report-label')].pop().textContent")) === '日一二三四五六'[new Date().getDay()]);
  await a.shot('report-week', true);
  await a.ev("document.getElementById('reportCard').scrollIntoView(); true");
  await a.shot('report-card-view');

  await a.click('#reportChipMonth');
  await a.sleep(300);
  const monthDays = new Date().getDate();
  let monthLearned = 0;
  for (let i = 0; i < monthDays; i++) monthLearned += info.history[key(at(new Date(new Date().getFullYear(), new Date().getMonth(), 1), i))] || 0;
  a.check('切到本月：标题、天数、学习量', (await a.ev("document.getElementById('reportChipMonth').classList.contains('active') && !document.getElementById('reportChipWeek').classList.contains('active')")) &&
    (await bodyText('#reportBody > div:first-child')).slice(-('（月初到今天，共 ' + monthDays + ' 天）').length) === '（月初到今天，共 ' + monthDays + ' 天）' &&
    (await a.ev("document.querySelectorAll('#reportBody .report-col').length")) === monthDays &&
    (await a.ev("document.querySelector('#reportBody .report-cell .report-num').textContent")) === String(monthLearned), 'learned ' + monthLearned);
  a.check('月报只在 1、8、15、22、29 日标数字', await a.ev("[...document.querySelectorAll('#reportBody .report-col')].filter(function(c, i) { return c.querySelector('.report-label').textContent !== ''; }).every(function(c, i) { return c.querySelector('.report-label').textContent === String(i * 7 + 1); })"));
  await a.shot('report-month', true);
  await a.click('#reportChipWeek');
  await a.sleep(200);

  // 没有按天记录时
  await a.ev("localStorage.removeItem('cet6_daily_mastered'); renderStudyReport(); true");
  a.check('没有已掌握的按天记录时如实说明', (await a.ev("document.querySelectorAll('#reportBody .report-cell')[1].textContent")) === '0新掌握' &&
    (await bodyText('#reportBody > div:nth-child(4)')).indexOf('新掌握从现在开始按天记录') !== -1, await bodyText('#reportBody > div:nth-child(4)'));
  await a.ev("masteredWords = ['zz-a', 'zz-b', 'zz-c']; todayMastered = 2; saveData(); renderStudyReport(); true");
  const todayKey = key(new Date());
  a.check('保存学习数据时记下当天的已掌握数', (await a.ev("JSON.parse(localStorage.getItem('cet6_daily_mastered'))[" + JSON.stringify(todayKey) + "]")) === 3);
  a.check('刚开始记录、算不出区间增量时显示今日新掌握', (await a.ev("document.querySelectorAll('#reportBody .report-cell')[1].textContent")) === '2今日新掌握' &&
    (await bodyText('#reportBody > div:nth-child(4)')).indexOf('新掌握的按天记录从 ' + todayKey + ' 开始') !== -1);
  await a.ev("masteredWords = ['zz-a']; saveData(); true");
  a.check('当天取消掌握不会把快照调低', (await a.ev("JSON.parse(localStorage.getItem('cet6_daily_mastered'))[" + JSON.stringify(todayKey) + "]")) === 3);

  // 分享卡片
  await a.click('#reportCardBtn');
  await a.sleep(400);
  const dataUrl = await a.ev("(document.querySelector('#reportCardBox img.report-card-img') || {}).src || ''");
  a.check('点「生成分享卡片」出现卡片图片', dataUrl.indexOf('data:image/png;base64,') === 0 &&
    (await a.ev("getComputedStyle(document.getElementById('reportCardBox')).display")) !== 'none' &&
    (await a.ev("document.getElementById('reportCardBtn').textContent")) === '收起分享卡片');
  if (dataUrl) fs.writeFileSync(path.join(process.env.TEMP, 'cet6-shots', 'report-card.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
  await a.shot('report-page', true);
  await a.click('#reportCardBtn');
  a.check('再点一次收起', (await a.ev("getComputedStyle(document.getElementById('reportCardBox')).display")) === 'none');

  // 区间计算
  const rng = await a.ev(`(function() {
    function f(m, y, mo, d) { var r = reportRange(m, new Date(y, mo - 1, d, 15)); return reportDayKey(r.start) + '~' + r.days + '~' + reportDayKey(r.prevStart); }
    return [f('week', 2026, 12, 19), f('week', 2026, 12, 21), f('week', 2026, 12, 20), f('month', 2026, 12, 19), f('month', 2027, 3, 5), f('month', 2027, 1, 1), f('month', 2027, 2, 28), reportLabel('2026-12-14', 'week'), reportLabel('2026-12-20', 'week'), reportLabel('2026-12-08', 'month'), reportLabel('2026-12-09', 'month')].join('|');
  })()`);
  a.check('区间：周一到今天、月初到今天，以及上一个同样长度的区间', rng === '2026-12-14~6~2026-12-07|2026-12-21~1~2026-12-14|2026-12-14~7~2026-12-07|2026-12-01~19~2026-11-01|2027-03-01~5~2027-02-01|2027-01-01~1~2026-12-01|2027-02-01~28~2027-01-01|一|日|8|', rng);

  // 还原
  await a.ev("(function() { errorWords = []; masteredWords = []; todayMastered = 0; saveData(); " +
    "['h|cet6_daily_history', 'c|cet6_checkin', 'm|cet6_daily_mastered', 'd|cet6_data'].forEach(function(p) { var k = p.split('|')[1], v = " + JSON.stringify(backup) + "[p.charAt(0)]; if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }); renderStudyReport(); return true; })()");
};
