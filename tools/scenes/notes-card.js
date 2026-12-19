// 单词笔记卡片：笔记页把写了笔记的词画成可保存的图片卡片（单词、音标、词性、释义、笔记）。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/notes-card.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('单词笔记卡片模块已加载', await a.ev("typeof notesCardCollect === 'function' && typeof notesCardDraw === 'function' && typeof notesCardToggle === 'function' && typeof notesCardSave === 'function' && typeof notesCardReset === 'function'"));

  await a.ev("wordNotes = {}; saveWordNotes(); switchTab('notes'); true");
  await a.sleep(250);
  a.check('笔记页顶部出现「笔记卡片」按钮', await a.ev("(function(){ var b = document.getElementById('notesCardBtn'); return !!b && b.textContent === '笔记卡片' && b.getClientRects().length > 0 && !!document.getElementById('notesCardBox'); })()"));

  await a.click('#notesCardBtn');
  await a.sleep(200);
  a.check('没有笔记时只提示不展开卡片', await a.ev("(function(){ var box = document.getElementById('notesCardBox'); return box.style.display === 'none' && box.innerHTML === '' && document.getElementById('toastContainer').textContent.indexOf('还没有单词笔记') !== -1; })()"));

  // 四条自编笔记，其中一条不在词库、一条笔记为空应跳过
  await a.ev("wordNotes = { abnormal: '反常识的；异常的（自编笔记）', abundant: '大量（自编笔记）', gaze: '凝视（自编笔记）', zzzword: '不在词库里的自编笔记', emptyword: '   ' }; saveWordNotes(); renderNotesList(); true");
  await a.sleep(150);
  const col = JSON.parse(await a.ev("JSON.stringify(notesCardCollect())"));
  a.check('收集笔记按单词排序，跳过空白笔记并补上音标释义', col.length === 4 && col[0].word === 'abnormal' && col[0].phonetic.length > 0 && col[0].definition.length > 0 && col[3].word === 'zzzword' && col[3].definition === '' && col[3].note === '不在词库里的自编笔记', JSON.stringify(col).slice(0, 300));

  const dims2 = JSON.parse(await a.ev("(function(){ var c = notesCardDraw(notesCardCollect()); return JSON.stringify({ w: c.width, h: c.height }); })()"));
  a.check('卡片宽 400、有内容时高度撑开', dims2.w === 400 && dims2.h > 200, JSON.stringify(dims2));

  const longNote = '这是一条很长的自编笔记用来检查折行。'.repeat(12);
  const dimsShort = JSON.parse(await a.ev("(function(){ var c = notesCardDraw([{ word: 'abnormal', note: '短笔记', phonetic: '/x/', pos: 'adj.', definition: '反常的' }]); return JSON.stringify({ h: c.height }); })()"));
  const dimsLong = JSON.parse(await a.ev("(function(){ var c = notesCardDraw([{ word: 'abnormal', note: " + JSON.stringify(longNote) + ", phonetic: '/x/', pos: 'adj.', definition: '反常的' }]); return JSON.stringify({ h: c.height }); })()"));
  a.check('长笔记折行后卡片变高，超长笔记被截断', dimsLong.h > dimsShort.h && dimsLong.h - dimsShort.h < 18 * 30, JSON.stringify({ long: dimsLong.h, short: dimsShort.h }));

  await a.click('#notesCardBtn');
  await a.sleep(300);
  const opened = await a.ev("(function(){ var box = document.getElementById('notesCardBox'), img = box.querySelector('img'), btn = box.querySelector('button'); return JSON.stringify({ shown: box.style.display !== 'none', src: img ? img.src.slice(0, 22) : '', saveText: btn ? btn.textContent : '', btnText: document.getElementById('notesCardBtn').textContent }); })()");
  const o = JSON.parse(opened);
  a.check('点「笔记卡片」展开预览图与「保存图片」按钮，按钮变「收起卡片」', o.shown && o.src === 'data:image/png;base64,' && o.saveText === '保存图片' && o.btnText === '收起卡片', opened);
  await a.shot('notes-card-preview', false);

  a.check('保存文件名带日期', /^CET6_笔记卡片_\d{8}\.png$/.test(await a.ev("notesCardFileName()")), await a.ev("notesCardFileName()"));

  await a.ev("(function(){ window.__blob = null; window.__dlName = ''; window.__dlCount = 0; var orig = URL.createObjectURL; URL.createObjectURL = function(b){ window.__blob = b; return orig.call(URL, b); }; if (window.__origAnchorClick === undefined) window.__origAnchorClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ window.__dlName = this.download; window.__dlCount++; }; window.__restoreClick = function(){ HTMLAnchorElement.prototype.click = window.__origAnchorClick; }; return true; })()");
  await a.ev("notesCardSave(notesCardDraw(notesCardCollect())); true");
  await a.sleep(600);
  const saved = await a.ev("JSON.stringify({ name: window.__dlName, count: window.__dlCount, type: window.__blob ? window.__blob.type : '', size: window.__blob ? window.__blob.size : 0, toast: document.getElementById('toastContainer').textContent })");
  const sv = JSON.parse(saved);
  a.check('保存图片：生成 PNG 并触发一次下载', /^CET6_笔记卡片_\d{8}\.png$/.test(sv.name) && sv.count === 1 && sv.type === 'image/png' && sv.size > 1000 && sv.toast.indexOf('笔记卡片已保存') !== -1, saved);

  await a.click('#notesCardBtn');
  await a.sleep(200);
  a.check('再点一次收起卡片并还原按钮文字', await a.ev("(function(){ var box = document.getElementById('notesCardBox'); return box.style.display === 'none' && box.innerHTML === '' && document.getElementById('notesCardBtn').textContent === '笔记卡片'; })()"));

  // 超过 40 条只画前 40 条并提示
  const many = await a.ev("(function(){ var n = {}; for (var i = 0; i < 45; i++) n['word' + i] = '自编笔记 ' + i; wordNotes = n; saveWordNotes(); return notesCardCollect().length; })()");
  await a.click('#notesCardBtn');
  await a.sleep(300);
  const manyInfo = await a.ev("JSON.stringify({ toast: document.getElementById('toastContainer').textContent, shown: document.getElementById('notesCardBox').style.display !== 'none', h: document.querySelector('#notesCardBox img').naturalHeight })");
  a.check('超过 40 条笔记时只画前 40 条并给出提示', many === 45 && manyInfo.indexOf('卡片只画了前 40 条笔记') !== -1 && manyInfo.indexOf('"shown":true') !== -1 && manyInfo.indexOf('"h":0') === -1, manyInfo);
  await a.ev("notesCardReset(); true");

  await a.ev("if (window.__restoreClick) window.__restoreClick(); true");
};