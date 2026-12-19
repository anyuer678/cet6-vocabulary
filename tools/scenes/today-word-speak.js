// 今日一词朗读：背诵页「今日一词」卡片头部「换一个」旁新增「发音」按钮，点一下朗读卡片上的今日单词，不打开详情弹窗。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/today-word-speak.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), s: localStorage.getItem('cet6_today_word_swap') })");
  await a.ev("errorWords = []; masteredWords = []; favoriteWords = []; saveData(); localStorage.removeItem('cet6_today_word_swap'); renderTodayWord(); true");
  await a.sleep(200);

  const btnState = "JSON.stringify({ exists: !!document.getElementById('todayWordSpeak'), text: document.getElementById('todayWordSpeak') ? document.getElementById('todayWordSpeak').textContent : '', tag: document.getElementById('todayWordSpeak') ? document.getElementById('todayWordSpeak').tagName + ':' + document.getElementById('todayWordSpeak').type : '', inHead: (function(){ var b = document.getElementById('todayWordSpeak'); var h = document.querySelector('#todayWordBar .today-word-head'); return !!(b && h && h.contains(b) && b.previousElementSibling && b.previousElementSibling.id === 'todayWordSwap'); })(), word: document.getElementById('todayWordText').textContent, cur: todayWordCurrent ? todayWordCurrent.word : '', popup: getComputedStyle(document.getElementById('wordDetailPopup')).display, swap: localStorage.getItem('cet6_today_word_swap'), spoken: window._twSpoken || '', calls: window._twCalls || 0, toast: document.getElementById('toastContainer').textContent })";

  // 1. 按钮存在：在卡片头部、「换一个」后面，文字「发音」
  const b1 = JSON.parse(await a.ev(btnState));
  a.check('今日一词卡片头部出现「发音」按钮，紧跟「换一个」之后，弹窗默认关闭', b1.exists && b1.text === '发音' && b1.tag === 'BUTTON:button' && b1.inHead && b1.popup === 'none' && b1.word.length > 0, JSON.stringify(b1));
  await a.shot('today-word-speak-card', false);

  // 2. 桩掉 speakWord，点「发音」：朗读当前今日单词，不打开弹窗，不改换词次数，不写存储
  await a.ev("window._twOrigSpeak = speakWord; window._twCalls = 0; speakWord = function(t) { window._twSpoken = t; window._twCalls = (window._twCalls || 0) + 1; }; true");
  await a.click('#todayWordSpeak');
  await a.sleep(200);
  const s1 = JSON.parse(await a.ev(btnState));
  a.check('点「发音」朗读当前今日单词一次，不打开详情弹窗、不改换词次数', s1.spoken === s1.word && s1.cur === s1.word && s1.calls === 1 && s1.popup === 'none' && s1.swap === null, JSON.stringify(s1));

  // 3. 点「换一个」换了词之后再点「发音」：读的是换过之后的新词
  await a.ev("window._twSpoken = ''; window._twCalls = 0; true");
  await a.click('#todayWordSwap');
  await a.sleep(200);
  const afterSwap = JSON.parse(await a.ev(btnState));
  await a.click('#todayWordSpeak');
  await a.sleep(200);
  const s2 = JSON.parse(await a.ev(btnState));
  a.check('换词后点「发音」读的是换过后的新词', afterSwap.word !== s1.word && s2.spoken === afterSwap.word && s2.calls === 1 && s2.popup === 'none', JSON.stringify(s2));

  // 4. 点整张卡片仍然打开详情弹窗（原有行为不变）
  await a.ev("closeWordDetail(); document.getElementById('todayWordBar').click(); true");
  await a.sleep(200);
  const s3 = JSON.parse(await a.ev(btnState + "".replace('x', 'x')));
  const wd = await a.ev("document.getElementById('wdWord').textContent");
  a.check('点卡片空白处仍然打开详情弹窗并显示当前今日单词', s3.popup === 'block' && wd === s3.word, JSON.stringify(s3) + ' wd=' + wd);
  await a.shot('today-word-speak-popup', false);

  // 5. 恢复真实 speakWord 调用不抛错（真实 TTS 不可用时内部自行兜底）
  await a.ev("closeWordDetail(); speakWord = window._twOrigSpeak; delete window._twOrigSpeak; window._twCalls = 0; document.getElementById('todayWordSpeak').click(); true");
  await a.sleep(200);
  const alive = await a.ev("typeof todayWordSpeak === 'function' && document.getElementById('todayWordBar').style.display === '' && getComputedStyle(document.getElementById('wordDetailPopup')).display === 'none'");
  a.check('恢复真实 speakWord 后点「发音」不抛错，卡片保持显示，不打开弹窗', alive === true);
  await a.shot('today-word-speak-done', false);

  // 6. 没有今日单词时调用不抛错
  const noCur = await a.ev("(function(){ var saved = todayWordCurrent; todayWordCurrent = null; try { todayWordSpeak(); } catch (e) { todayWordCurrent = saved; return 'err:' + e.message; } todayWordCurrent = saved; return 'ok'; })()");
  a.check('没有当前今日词时调用 todayWordSpeak 不抛错', noCur === 'ok', noCur);

  await a.ev("window._twSpoken = ''; window._twCalls = 0; delete window._twSpoken; delete window._twCalls; true");
  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.s === null) localStorage.removeItem('cet6_today_word_swap'); else localStorage.setItem('cet6_today_word_swap', b.s); return true; })()");
};