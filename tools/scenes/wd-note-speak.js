// 单词详情弹窗笔记朗读：「我的笔记」标题旁有「读」按钮，已有笔记时显示，点一下朗读这条笔记，再点停止并还原；没有笔记时不显示按钮。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/wd-note-speak.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ n: localStorage.getItem('cet6_notes'), d: localStorage.getItem('cet6_data'), ac: localStorage.getItem('cet6_accent'), rt: localStorage.getItem('cet6_rate') })");
  await a.ev("localStorage.setItem('cet6_accent', 'en-gb'); localStorage.setItem('cet6_rate', '75'); localStorage.removeItem('cet6_notes'); if (typeof loadWordNotes === 'function') loadWordNotes(); true");

  const state = "JSON.stringify({ btn: !!document.getElementById('wdNoteSpeakBtn'), text: document.getElementById('wdNoteSpeakBtn') ? document.getElementById('wdNoteSpeakBtn').textContent : '', type: document.getElementById('wdNoteSpeakBtn') ? document.getElementById('wdNoteSpeakBtn').tagName + ':' + document.getElementById('wdNoteSpeakBtn').type : '', inHead: (function(){ var b = document.getElementById('wdNoteSpeakBtn'); var h = b ? b.parentNode : null; var t = h ? h.querySelector('.wd-note-title') : null; return !!(b && h && h.classList && h.classList.contains('wd-note-head') && t && b.previousElementSibling === t && document.getElementById('wdNoteBlock').contains(h)); })(), titleText: document.querySelector('#wdNoteBlock .wd-note-title') ? document.querySelector('#wdNoteBlock .wd-note-title').textContent : '', view: document.getElementById('wdNoteText') ? document.getElementById('wdNoteText').textContent : '', input: document.getElementById('wdNoteInput') ? document.getElementById('wdNoteInput').value : '', saveBtn: document.getElementById('wdNoteSaveBtn') ? document.getElementById('wdNoteSaveBtn').textContent : '', speakingCls: document.getElementById('wdNoteSpeakBtn') ? document.getElementById('wdNoteSpeakBtn').classList.contains('speaking') : false, popup: document.getElementById('wordDetailPopup').style.display, word: document.getElementById('wdWord').textContent, toast: document.getElementById('toastContainer').textContent, speaking: typeof wdNoteSpeakState === 'object' ? wdNoteSpeakState.speaking : null })";

  // 1. 没有笔记的词：不显示「读」按钮，笔记栏原有元素与标题不变
  await a.ev("closeWordDetail(); showWordDetail('abnormal'); true");
  await a.sleep(200);
  const b1 = JSON.parse(await a.ev(state));
  a.check('没有笔记的词不显示「读」按钮，「我的笔记」标题与笔记栏原有元素不变', !b1.btn && b1.titleText === '我的笔记' && b1.view === '还没有笔记' && b1.saveBtn === '保存笔记' && b1.popup === 'block' && b1.word === 'abnormal' && b1.speaking === false, JSON.stringify(b1));

  // 2. 在弹窗里写一条中文笔记并保存：标题旁出现「读」按钮
  await a.ev("document.getElementById('wdNoteInput').value = '反常的，异常的。记：ab 离开 + normal 正常'; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(150);
  const b2 = JSON.parse(await a.ev(state));
  a.check('保存笔记后标题旁出现「读」按钮：紧跟标题、位于标题行内、文字为「读」，弹窗保持打开', b2.btn && b2.text === '读' && b2.type === 'BUTTON:button' && b2.inHead && b2.titleText === '我的笔记' && !b2.speakingCls && b2.popup === 'block' && b2.view.indexOf('反常的') >= 0, JSON.stringify(b2));

  // 3. 切到没有笔记的词按钮消失，切回来按钮重现
  await a.ev("showWordDetail('abound'); true");
  await a.sleep(150);
  const b3 = JSON.parse(await a.ev(state));
  await a.ev("showWordDetail('abnormal'); true");
  await a.sleep(150);
  const b3b = JSON.parse(await a.ev(state));
  a.check('切到没有笔记的词按钮消失，切回有笔记的词按钮重新出现', !b3.btn && b3.word === 'abound' && b3.titleText === '我的笔记' && b3b.btn && b3b.text === '读' && b3b.inHead && b3b.word === 'abnormal', JSON.stringify({ b3: b3.btn, b3b: b3b.btn }));

  // 桩掉 Web Speech，记录朗读的文本、语言、语速
  await a.ev("(function(){ window.__origSS = window.speechSynthesis; window.__origUt = window.SpeechSynthesisUtterance; window.__utts = []; window.__cancel = 0; window.__lastU = null; window.SpeechSynthesisUtterance = function(t){ this.text = t; }; var fake = { cancel: function(){ window.__cancel++; }, speak: function(u){ window.__lastU = u; window.__utts.push({ text: u.text, lang: u.lang, rate: u.rate }); }, getVoices: function(){ return []; } }; Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true, writable: true }); return true; })()");

  const noteText = await a.ev("getWordNote('abnormal')");

  // 4. 点「读」：朗读这条中文笔记（zh-CN），按钮变「停止」并高亮，弹窗保持打开
  await a.ev("document.getElementById('toastContainer').textContent = ''; window.__utts = []; window.__cancel = 0; document.getElementById('wdNoteSpeakBtn').click(); true");
  await a.sleep(100);
  const s1 = JSON.parse(await a.ev(state));
  const u1 = JSON.parse(await a.ev("JSON.stringify(window.__utts)"));
  a.check('点「读」只朗读这一条笔记：中文用 zh-CN，按钮变「停止」并高亮，弹窗保持打开，无提示', u1.length === 1 && u1[0].text === noteText && u1[0].lang === 'zh-CN' && Math.abs(u1[0].rate - 0.95) < 0.01 && s1.text === '停止' && s1.speakingCls && s1.speaking === true && s1.popup === 'block' && s1.toast === '', JSON.stringify(u1) + ' ' + JSON.stringify(s1));
  await a.shot('wd-note-speak-playing', false);

  // 5. 读完自动还原为「读」
  await a.ev("if (window.__lastU && window.__lastU.onend) window.__lastU.onend(); true");
  await a.sleep(100);
  const s2 = JSON.parse(await a.ev(state));
  a.check('朗读结束后按钮自动还原为「读」并去掉高亮', s2.text === '读' && !s2.speakingCls && s2.speaking === false && s2.btn, JSON.stringify(s2));

  // 6. 朗读中再点一次：停止并提示，之后旧的回调不再影响按钮
  await a.ev("window.__utts = []; window.__cancel = 0; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteSpeakBtn').click(); true");
  await a.sleep(80);
  const mid = JSON.parse(await a.ev(state));
  await a.ev("document.getElementById('wdNoteSpeakBtn').click(); true");
  await a.sleep(100);
  const s3 = JSON.parse(await a.ev(state));
  const cancels = await a.ev("window.__cancel");
  await a.ev("try { if (window.__lastU && window.__lastU.onend) window.__lastU.onend(); } catch (e) { window.__stopErr = String(e); } true");
  const s3b = JSON.parse(await a.ev(state));
  a.check('朗读中再点一次立即停止、提示「已停止朗读」并还原按钮，旧回调不再改乱按钮', mid.text === '停止' && mid.speaking === true && cancels >= 2 && s3.text === '读' && !s3.speakingCls && s3.speaking === false && s3.toast.indexOf('已停止朗读') >= 0 && s3b.text === '读' && s3b.speaking === false, JSON.stringify({ mid: mid.text, cancels: cancels, s3: s3.text, toast: s3.toast }));

  // 7. 纯英文笔记：沿用设置里的英文口音与语速
  await a.ev("document.getElementById('wdNoteInput').value = 'ab  =  away from\\nnormal  =  usual'; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(120);
  await a.ev("window.__utts = []; window.__cancel = 0; document.getElementById('wdNoteSpeakBtn').click(); true");
  await a.sleep(100);
  const u2 = JSON.parse(await a.ev("JSON.stringify(window.__utts)"));
  const s4 = JSON.parse(await a.ev(state));
  a.check('纯英文笔记用设置里的英文口音 en-gb 与语速（多行压成一行空格）', u2.length === 1 && u2[0].text === 'ab = away from normal = usual' && u2[0].lang === 'en-gb' && Math.abs(u2[0].rate - 0.75) < 0.01 && s4.text === '停止' && s4.speaking === true, JSON.stringify(u2));
  await a.ev("if (window.__lastU && window.__lastU.onend) window.__lastU.onend(); true");
  await a.sleep(80);

  // 8. 改口音与语速设置后再读，沿用新设置
  await a.ev("localStorage.setItem('cet6_accent', 'en-us'); localStorage.setItem('cet6_rate', '50'); window.__utts = []; window.__cancel = 0; document.getElementById('wdNoteSpeakBtn').click(); true");
  await a.sleep(100);
  const u3 = JSON.parse(await a.ev("JSON.stringify(window.__utts)"));
  const expRate = Math.round(50 * 1.65) / 165;
  a.check('改设置后朗读沿用新的口音 en-us 与语速 50', u3.length === 1 && u3[0].lang === 'en-us' && Math.abs(u3[0].rate - expRate) < 0.001, JSON.stringify(u3));
  await a.ev("localStorage.setItem('cet6_accent', 'en-gb'); localStorage.setItem('cet6_rate', '75'); if (window.__lastU && window.__lastU.onend) window.__lastU.onend(); true");
  await a.sleep(80);

  // 9. 准备第二个有笔记的词
  await a.ev("showWordDetail('abound'); document.getElementById('wdNoteInput').value = '大量存在，充满'; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(120);
  await a.ev("showWordDetail('abnormal'); true");
  await a.sleep(120);

  // 10. 朗读中切换到别的词：旧朗读停止，新词按钮为「读」并可读新词笔记
  await a.ev("window.__utts = []; window.__cancel = 0; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteSpeakBtn').click(); true");
  await a.sleep(80);
  const beforeSwitch = await a.ev("window.__cancel");
  await a.ev("showWordDetail('abound'); true");
  await a.sleep(150);
  const s5 = JSON.parse(await a.ev(state));
  const cancelAfterSwitch = await a.ev("window.__cancel");
  await a.ev("window.__utts = []; document.getElementById('wdNoteSpeakBtn').click(); true");
  await a.sleep(80);
  const u4 = JSON.parse(await a.ev("JSON.stringify(window.__utts)"));
  a.check('朗读中切换到别的词会停止旧朗读，新词按钮为「读」并可朗读新词笔记', cancelAfterSwitch > beforeSwitch && s5.word === 'abound' && s5.btn && s5.text === '读' && !s5.speakingCls && s5.speaking === false && u4.length === 1 && u4[0].text === '大量存在，充满' && u4[0].lang === 'zh-CN', JSON.stringify({ beforeSwitch: beforeSwitch, after: cancelAfterSwitch, s5: s5.word, u4: u4 }));

  // 11. 朗读中关闭弹窗：停止朗读，重新打开后按钮是「读」
  const cancelBeforeClose = await a.ev("window.__cancel");
  await a.ev("closeWordDetail(); true");
  await a.sleep(100);
  const s6 = JSON.parse(await a.ev("JSON.stringify({ speaking: wdNoteSpeakState.speaking, open: document.getElementById('wordDetailPopup').style.display, cancel: window.__cancel })"));
  await a.ev("showWordDetail('abound'); true");
  await a.sleep(150);
  const s7 = JSON.parse(await a.ev(state));
  a.check('朗读中关闭弹窗会停止朗读，重新打开后按钮为「读」', s6.speaking === false && s6.open === 'none' && s6.cancel > cancelBeforeClose && s7.btn && s7.text === '读' && !s7.speakingCls, JSON.stringify({ s6: s6, cancelBeforeClose: cancelBeforeClose, s7: s7.text }));

  // 12. 安卓 AndroidTts 链路：交给 AndroidTts 读笔记并沿用口音语速，再点一次停止并还原
  await a.ev("(function(){ window.__android = []; window.__androidVoice = ''; window.__androidRate = 0; window.__androidStop = 0; window.AndroidTts = { getStatus: function(){ return 'ready'; }, setVoice: function(v){ window.__androidVoice = v; }, setRate: function(r){ window.__androidRate = r; }, speak: function(t){ window.__android.push(t); }, stop: function(){ window.__androidStop++; } }; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteSpeakBtn').click(); return true; })()");
  await a.sleep(60);
  const and = JSON.parse(await a.ev(state));
  const androidInfo = JSON.parse(await a.ev("JSON.stringify({ said: window.__android, voice: window.__androidVoice, rate: window.__androidRate, stop: window.__androidStop })"));
  await a.ev("document.getElementById('wdNoteSpeakBtn').click(); true");
  await a.sleep(80);
  const and2 = JSON.parse(await a.ev(state));
  const androidStop = await a.ev("window.__androidStop");
  a.check('安卓端走 AndroidTts 读笔记并沿用口音语速，按钮变「停止」，再点一次停止并还原', androidInfo.said.length === 1 && androidInfo.said[0] === '大量存在，充满' && androidInfo.voice === 'en-gb' && androidInfo.rate === 124 && and.text === '停止' && and.speakingCls && androidStop === 1 && and2.text === '读' && !and2.speakingCls && and2.toast.indexOf('已停止朗读') >= 0, JSON.stringify({ androidInfo: androidInfo, and: and.text, stop: androidStop, and2: and2.text }));

  // 13. 没有可用 TTS 时：提示发音不可用并还原按钮，不进入朗读状态
  await a.ev("(function(){ delete window.AndroidTts; Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true, writable: true }); document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteSpeakBtn').click(); return true; })()");
  await a.sleep(100);
  const s8 = JSON.parse(await a.ev(state));
  a.check('没有可用 TTS 时提示「发音不可用」并还原按钮', s8.toast.indexOf('发音不可用') >= 0 && s8.text === '读' && s8.speaking === false && !s8.speakingCls, JSON.stringify(s8));

  // 14. 留空保存删除笔记后按钮消失
  await a.ev("(function(){ delete window.AndroidTts; Object.defineProperty(window, 'speechSynthesis', { value: window.__origSS, configurable: true, writable: true }); window.SpeechSynthesisUtterance = window.__origUt; return true; })()");
  await a.ev("document.getElementById('wdNoteInput').value = '   '; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(150);
  const s9 = JSON.parse(await a.ev(state));
  a.check('留空保存删掉笔记后「读」按钮消失，标题与空提示恢复正常', !s9.btn && s9.titleText === '我的笔记' && s9.view === '还没有笔记' && s9.word === 'abound' && s9.popup === 'block', JSON.stringify(s9));

  // 还原数据
  await a.ev("closeWordDetail(); true");
  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.n === null) localStorage.removeItem('cet6_notes'); else localStorage.setItem('cet6_notes', b.n); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.ac === null) localStorage.removeItem('cet6_accent'); else localStorage.setItem('cet6_accent', b.ac); if (b.rt === null) localStorage.removeItem('cet6_rate'); else localStorage.setItem('cet6_rate', b.rt); if (typeof loadWordNotes === 'function') loadWordNotes(); if (typeof renderNotesList === 'function') renderNotesList(); return true; })()");
};