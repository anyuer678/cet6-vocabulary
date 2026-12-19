// 单词笔记朗读：笔记页每条笔记有「朗读」按钮，先读单词再读笔记，再点一次停止；安卓 TTS 与 Web Speech 两条链路。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/notes-speak.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('单词笔记朗读模块已加载', await a.ev("typeof notesSpeakItem === 'function' && typeof notesSpeakPlay === 'function' && typeof notesSpeakStop === 'function' && typeof notesSpeakResetButtons === 'function'"));

  await a.ev("wordNotes = { abnormal: '反常识的；异常的（自编笔记）', abundant: '大量（自编笔记）', gaze: 'look at the stars steadily' }; saveWordNotes(); switchTab('notes'); true");
  await a.sleep(300);

  const btnInfo = await a.ev("(function(){ var btns = document.querySelectorAll('#notesList .notes-speak-btn'); return JSON.stringify({ n: btns.length, texts: Array.prototype.map.call(btns, function(b){ return b.textContent; }), words: Array.prototype.map.call(btns, function(b){ return b.getAttribute('data-word'); }), vis: btns[0] && btns[0].getClientRects().length > 0 }); })()");
  a.check('每条笔记右侧出现「朗读」按钮，三条笔记三个按钮', btnInfo.indexOf('"n":3') !== -1 && btnInfo.indexOf('"texts":["朗读","朗读","朗读"]') !== -1 && btnInfo.indexOf('"words":["abnormal","abundant","gaze"]') !== -1 && btnInfo.indexOf('"vis":true') !== -1, btnInfo);

  // 桩掉 Web Speech，记录每句朗读的文本、语言和语速
  await a.ev("(function(){ window.__origSS = window.speechSynthesis; window.__origUt = window.SpeechSynthesisUtterance; window.__utts = []; window.__cancelCount = 0; window.SpeechSynthesisUtterance = function(t){ this.text = t; }; var fake = { cancel: function(){ window.__cancelCount++; }, speak: function(u){ window.__utts.push({ text: u.text, lang: u.lang, rate: u.rate }); setTimeout(function(){ if (u.onend) u.onend(); }, 40); }, getVoices: function(){ return []; } }; Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true, writable: true }); localStorage.setItem('cet6_accent', 'en-gb'); localStorage.setItem('cet6_rate', '75'); return true; })()");

  await a.click('#notesList .notes-speak-btn');
  await a.sleep(40);
  const during = await a.ev("JSON.stringify({ text: document.querySelector('#notesList .notes-speak-btn').textContent, cls: document.querySelector('#notesList .notes-speak-btn').classList.contains('speaking'), notesShown: document.getElementById('notes').style.display !== 'none' && document.getElementById('notes').getClientRects().length > 0 })");
  a.check('点「朗读」后按钮变「停止」并高亮，不会跳到背诵页', during.indexOf('"text":"停止"') !== -1 && during.indexOf('"cls":true') !== -1 && during.indexOf('"notesShown":true') !== -1, during);

  await a.sleep(400);
  const u1 = JSON.parse(await a.ev("JSON.stringify(window.__utts)"));
  a.check('先读单词（英文口音沿用设置），再读中文笔记（zh-CN）', u1.length === 2 && u1[0].text === 'abnormal' && u1[0].lang === 'en-gb' && u1[1].text === '反常识的；异常的（自编笔记）' && u1[1].lang === 'zh-CN', JSON.stringify(u1));
  const after1 = await a.ev("JSON.stringify({ text: document.querySelector('#notesList .notes-speak-btn').textContent, cls: document.querySelector('#notesList .notes-speak-btn').classList.contains('speaking') })");
  a.check('读完自动还原按钮文字与高亮', after1.indexOf('"text":"朗读"') !== -1 && after1.indexOf('"cls":false') !== -1, after1);

  // 纯英文笔记：两句都用英文口音
  await a.ev("window.__utts = []; true");
  const gazeSel = '#notesList .notes-item:nth-child(3) .notes-speak-btn';
  await a.ev("document.querySelector('" + gazeSel + "').click(); true");
  await a.sleep(500);
  const u2 = JSON.parse(await a.ev("JSON.stringify(window.__utts)"));
  a.check('纯英文笔记第二句仍用英文口音朗读', u2.length === 2 && u2[0].text === 'gaze' && u2[1].text === 'look at the stars steadily' && u2[1].lang === 'en-gb', JSON.stringify(u2));

  // 朗读中再点一次：停止并提示
  await a.ev("window.__utts = []; true");
  await a.click('#notesList .notes-speak-btn');
  await a.sleep(10);
  await a.click('#notesList .notes-speak-btn');
  await a.sleep(200);
  const stopped = await a.ev("JSON.stringify({ text: document.querySelector('#notesList .notes-speak-btn').textContent, cls: document.querySelector('#notesList .notes-speak-btn').classList.contains('speaking'), toast: document.getElementById('toastContainer').textContent, utts: window.__utts.length })");
  a.check('朗读中再点一次立即停止并提示「已停止朗读」', stopped.indexOf('"text":"朗读"') !== -1 && stopped.indexOf('"cls":false') !== -1 && stopped.indexOf('已停止朗读') !== -1 && stopped.indexOf('"utts":1') !== -1, stopped);

  // 安卓内置 TTS 链路：按顺序交给 AndroidTts
  await a.ev("(function(){ window.__android = []; window.__androidVoice = ''; window.__androidRate = 0; window.AndroidTts = { getStatus: function(){ return 'ready'; }, setVoice: function(v){ window.__androidVoice = v; }, setRate: function(r){ window.__androidRate = r; }, speak: function(t){ window.__android.push(t); } }; return true; })()");
  await a.click('#notesList .notes-speak-btn');
  await a.sleep(60);
  const and = await a.ev("JSON.stringify({ said: window.__android, voice: window.__androidVoice, rate: window.__androidRate, text: document.querySelector('#notesList .notes-speak-btn').textContent, cls: document.querySelector('#notesList .notes-speak-btn').classList.contains('speaking') })");
  a.check('安卓端走 AndroidTts：先读单词再读笔记，按钮显示「停止」等待手动停', and.indexOf('"said":["abnormal","反常识的；异常的（自编笔记）"]') !== -1 && and.indexOf('"voice":"en-gb"') !== -1 && and.indexOf('"text":"停止"') !== -1 && and.indexOf('"cls":true') !== -1, and);
  await a.shot('notes-speak-list', false);
  await a.click('#notesList .notes-speak-btn');
  await a.sleep(150);
  a.check('安卓端再点一次停止并还原按钮', await a.ev("document.querySelector('#notesList .notes-speak-btn').textContent === '朗读' && !document.querySelector('#notesList .notes-speak-btn').classList.contains('speaking') && document.getElementById('toastContainer').textContent.indexOf('已停止朗读') !== -1"));

  // 还原桩
  await a.ev("(function(){ delete window.AndroidTts; Object.defineProperty(window, 'speechSynthesis', { value: window.__origSS, configurable: true, writable: true }); window.SpeechSynthesisUtterance = window.__origUt; return true; })()");
};