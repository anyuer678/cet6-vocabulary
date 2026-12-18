// 考试倒计时：背诵页顶部显示距考试的天数，并按每日目标估算能否在考前过完剩下的词。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/exam-countdown.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('倒计时模块已加载', await a.ev("typeof renderExamCountdown === 'function' && document.getElementById('examBar') !== null"));
  await a.ev("masteredWords = []; errorWords = []; saveData(); localStorage.removeItem('cet6_exam_date'); renderExamCountdown(); true");

  const iso = days => a.ev('(function() { var d = new Date(); d.setDate(d.getDate() + (' + days + ')); return examIso(d); })()');
  const bar = () => a.ev("document.getElementById('examDays').textContent");
  const hint = () => a.ev("document.getElementById('examHint').textContent");
  const formShown = () => a.ev("getComputedStyle(document.getElementById('examForm')).display !== 'none'");
  const soon = () => a.ev("document.getElementById('examDays').classList.contains('exam-soon')");

  a.check('未设置时显示提示', (await bar()) === '考试倒计时：还没设置日期' && (await a.ev("document.getElementById('examEditBtn').textContent")) === '设置' && !(await formShown()));
  await a.click('#examEditBtn');
  a.check('点「设置」展开日期表单', (await formShown()) && (await a.ev("document.getElementById('examDateInput').value")) === '');
  await a.click('#examEditBtn');
  a.check('再点一次收起', !(await formShown()));
  await a.click('#examEditBtn');
  await a.ev("document.getElementById('examDateInput').value = ''; examSave(); true");
  a.check('没选日期时不能保存', (await bar()) === '考试倒计时：还没设置日期' && (await a.ev("localStorage.getItem('cet6_exam_date')")) === null);
  await a.shot('exam-form');

  const d30 = await iso(30), d180 = await iso(180), d5 = await iso(5), dPast = await iso(-1);
  const goal = await a.ev("parseInt($('dailyGoal').value) || 50");
  const total = await a.ev("vocabulary.length");
  const remaining = total - (await a.ev("masteredWords.length"));
  await a.click('#examForm button[onclick="examQuick(30)"]');
  await a.sleep(200);
  a.check('快捷「30 天后」保存并显示天数', (await bar()) === '距离考试还有 30 天 · ' + d30 && (await a.ev("localStorage.getItem('cet6_exam_date')")) === d30 && !(await formShown()),
    await bar());
  a.check('剩下的词很多时提示来不及，并给出每天至少要过的词数',
    (await hint()) === '还没掌握的词有 ' + remaining + ' 个，按每天 ' + goal + ' 个考前只能过 ' + goal * 30 + ' 个，来不及；要过完每天至少 ' + Math.ceil(remaining / 30) + ' 个',
    await hint());
  a.check('超过一周不标红', !(await soon()));
  await a.shot('exam-bar');

  await a.ev("masteredWords = vocabulary.slice(0, 5000).map(function(w) { return w.word; }); renderExamCountdown(); true");
  const left = total - 5000;
  a.check('剩下的词不多时提示来得及和大约天数',
    (await hint()) === '还没掌握的词有 ' + left + ' 个，按每天 ' + goal + ' 个，大约 ' + Math.ceil(left / goal) + ' 天能过完，考前来得及', await hint());

  await a.click('#examEditBtn');
  a.check('展开表单时带出已保存的日期', (await a.ev("document.getElementById('examDateInput').value")) === d30);
  await a.type('#examDateInput', d180);
  await a.click('#examForm button[onclick="examSave()"]');
  await a.sleep(200);
  a.check('手工选日期保存', (await bar()) === '距离考试还有 180 天 · ' + d180 && !(await formShown()));

  await a.ev("masteredWords = []; saveData(); localStorage.setItem('cet6_exam_date', examIso(new Date())); renderExamCountdown(); true");
  a.check('考试当天', (await bar()).indexOf('今天考试') === 0 && (await hint()).indexOf('祝顺利') !== -1 && (await soon()));
  await a.ev("localStorage.setItem('cet6_exam_date', '" + d5 + "'); renderExamCountdown(); true");
  a.check('一周内标红提示', (await bar()) === '距离考试还有 5 天 · ' + d5 && (await soon()));
  await a.ev("localStorage.setItem('cet6_exam_date', '" + dPast + "'); renderExamCountdown(); true");
  a.check('日期已过时提示重新设置', (await bar()) === '考试日期 ' + dPast + ' 已经过去' && (await hint()).indexOf('已经过了') !== -1 && !(await soon()));
  a.check('全部掌握时的提示', (await a.ev("(function() { masteredWords = vocabulary.map(function(w) { return w.word; }); var text = examPlan(10, 0, 50); masteredWords = []; saveData(); return text; })()")) === '词库里的词已全部掌握，考前把错词再过一遍');

  await a.ev("localStorage.setItem('cet6_exam_date', 'abc'); renderExamCountdown(); true");
  a.check('存储里的无效值按未设置处理', (await bar()) === '考试倒计时：还没设置日期');
  a.check('日期解析：合法、进位日期、非法格式', await a.ev("examParse('2027-06-12') !== null && examParse('2027-02-30') === null && examParse('2027-6-12') === null && examParse('') === null"));
  a.check('天数按日历日计算', await a.ev("examDaysLeft(examParse('2030-01-01'), new Date(2029, 11, 31, 23, 59)) === 1 && examDaysLeft(examParse('2030-01-01'), new Date(2030, 0, 1, 0, 1)) === 0 && examDaysLeft(examParse('2030-03-01'), new Date(2030, 2, 15)) === -14"));

  await a.ev("localStorage.setItem('cet6_exam_date', '" + d30 + "'); switchTab('stats'); true");
  await a.sleep(300);
  await a.ev("switchTab('memorize'); true");
  await a.sleep(300);
  a.check('回到背诵页时倒计时刷新', (await bar()) === '距离考试还有 30 天 · ' + d30);

  await a.click('#examEditBtn');
  await a.click('#examForm button[onclick="examClear()"]');
  await a.sleep(200);
  a.check('「清除」恢复为未设置', (await bar()) === '考试倒计时：还没设置日期' && (await a.ev("localStorage.getItem('cet6_exam_date')")) === null && !(await formShown()));

  await a.ev("masteredWords = []; errorWords = []; saveData(); true");
};
