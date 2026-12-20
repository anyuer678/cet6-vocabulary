// 笔记页单条笔记复制：每条笔记标题行「朗读」旁有「复制」按钮，点一下把该词笔记复制到剪贴板，不跳背诵页。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/notes-copy.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('笔记页单条笔记复制模块已加载', await a.ev("typeof notesCopyItem === 'function' && typeof notesCopySync === 'function' && typeof notesCopyText === 'function' && typeof notesCopyEnsureOne === 'function'"));

  const backup = await a.ev("JSON.stringify({ n: localStorage.getItem('cet6_notes') })");
  await a.ev("localStorage.removeItem('cet6_notes'); if (typeof loadWordNotes === 'function') loadWordNotes(); true");
  await a.ev("wordNotes = { abnormal: '反常识的；异常的（自编笔记）', abundant: '大量（自编笔记）', gaze: 'look at the stars steadily' }; saveWordNotes(); switchTab('notes'); true");
  await a.sleep(300);

  const struct = "(function(){ var items = document.querySelectorAll('#notesList .notes-item'); var out = []; for (var i = 0; i < items.length; i++) { var it = items[i]; var meta = it.querySelector('.notes-item-meta'); var speak = it.querySelector('.notes-speak-btn'); var copy = it.querySelector('.notes-copy-btn'); out.push({ word: copy ? copy.getAttribute('data-word') : '', copyText: copy ? copy.textContent : '', copyType: copy ? copy.tagName + ':' + copy.type : '', inMeta: !!(copy && meta && copy.parentNode === meta), afterSpeak: !!(copy && speak && copy.previousElementSibling === speak), title: copy ? copy.title : '', speakText: speak ? speak.textContent : '' }); } return JSON.stringify({ n: items.length, speakN: document.querySelectorAll('#notesList .notes-speak-btn').length, items: out, notesShown: document.getElementById('notes').style.display !== 'none' && document.getElementById('notes').getClientRects().length > 0, memorizeShown: document.getElementById('memorize').style.display !== 'none' }); })()";

  // 1. 每条笔记标题行「朗读」旁出现「复制」按钮
  const s1 = JSON.parse(await a.ev(struct));
  a.check('三条笔记各有一个「复制」按钮，位于 .notes-item-meta 内、紧跟「朗读」，原「朗读」按钮仍为 3 个', s1.n === 3 && s1.speakN === 3 && s1.items.length === 3 && s1.items[0].word === 'abnormal' && s1.items[1].word === 'abundant' && s1.items[2].word === 'gaze' && s1.items[0].copyText === '复制' && s1.items[1].copyText === '复制' && s1.items[2].copyText === '复制' && s1.items[0].copyType === 'BUTTON:button' && s1.items[0].inMeta && s1.items[0].afterSpeak && s1.items[0].title === '复制笔记' && s1.items[0].speakText === '朗读' && s1.notesShown, JSON.stringify(s1));

  // 2. 点第一条「复制」：写入该词笔记并提示，不跳到背诵页
  const note1 = await a.ev("wordNotes.abnormal");
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function(t) { window.__copied = t; return Promise.resolve(); } }, configurable: true, writable: true }); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.querySelector('#notesList .notes-copy-btn').click(); true");
  await a.sleep(200);
  const c1 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent, notesShown: document.getElementById('notes').style.display !== 'none' && document.getElementById('notes').getClientRects().length > 0, memorizeShown: document.getElementById('memorize').style.display !== 'none', count: document.getElementById('notesCount').textContent })"));
  a.check('点「复制」把第一条笔记写入剪贴板并提示「已复制 abnormal 的笔记」，停留在笔记页不跳背诵页', c1.copied === note1 && c1.toast.indexOf('已复制 abnormal 的笔记') >= 0 && c1.notesShown && !c1.memorizeShown && c1.count === '3 条笔记', JSON.stringify(c1) + ' 期望 ' + note1);
  await a.shot('notes-copy-done', false);

  // 3. 多行笔记保留换行，只去掉首尾空白
  await a.ev("wordNotes.abnormal = '  第一行\\n第二行  '; saveWordNotes(); renderNotesList(); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.querySelector('#notesList .notes-copy-btn').click(); true");
  await a.sleep(200);
  const c2 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent, n: document.querySelectorAll('#notesList .notes-copy-btn').length })"));
  a.check('多行笔记原样复制并去掉首尾空白，重绘后每条仍只有一个「复制」按钮', c2.copied === '第一行\n第二行' && c2.toast.indexOf('已复制 abnormal 的笔记') >= 0 && c2.n === 3, JSON.stringify(c2));

  // 4. 剪贴板写入被拒时回退到临时文本框选中复制
  const want = '第一行\n第二行';
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function() { return Promise.reject(new Error('denied')); } }, configurable: true, writable: true }); window.__exe = { count: 0, cmd: '', text: '' }; document.execCommand = function(cmd) { window.__exe.count++; window.__exe.cmd = cmd; var tas = document.querySelectorAll('body > textarea'); for (var i = 0; i < tas.length; i++) { if (tas[i].value === '第一行\\n第二行') window.__exe.text = tas[i].value; } return true; }; document.getElementById('toastContainer').textContent = ''; document.querySelector('#notesList .notes-copy-btn').click(); true");
  await a.sleep(450);
  const c3 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent, notesShown: document.getElementById('notes').style.display !== 'none' && document.getElementById('notes').getClientRects().length > 0 })"));
  a.check('剪贴板写入被拒时回退 execCommand 复制同一段笔记并移除临时文本框，提示成功且不跳页', c3.exe.count === 1 && c3.exe.cmd === 'copy' && c3.exe.text === want && c3.left === 0 && c3.toast.indexOf('已复制 abnormal 的笔记') >= 0 && c3.notesShown, JSON.stringify(c3));

  // 5. 回退也失败：提示「复制失败，请手动长按复制」，临时文本框仍清理
  await a.ev("window.__exe = { count: 0 }; document.execCommand = function() { window.__exe.count++; return false; }; document.getElementById('toastContainer').textContent = ''; document.querySelector('#notesList .notes-copy-btn').click(); true");
  await a.sleep(450);
  const c4 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent })"));
  a.check('回退复制也失败时提示「复制失败，请手动长按复制」并清理临时文本框', c4.exe.count === 1 && c4.left === 0 && c4.toast.indexOf('复制失败，请手动长按复制') >= 0, JSON.stringify(c4));

  // 6. navigator.clipboard 不存在时直接走回退
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true, writable: true }); window.__exe = { count: 0, cmd: '', text: '' }; document.execCommand = function(cmd) { window.__exe.count++; window.__exe.cmd = cmd; var tas = document.querySelectorAll('body > textarea'); for (var i = 0; i < tas.length; i++) { if (tas[i].value === '第一行\\n第二行') window.__exe.text = tas[i].value; } return true; }; document.getElementById('toastContainer').textContent = ''; document.querySelector('#notesList .notes-copy-btn').click(); true");
  await a.sleep(250);
  const c5 = JSON.parse(await a.ev("JSON.stringify({ exe: window.__exe, left: document.querySelectorAll('body > textarea').length, toast: document.getElementById('toastContainer').textContent })"));
  a.check('无剪贴板接口时直接回退临时文本框复制并提示成功', c5.exe.count === 1 && c5.exe.cmd === 'copy' && c5.exe.text === want && c5.left === 0 && c5.toast.indexOf('已复制 abnormal 的笔记') >= 0, JSON.stringify(c5));

  // 7. 第二条笔记：复制的是它自己的文本，提示里是它自己的词
  await a.ev("Object.defineProperty(navigator, 'clipboard', { value: { writeText: function(t) { window.__copied = t; return Promise.resolve(); } }, configurable: true, writable: true }); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.querySelectorAll('#notesList .notes-copy-btn')[1].click(); true");
  await a.sleep(200);
  const c6 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('点第二条笔记的「复制」复制它自己的笔记得「大量（自编笔记）」，提示「已复制 abundant 的笔记」', c6.copied === '大量（自编笔记）' && c6.toast.indexOf('已复制 abundant 的笔记') >= 0, JSON.stringify(c6));

  // 8. 改笔记后重绘再复制，得到新文本
  await a.ev("wordNotes.abundant = '大量存在；富于'; saveWordNotes(); renderNotesList(); window.__copied = null; document.getElementById('toastContainer').textContent = ''; document.querySelectorAll('#notesList .notes-copy-btn')[1].click(); true");
  await a.sleep(200);
  const c7 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('改笔记并重绘后再点第二条「复制」得到新文本', c7.copied === '大量存在；富于' && c7.toast.indexOf('已复制 abundant 的笔记') >= 0, JSON.stringify(c7));

  // 9. 删除一条笔记后列表少一行、按钮跟着少一个，剩下的仍可用
  await a.ev("delete wordNotes.gaze; saveWordNotes(); renderNotesList(); true");
  await a.sleep(150);
  const s2 = JSON.parse(await a.ev(struct));
  a.check('删掉 gaze 的笔记后只剩两条、两个「复制」按钮，不再有 gaze 的行', s2.n === 2 && s2.speakN === 2 && s2.items.length === 2 && s2.items[0].word === 'abnormal' && s2.items[1].word === 'abundant' && s2.items[0].inMeta && s2.items[1].afterSpeak, JSON.stringify(s2));

  // 10. 笔记只有空白时点「复制」不复制不提示
  await a.ev("wordNotes.frost = '   '; saveWordNotes(); renderNotesList(); window.__copied = null; document.getElementById('toastContainer').textContent = ''; var bs = document.querySelectorAll('#notesList .notes-copy-btn'); var idx = -1; for (var i = 0; i < bs.length; i++) { if (bs[i].getAttribute('data-word') === 'frost') idx = i; } if (idx >= 0) bs[idx].click(); true");
  await a.sleep(150);
  const c8 = JSON.parse(await a.ev("JSON.stringify({ copied: window.__copied, toast: document.getElementById('toastContainer').textContent, hasBtn: !!document.querySelector('#notesList .notes-copy-btn[data-word=\"frost\"]'), total: document.querySelectorAll('#notesList .notes-copy-btn').length })"));
  a.check('只有空白笔记的行也有按钮，点「复制」不写剪贴板也不提示', c8.copied === null && c8.toast === '' && c8.hasBtn && c8.total === 3, JSON.stringify(c8));

  // 11. 没有词或没有笔记时直接调用不抛错不复制
  await a.ev("window.__copied = null; document.getElementById('toastContainer').textContent = ''; try { notesCopyItem(null, ''); notesCopyItem(null, 'nosuchword'); notesCopyEnsureOne(null); } catch (e) { window.__copyErr = String(e); } true");
  await a.sleep(100);
  const c9 = JSON.parse(await a.ev("JSON.stringify({ err: window.__copyErr || null, copied: window.__copied, toast: document.getElementById('toastContainer').textContent })"));
  a.check('空词或不存在的词调用不抛错、不复制、不提示', c9.err === null && c9.copied === null && c9.toast === '', JSON.stringify(c9));

  // 12. 一条笔记都没有时列表恢复「暂无笔记」，没有「复制」按钮
  await a.ev("wordNotes = {}; saveWordNotes(); renderNotesList(); true");
  await a.sleep(150);
  const s3 = JSON.parse(await a.ev("JSON.stringify({ count: document.getElementById('notesCount').textContent, text: document.getElementById('notesList').textContent, copyN: document.querySelectorAll('#notesList .notes-copy-btn').length, empty: document.querySelectorAll('#notesList .notes-item').length === 0 })"));
  a.check('没有任何笔记时列表显示暂无笔记且没有「复制」按钮', s3.count === '0 条笔记' && s3.text.indexOf('暂无笔记') >= 0 && s3.copyN === 0 && s3.empty, JSON.stringify(s3));

  // 还原数据
  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.n === null) localStorage.removeItem('cet6_notes'); else localStorage.setItem('cet6_notes', b.n); if (typeof loadWordNotes === 'function') loadWordNotes(); if (typeof renderNotesList === 'function') renderNotesList(); return true; })()");
};