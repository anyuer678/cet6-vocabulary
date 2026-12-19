// 诗词作品导入 / 导出：书架导出 JSON 备份（只含作品与译文），导入时合并、去重、重新分配冲突的 id。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/lit-backup.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('诗词备份模块已加载', await a.ev("typeof litBackupExport === 'function' && typeof litBackupPick === 'function' && typeof litBackupImportText === 'function' && typeof litBackupParse === 'function'"));
  a.check('书架顶部有导出书架 / 导入备份按钮和隐藏文件框', await a.ev("(function(){ var s = document.getElementById('litShelf'); return !!s && s.textContent.indexOf('导出书架') !== -1 && s.textContent.indexOf('导入备份') !== -1 && !!document.getElementById('litBackupInput') && document.getElementById('litBackupInput').type === 'file'; })()"));

  // 准备：写入一个测试密钥作为金丝雀，确认导出不夹带密钥
  await a.ev("localStorage.setItem('cet6_ai_settings', JSON.stringify({ apiKey: 'sk-canary-secret-123', model: 'x' })); (function(){ var s = LIT_SAMPLES[0]; litWorks = [{ id: 'wtest1', title: s.title, author: s.author || '', zh: s.text.split('\\n').filter(function(l){ return l.trim(); }), en: [], time: 1700000000000, model: 'm-test', extraSecret: 'nope' }]; litWorks[0].en = litWorks[0].zh.map(function(l, i){ return 'Line ' + (i + 1) + ' of test translation.'; }); litSave(); litView = 'shelf'; renderLiterature(); return true; })()");
  await a.click('.wd1-tabbar button[data-tab="literature"]');
  await a.sleep(400);
  a.check('书架列出 1 篇作品', (await a.ev("document.querySelectorAll('#litShelfList .lit-work').length")) === 1 && (await a.ev("document.getElementById('litShelfCount').textContent")) === '(1 篇)');
  await a.shot('lit-backup-shelf', false);

  // 导出：截获 Blob 和下载文件名
  await a.ev("(function(){ window.__blob = null; var orig = URL.createObjectURL; URL.createObjectURL = function(b){ window.__blob = b; return orig.call(URL, b); }; var origClick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ window.__dlName = this.download; window.__dlHref = this.href; }; window.__restoreClick = function(){ HTMLAnchorElement.prototype.click = origClick; }; return true; })()");
  await a.ev("litBackupExport(); true");
  await a.sleep(200);
  const exported = await a.ev("window.__blob ? window.__blob.text() : ''");
  a.check('导出按钮生成 JSON 文件并带下载文件名', (await a.ev("window.__dlName || ''")).indexOf('诗词书架_') === 0 && (await a.ev("window.__dlName || ''")).slice(-5) === '.json' && exported.length > 50, await a.ev("window.__dlName || ''"));
  a.check('导出内容不含翻译服务密钥', exported.indexOf('sk-canary-secret-123') === -1 && exported.indexOf('cet6_ai_settings') === -1);
  let payload = null;
  try { payload = JSON.parse(exported); } catch (e) {}
  a.check('导出 JSON 结构正确：类型、版本、作品列表与译文、只有规定字段', !!payload && payload.type === 'literature-works' && payload.version === 1 && Array.isArray(payload.works) && payload.works.length === 1 &&
    payload.works[0].title === (await a.ev("litWorks[0].title")) && payload.works[0].zh.length === (await a.ev("litWorks[0].zh.length")) &&
    payload.works[0].en.length === payload.works[0].zh.length && payload.works[0].extraSecret === undefined && typeof payload.exportedAt === 'string', JSON.stringify(payload && Object.keys(payload)));
  await a.ev("window.__restoreClick(); true");

  // 清空书架后从导出文本导入
  await a.ev("litWorks = []; litSave(); renderLiterature(); true");
  await a.sleep(150);
  a.check('清空后书架显示空状态', (await a.ev("litWorks.length")) === 0 && (await a.ev("document.getElementById('litShelfCount').textContent")) === '');
  const r1 = JSON.parse(await a.ev("JSON.stringify(litBackupImportText(" + JSON.stringify(exported) + "))"));
  a.sleep(200);
  a.check('导入导出文件后作品与译文原样回来', r1.added === 1 && r1.skipped === 0 && (await a.ev("litWorks.length")) === 1 &&
    (await a.ev("litWorks[0].id")) === 'wtest1' && (await a.ev("litWorks[0].en[0]")) === 'Line 1 of test translation.' &&
    (await a.ev("document.getElementById('litShelfCount').textContent")) === '(1 篇)' &&
    (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('已导入 1 篇作品') !== -1);

  // 再导入同一份：全部按重复跳过
  const r2 = JSON.parse(await a.ev("JSON.stringify(litBackupImportText(" + JSON.stringify(exported) + "))"));
  a.sleep(200);
  a.check('重复导入同一文件不新增作品，并提示跳过数量', r2.added === 0 && r2.skipped === 1 && (await a.ev("litWorks.length")) === 1 &&
    (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('跳过 1 篇') !== -1);

  // 坏文件与错误结构
  const r3 = JSON.parse(await a.ev("JSON.stringify(litBackupImportText('not json at all'))"));
  a.check('无效 JSON 报错且书架不变', !!r3.error && r3.added === 0 && (await a.ev("litWorks.length")) === 1 && (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('文件不是有效的 JSON') !== -1);
  const r4 = JSON.parse(await a.ev("JSON.stringify(litBackupImportText(JSON.stringify({ hello: 1 })))"));
  a.check('缺少作品列表的 JSON 报错且书架不变', !!r4.error && (await a.ev("litWorks.length")) === 1 && (await a.ev("document.getElementById('toastContainer').textContent")).indexOf('没有找到诗词作品列表') !== -1);

  // 混合文件：1 篇新作品（id 与现有冲突，应重新分配）+ 1 篇重复 + 1 条无效 + 英文缺行
  const mix = JSON.stringify({
    app: 'cet6-vocabulary', type: 'literature-works', version: 1,
    works: [
      { id: 'wtest1', title: '测试新作品', author: '自编', zh: ['第一行中文', '第二行中文'], en: ['First line only'] },
      { id: 'wtest1', title: (payload.works[0].title), author: payload.works[0].author, zh: payload.works[0].zh, en: payload.works[0].en },
      { title: '没有原文', zh: [] },
      'garbage'
    ]
  });
  const r5 = JSON.parse(await a.ev("JSON.stringify(litBackupImportText(" + JSON.stringify(mix) + "))"));
  a.sleep(250);
  a.check('混合文件只导入新作品，跳过重复和无效条目', r5.added === 1 && r5.skipped === 3 && (await a.ev("litWorks.length")) === 2 && (await a.ev("litWorks[0].title")) === '测试新作品', JSON.stringify(r5));
  a.check('id 冲突时重新分配，不覆盖已有作品', (await a.ev("litWorks[0].id")) !== 'wtest1' && (await a.ev("litWorks[1].id")) === 'wtest1');
  a.check('译文缺行时补空串对齐原文行数', (await a.ev("litWorks[0].en.length")) === 2 && (await a.ev("litWorks[0].en[0]")) === 'First line only' && (await a.ev("litWorks[0].en[1]")) === '');
  a.check('导入后书架显示 2 篇', (await a.ev("document.querySelectorAll('#litShelfList .lit-work').length")) === 2 && (await a.ev("document.getElementById('litShelfCount').textContent")) === '(2 篇)');

  // 通过真正的文件选择框走一遍（File + DataTransfer 触发 change）
  const fileOk = await a.ev("(function(){ try { var text = JSON.stringify({ type: 'literature-works', version: 1, works: [{ title: '文件导入作品', author: '自编', zh: ['春眠不觉晓'], en: ['Spring sleep unknows dawn.'] }] }); var f = new File([text], 'works.json', { type: 'application/json' }); var dt = new DataTransfer(); dt.items.add(f); var input = document.getElementById('litBackupInput'); input.files = dt.files; input.dispatchEvent(new Event('change')); return true; } catch (e) { return false; } })()");
  await a.sleep(500);
  a.check('文件选择框选中 JSON 文件后完成导入', fileOk && (await a.ev("litWorks.length")) === 3 && (await a.ev("litWorks[0].title")) === '文件导入作品' && (await a.ev("litWorks[0].en[0]")) === 'Spring sleep unknows dawn.', String(fileOk));

  // 刷新页面后数据仍在（已写入 localStorage）
  a.check('导入结果写进本机存储', (await a.ev("JSON.parse(localStorage.getItem('cet6_literature') || '[]').length")) === 3);
};