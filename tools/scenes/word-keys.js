// 单词详情弹窗键盘操作：弹窗打开时 Esc 关闭，左右方向键在「最近查看」记录里前后翻看（翻看不会改动最近查看顺序），输入框聚焦时不拦截。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/word-keys.js
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), r: localStorage.getItem('cet6_recent_words') })");

  const press = (key, extra) => "document.body.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: " + JSON.stringify(key) + ", bubbles: true, cancelable: true }, " + JSON.stringify(extra || {}) + "))); true";
  const state = "JSON.stringify({ w: (typeof wdCurrentWord !== 'undefined' && wdCurrentWord) ? wdCurrentWord.word : null, popup: document.getElementById('wordDetailPopup').style.display, toast: document.getElementById('toastContainer').textContent, list: recentWordsGet() })";

  // 1. 脚本已加载并绑定
  const i1 = JSON.parse(await a.ev("JSON.stringify({ fn: typeof wordKeysOnKey === 'function', bound: wordKeysBound === true })"));
  a.check('word-keys.js 已加载且已绑定键盘监听', i1.fn && i1.bound, JSON.stringify(i1));

  // 2. 准备三条最近查看记录（abnormal 最新），打开 abnormal
  await a.ev("recentWordsSave([{ word: 'abnormal', time: 3 }, { word: 'abolish', time: 2 }, { word: 'abrupt', time: 1 }]); showWordDetail('abnormal'); true");
  await a.sleep(150);
  const s0 = JSON.parse(await a.ev(state));
  a.check('打开 abnormal 弹窗，最近查看顺序为 abnormal / abolish / abrupt', s0.w === 'abnormal' && s0.popup !== 'none' && s0.list.join(',') === 'abnormal,abolish,abrupt', JSON.stringify(s0));

  // 3. 左方向键切到更早查看的词，不改动最近查看顺序
  await a.ev(press('ArrowLeft'));
  await a.sleep(100);
  const s1 = JSON.parse(await a.ev(state));
  const def1 = await a.ev("document.getElementById('wdWord').textContent + '|' + document.getElementById('wdDef').textContent");
  a.check('按左方向键切到更早查看的 abolish，弹窗内容更新且记录顺序不变', s1.w === 'abolish' && s1.popup !== 'none' && s1.list.join(',') === 'abnormal,abolish,abrupt' && def1.indexOf('abolish|') === 0, JSON.stringify(s1) + ' ' + def1);

  // 4. 再按左键到 abrupt；到头再按保持不动并提示
  await a.ev(press('ArrowLeft'));
  await a.sleep(100);
  const s2 = JSON.parse(await a.ev(state));
  a.check('再按左方向键切到最早的 abrupt，记录顺序不变', s2.w === 'abrupt' && s2.list.join(',') === 'abnormal,abolish,abrupt', JSON.stringify(s2));

  await a.ev("document.getElementById('toastContainer').innerHTML = ''; true");
  await a.ev(press('ArrowLeft'));
  await a.sleep(100);
  const s3 = JSON.parse(await a.ev(state));
  a.check('已是最早时按左方向键保持当前词并提示', s3.w === 'abrupt' && s3.popup !== 'none' && s3.toast.indexOf('已经是最早查看的词') >= 0 && s3.list.join(',') === 'abnormal,abolish,abrupt', JSON.stringify(s3));
  await a.shot('word-keys-nav', false);

  // 5. 右方向键往回切，到最新时保持不动并提示
  await a.ev(press('ArrowRight'));
  await a.sleep(100);
  const s4 = JSON.parse(await a.ev(state));
  a.check('按右方向键回到较新的 abolish', s4.w === 'abolish' && s4.list.join(',') === 'abnormal,abolish,abrupt', JSON.stringify(s4));

  await a.ev(press('ArrowRight'));
  await a.sleep(100);
  const s5 = JSON.parse(await a.ev(state));
  a.check('再按右方向键回到最新的 abnormal', s5.w === 'abnormal' && s5.list.join(',') === 'abnormal,abolish,abrupt', JSON.stringify(s5));

  await a.ev("document.getElementById('toastContainer').innerHTML = ''; true");
  await a.ev(press('ArrowRight'));
  await a.sleep(100);
  const s6 = JSON.parse(await a.ev(state));
  a.check('已是最新时按右方向键保持当前词并提示', s6.w === 'abnormal' && s6.popup !== 'none' && s6.toast.indexOf('已经是最新查看的词') >= 0, JSON.stringify(s6));

  // 6. 带修饰键的方向键不拦截
  await a.ev(press('ArrowLeft', { ctrlKey: true }));
  await a.sleep(80);
  const s7 = JSON.parse(await a.ev(state));
  a.check('按住 Ctrl 的方向键不切换单词', s7.w === 'abnormal', JSON.stringify(s7));

  // 7. 输入框聚焦时不拦截 Esc 和方向键
  await a.ev("var inp = document.createElement('input'); inp.id = 'zkTestInput'; document.body.appendChild(inp); inp.focus(); true");
  await a.ev("document.getElementById('zkTestInput').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); document.getElementById('zkTestInput').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true })); true");
  await a.sleep(80);
  const s8 = JSON.parse(await a.ev(state));
  a.check('输入框聚焦时 Esc 和方向键不触发弹窗操作', s8.w === 'abnormal' && s8.popup !== 'none', JSON.stringify(s8));
  await a.ev("var zi = document.getElementById('zkTestInput'); if (zi) zi.remove(); true");

  // 8. Esc 关闭弹窗
  await a.ev(press('Escape'));
  await a.sleep(100);
  const s9 = JSON.parse(await a.ev(state));
  a.check('按 Esc 关闭单词弹窗并清空当前词', s9.w === null && s9.popup === 'none', JSON.stringify(s9));
  await a.shot('word-keys-esc', false);

  // 9. 弹窗关闭后按键不报错、不改变记录
  const before = await a.ev("localStorage.getItem('cet6_recent_words')");
  await a.ev("try { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true })); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); window.__kErr = null; } catch (e) { window.__kErr = String(e); } true");
  await a.sleep(80);
  const s10 = JSON.parse(await a.ev("JSON.stringify({ err: window.__kErr, w: wdCurrentWord, popup: document.getElementById('wordDetailPopup').style.display, raw: localStorage.getItem('cet6_recent_words') })"));
  a.check('弹窗关闭后按方向键和 Esc 不抛错、不改动最近查看记录', s10.err === null && s10.w === null && s10.popup === 'none' && s10.raw === before, JSON.stringify(s10));

  // 10. 打开一个词后它在最前，右键到头提示，左键可切到它后面更早查看的词
  await a.ev("showWordDetail('abrupt'); document.getElementById('toastContainer').innerHTML = ''; true");
  await a.sleep(100);
  await a.ev(press('ArrowRight'));
  await a.sleep(100);
  const s11 = JSON.parse(await a.ev(state));
  await a.ev(press('ArrowLeft'));
  await a.sleep(100);
  const s12 = JSON.parse(await a.ev(state));
  a.check('新打开的词在最前：右键到头提示不动，左键切到更早查看的 abnormal 且记录顺序不变', s11.w === 'abrupt' && s11.toast.indexOf('已经是最新查看的词') >= 0 && s12.w === 'abnormal' && s12.list.join(',') === 'abrupt,abnormal,abolish', JSON.stringify(s11) + ' ' + JSON.stringify(s12));
  await a.ev("closeWordDetail(); true");

  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.r === null) localStorage.removeItem('cet6_recent_words'); else localStorage.setItem('cet6_recent_words', b.r); return true; })()");
};