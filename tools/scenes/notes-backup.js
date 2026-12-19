// 单词笔记导出 / 导入：笔记页导出 JSON 备份，导入时合并（同词保留本机笔记），不含翻译服务密钥。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/notes-backup.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('单词笔记备份模块已加载', await a.ev("typeof notesBackupExport === 'function' && typeof notesBackupParse === 'function' && typeof notesBackupImportText === 'function' && typeof notesBackupPick === 'function'"));

  await a.ev("localStorage.setItem('cet6_ai_settings', JSON.stringify({ apiKey: 'sk-canary-notes-123', model: 'm' })); wordNotes = {}; saveWordNotes(); switchTab('notes'); true");
  await a.sleep(250);
  a.check('笔记页顶部出现「导出笔记」「导入备份」按钮', await a.ev("(function(){ var e = document.getElementById('notesExportBtn'), i = document.getElementById('notesImportBtn'); return !!e && !!i && e.textContent === '导出笔记' && i.textContent === '导入备份' && e.getClientRects().length > 0 && i.getClientRects().length > 0; })()"));

  await a.ev("(function(){ window.__blob = null; window.__dlName = ''; window.__dlCount = 0; var orig = URL.createObjectURL; URL.createObjectURL = function(b){ window.__blob = b; return orig.call(URL, b); }; if (window.__origAnchorClick === undefined) window.__origAnchorClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ window.__dlName = this.download; window.__dlCount++; }; window.__restoreClick = function(){ HTMLAnchorElement.prototype.click = window.__origAnchorClick; }; return true; })()");

  await a.click('#notesExportBtn');
  await a.sleep(200);
  const empty = await a.ev("JSON.stringify({ dl: window.__dlCount, toast: document.getElementById('toastContainer').textContent })");
  a.check('没有笔记时只提示不下载', empty.indexOf('"dl":0') !== -1 && empty.indexOf('还没有单词笔记可导出') !== -1, empty);

  // 两条自编笔记
  await a.ev("wordNotes = { abnormal: '反常识的；异常的（自编笔记）', abundant: '大量（自编笔记）' }; saveWordNotes(); renderNotesList(); true");
  await a.sleep(150);
  await a.click('#notesExportBtn');
  await a.sleep(250);
  const name1 = await a.ev("window.__dlName || ''");
  const txt1 = await a.ev("window.__blob ? window.__blob.text() : ''");
  let p1 = null;
  try { p1 = JSON.parse(txt1); } catch (e) {}
  a.check('导出文件名带日期，只下载一次', /^CET6_单词笔记_\d{8}\.json$/.test(name1) && (await a.ev("window.__dlCount")) === 1, name1);
  a.check('导出 JSON 结构含 app / type / version / exportedAt / count / notes', !!p1 && p1.app === 'cet6-vocabulary' && p1.type === 'word-notes' && p1.version === 1 && p1.count === 2 && typeof p1.exportedAt === 'string' && p1.notes && p1.notes.abnormal === '反常识的；异常的（自编笔记）' && p1.notes.abundant === '大量（自编笔记）', txt1.slice(0, 200));
  a.check('导出内容不含翻译服务密钥，提示已导出 2 条', txt1.indexOf('sk-canary-notes-123') === -1 && txt1.indexOf('apiKey') === -1 && (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('已导出 2 条笔记') !== -1);

  const bad = JSON.parse(await a.ev("JSON.stringify(notesBackupParse('not json'))"));
  a.check('解析非 JSON 文本会报错', bad.ok === false && bad.error === '文件不是有效的 JSON', JSON.stringify(bad));
  const noNotes = JSON.parse(await a.ev("JSON.stringify(notesBackupParse(JSON.stringify({ foo: 1, bar: 2 })))"));
  a.check('解析没有可用笔记的 JSON 会报错', noNotes.ok === false && noNotes.error === '文件里没有可用的笔记', JSON.stringify(noNotes));
  const arr = JSON.parse(await a.ev("JSON.stringify(notesBackupParse(JSON.stringify([{ word: 'aboard', note: ' 在船上 ' }, { word: '', note: 'x' }, { word: '<bad>', note: 'x' }, { word: 'ok', note: '' }])))"));
  a.check('支持数组格式并跳过无效词条', arr.ok === true && arr.count === 1 && arr.skipped === 3 && arr.notes.aboard === '在船上', JSON.stringify(arr));

  // 合并导入：同词保留本机，不同词新增
  const r1 = JSON.parse(await a.ev("JSON.stringify(notesBackupImportText(JSON.stringify({ app: 'cet6-vocabulary', type: 'word-notes', version: 1, notes: { abnormal: '旧笔记', aboard: '在船上', gaze: '凝视' } })))"));
  const after1 = await a.ev("JSON.stringify({ notes: wordNotes, stored: JSON.parse(localStorage.getItem('cet6_notes') || '{}'), count: document.getElementById('notesCount').textContent, items: document.querySelectorAll('#notesList > div').length, toast: document.getElementById('toastContainer').textContent })");
  const s1 = JSON.parse(after1);
  a.check('导入合并只新增，同词保留本机笔记', r1.added === 2 && r1.kept === 1 && s1.notes.abnormal === '反常识的；异常的（自编笔记）' && s1.notes.aboard === '在船上' && s1.notes.gaze === '凝视' && s1.notes.abundant === '大量（自编笔记）', JSON.stringify(r1));
  a.check('合并结果写入本机存储，笔记列表刷新为 4 条', s1.stored.gaze === '凝视' && s1.count === '4 条笔记' && s1.items === 4 && s1.toast.indexOf('已导入 2 条笔记') !== -1 && s1.toast.indexOf('保留本机 1 条') !== -1, after1);
  await a.shot('notes-backup-list', false);

  const r2 = JSON.parse(await a.ev("JSON.stringify(notesBackupImportText(JSON.stringify({ notes: { abnormal: 'x', aboard: 'y' } })))"));
  a.check('全部同词已存在时不改动，只提示', r2.added === 0 && r2.kept === 2 && (await a.ev("Object.keys(wordNotes).length")) === 4 && (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('没有可导入的新笔记') !== -1, JSON.stringify(r2));

  const r3 = JSON.parse(await a.ev("JSON.stringify(notesBackupImportText('{bad'))"));
  a.check('导入无效文本报错且不改动现有笔记', r3.added === 0 && !!r3.error && (await a.ev("Object.keys(wordNotes).length")) === 4 && (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('导入失败') !== -1, JSON.stringify(r3));

  // 用真实 File + input change 走一遍导入
  await a.ev("(function(){ var input = document.getElementById('notesBackupInput'); var file = new File([JSON.stringify({ app: 'cet6-vocabulary', type: 'word-notes', version: 1, notes: { frost: '霜' } })], 'notes.json', { type: 'application/json' }); var dt = new DataTransfer(); dt.items.add(file); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); return true; })()");
  await a.sleep(400);
  const after3 = await a.ev("JSON.stringify({ has: wordNotes.frost === '霜', count: document.getElementById('notesCount').textContent, items: document.querySelectorAll('#notesList > div').length })");
  a.check('通过文件选择导入 JSON：新增一条并刷新列表', after3.indexOf('"has":true') !== -1 && after3.indexOf('5 条笔记') !== -1 && after3.indexOf('"items":5') !== -1, after3);

  await a.ev("if (window.__restoreClick) window.__restoreClick(); true");
};