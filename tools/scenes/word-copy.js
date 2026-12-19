// 单词详情弹窗复制释义：弹窗按钮行新增「复制」按钮，把单词、音标、词性、释义拼成一段纯文本复制到剪贴板，失败时回退临时文本框。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/word-copy.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), r: localStorage.getItem('cet6_recent_words') })");

  const info = "JSON.stringify({ btn: document.getElementById('wdCopyBtn') !== null, text: document.getElementById('wdCopyBtn') ? document.getElementById('wdCopyBtn').textContent : '', type: document.getElementById('wdCopyBtn') ? document.getElementById('wdCopyBtn').tagName + ':' + document.getElementById('wdCopyBtn').type : '', nextOfFav: document.getElementById('wdFavBtn') ? document.getElementById('wdFavBtn').nextElementSibling && document.getElementById('wdFavBtn').nextElementSibling.id : '', count: document.querySelectorAll('#wordDetailPopup .word-detail-box > .flex button[id]').length })";

  // 1. 按钮已注入弹窗按钮行，紧跟收藏按钮
  const b1 = JSON.parse(await a.ev(info));
  a.check('弹窗有「复制」按钮，紧跟「收藏」按钮且不重复', b1.btn && b1.text === '复制' && b1.type === 'BUTTON:button' && b1.nextOfFav === 'wdCopyBtn' && b1.count === 2, JSON.stringify(b1));

  // 2. 打开单词弹窗：按钮可见，点一下把词条拼成纯文本交给剪贴板并提示
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function(t) { window.__copied = t; return Promise.resolve(); } }, configurable: true, writable: true }); window.__copied = null; showWordDetail('abnormal'); true");
  await a.sleep(200);
  const d1 = JSON.parse(await a.ev("JSON.stringify({ popup: getComputedStyle(document.getElementById('wordDetailPopup')).display, btn: getComputedStyle(document.getElementById('wdCopyBtn')).display, word: wdCurrentWord.word, phonetic: wdCurrentWord.phonetic, pos: wdCurrentWord.pos, def: wdCurrentWord.definition })"));
  a.check('单词弹窗打开后复制按钮在按钮行可见', d1.popup !== 'none' && d1.btn !== 'none' && d1.word === 'abnormal', JSON.stringify(d1));

  await a.ev("document.getElementById('wdCopyBtn').click(); true");
  await a.sleep(200);
  const c1 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent, popup: document.getElementById('wordDetailPopup').style.display })"));
  const want1 = [d1.word, d1.phonetic, d1.pos + ' ' + d1.def].join(' ');
  a.check('点复制把单词、音标、词性、释义拼成一段纯文本写入剪贴板并提示，弹窗保持打开', c1.copied === want1 && c1.toast.indexOf('已复制 abnormal 的释义') >= 0 && c1.popup !== 'none', JSON.stringify(c1) + ' 期望 ' + want1);

  // 3. 音标和词性为空的词：只拼单词和释义，不留多余空格
  await a.ev("vocabulary.push({ word: 'zzcopytest', phonetic: '', pos: '', definition: '测试释义', example: '' }); window.__copied = null; showWordDetail('zzcopytest'); document.getElementById('wdCopyBtn').click(); true");
  await a.sleep(200);
  const c2 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, fmt: wordCopyFormat({ word: 'zzcopytest', phonetic: '', pos: '', definition: '测试释义' }), hasExample: window.__copied ? window.__copied.indexOf('example') >= 0 : false, hasDouble: window.__copied ? /  /.test(window.__copied) : true })"));
  a.check('音标词性为空时只拼单词和释义，无多余空格', c2.copied === 'zzcopytest 测试释义' && !c2.hasDouble, JSON.stringify(c2));
  await a.ev("closeWordDetail(); var vs = vocabulary; for (var i = vs.length - 1; i >= 0; i--) { if (vs[i].word === 'zzcopytest') { vs.splice(i, 1); break; } } true");

  // 4. 剪贴板接口不可用或拒绝时回退到临时文本框选中复制
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function() { return Promise.reject(new Error('denied')); } }, configurable: true, writable: true }); window.__exe = { count: 0, text: '', inDom: false }; document.execCommand = function(cmd) { window.__exe.count++; window.__exe.cmd = cmd; var tas = document.querySelectorAll('textarea'); for (var i = 0; i < tas.length; i++) { if (tas[i].value.indexOf('abnormal') >= 0) { window.__exe.text = tas[i].value; window.__exe.inDom = true; } } return true; }; showWordDetail('abnormal'); document.getElementById('wdCopyBtn').click(); true");
  await a.sleep(450);
  const c3 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent, popup: document.getElementById('wordDetailPopup').style.display })"));
  a.check('剪贴板写入被拒时回退 execCommand 复制并移除临时文本框，提示成功', c3.exe.count === 1 && c3.exe.cmd === 'copy' && c3.exe.text === want1 && c3.exe.inDom && c3.left === 0 && c3.toast.indexOf('已复制 abnormal 的释义') >= 0, JSON.stringify(c3));

  // 5. 回退也失败：提示复制失败，弹窗不受影响
  await a.ev("window.__exe = { count: 0, text: '', inDom: false }; document.execCommand = function() { window.__exe.count++; return false; }; document.getElementById('wdCopyBtn').click(); true");
  await a.sleep(450);
  const c4 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent, word: wdCurrentWord ? wdCurrentWord.word : null })"));
  a.check('回退复制失败时提示复制失败，临时文本框仍被清理', c4.exe.count === 1 && c4.left === 0 && c4.toast.indexOf('复制失败') >= 0 && c4.word === 'abnormal', JSON.stringify(c4));

  // 6. navigator.clipboard 完全不存在时直接走回退
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true, writable: true }); window.__exe = { count: 0, text: '', cmd: '' }; document.execCommand = function(cmd) { window.__exe.count++; window.__exe.cmd = cmd; var tas = document.querySelectorAll('textarea'); for (var i = 0; i < tas.length; i++) { if (tas[i].value.indexOf('abnormal') >= 0) window.__exe.text = tas[i].value; } return true; }; document.getElementById('wdCopyBtn').click(); true");
  await a.sleep(250);
  const c5 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, toast: document.getElementById('toastContainer').textContent })"));
  a.check('无剪贴板接口时直接回退临时文本框复制', c5.exe.count === 1 && c5.exe.cmd === 'copy' && c5.exe.text === want1 && c5.toast.indexOf('已复制 abnormal 的释义') >= 0, JSON.stringify(c5));

  // 7. 弹窗没打开（无当前词）时不报错也不弹提示
  await a.ev("closeWordDetail(); var before = document.getElementById('toastContainer').textContent; window.__exe = { count: 0 }; try { wordCopyCurrent(); } catch (e) { window.__copyErr = String(e); } true");
  const c6 = JSON.parse(await a.ev("JSON.stringify({ err: window.__copyErr || null, count: window.__exe.count })"));
  a.check('没有当前词时调用复制直接返回，不抛错不复制', c6.err === null && c6.count === 0, JSON.stringify(c6));

  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.r === null) localStorage.removeItem('cet6_recent_words'); else localStorage.setItem('cet6_recent_words', b.r); return true; })()");
};