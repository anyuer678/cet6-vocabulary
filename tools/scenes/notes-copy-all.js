// 笔记页全部笔记复制：笔记页顶部「复制全部」按钮，把当前列表每条笔记按「单词：笔记」一行一条复制到剪贴板。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/notes-copy-all.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('笔记页全部笔记复制模块已加载', await a.ev("typeof notesCopyAll === 'function' && typeof notesCopyAllBuild === 'function' && typeof notesCopyAllText === 'function'"));

  await a.ev("window.__notesBackupAll = localStorage.getItem('cet6_notes'); localStorage.removeItem('cet6_notes'); if (typeof loadWordNotes === 'function') loadWordNotes(); wordNotes = {}; saveWordNotes(); switchTab('notes'); true");
  await a.sleep(300);

  const bar = await a.ev("(function(){ var b = document.getElementById('notesCopyAllBtn'); var row = b ? b.parentNode : null; var ids = row ? Array.prototype.map.call(row.querySelectorAll('button'), function(x){ return x.id; }) : []; var prev = b ? b.previousElementSibling : null; return JSON.stringify({ exists: !!b, tag: b ? b.tagName + ':' + b.type : '', text: b ? b.textContent : '', inRow: !!(row && row.contains(document.getElementById('notesCardBtn'))), prevId: prev ? prev.id : '', ids: ids, shown: !!(b && b.getClientRects().length > 0) }); })()");
  const b0 = JSON.parse(bar);
  a.check('顶部按钮行在「笔记卡片」后多出「复制全部」按钮，原导出、导入、笔记卡片按钮仍在且顺序不变', b0.exists && b0.tag === 'BUTTON:button' && b0.text === '复制全部' && b0.inRow && b0.prevId === 'notesCardBtn' && b0.ids.join(',').indexOf('notesExportBtn,notesImportBtn,notesCardBtn,notesCopyAllBtn') === 0 && b0.ids.length <= 6 && b0.shown, bar);

  // 1. 一条笔记都没有时点「复制全部」不复制也不提示
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function(t) { window.__copied = t; return Promise.resolve(); } }, configurable: true, writable: true }); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesCopyAllBtn').click(); true");
  await a.sleep(200);
  const e0 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('一条笔记都没有时点「复制全部」不复制、不提示、不抛错', e0.copied === null && e0.toast === '', JSON.stringify(e0));

  // 2. 三条笔记（自编笔记）按「单词：笔记」一行一条复制
  await a.ev("wordNotes = { gaze: '凝视（自编笔记）', abnormal: '反常识的；异常的（自编笔记）', abundant: '大量（自编笔记）' }; saveWordNotes(); renderNotesList(); window.__copied = null; document.getElementById('toastContainer').textContent = ''; true");
  await a.sleep(200);
  await a.click('#notesCopyAllBtn');
  await a.sleep(250);
  const want3 = 'abnormal：反常识的；异常的（自编笔记）\nabundant：大量（自编笔记）\ngaze：凝视（自编笔记）';
  const c1 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent, notesShown: document.getElementById('notes').style.display !== 'none' && document.getElementById('notes').getClientRects().length > 0, memorizeShown: document.getElementById('memorize').style.display !== 'none', count: document.getElementById('notesCount').textContent })"));
  a.check('点「复制全部」把三条笔记按单词字母序拼成「单词：笔记」一行一条写入剪贴板并提示「已复制 3 条笔记」', c1.copied === want3 && c1.toast.indexOf('已复制 3 条笔记') >= 0 && c1.notesShown && !c1.memorizeShown && c1.count === '3 条笔记', JSON.stringify(c1) + ' 期望 ' + want3);
  await a.shot('notes-copy-all-done', false);

  // 3. 多行笔记压成一行，只去掉首尾空白；只有空白的笔记不进入结果
  await a.ev("wordNotes.abnormal = '  第一行\\n第二行  '; wordNotes.frost = '   '; saveWordNotes(); renderNotesList(); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesCopyAllBtn').click(); true");
  await a.sleep(250);
  const want2 = 'abnormal：第一行 第二行\nabundant：大量（自编笔记）\ngaze：凝视（自编笔记）';
  const c2 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('多行笔记压成一行、只有空白的笔记不进入结果，提示仍按实际条数', c2.copied === want2 && c2.toast.indexOf('已复制 3 条笔记') >= 0 && c2.copied.indexOf('frost') === -1, JSON.stringify(c2));

  // 4. 搜索筛选后只复制当前列表里可见的笔记
  await a.ev("document.getElementById('notesSearch').value = 'abundant'; renderNotesList(); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesCopyAllBtn').click(); true");
  await a.sleep(250);
  const c3 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent, shownN: document.querySelectorAll('#notesList .notes-item').length })"));
  a.check('有搜索词时只复制当前列表里匹配的那条笔记，提示条数跟着变', c3.copied === 'abundant：大量（自编笔记）' && c3.toast.indexOf('已复制 1 条笔记') >= 0 && c3.shownN === 1, JSON.stringify(c3));

  // 5. 搜索无结果时点「复制全部」不复制也不提示
  await a.ev("document.getElementById('notesSearch').value = 'zzzzzzzz'; renderNotesList(); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesCopyAllBtn').click(); true");
  await a.sleep(200);
  const c4 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('搜索没有匹配的笔记时点「复制全部」不复制也不提示', c4.copied === null && c4.toast === '', JSON.stringify(c4));

  // 恢复无搜索词并改笔记后重绘，再点复制拿到新文本
  await a.ev("document.getElementById('notesSearch').value = ''; wordNotes.abundant = '大量存在；富于'; saveWordNotes(); renderNotesList(); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesCopyAllBtn').click(); true");
  await a.sleep(250);
  const c5 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('改笔记并重绘后再点「复制全部」得到新文本', c5.copied === 'abnormal：第一行 第二行\nabundant：大量存在；富于\ngaze：凝视（自编笔记）' && c5.toast.indexOf('已复制 3 条笔记') >= 0, JSON.stringify(c5));

  // 6. 剪贴板写入被拒时回退到临时文本框选中复制
  const wantFb = 'abnormal：第一行 第二行\nabundant：大量存在；富于\ngaze：凝视（自编笔记）';
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function() { return Promise.reject(new Error('denied')); } }, configurable: true, writable: true }); window.__exe = { count: 0, cmd: '', text: '' }; document.execCommand = function(cmd) { window.__exe.count++; window.__exe.cmd = cmd; var tas = document.querySelectorAll('body > textarea'); for (var i = 0; i < tas.length; i++) { if (tas[i].value.indexOf('abnormal：') === 0) window.__exe.text = tas[i].value; } return true; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesCopyAllBtn').click(); true");
  await a.sleep(450);
  const c6 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent })"));
  a.check('剪贴板写入被拒时回退 execCommand 复制同一段文本并移除临时文本框，提示「已复制 3 条笔记」', c6.exe.count === 1 && c6.exe.cmd === 'copy' && c6.exe.text === wantFb && c6.left === 0 && c6.toast.indexOf('已复制 3 条笔记') >= 0, JSON.stringify(c6));

  // 7. 回退也失败：提示「复制失败，请手动长按复制」并清理临时文本框
  await a.ev("document.execCommand = function() { return false; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesCopyAllBtn').click(); true");
  await a.sleep(450);
  const c7 = JSON.parse(await a.ev("JSON.stringify({ left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent })"));
  a.check('回退也失败时提示「复制失败，请手动长按复制」并清理临时文本框', c7.toast.indexOf('复制失败，请手动长按复制') >= 0 && c7.left === 0, JSON.stringify(c7));

  // 8. navigator.clipboard 为 undefined 时直接走回退并提示成功
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true, writable: true }); window.__exe2 = { count: 0, text: '' }; document.execCommand = function(cmd) { window.__exe2.count++; var tas = document.querySelectorAll('body > textarea'); for (var i = 0; i < tas.length; i++) { if (tas[i].value.indexOf('abnormal：') === 0) window.__exe2.text = tas[i].value; } return true; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesCopyAllBtn').click(); true");
  await a.sleep(250);
  const c8 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe2, toast: document.getElementById('toastContainer').textContent })"));
  a.check('navigator.clipboard 为 undefined 时直接回退 execCommand 复制成功并提示', c8.exe.count === 1 && c8.exe.text === wantFb && c8.toast.indexOf('已复制 3 条笔记') >= 0, JSON.stringify(c8));

  // 9. 原有按钮仍在且可用（导出按钮点击后仍提示已导出）
  await a.ev("document.getElementById('toastContainer').textContent = ''; notesBackupExport(); true");
  await a.sleep(150);
  const orig = JSON.parse(await a.ev("JSON.stringify({ toast: document.getElementById('toastContainer').textContent, exportBtn: document.getElementById('notesExportBtn').textContent, importBtn: document.getElementById('notesImportBtn').textContent, cardBtn: document.getElementById('notesCardBtn').textContent })"));
  a.check('原有导出笔记、导入备份、笔记卡片按钮文字与功能不变', orig.toast.indexOf('已导出 3 条笔记') >= 0 && orig.exportBtn === '导出笔记' && orig.importBtn === '导入备份' && orig.cardBtn === '笔记卡片', JSON.stringify(orig));

  // 还原数据
  await a.ev("(function(){ var b = window.__notesBackupAll; if (b === null) localStorage.removeItem('cet6_notes'); else localStorage.setItem('cet6_notes', b); if (typeof loadWordNotes === 'function') loadWordNotes(); document.getElementById('notesSearch').value = ''; if (typeof renderNotesList === 'function') renderNotesList(); return true; })()");
};