// 单词详情弹窗快捷写笔记：弹窗里新增「我的笔记」一栏，可直接写、改、清空当前词笔记，并同步笔记页。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/wd-note.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ n: localStorage.getItem('cet6_notes'), d: localStorage.getItem('cet6_data') })");

  const state = "JSON.stringify({ block: !!document.getElementById('wdNoteBlock'), title: document.getElementById('wdNoteBlock') ? document.getElementById('wdNoteBlock').querySelector('.wd-note-title').textContent : '', view: document.getElementById('wdNoteText') ? document.getElementById('wdNoteText').textContent : '', emptyCls: document.getElementById('wdNoteText') ? document.getElementById('wdNoteText').classList.contains('wd-note-empty') : null, input: document.getElementById('wdNoteInput') ? document.getElementById('wdNoteInput').value : '', btn: document.getElementById('wdNoteSaveBtn') ? document.getElementById('wdNoteSaveBtn').textContent : '', btnType: document.getElementById('wdNoteSaveBtn') ? document.getElementById('wdNoteSaveBtn').tagName + ':' + document.getElementById('wdNoteSaveBtn').type : '', popup: document.getElementById('wordDetailPopup').style.display, word: document.getElementById('wdWord').textContent, toast: document.getElementById('toastContainer').textContent, stored: localStorage.getItem('cet6_notes'), notesCount: document.getElementById('notesCount') ? document.getElementById('notesCount').textContent : '', notesList: document.getElementById('notesList') ? document.getElementById('notesList').textContent : '' })";

  // 1. 弹窗结构：我的笔记一栏注入在词族之后、按钮行之前
  const s0 = JSON.parse(await a.ev(state));
  const pos = JSON.parse(await a.ev("(function(){ var b = document.getElementById('wdNoteBlock'), f = document.getElementById('wdFamily'), box = b ? b.parentNode : null; var row = box ? box.querySelector('.flex.gap-2') : null; return JSON.stringify({ inBox: !!(box && box.classList.contains('word-detail-box')), afterFam: !!(b && f && b.previousElementSibling === f), beforeBtns: !!(b && row && b.nextElementSibling === row), rowBtns: row ? row.children.length : 0, fav: !!document.getElementById('wdFavBtn'), copy: !!document.getElementById('wdCopyBtn'), speakBtn: !!document.getElementById('wdExampleSpeakBtn') }); })()"));
  a.check('弹窗里注入「我的笔记」一栏：标题、展示区、输入框、保存按钮齐全，位于词族之后按钮行之前', s0.block && s0.title === '我的笔记' && s0.btn === '保存笔记' && s0.btnType === 'BUTTON:button' && pos.inBox && pos.afterFam && pos.beforeBtns && (s0.popup === 'none' || s0.popup === '') && s0.word === '', JSON.stringify(s0) + ' ' + JSON.stringify(pos));

  // 2. 打开没有笔记的词：显示空提示，输入框为空，原有按钮仍在
  await a.ev("localStorage.removeItem('cet6_notes'); if (typeof loadWordNotes === 'function') loadWordNotes(); closeWordDetail(); showWordDetail('abnormal'); true");
  await a.sleep(200);
  const s1 = JSON.parse(await a.ev(state));
  a.check('打开没有笔记的词：显示「还没有笔记」空提示，输入框为空，原有按钮不受影响', s1.popup === 'block' && s1.word === 'abnormal' && s1.view === '还没有笔记' && s1.emptyCls === true && s1.input === '' && pos.rowBtns === 5 && pos.fav && pos.copy, JSON.stringify(s1));

  // 3. 写笔记保存：写入 cet6_notes、展示区刷新、提示已保存、弹窗不关
  await a.ev("document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteInput').value = '  abnormal 来自 ab- + normal，反常态  '; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(150);
  const s2 = JSON.parse(await a.ev(state));
  const stored2 = JSON.parse(s2.stored || '{}');
  a.check('输入笔记点保存：去掉首尾空白写入 cet6_notes，展示区显示笔记并去掉空提示，提示已保存，弹窗保持打开', stored2.abnormal === 'abnormal 来自 ab- + normal，反常态' && s2.view === stored2.abnormal && s2.emptyCls === false && s2.input === stored2.abnormal && s2.toast.indexOf('已保存') >= 0 && s2.popup === 'block', JSON.stringify(s2));

  // 4. 笔记页同步：条数与列表出现该词和笔记
  const notesSync = JSON.parse(await a.ev("JSON.stringify({ count: document.getElementById('notesCount').textContent, hasWord: document.getElementById('notesList').textContent.indexOf('abnormal') >= 0, hasNote: document.getElementById('notesList').textContent.indexOf('反常态') >= 0, items: document.getElementById('notesList').querySelectorAll('.notes-item').length })"));
  a.check('保存后笔记页列表同步：条数 1 条，列表里出现 abnormal 与刚写的笔记', notesSync.count === '1 条笔记' && notesSync.hasWord && notesSync.hasNote && notesSync.items === 1, JSON.stringify(notesSync));
  await a.shot('wd-note-saved', false);

  // 5. 改笔记：重新打开词预填已有笔记，改成多行文本保存
  await a.ev("closeWordDetail(); showWordDetail('abound'); showWordDetail('abnormal'); true");
  await a.sleep(150);
  const s3 = JSON.parse(await a.ev(state));
  await a.ev("document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteInput').value = '第一行\\n第二行'; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(150);
  const s4 = JSON.parse(await a.ev(state));
  const stored4 = JSON.parse(s4.stored || '{}');
  a.check('重新打开有笔记的词会预填笔记，修改成多行保存后覆盖原笔记并同步列表', s3.view === stored2.abnormal && s3.input === stored2.abnormal && s3.emptyCls === false && stored4.abnormal === '第一行\n第二行' && s4.view === '第一行\n第二行' && s4.toast.indexOf('已保存') >= 0 && s4.notesList.indexOf('第一行') >= 0, JSON.stringify({ s3: s3.view, s4: s4.view, stored: stored4 }));

  // 6. 不同词各自独立：abound 没有笔记，不显示 abnormal 的笔记
  await a.ev("showWordDetail('abound'); true");
  await a.sleep(150);
  const s5 = JSON.parse(await a.ev(state));
  a.check('切到别的词：显示该词自己的笔记状态（abound 仍为无笔记），不串 abnormal 的笔记', s5.word === 'abound' && s5.view === '还没有笔记' && s5.input === '' && s5.emptyCls === true, JSON.stringify(s5));

  // 7. 留空保存视为删除：abnormal 笔记被删，提示已删除，笔记页恢复暂无笔记
  await a.ev("showWordDetail('abnormal'); true");
  await a.sleep(120);
  await a.ev("document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteInput').value = '   '; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(150);
  const s6 = JSON.parse(await a.ev(state));
  const stored6 = JSON.parse(s6.stored || '{}');
  a.check('留空保存视为删除该词笔记：cet6_notes 里去掉 abnormal，展示区回空提示，提示已删除，笔记页恢复暂无笔记', !stored6.abnormal && s6.view === '还没有笔记' && s6.emptyCls === true && s6.input === '' && s6.toast.indexOf('已删除') >= 0 && s6.notesCount === '0 条笔记' && s6.notesList.indexOf('暂无笔记') >= 0 && s6.popup === 'block', JSON.stringify(s6));

  // 8. 本来就没有笔记时留空保存：不改存储、给出提示、不抛错
  const rawBefore = await a.ev("localStorage.getItem('cet6_notes')");
  await a.ev("document.getElementById('toastContainer').textContent = ''; document.getElementById('wdNoteInput').value = ''; document.getElementById('wdNoteSaveBtn').click(); true");
  await a.sleep(120);
  const s7 = JSON.parse(await a.ev(state));
  const rawAfter = await a.ev("localStorage.getItem('cet6_notes')");
  a.check('本来没有笔记时留空保存：给出提示、不改存储、不抛错', s7.toast.length > 0 && s7.view === '还没有笔记' && rawBefore === rawAfter && s7.popup === 'block', JSON.stringify(s7));

  // 9. 弹窗关闭后再调用保存不抛错也不写存储
  await a.ev("closeWordDetail(); document.getElementById('wdNoteInput').value = '不该被保存'; var __r = wdNoteSave(); window.__closedSave = (typeof __r === 'undefined') ? 'undef' : 'x'; true");
  await a.sleep(100);
  const closed = JSON.parse(await a.ev("JSON.stringify({ err: window.__closedSave, stored: localStorage.getItem('cet6_notes'), popup: document.getElementById('wordDetailPopup').style.display })"));
  a.check('弹窗关闭后调用保存不抛错、不写存储', closed.popup === 'none' && closed.err === 'undef' && !JSON.parse(closed.stored || '{}').abnormal, JSON.stringify(closed));

  // 10. 点输入框与保存按钮不会关闭弹窗
  await a.ev("showWordDetail('abrupt'); true");
  await a.sleep(120);
  await a.ev("document.getElementById('wdNoteInput').focus(); true");
  await a.sleep(80);
  const s8 = JSON.parse(await a.ev(state));
  a.check('打开另一个词弹窗后点输入框，弹窗仍保持打开且输入框可用', s8.word === 'abrupt' && s8.popup === 'block' && !!s8.block && s8.view === '还没有笔记', JSON.stringify(s8));

  // 还原数据
  await a.ev("closeWordDetail(); true");
  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.n === null) localStorage.removeItem('cet6_notes'); else localStorage.setItem('cet6_notes', b.n); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (typeof loadWordNotes === 'function') loadWordNotes(); if (typeof renderNotesList === 'function') renderNotesList(); return true; })()");
};