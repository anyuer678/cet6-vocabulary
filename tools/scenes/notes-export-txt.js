// 笔记页导出 TXT：笔记页顶部「导出 TXT」按钮，把当前列表每条笔记按「单词：笔记」一行一条下载成 .txt。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/notes-export-txt.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('笔记页导出 TXT 模块已加载', await a.ev("typeof notesExportTxt === 'function' && typeof notesExportTxtLines === 'function' && typeof notesExportTxtText === 'function' && typeof notesExportTxtName === 'function' && typeof notesExportTxtDownload === 'function'"));

  await a.ev("window.__notesBackupAll = localStorage.getItem('cet6_notes'); localStorage.removeItem('cet6_notes'); if (typeof loadWordNotes === 'function') loadWordNotes(); wordNotes = {}; saveWordNotes(); switchTab('notes'); true");
  await a.sleep(300);

  const bar = await a.ev("(function(){ var b = document.getElementById('notesExportTxtBtn'); var row = b ? b.parentNode : null; var ids = row ? Array.prototype.map.call(row.querySelectorAll('button'), function(x){ return x.id; }) : []; var prev = b ? b.previousElementSibling : null; return JSON.stringify({ exists: !!b, tag: b ? b.tagName + ':' + b.type : '', text: b ? b.textContent : '', inRow: !!(row && row.contains(document.getElementById('notesExportBtn'))), prevId: prev ? prev.id : '', ids: ids, shown: !!(b && b.getClientRects().length > 0) }); })()");
  const b0 = JSON.parse(bar);
  a.check('顶部按钮行在「复制全部」后多出「导出 TXT」按钮，原导出笔记、导入备份、笔记卡片、复制全部按钮仍在且顺序不变', b0.exists && b0.tag === 'BUTTON:button' && b0.text === '导出 TXT' && b0.inRow && b0.prevId === 'notesCopyAllBtn' && b0.ids.join(',') === 'notesExportBtn,notesImportBtn,notesCardBtn,notesCopyAllBtn,notesExportTxtBtn,notesRecallBtn,notesRecallHistoryBtn' && b0.shown, bar);

  // 截获下载：记录 Blob、文件名和点击次数，不真正点击链接
  await a.ev("(function(){ window.__blob = null; window.__dlName = ''; window.__dlCount = 0; if (window.__origCreate === undefined) window.__origCreate = URL.createObjectURL; URL.createObjectURL = function(b){ window.__blob = b; return window.__origCreate.call(URL, b); }; if (window.__origAnchorClick === undefined) window.__origAnchorClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ window.__dlName = this.download; window.__dlCount++; }; return true; })()");

  // 1. 一条笔记都没有时点「导出 TXT」不下载也不提示
  await a.ev("document.getElementById('toastContainer').textContent = ''; document.getElementById('notesExportTxtBtn').click(); true");
  await a.sleep(250);
  const e0 = JSON.parse(await a.ev("JSON.stringify({ count: window.__dlCount, toast: document.getElementById('toastContainer').textContent })"));
  a.check('一条笔记都没有时点「导出 TXT」不下载、不提示、不抛错', e0.count === 0 && e0.toast === '', JSON.stringify(e0));

  // 2. 三条自编笔记按「单词：笔记」一行一条下载，文件名带日期、UTF-8 BOM 与 CRLF
  await a.ev("wordNotes = { gaze: '凝视（自编笔记）', abnormal: '反常识的；异常的（自编笔记）', abundant: '大量（自编笔记）' }; saveWordNotes(); renderNotesList(); window.__blob = null; window.__dlName = ''; window.__dlCount = 0; document.getElementById('toastContainer').textContent = ''; true");
  await a.sleep(200);
  await a.click('#notesExportTxtBtn');
  await a.sleep(300);
  const want3 = 'abnormal：反常识的；异常的（自编笔记）\r\nabundant：大量（自编笔记）\r\ngaze：凝视（自编笔记）\r\n';
  const head3 = await a.ev("window.__blob ? window.__blob.text().then(function(s){ return s.charCodeAt(0); }) : -1");
  const c1 = JSON.parse(await a.ev("JSON.stringify({ name: window.__dlName, count: window.__dlCount, type: window.__blob ? window.__blob.type : '', size: window.__blob ? window.__blob.size : 0, toast: document.getElementById('toastContainer').textContent, notesShown: document.getElementById('notes').style.display !== 'none' && document.getElementById('notes').getClientRects().length > 0, memorizeShown: document.getElementById('memorize').style.display !== 'none' })"));
  const txt1 = await a.ev("window.__blob ? window.__blob.text() : ''");
  const bom1 = await a.ev("window.__blob ? window.__blob.arrayBuffer().then(function(buf){ var b = new Uint8Array(buf); return b[0] + ',' + b[1] + ',' + b[2]; }) : ''");
  const wantDate = await a.ev("(function(){ var d = new Date(); function p(n){ return n < 10 ? '0' + n : '' + n; } return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()); })()");
  a.check('点「导出 TXT」下载一个文件，文件名为 CET6_单词笔记_YYYYMMDD.txt，只点一次链接，留在笔记页', c1.count === 1 && c1.name === 'CET6_单词笔记_' + wantDate + '.txt' && c1.size > 0 && c1.type.indexOf('text/plain') === 0 && c1.notesShown && !c1.memorizeShown, JSON.stringify(c1));
  a.check('文件内容为三条笔记按单词字母序拼成「单词：笔记」一行一条，带 UTF-8 BOM 与 CRLF 结尾', txt1 === want3 && bom1 === '239,187,191' && c1.toast.indexOf('已导出 3 条笔记') >= 0, JSON.stringify(txt1) + ' bom=' + bom1 + ' head=' + head3 + ' toast=' + c1.toast);
  await a.shot('notes-export-txt-done', false);

  // 3. 多行笔记压成一行、只有空白的笔记不导出
  await a.ev("wordNotes.abnormal = '  第一行\\n第二行  '; wordNotes.frost = '   '; saveWordNotes(); renderNotesList(); window.__dlCount = 0; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesExportTxtBtn').click(); true");
  await a.sleep(300);
  const txt2 = await a.ev("window.__blob ? window.__blob.text() : ''");
  const want2 = 'abnormal：第一行 第二行\r\nabundant：大量（自编笔记）\r\ngaze：凝视（自编笔记）\r\n';
  const c2 = JSON.parse(await a.ev("JSON.stringify({ count: window.__dlCount, toast: document.getElementById('toastContainer').textContent })"));
  a.check('多行笔记压成一行、只有空白的笔记不进入文件，条数仍为 3', txt2 === want2 && txt2.indexOf('frost') === -1 && c2.count === 1 && c2.toast.indexOf('已导出 3 条笔记') >= 0, JSON.stringify(txt2) + ' ' + JSON.stringify(c2));

  // 4. 搜索筛选后只导出当前列表里可见的笔记
  await a.ev("document.getElementById('notesSearch').value = 'abundant'; renderNotesList(); window.__dlCount = 0; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesExportTxtBtn').click(); true");
  await a.sleep(300);
  const txt3 = await a.ev("window.__blob ? window.__blob.text() : ''");
  const c3 = JSON.parse(await a.ev("JSON.stringify({ count: window.__dlCount, toast: document.getElementById('toastContainer').textContent, shownN: document.querySelectorAll('#notesList .notes-item').length })"));
  a.check('有搜索词时只导出当前列表里匹配的那条笔记，提示条数跟着变', txt3 === 'abundant：大量（自编笔记）\r\n' && c3.count === 1 && c3.toast.indexOf('已导出 1 条笔记') >= 0 && c3.shownN === 1, JSON.stringify(txt3) + ' ' + JSON.stringify(c3));

  // 5. 搜索无结果时点「导出 TXT」不下载也不提示
  await a.ev("document.getElementById('notesSearch').value = 'zzzzzzzz'; renderNotesList(); window.__dlCount = 0; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesExportTxtBtn').click(); true");
  await a.sleep(250);
  const c4 = JSON.parse(await a.ev("JSON.stringify({ count: window.__dlCount, toast: document.getElementById('toastContainer').textContent })"));
  a.check('搜索没有匹配的笔记时点「导出 TXT」不下载也不提示', c4.count === 0 && c4.toast === '', JSON.stringify(c4));

  // 6. 清空搜索并改笔记后重绘，再导出拿到新文本；直接调用无笔记时返回 false
  await a.ev("document.getElementById('notesSearch').value = ''; wordNotes.abundant = '大量存在；富于'; saveWordNotes(); renderNotesList(); window.__dlCount = 0; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesExportTxtBtn').click(); true");
  await a.sleep(300);
  const txt5 = await a.ev("window.__blob ? window.__blob.text() : ''");
  const want5 = 'abnormal：第一行 第二行\r\nabundant：大量存在；富于\r\ngaze：凝视（自编笔记）\r\n';
  const c5 = JSON.parse(await a.ev("JSON.stringify({ count: window.__dlCount, toast: document.getElementById('toastContainer').textContent })"));
  a.check('改笔记并重绘后再点「导出 TXT」得到新文本', txt5 === want5 && c5.count === 1 && c5.toast.indexOf('已导出 3 条笔记') >= 0, JSON.stringify(txt5) + ' ' + JSON.stringify(c5));

  // 7. 原有按钮与功能不变：复制全部仍写剪贴板，导出笔记仍导出 JSON
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function(t) { window.__copied = t; return Promise.resolve(); } }, configurable: true, writable: true }); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesCopyAllBtn').click(); true");
  await a.sleep(250);
  const c6 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent, rows: Array.prototype.map.call(document.querySelectorAll('#notesList .notes-item'), function(x){ return x.querySelectorAll('.notes-copy-btn').length; }).join(',') })"));
  a.check('原有「复制全部」按钮仍按「单词：笔记」一行一条复制到剪贴板，提示已复制 3 条笔记', c6.copied === 'abnormal：第一行 第二行\nabundant：大量存在；富于\ngaze：凝视（自编笔记）' && c6.toast.indexOf('已复制 3 条笔记') >= 0 && c6.rows.split(',').length >= 3 && c6.rows.split(',').every(function(x){ return x === '1'; }), JSON.stringify(c6));

  await a.ev("window.__dlCount = 0; document.getElementById('toastContainer').textContent = ''; notesBackupExport(); true");
  await a.sleep(250);
  const c7 = JSON.parse(await a.ev("JSON.stringify({ count: window.__dlCount, name: window.__dlName, toast: document.getElementById('toastContainer').textContent, exportBtn: document.getElementById('notesExportBtn').textContent, importBtn: document.getElementById('notesImportBtn').textContent, cardBtn: document.getElementById('notesCardBtn').textContent, copyAllBtn: document.getElementById('notesCopyAllBtn').textContent, txtBtn: document.getElementById('notesExportTxtBtn').textContent })"));
  a.check('原有导出笔记、导入备份、笔记卡片、复制全部按钮文字与功能不变', c7.count === 1 && /^CET6_单词笔记_\d{8}\.json$/.test(c7.name) && c7.toast.indexOf('已导出 3 条笔记') >= 0 && c7.exportBtn === '导出笔记' && c7.importBtn === '导入备份' && c7.cardBtn === '笔记卡片' && c7.copyAllBtn === '复制全部' && c7.txtBtn === '导出 TXT', JSON.stringify(c7));

  // 8. 无笔记时直接调用返回 false
  const emptyRet = await a.ev("(function(){ wordNotes = {}; saveWordNotes(); renderNotesList(); var r = notesExportTxt(); return r; })()");
  a.check('没有笔记时直接调用 notesExportTxt() 返回 false', emptyRet === false, String(emptyRet));

  // 还原数据与桩
  await a.ev("(function(){ if (window.__origCreate) URL.createObjectURL = window.__origCreate; if (window.__origAnchorClick) HTMLAnchorElement.prototype.click = window.__origAnchorClick; var b = window.__notesBackupAll; if (b === null) localStorage.removeItem('cet6_notes'); else localStorage.setItem('cet6_notes', b); if (typeof loadWordNotes === 'function') loadWordNotes(); document.getElementById('notesSearch').value = ''; if (typeof renderNotesList === 'function') renderNotesList(); return true; })()");
};