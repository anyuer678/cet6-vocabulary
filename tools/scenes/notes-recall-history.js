// 笔记页随机回顾记录：记下最近随机回顾过的词，「回顾记录」按钮展开面板、点词看详情、可清空。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/notes-recall-history.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('随机回顾记录模块已加载', await a.ev("typeof notesRecallHistoryToggle === 'function' && typeof notesRecallHistoryAdd === 'function' && typeof notesRecallHistoryGet === 'function' && typeof notesRecallHistoryClear === 'function' && typeof NOTES_RECALL_HISTORY_KEY === 'string' && NOTES_RECALL_HISTORY_KEY === 'cet6_notes_recall' && NOTES_RECALL_HISTORY_MAX === 20"));

  await a.ev("window.__nrhNotes = localStorage.getItem('cet6_notes'); window.__nrhHist = localStorage.getItem('cet6_notes_recall'); localStorage.removeItem('cet6_notes_recall'); localStorage.removeItem('cet6_notes'); if (typeof loadWordNotes === 'function') loadWordNotes(); wordNotes = {}; saveWordNotes(); switchTab('notes'); true");
  await a.sleep(300);

  const bar = await a.ev("(function(){ var b = document.getElementById('notesRecallHistoryBtn'); var row = b ? b.parentNode : null; var ids = row ? Array.prototype.map.call(row.querySelectorAll('button'), function(x){ return x.id; }) : []; var prev = b ? b.previousElementSibling : null; var box = document.getElementById('notesRecallHistory'); return JSON.stringify({ exists: !!b, tag: b ? b.tagName + ':' + b.type : '', text: b ? b.textContent : '', inRow: !!(row && row.contains(document.getElementById('notesExportBtn'))), prevId: prev ? prev.id : '', ids: ids, shown: !!(b && b.getClientRects().length > 0), box: !!box, boxHidden: !!(box && getComputedStyle(box).display === 'none') }); })()");
  const b0 = JSON.parse(bar);
  a.check('顶部按钮行在「随机回顾」后多出「回顾记录」按钮，七个按钮顺序不变，记录面板默认收起', b0.exists && b0.tag === 'BUTTON:button' && b0.text === '回顾记录' && b0.inRow && b0.prevId === 'notesRecallBtn' && b0.ids.join(',') === 'notesExportBtn,notesImportBtn,notesCardBtn,notesCopyAllBtn,notesExportTxtBtn,notesRecallBtn,notesRecallHistoryBtn' && b0.shown && b0.box && b0.boxHidden, bar);

  // 1. 没有记录时点「回顾记录」只提示，不展开面板
  await a.ev("document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallHistoryBtn').click(); true");
  await a.sleep(200);
  const e0 = JSON.parse(await a.ev("JSON.stringify({ vis: notesRecallHistoryVisible(), toast: document.getElementById('toastContainer').textContent, boxShown: getComputedStyle(document.getElementById('notesRecallHistory')).display !== 'none' })"));
  a.check('没有回顾记录时点「回顾记录」不展开面板，只提示「还没有回顾记录」', e0.vis === false && e0.boxShown === false && e0.toast.indexOf('还没有回顾记录') >= 0, JSON.stringify(e0));

  // 2. 随机回顾三次：抽到的词按最新在前记入本机存储，自动去重
  await a.ev("window._nrhOrigRandom = Math.random; wordNotes = { abrupt: '突然的（自编笔记）', abnormal: '反常的（自编笔记）', abundant: '大量（自编笔记）' }; saveWordNotes(); renderNotesList(); notesRecallLast = ''; Math.random = function(){ return 0; }; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(250);
  const r1 = JSON.parse(await a.ev("JSON.stringify({ store: localStorage.getItem('cet6_notes_recall'), list: notesRecallHistoryGet(), wd: document.getElementById('wdWord').textContent, toast: document.getElementById('toastContainer').textContent })"));
  a.check('点一次「随机回顾」抽到 abnormal，记录写入本机存储，弹窗照常打开', r1.wd === 'abnormal' && r1.toast.indexOf('随机回顾 abnormal') >= 0 && r1.store === '["abnormal"]' && r1.list.join(',') === 'abnormal', JSON.stringify(r1));

  await a.ev("closeWordDetail(); Math.random = function(){ return 0; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(200);
  await a.ev("closeWordDetail(); Math.random = function(){ return 0.999999; }; document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallBtn').click(); true");
  await a.sleep(250);
  const r2 = JSON.parse(await a.ev("JSON.stringify({ store: localStorage.getItem('cet6_notes_recall'), list: notesRecallHistoryGet(), wd: document.getElementById('wdWord').textContent })"));
  a.check('再随机回顾两次（abrupt、abundant），记录最新在前排列为 abundant,abrupt,abnormal', r2.wd === 'abundant' && r2.list.join(',') === 'abundant,abrupt,abnormal' && r2.store === '["abundant","abrupt","abnormal"]', JSON.stringify(r2));

  // 3. 展开面板：标题条数正确、三个词按顺序排、面板在按钮行下方、截图
  await a.ev("closeWordDetail(); document.getElementById('notesRecallHistoryBtn').click(); true");
  await a.sleep(250);
  const p1 = JSON.parse(await a.ev("(function(){ var box = document.getElementById('notesRecallHistory'); var chips = Array.prototype.map.call(box.querySelectorAll('.notes-recall-history-word'), function(x){ return x.textContent; }); var row = document.getElementById('notesRecallBtn').parentNode; return JSON.stringify({ vis: notesRecallHistoryVisible(), title: box.querySelector('.notes-recall-history-title') ? box.querySelector('.notes-recall-history-title').textContent : '', chips: chips.join(','), afterRow: !!(row.nextElementSibling === box), clearBtn: box.querySelector('.notes-recall-history-clear') ? box.querySelector('.notes-recall-history-clear').textContent : '' }); })()"));
  a.check('点「回顾记录」展开面板：标题「最近回顾 3 个词」，三个词按最新在前排成标签，位于按钮行正下方，带「清空记录」', p1.vis && p1.title === '最近回顾 3 个词' && p1.chips === 'abundant,abrupt,abnormal' && p1.afterRow && p1.clearBtn === '清空记录', JSON.stringify(p1));
  await a.shot('notes-recall-history-open', false);

  // 4. 点面板里的词打开单词详情弹窗，面板保持展开
  await a.click('.notes-recall-history-word[data-word="abnormal"]');
  await a.sleep(250);
  const p2 = JSON.parse(await a.ev("JSON.stringify({ popup: getComputedStyle(document.getElementById('wordDetailPopup')).display !== 'none', wd: document.getElementById('wdWord').textContent, toast: document.getElementById('toastContainer').textContent, vis: notesRecallHistoryVisible() })"));
  a.check('点面板里的 abnormal 标签打开单词详情弹窗并提示「回顾 abnormal」，面板保持展开', p2.popup && p2.wd === 'abnormal' && p2.toast.indexOf('回顾 abnormal') >= 0 && p2.vis, JSON.stringify(p2));
  await a.ev("closeWordDetail(); true");

  // 5. 重复记同一个词只保留最近的一条并提到最前
  const d1 = JSON.parse(await a.ev("(function(){ notesRecallHistoryAdd('abrupt'); notesRecallHistoryAdd('abnormal'); return JSON.stringify({ list: notesRecallHistoryGet(), store: localStorage.getItem('cet6_notes_recall'), chips: Array.prototype.map.call(document.querySelectorAll('#notesRecallHistory .notes-recall-history-word'), function(x){ return x.textContent; }).join(',') }); })()"));
  a.check('重复回顾同一个词不产生重复条数，只是提到最前；面板展开时同步刷新', d1.list.join(',') === 'abnormal,abrupt,abundant' && d1.store === '["abnormal","abrupt","abundant"]' && d1.chips === 'abnormal,abrupt,abundant', JSON.stringify(d1));

  // 6. 最多保留 20 条，超出后丢掉最旧的
  const m1 = JSON.parse(await a.ev("(function(){ var i; for (i = 1; i <= 25; i++) notesRecallHistoryAdd('histword' + i); var list = notesRecallHistoryGet(); return JSON.stringify({ len: list.length, first: list[0], last: list[list.length - 1], hasOld: list.indexOf('histword5') >= 0, hasNew: list.indexOf('histword25') >= 0, storeLen: JSON.parse(localStorage.getItem('cet6_notes_recall')).length }); })()"));
  a.check('记录最多保留 20 条，最新的排最前，最旧的被挤掉', m1.len === 20 && m1.storeLen === 20 && m1.first === 'histword25' && m1.last === 'histword6' && !m1.hasOld && m1.hasNew, JSON.stringify(m1));

  // 7. 点「清空记录」清掉本机记录、面板收起并提示
  await a.ev("document.getElementById('toastContainer').textContent = ''; true");
  await a.click('.notes-recall-history-clear');
  await a.sleep(200);
  const c1 = JSON.parse(await a.ev("JSON.stringify({ store: localStorage.getItem('cet6_notes_recall'), list: notesRecallHistoryGet(), vis: notesRecallHistoryVisible(), toast: document.getElementById('toastContainer').textContent })"));
  a.check('点「清空记录」后本机记录删除、面板收起，提示「已清空回顾记录」', c1.store === null && c1.list.length === 0 && !c1.vis && c1.toast.indexOf('已清空回顾记录') >= 0, JSON.stringify(c1));

  // 8. 再记两条后展开、再点按钮收起，记录不丢
  await a.ev("notesRecallHistoryAdd('gaze'); notesRecallHistoryAdd('abrupt'); document.getElementById('toastContainer').textContent = ''; document.getElementById('notesRecallHistoryBtn').click(); true");
  await a.sleep(200);
  const t1 = JSON.parse(await a.ev("JSON.stringify({ vis: notesRecallHistoryVisible(), chips: Array.prototype.map.call(document.querySelectorAll('#notesRecallHistory .notes-recall-history-word'), function(x){ return x.textContent; }).join(',') })"));
  await a.ev("document.getElementById('notesRecallHistoryBtn').click(); true");
  await a.sleep(150);
  const t2 = JSON.parse(await a.ev("JSON.stringify({ vis: notesRecallHistoryVisible(), list: notesRecallHistoryGet().join(',') })"));
  a.check('面板展开后再点「回顾记录」收起，记录保留', t1.vis && t1.chips === 'abrupt,gaze' && !t2.vis && t2.list === 'abrupt,gaze', JSON.stringify(t1) + ' ' + JSON.stringify(t2));

  // 9. 原有按钮与随机回顾仍正常
  const c8 = await a.ev("(function(){ var ids = ['notesExportBtn','notesImportBtn','notesCardBtn','notesCopyAllBtn','notesExportTxtBtn','notesRecallBtn','notesRecallHistoryBtn']; var texts = ids.map(function(id){ return document.getElementById(id).textContent; }).join(','); return texts + '|' + (typeof notesRecallRandom === 'function') + '|' + (typeof notesExportTxt === 'function') + '|' + (typeof notesCopyAll === 'function'); })()");
  a.check('原有导出笔记、导入备份、笔记卡片、复制全部、导出 TXT、随机回顾按钮文字与函数都在，新增「回顾记录」', c8 === '导出笔记,导入备份,笔记卡片,复制全部,导出 TXT,随机回顾,回顾记录|true|true|true', c8);

  // 还原数据与桩
  await a.ev("(function(){ if (window._nrhOrigRandom) { Math.random = window._nrhOrigRandom; delete window._nrhOrigRandom; } if (typeof closeWordDetail === 'function') closeWordDetail(); var b = window.__nrhNotes; if (b === null) localStorage.removeItem('cet6_notes'); else localStorage.setItem('cet6_notes', b); if (window.__nrhHist === null) localStorage.removeItem('cet6_notes_recall'); else localStorage.setItem('cet6_notes_recall', window.__nrhHist); if (typeof loadWordNotes === 'function') loadWordNotes(); document.getElementById('notesRecallHistory').style.display = 'none'; document.getElementById('notesSearch').value = ''; if (typeof renderNotesList === 'function') renderNotesList(); return true; })()");
};