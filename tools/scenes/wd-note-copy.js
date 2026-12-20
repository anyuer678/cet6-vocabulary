// 单词详情弹窗笔记复制：「我的笔记」标题行「读」按钮旁有「复制」按钮，已有笔记时显示，点一下把这条笔记复制到剪贴板；没有笔记时不显示。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/wd-note-copy.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ n: localStorage.getItem('cet6_notes'), d: localStorage.getItem('cet6_data'), ac: localStorage.getItem('cet6_accent'), rt: localStorage.getItem('cet6_rate') })");
  await a.ev("localStorage.removeItem('cet6_notes'); if (typeof loadWordNotes === 'function') loadWordNotes(); true");

  const state = "JSON.stringify({ copy: !!document.getElementById('wdNoteCopyBtn'), copyText: document.getElementById('wdNoteCopyBtn') ? document.getElementById('wdNoteCopyBtn').textContent : '', copyType: document.getElementById('wdNoteCopyBtn') ? document.getElementById('wdNoteCopyBtn').tagName + ':' + document.getElementById('wdNoteCopyBtn').type : '', speak: !!document.getElementById('wdNoteSpeakBtn'), orderOk: (function(){ var c = document.getElementById('wdNoteCopyBtn'); var s = document.getElementById('wdNoteSpeakBtn'); var h = document.querySelector('#wdNoteBlock .wd-note-head'); var t = h ? h.querySelector('.wd-note-title') : null; return !!(c && s && h && t && c.parentNode === h && s.parentNode === h && s.previousElementSibling === t && c.previousElementSibling === s); })(), titleText: document.querySelector('#wdNoteBlock .wd-note-title') ? document.querySelector('#wdNoteBlock .wd-note-title').textContent : '', view: document.getElementById('wdNoteText') ? document.getElementById('wdNoteText').textContent : '', saveBtn: document.getElementById('wdNoteSaveBtn') ? document.getElementById('wdNoteSaveBtn').textContent : '', popup: document.getElementById('wordDetailPopup').style.display, word: document.getElementById('wdWord').textContent, toast: document.getElementById('toastContainer').textContent })";

  // 1. 没有笔记的词：不显示「复制」按钮，「我的笔记」标题与笔记栏原有元素不变
  await a.ev("closeWordDetail(); showWordDetail('abnormal'); true");
  await a.sleep(200);
  const b1 = JSON.parse(await a.ev(state));
  a.check('没有笔记的词不显示「复制」按钮，「我的笔记」标题与笔记栏原有元素不变', !b1.copy && !b1.speak && b1.titleText === '我的笔记' && b1.view === '还没有笔记' && b1.saveBtn === '保存笔记' && b1.popup === 'block' && b1.word === 'abnormal', JSON.stringify(b1));

  // 2. 在弹窗里写一条中文笔记并保存：标题行出现「复制」按钮，紧跟在「读」按钮后
  await a.ev("document.getElementById('wdNoteInput').value = '反常的，异常的。记：ab 离开 + normal 正常'; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(150);
  const b2 = JSON.parse(await a.ev(state));
  a.check('保存笔记后出现「复制」按钮：button 类型、文字「复制」、紧跟「读」按钮且「读」仍紧跟标题，弹窗保持打开', b2.copy && b2.copyText === '复制' && b2.copyType === 'BUTTON:button' && b2.speak && b2.orderOk && b2.titleText === '我的笔记' && b2.popup === 'block', JSON.stringify(b2));

  // 3. 点「复制」：笔记文本写入剪贴板，提示「已复制 <词> 的笔记」，弹窗保持打开
  const note1 = await a.ev("getWordNote('abnormal')");
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function(t) { window.__copied = t; return Promise.resolve(); } }, configurable: true, writable: true }); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteCopyBtn').click(); true");
  await a.sleep(200);
  const c1 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent, popup: document.getElementById('wordDetailPopup').style.display })"));
  a.check('点「复制」把当前词笔记写入剪贴板并提示「已复制 abnormal 的笔记」，弹窗保持打开', c1.copied === note1 && c1.toast.indexOf('已复制 abnormal 的笔记') >= 0 && c1.popup === 'block', JSON.stringify(c1) + ' 期望 ' + note1);
  await a.shot('wd-note-copy-done', false);

  // 4. 多行笔记保留换行，只去掉首尾空白
  await a.ev("setWordNote('abnormal', '  第一行\\n第二行  '); wdNoteSync(); window.__copied = null; document.getElementById('wdNoteCopyBtn').click(); true");
  await a.sleep(200);
  const c2 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('多行笔记原样复制并去掉首尾空白', c2.copied === '第一行\n第二行' && c2.toast.indexOf('已复制 abnormal 的笔记') >= 0, JSON.stringify(c2));

  // 5. 剪贴板写入被拒时回退到临时文本框选中复制
  const want = '第一行\n第二行';
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function() { return Promise.reject(new Error('denied')); } }, configurable: true, writable: true }); window.__exe = { count: 0, cmd: '', text: '' }; document.execCommand = function(cmd) { window.__exe.count++; window.__exe.cmd = cmd; var tas = document.querySelectorAll('body > textarea'); for (var i = 0; i < tas.length; i++) { if (tas[i].value === '第一行\\n第二行') window.__exe.text = tas[i].value; } return true; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteCopyBtn').click(); true");
  await a.sleep(450);
  const c3 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent, popup: document.getElementById('wordDetailPopup').style.display })"));
  a.check('剪贴板写入被拒时回退 execCommand 复制同一段笔记并移除临时文本框，提示成功', c3.exe.count === 1 && c3.exe.cmd === 'copy' && c3.exe.text === want && c3.left === 0 && c3.toast.indexOf('已复制 abnormal 的笔记') >= 0 && c3.popup === 'block', JSON.stringify(c3));

  // 6. 回退也失败：提示「复制失败，请手动长按复制」，临时文本框仍清理
  await a.ev("window.__exe = { count: 0 }; document.execCommand = function() { window.__exe.count++; return false; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteCopyBtn').click(); true");
  await a.sleep(450);
  const c4 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent, popup: document.getElementById('wordDetailPopup').style.display })"));
  a.check('回退复制也失败时提示「复制失败，请手动长按复制」并清理临时文本框', c4.exe.count === 1 && c4.left === 0 && c4.toast.indexOf('复制失败，请手动长按复制') >= 0 && c4.popup === 'block', JSON.stringify(c4));

  // 7. navigator.clipboard 不存在时直接走回退
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true, writable: true }); window.__exe = { count: 0, cmd: '', text: '' }; document.execCommand = function(cmd) { window.__exe.count++; window.__exe.cmd = cmd; var tas = document.querySelectorAll('body > textarea'); for (var i = 0; i < tas.length; i++) { if (tas[i].value === '第一行\\n第二行') window.__exe.text = tas[i].value; } return true; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteCopyBtn').click(); true");
  await a.sleep(250);
  const c5 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent })"));
  a.check('无剪贴板接口时直接回退临时文本框复制并提示成功', c5.exe.count === 1 && c5.exe.cmd === 'copy' && c5.exe.text === want && c5.left === 0 && c5.toast.indexOf('已复制 abnormal 的笔记') >= 0, JSON.stringify(c5));

  // 8. 切到没有笔记的词两个按钮都消失，切回有笔记的词按「标题 → 读 → 复制」顺序重现
  await a.ev("showWordDetail('abound'); true");
  await a.sleep(150);
  const b3 = JSON.parse(await a.ev(state));
  await a.ev("showWordDetail('abnormal'); true");
  await a.sleep(150);
  const b3b = JSON.parse(await a.ev(state));
  a.check('切到没有笔记的词「复制」「读」都消失，切回有笔记的词按标题、读、复制顺序重现', !b3.copy && !b3.speak && b3.word === 'abound' && b3.titleText === '我的笔记' && b3b.copy && b3b.speak && b3b.orderOk && b3b.word === 'abnormal', JSON.stringify({ b3: b3, b3b: b3b }));

  // 9. 另一个词的笔记：提示里带的是那个词，不串词
  await a.ev("showWordDetail('abound'); document.getElementById('wdNoteInput').value = '大量存在，充满'; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(120);
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function(t) { window.__copied = t; return Promise.resolve(); } }, configurable: true, writable: true }); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteCopyBtn').click(); true");
  await a.sleep(200);
  const c6 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('在另一个词上点「复制」复制它自己的笔记，提示里是当前词名', c6.copied === '大量存在，充满' && c6.toast.indexOf('已复制 abound 的笔记') >= 0, JSON.stringify(c6));

  // 10. 改笔记保存后复制的是新文本
  await a.ev("document.getElementById('wdNoteInput').value = '大量存在；富于'; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(120);
  await a.ev("window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteCopyBtn').click(); true");
  await a.sleep(200);
  const c7 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('改笔记保存后再点「复制」复制的是新笔记文本', c7.copied === '大量存在；富于' && c7.toast.indexOf('已复制 abound 的笔记') >= 0, JSON.stringify(c7));

  // 11. 留空保存删除笔记后「复制」「读」按钮都消失，标题与空提示恢复正常
  await a.ev("document.getElementById('wdNoteInput').value = '   '; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(150);
  const b4 = JSON.parse(await a.ev(state));
  a.check('留空保存删掉笔记后「复制」「读」按钮都消失，标题与空提示恢复正常', !b4.copy && !b4.speak && b4.titleText === '我的笔记' && b4.view === '还没有笔记' && b4.word === 'abound' && b4.popup === 'block', JSON.stringify(b4));

  // 12. 没有当前词（弹窗关闭）时调用不复制、不抛错
  await a.ev("closeWordDetail(); window.__copied = null; window.__exe = { count: 0 }; document.execCommand = function() { window.__exe.count++; return true; }; try { wdNoteCopyClick(); } catch (e) { window.__copyErr = String(e); } true");
  await a.sleep(100);
  const c8 = JSON.parse(await a.ev("JSON.stringify({ err: window.__copyErr || null, copied: window.__copied, exe: window.__exe.count })"));
  a.check('没有当前词时调用复制直接返回，不抛错不复制', c8.err === null && c8.copied === null && c8.exe === 0, JSON.stringify(c8));

  // 还原数据
  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.n === null) localStorage.removeItem('cet6_notes'); else localStorage.setItem('cet6_notes', b.n); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.ac === null) localStorage.removeItem('cet6_accent'); else localStorage.setItem('cet6_accent', b.ac); if (b.rt === null) localStorage.removeItem('cet6_rate'); else localStorage.setItem('cet6_rate', b.rt); if (typeof loadWordNotes === 'function') loadWordNotes(); if (typeof renderNotesList === 'function') renderNotesList(); return true; })()");
};