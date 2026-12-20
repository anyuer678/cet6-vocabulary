// 笔记页随机抽词回顾：笔记页顶部「随机回顾」按钮，从当前列表（含搜索）里有笔记的词里随机挑一个打开单词详情弹窗。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/notes-recall.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('笔记页随机回顾模块已加载', await a.ev("typeof notesRecallRandom === 'function' && typeof notesRecallWords === 'function' && typeof notesRecallPick === 'function'"));

  await a.ev("window.__notesRecallAll = localStorage.getItem('cet6_notes'); localStorage.removeItem('cet6_notes'); if (typeof loadWordNotes === 'function') loadWordNotes(); wordNotes = {}; saveWordNotes(); switchTab('notes'); true");
  await a.sleep(300);

  const bar = await a.ev("(function(){ var b = document.getElementById('notesRecallBtn'); var row = b ? b.parentNode : null; var ids = row ? Array.prototype.map.call(row.querySelectorAll('button'), function(x){ return x.id; }) : []; var prev = b ? b.previousElementSibling : null; return JSON.stringify({ exists: !!b, tag: b ? b.tagName + ':' + b.type : '', text: b ? b.textContent : '', inRow: !!(row && row.contains(document.getElementById('notesExportBtn'))), prevId: prev ? prev.id : '', ids: ids, shown: !!(b && b.getClientRects().length > 0) }); })()");
  const b0 = JSON.parse(bar);
  a.check('顶部按钮行在「导出 TXT」后多出「随机回顾」按钮，原导出笔记、导入备份、笔记卡片、复制全部、导出 TXT 按钮仍在且顺序不变', b0.exists && b0.tag === 'BUTTON:button' && b0.text === '随机回顾' && b0.inRow && b0.prevId === 'notesExportTxtBtn' && b0.ids.join(',') === 'notesExportBtn,notesImportBtn,notesCardBtn,notesCopyAllBtn,notesExportTxtBtn,notesRecallBtn,notesRecallHistoryBtn' && b0.shown, bar);

  const state = "JSON.stringify({ popup: getComputedStyle(document.getElementById('wordDetailPopup')).display !== 'none', wd: document.getElementById('wdWord').textContent, toast: document.getElementById('toastContainer').textContent, notesShown: document.getElementById('notes').style.display !== 'none' && document.getElementById('notes').getClientRects().length > 0, memorizeShown: document.getElementById('memorize').style.display !== 'none', words: notesRecallWords().join(',') })";

  // 1. 一条笔记都没有时点「随机回顾」：不打开弹窗，只提示
  await a.ev("if (typeof closeWordDetail === 'function') closeWordDetail(); document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(250);
  const e0 = JSON.parse(await a.ev(state));
  a.check('一条笔记都没有时点「随机回顾」不打开弹窗，只提示当前列表里没有可回顾的笔记', !e0.popup && e0.toast.indexOf('当前列表里没有可回顾的笔记') >= 0 && e0.words === '', JSON.stringify(e0));

  // 2. 三条自编笔记：Math.random 固定 0 抽到字母序第一个词，弹窗显示该词，提示随机回顾该词
  await a.ev("window._notesRecallOrigRandom = Math.random; wordNotes = { abrupt: '突然的（自编笔记）', abnormal: '反常的（自编笔记）', abundant: '大量（自编笔记）' }; saveWordNotes(); renderNotesList(); notesRecallLast = ''; document.getElementById('toastContainer').textContent = ''; Math.random = function(){ return 0; }; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(300);
  const r1 = JSON.parse(await a.ev(state));
  a.check('点「随机回顾」打开单词详情弹窗，随机数为 0 时抽到第一个词 abnormal，提示「随机回顾 abnormal」，留在笔记页', r1.popup && r1.wd === 'abnormal' && r1.toast.indexOf('随机回顾 abnormal') >= 0 && r1.notesShown && !r1.memorizeShown && r1.words === 'abnormal,abrupt,abundant', JSON.stringify(r1));
  await a.shot('notes-recall-popup', false);

  // 3. 随机数接近 1 时抽到最后一个词
  await a.ev("closeWordDetail(); notesRecallLast = ''; Math.random = function(){ return 0.999999; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(200);
  const r2 = JSON.parse(await a.ev(state));
  a.check('随机数接近 1 时抽到当前列表最后一个词 abundant 并打开弹窗', r2.popup && r2.wd === 'abundant' && r2.toast.indexOf('随机回顾 abundant') >= 0, JSON.stringify(r2));

  // 4. 连续抽不立刻重复：上次是第一个，随机数仍为 0 就顺延到第二个
  await a.ev("closeWordDetail(); notesRecallLast = 'abnormal'; Math.random = function(){ return 0; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(200);
  const r3 = JSON.parse(await a.ev(state));
  a.check('上次抽到的词这次又被随机到时不重复，顺延到下一个词 abrupt', r3.popup && r3.wd === 'abrupt' && r3.toast.indexOf('随机回顾 abrupt') >= 0, JSON.stringify(r3));

  // 5. 搜索筛选后只从当前列表里有笔记的词里抽
  await a.ev("closeWordDetail(); document.getElementById('notesSearch').value = 'abundant'; renderNotesList(); notesRecallLast = ''; Math.random = function(){ return 0; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(250);
  const r4 = JSON.parse(await a.ev(state));
  a.check('搜索 abundant 后只从当前列表抽，抽到 abundant 并打开弹窗', r4.words === 'abundant' && r4.popup && r4.wd === 'abundant' && r4.toast.indexOf('随机回顾 abundant') >= 0, JSON.stringify(r4));

  // 6. 只有一条笔记时即使上次抽的是它也不再顺延（不会死循环或抽空）
  await a.ev("closeWordDetail(); notesRecallLast = 'abundant'; Math.random = function(){ return 0; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(200);
  const r5 = JSON.parse(await a.ev(state));
  a.check('列表只剩一条笔记时即使与上次相同也照常抽到它', r5.popup && r5.wd === 'abundant' && r5.toast.indexOf('随机回顾 abundant') >= 0, JSON.stringify(r5));

  // 7. 搜索无匹配时点击不打开弹窗只提示
  await a.ev("closeWordDetail(); document.getElementById('notesSearch').value = 'zzzzzzzz'; renderNotesList(); document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(250);
  const r6 = JSON.parse(await a.ev(state));
  a.check('搜索没有匹配的笔记时点「随机回顾」不打开弹窗，只提示', !r6.popup && r6.words === '' && r6.toast.indexOf('当前列表里没有可回顾的笔记') >= 0, JSON.stringify(r6));

  // 8. 只有空白的笔记不算有笔记，不参与抽取
  await a.ev("document.getElementById('notesSearch').value = 'frost'; wordNotes.frost = '   '; saveWordNotes(); renderNotesList(); document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(250);
  const r7 = JSON.parse(await a.ev(state));
  a.check('只有空白的笔记不参与抽取，点击不打开弹窗只提示', !r7.popup && r7.words === '' && r7.toast.indexOf('当前列表里没有可回顾的笔记') >= 0, JSON.stringify(r7));

  // 9. 直接调用返回抽到的词，无笔记返回 null
  const ret = await a.ev("(function(){ document.getElementById('notesSearch').value = ''; delete wordNotes.frost; saveWordNotes(); renderNotesList(); Math.random = function(){ return 0; }; notesRecallLast = ''; var w = notesRecallRandom(), none = null; var words = notesRecallWords(); wordNotes = {}; saveWordNotes(); renderNotesList(); none = notesRecallRandom(); if (typeof closeWordDetail === 'function') closeWordDetail(); return w + '|' + none + '|' + words.join(','); })()");
  a.check('直接调用 notesRecallRandom() 有笔记返回抽到的词、无笔记返回 null', ret === 'abnormal|null|abnormal,abrupt,abundant', ret);

  // 10. 原有按钮与功能不变
  const c8 = await a.ev("(function(){ wordNotes = { abrupt: '突然的（自编笔记）', abnormal: '反常的（自编笔记）', abundant: '大量（自编笔记）' }; saveWordNotes(); renderNotesList(); var ids = ['notesExportBtn','notesImportBtn','notesCardBtn','notesCopyAllBtn','notesExportTxtBtn','notesRecallBtn']; var texts = ids.map(function(id){ return document.getElementById(id).textContent; }).join(','); window.__notesRecallDl = 0; var orig = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ window.__notesRecallDl++; }; document.getElementById('notesExportTxtBtn').click(); HTMLAnchorElement.prototype.click = orig; return texts + '|' + window.__notesRecallDl; })()");
  a.check('原有导出笔记、导入备份、笔记卡片、复制全部、导出 TXT 按钮文字不变，导出 TXT 仍能下载', c8 === '导出笔记,导入备份,笔记卡片,复制全部,导出 TXT,随机回顾|1', c8);

  // 还原数据与桩
  await a.ev("(function(){ if (window._notesRecallOrigRandom) { Math.random = window._notesRecallOrigRandom; delete window._notesRecallOrigRandom; } if (typeof closeWordDetail === 'function') closeWordDetail(); notesRecallLast = ''; var b = window.__notesRecallAll; if (b === null) localStorage.removeItem('cet6_notes'); else localStorage.setItem('cet6_notes', b); if (typeof loadWordNotes === 'function') loadWordNotes(); document.getElementById('notesSearch').value = ''; if (typeof renderNotesList === 'function') renderNotesList(); return true; })()");
};