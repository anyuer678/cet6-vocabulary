// 单词详情弹窗例句朗读：弹窗例句框右上角有「读」按钮，点一下只朗读这一条例句，再点停止并还原；没有例句时不显示按钮。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/wd-example-speak.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), r: localStorage.getItem('cet6_recent_words'), ac: localStorage.getItem('cet6_accent'), rt: localStorage.getItem('cet6_rate') })");
  await a.ev("localStorage.setItem('cet6_accent', 'en-gb'); localStorage.setItem('cet6_rate', '75'); true");

  const state = "JSON.stringify({ btn: !!document.getElementById('wdExampleSpeakBtn'), text: document.getElementById('wdExampleSpeakBtn') ? document.getElementById('wdExampleSpeakBtn').textContent : '', type: document.getElementById('wdExampleSpeakBtn') ? document.getElementById('wdExampleSpeakBtn').tagName + ':' + document.getElementById('wdExampleSpeakBtn').type : '', inExample: (function(){ var b = document.getElementById('wdExampleSpeakBtn'); var e = document.getElementById('wdExample'); var w = e && e.parentNode; return !!(b && e && w && w.classList.contains('wd-example-wrap') && b.parentNode === w && w.contains(e)); })(), hasCls: (function(){ var w = document.getElementById('wdExample').parentNode; return !!(w && w.classList && w.classList.contains('wd-example-has-speak')); })(), exText: document.getElementById('wdExample').textContent, speakingCls: document.getElementById('wdExampleSpeakBtn') ? document.getElementById('wdExampleSpeakBtn').classList.contains('speaking') : false, ex: document.getElementById('wdExample').getAttribute('data-tap-example') || '', exShown: getComputedStyle(document.getElementById('wdExample')).display, popup: document.getElementById('wordDetailPopup').style.display, word: document.getElementById('wdWord').textContent, toast: document.getElementById('toastContainer').textContent, speaking: typeof wdExampleSpeakState === 'object' ? wdExampleSpeakState.speaking : null })";

  // 1. 打开有例句的单词：例句框内出现「读」按钮
  await a.ev("closeWordDetail(); showWordDetail('abnormal'); true");
  await a.sleep(200);
  const b1 = JSON.parse(await a.ev(state));
  a.check('打开有例句的单词，例句框内出现「读」按钮且弹窗可见，例句文字不变', b1.btn && b1.text === '读' && b1.type === 'BUTTON:button' && b1.inExample && b1.hasCls && !b1.speakingCls && b1.popup === 'block' && b1.word === 'abnormal' && b1.ex.indexOf('abnormal') >= 0 && b1.ex.startsWith('The weather is abnormal') && b1.exText === b1.ex, JSON.stringify(b1));

  // 2. 例句为空的词：不显示按钮
  await a.ev("vocabulary.push({ word: 'zzexspeakempty', phonetic: '', pos: 'n.', definition: '测试空例句', example: '' }); showWordDetail('zzexspeakempty'); true");
  await a.sleep(150);
  const b2 = JSON.parse(await a.ev(state));
  a.check('例句为空的词不显示「读」按钮，例句框隐藏', !b2.btn && !b2.hasCls && b2.exShown === 'none' && b2.word === 'zzexspeakempty', JSON.stringify(b2));

  // 3. 例句只有空白：同样不显示按钮
  await a.ev("vocabulary.push({ word: 'zzexspeakblank', phonetic: '', pos: 'n.', definition: '测试空白例句', example: '   ' }); showWordDetail('zzexspeakblank'); true");
  await a.sleep(150);
  const b3 = JSON.parse(await a.ev(state));
  a.check('例句只有空白的词也不显示「读」按钮', !b3.btn && !b3.hasCls && b3.word === 'zzexspeakblank', JSON.stringify(b3));

  // 4. 从无例句的词切回有例句的词，按钮回来
  await a.ev("showWordDetail('abnormal'); true");
  await a.sleep(150);
  const b4 = JSON.parse(await a.ev(state));
  a.check('切回有例句的词后「读」按钮重新出现', b4.btn && b4.text === '读' && b4.inExample && b4.hasCls && b4.ex.indexOf('abnormal') >= 0, JSON.stringify(b4));

  // 桩掉 Web Speech，记录朗读的文本、语言、语速
  await a.ev("(function(){ window.__origSS = window.speechSynthesis; window.__origUt = window.SpeechSynthesisUtterance; window.__utts = []; window.__cancel = 0; window.__autoEnd = false; window.__lastU = null; window.SpeechSynthesisUtterance = function(t){ this.text = t; }; var fake = { cancel: function(){ window.__cancel++; }, speak: function(u){ window.__lastU = u; window.__utts.push({ text: u.text, lang: u.lang, rate: u.rate }); if (window.__autoEnd) { setTimeout(function(){ if (u.onend) u.onend(); }, 30); } }, getVoices: function(){ return []; } }; Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true, writable: true }); return true; })()");

  // 5. 点「读」：只朗读这一条例句，按钮变「停止」并高亮，弹窗保持打开
  await a.ev("document.getElementById('toastContainer').textContent = ''; window.__utts = []; window.__cancel = 0; document.getElementById('wdExampleSpeakBtn').click(); true");
  await a.sleep(100);
  const s1 = JSON.parse(await a.ev(state));
  const u1 = JSON.parse(await a.ev("JSON.stringify(window.__utts)"));
  a.check('点「读」只朗读这一条例句（英文口音与语速沿用设置），按钮变「停止」并高亮', u1.length === 1 && u1[0].text === b1.ex && u1[0].lang === 'en-gb' && Math.abs(u1[0].rate - 0.75) < 0.01 && s1.text === '停止' && s1.speakingCls && s1.speaking === true && s1.popup === 'block' && s1.toast === '', JSON.stringify(u1) + ' ' + JSON.stringify(s1));
  await a.shot('wd-example-speak-playing', false);

  // 6. 读完自动还原为「读」
  await a.ev("if (window.__lastU && window.__lastU.onend) window.__lastU.onend(); true");
  await a.sleep(100);
  const s2 = JSON.parse(await a.ev(state));
  a.check('朗读结束后按钮自动还原为「读」并去掉高亮', s2.text === '读' && !s2.speakingCls && s2.speaking === false && s2.btn, JSON.stringify(s2));

  // 7. 朗读中再点一次：停止并提示，之后旧的回调不再影响按钮
  await a.ev("window.__utts = []; window.__cancel = 0; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdExampleSpeakBtn').click(); true");
  await a.sleep(80);
  const mid = JSON.parse(await a.ev(state));
  await a.ev("document.getElementById('wdExampleSpeakBtn').click(); true");
  await a.sleep(100);
  const s3 = JSON.parse(await a.ev(state));
  const cancels = await a.ev("window.__cancel");
  await a.ev("try { if (window.__lastU && window.__lastU.onend) window.__lastU.onend(); } catch (e) { window.__stopErr = String(e); } true");
  const s3b = JSON.parse(await a.ev(state));
  a.check('朗读中再点一次立即停止、提示「已停止朗读」并还原按钮', mid.text === '停止' && mid.speaking === true && cancels >= 2 && s3.text === '读' && !s3.speakingCls && s3.speaking === false && s3.toast.indexOf('已停止朗读') >= 0 && s3b.text === '读' && s3b.speaking === false, JSON.stringify({ mid: mid.text, cancels: cancels, s3: s3.text, toast: s3.toast }));

  // 8. 只朗读例句，不含「例句：」提示前缀和中文释义
  a.check('朗读文本是纯例句，不含「例句：」前缀或释义', u1[0].text.indexOf('例句') === -1 && u1[0].text.indexOf('反常') === -1 && u1[0].text === b1.ex, u1[0].text);

  // 9. 朗读中切换到别的词：旧朗读停止，新词的按钮为「读」并读新词例句
  await a.ev("window.__utts = []; window.__cancel = 0; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdExampleSpeakBtn').click(); true");
  await a.sleep(80);
  const beforeSwitch = await a.ev("window.__cancel");
  await a.ev("showWordDetail('abound'); true");
  await a.sleep(150);
  const s4 = JSON.parse(await a.ev(state));
  const cancelAfterSwitch = await a.ev("window.__cancel");
  await a.ev("window.__utts = []; document.getElementById('wdExampleSpeakBtn').click(); true");
  await a.sleep(80);
  const u4 = JSON.parse(await a.ev("JSON.stringify(window.__utts)"));
  a.check('朗读中切换到别的词会停止旧朗读，新词的按钮还原并可朗读新词例句', cancelAfterSwitch > beforeSwitch && s4.word === 'abound' && s4.btn && s4.text === '读' && !s4.speakingCls && s4.speaking === false && u4.length === 1 && u4[0].text === s4.ex && s4.ex !== b1.ex, JSON.stringify({ beforeSwitch: beforeSwitch, after: cancelAfterSwitch, s4: s4.word, u4: u4 }));

  // 10. 朗读中关闭弹窗：停止朗读，重新打开后按钮是「读」
  await a.ev("closeWordDetail(); true");
  await a.sleep(100);
  const s5 = JSON.parse(await a.ev("JSON.stringify({ speaking: wdExampleSpeakState.speaking, open: document.getElementById('wordDetailPopup').style.display })"));
  await a.ev("showWordDetail('abound'); true");
  await a.sleep(150);
  const s6 = JSON.parse(await a.ev(state));
  a.check('朗读中关闭弹窗会停止朗读，重新打开后按钮为「读」', s5.speaking === false && s5.open === 'none' && s6.btn && s6.text === '读' && !s6.speakingCls, JSON.stringify({ s5: s5, s6: s6.text }));

  // 11. 安卓 AndroidTts 链路：交给 AndroidTts 读例句，再点一次停止并还原
  await a.ev("(function(){ window.__android = []; window.__androidVoice = ''; window.__androidRate = 0; window.__androidStop = 0; window.AndroidTts = { getStatus: function(){ return 'ready'; }, setVoice: function(v){ window.__androidVoice = v; }, setRate: function(r){ window.__androidRate = r; }, speak: function(t){ window.__android.push(t); }, stop: function(){ window.__androidStop++; } }; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdExampleSpeakBtn').click(); return true; })()");
  await a.sleep(60);
  const and = JSON.parse(await a.ev(state + "".replace('', '')));
  const androidInfo = JSON.parse(await a.ev("JSON.stringify({ said: window.__android, voice: window.__androidVoice, rate: window.__androidRate, stop: window.__androidStop })"));
  await a.ev("document.getElementById('wdExampleSpeakBtn').click(); true");
  await a.sleep(80);
  const and2 = JSON.parse(await a.ev(state));
  const androidStop = await a.ev("window.__androidStop");
  a.check('安卓端走 AndroidTts 读例句并沿用口音语速，按钮变「停止」，再点一次停止并还原', androidInfo.said.length === 1 && androidInfo.said[0] === s6.ex && androidInfo.voice === 'en-gb' && androidInfo.rate === 124 && and.text === '停止' && and.speakingCls && androidStop === 1 && and2.text === '读' && !and2.speakingCls && and2.toast.indexOf('已停止朗读') >= 0, JSON.stringify({ androidInfo: androidInfo, and: and.text, stop: androidStop, and2: and2.text }));

  // 12. 没有可用 TTS 时：提示发音不可用并还原按钮，不进入朗读状态
  await a.ev("(function(){ delete window.AndroidTts; Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true, writable: true }); document.getElementById('toastContainer').textContent = ''; document.getElementById('wdExampleSpeakBtn').click(); return true; })()");
  await a.sleep(100);
  const s7 = JSON.parse(await a.ev(state));
  a.check('没有可用 TTS 时提示「发音不可用」并还原按钮', s7.toast.indexOf('发音不可用') >= 0 && s7.text === '读' && s7.speaking === false && !s7.speakingCls, JSON.stringify(s7));

  // 还原桩与数据
  await a.ev("(function(){ delete window.AndroidTts; Object.defineProperty(window, 'speechSynthesis', { value: window.__origSS, configurable: true, writable: true }); window.SpeechSynthesisUtterance = window.__origUt; return true; })()");
  await a.ev("closeWordDetail(); (function(){ var vs = vocabulary; for (var i = vs.length - 1; i >= 0; i--) { if (vs[i].word === 'zzexspeakempty' || vs[i].word === 'zzexspeakblank') vs.splice(i, 1); } })(); true");
  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.r === null) localStorage.removeItem('cet6_recent_words'); else localStorage.setItem('cet6_recent_words', b.r); if (b.ac === null) localStorage.removeItem('cet6_accent'); else localStorage.setItem('cet6_accent', b.ac); if (b.rt === null) localStorage.removeItem('cet6_rate'); else localStorage.setItem('cet6_rate', b.rt); return true; })()");
};