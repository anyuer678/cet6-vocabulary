// 生词表导出：打印生词表预览层里按当前范围把词表导出成本地 TXT / JSON 文件。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/list-export.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('生词表导出模块已加载', await a.ev("typeof listExportRun === 'function' && typeof listExportText === 'function' && typeof listExportJson === 'function' && typeof listExportDownload === 'function'"));
  a.check('打印生词表脚本仍在导出脚本之前加载', await a.ev("document.querySelectorAll('script[src]').length > 0 && (function(){ var s = [].slice.call(document.querySelectorAll('script[src]')).map(function(x){ return x.getAttribute('src'); }); return s.indexOf('js/print-list.js') !== -1 && s.indexOf('js/list-export.js') > s.indexOf('js/print-list.js'); })()"));

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), ai: localStorage.getItem('cet6_ai_settings') })");
  await a.ev("localStorage.setItem('cet6_ai_settings', JSON.stringify({ apiKey: 'sk-canary-secret-456', model: 'm' })); masteredWords = [vocabulary[3].word, vocabulary[4].word]; errorWords = [JSON.parse(JSON.stringify(vocabulary[0]))]; favoriteWords = [vocabulary[2].word, 'zz-not-a-word']; saveData(); true");
  await a.ev("(function(){ window.__blob = null; window.__dlName = ''; window.__dlCount = 0; var orig = URL.createObjectURL; URL.createObjectURL = function(b){ window.__blob = b; return orig.call(URL, b); }; if (window.__origAnchorClick === undefined) window.__origAnchorClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ window.__dlName = this.download; window.__dlCount++; }; window.__restoreClick = function(){ HTMLAnchorElement.prototype.click = window.__origAnchorClick; }; return true; })()");

  await a.ev("printListOpen('wrong'); true");
  await a.sleep(250);
  a.check('打印生词表工具栏里出现导出 TXT / 导出 JSON 按钮', await a.ev("(function(){ var t = document.getElementById('listExportTxtBtn'), j = document.getElementById('listExportJsonBtn'); return !!t && !!j && t.textContent === '导出 TXT' && j.textContent === '导出 JSON' && t.getClientRects().length > 0 && j.getClientRects().length > 0; })()"));
  await a.shot('list-export-toolbar', false);

  const w0 = await a.ev("JSON.stringify({ word: vocabulary[0].word, phonetic: vocabulary[0].phonetic || '', pos: vocabulary[0].pos || '', def: vocabulary[0].definition || '' })");
  const word0 = JSON.parse(w0);

  await a.click('#listExportTxtBtn');
  await a.sleep(250);
  const txt1 = await a.ev("window.__blob ? window.__blob.text() : ''");
  const bom1 = await a.ev("window.__blob ? window.__blob.arrayBuffer().then(function(buf){ var b = new Uint8Array(buf); return b[0] + ',' + b[1] + ',' + b[2]; }) : ''");
  const name1 = await a.ev("window.__dlName || ''");
  a.check('导出 TXT 文件名带范围与日期，文件以 UTF-8 BOM 开头', /^CET6_错词本_\d{4}-\d{2}-\d{2}\.txt$/.test(name1) && bom1 === '239,187,191' && txt1.indexOf('\r\n') !== -1 && (await a.ev("window.__dlCount")) === 1, name1 + ' ' + bom1);
  a.check('TXT 首行是标题，第二行有范围和词数，下面是带音标词性释义的条目', txt1.indexOf('CET-6 错词表\r\n') === 0 && txt1.indexOf('错词本 · 共 1 个词') !== -1 &&
    txt1.indexOf('1. ' + word0.word + '  ' + word0.phonetic + '  ' + word0.pos + '  ' + word0.def) !== -1, txt1.slice(0, 200));
  a.check('TXT 导出后提示成功且不含密钥', (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('已导出 TXT 文件（共 1 个词）') !== -1 && txt1.indexOf('sk-canary-secret-456') === -1);

  await a.ev("(function(){ var cb = document.getElementById('printListBlankCheck'); cb.click(); return true; })()");
  await a.sleep(150);
  await a.click('#listExportTxtBtn');
  await a.sleep(250);
  const txt2 = await a.ev("window.__blob ? window.__blob.text() : ''");
  const line2 = txt2.split('\r\n').filter(function(l) { return l.indexOf('1. ') === 0; })[0] || '';
  a.check('勾选释义留空后 TXT 不含释义，仍有单词和音标', line2.indexOf(word0.word) !== -1 && line2.indexOf(word0.phonetic) !== -1 && (word0.def ? line2.indexOf(word0.def) === -1 : true), line2);
  await a.ev("document.getElementById('printListBlankCheck').click(); true");
  await a.sleep(100);

  await a.ev("printListSetRange('favorite'); true");
  await a.sleep(150);
  await a.click('#listExportJsonBtn');
  await a.sleep(250);
  const json1 = await a.ev("window.__blob ? window.__blob.text() : ''");
  const name2 = await a.ev("window.__dlName || ''");
  let p1 = null;
  try { p1 = JSON.parse(json1); } catch (e) {}
  const favExp = (await a.ev("JSON.stringify([vocabulary[2].word, 'zz-not-a-word'].sort())"));
  a.check('已收藏范围导出 JSON：文件名正确，结构含类型/版本/范围/词数', /^CET6_已收藏_\d{4}-\d{2}-\d{2}\.json$/.test(name2) && !!p1 && p1.app === 'cet6-vocabulary' && p1.type === 'word-list' && p1.version === 1 && p1.range === 'favorite' && p1.rangeLabel === '已收藏' && p1.count === 2 && typeof p1.exportedAt === 'string', name2 + ' ' + json1.slice(0, 120));
  const favWord = await a.ev("vocabulary[2].word");
  a.check('已收藏 JSON 的词按字母序，含词库外的收藏词，只有规定字段', !!p1 && JSON.stringify(p1.words.map(function(w) { return w.word; })) === favExp &&
    p1.words.every(function(w) { return Object.keys(w).join(',') === 'word,phonetic,pos,definition'; }) &&
    p1.words.filter(function(w) { return w.word === favWord; })[0].definition === (await a.ev("vocabulary[2].definition || ''")), json1.slice(0, 300));
  a.check('JSON 导出不含密钥', json1.indexOf('sk-canary-secret-456') === -1 && json1.indexOf('cet6_ai_settings') === -1);
  a.check('JSON 导出提示成功', (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('已导出 JSON 文件（共 2 个词）') !== -1);

  await a.ev("printListSetRange('todo'); true");
  await a.sleep(150);
  await a.click('#listExportJsonBtn');
  await a.sleep(300);
  const json2 = await a.ev("window.__blob ? window.__blob.text() : ''");
  let p2 = null;
  try { p2 = JSON.parse(json2); } catch (e) {}
  const total = await a.ev("vocabulary.length");
  const masteredNow = JSON.parse(await a.ev("JSON.stringify(masteredWords)"));
  a.check('待学范围 = 词库去掉已掌握，不含两个已掌握词', !!p2 && p2.range === 'todo' && p2.count === total - 2 && p2.words.length === total - 2 &&
    p2.words.every(function(w) { return masteredNow.indexOf(w.word) === -1; }) && p2.words[0].word === (await a.ev("vocabulary[0].word")), String(p2 && p2.count));
  a.check('待学范围文件名是 待学词', /^CET6_待学词_\d{4}-\d{2}-\d{2}\.json$/.test(await a.ev("window.__dlName || ''")), await a.ev("window.__dlName || ''"));

  const empty = await a.ev("(function(){ var before = window.__dlCount; errorWords = []; saveData(); printListSetRange('wrong'); var ok = listExportRun('txt'); return JSON.stringify({ ok: ok, before: before, after: window.__dlCount, toast: document.getElementById('toastContainer').textContent }); })()");
  const em = JSON.parse(empty);
  a.check('空范围导出不生成文件并提示', em.ok === false && em.after === em.before && em.toast.indexOf('还没有单词，换个范围再导出') !== -1, empty);

  await a.ev("window.__restoreClick(); printListClose(); true");
  await a.sleep(150);
  a.check('关闭预览层后浮层隐藏，导出按钮随预览层保留', (await a.ev("getComputedStyle(document.getElementById('printListOverlay')).display")) === 'none' && (await a.ev("document.querySelectorAll('#printListOverlay #listExportTxtBtn').length")) === 1);

  const clean = JSON.parse(backup);
  await a.ev((clean.d ? "localStorage.setItem('cet6_data', " + JSON.stringify(clean.d) + ");" : "localStorage.removeItem('cet6_data');") + " " + (clean.ai ? "localStorage.setItem('cet6_ai_settings', " + JSON.stringify(clean.ai) + ");" : "localStorage.removeItem('cet6_ai_settings');") + " loadData(); switchTab('memorize'); true");
};