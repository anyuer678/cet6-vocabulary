// 深色模式：设置页开关、是否保存、各页面的文字和底色对比度是否达标。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/dark-mode.js
// 「可读」的标准：正文对比度不低于 4.5，大字（24px 以上，或 18.66px 以上的粗体）不低于 3。
module.exports = async a => {
  await a.sleep(1500);
  a.check('深色模式模块已加载', await a.ev("typeof setDarkMode === 'function' && document.getElementById('darkOnChip') !== null"));
  a.check('页面头部有一段提前应用的脚本，刷新时不会先闪一下浅色', await a.ev("document.head.innerHTML.indexOf(\"localStorage.getItem('cet6_dark_mode')\") !== -1"));

  await a.ev("localStorage.removeItem('cet6_dark_mode'); errorWords = []; masteredWords = []; litWorks = []; litSave(); saveData(); applyDarkMode(false); true");
  a.check('默认是浅色', (await a.ev("document.documentElement.getAttribute('data-color-mode')")) === 'light');

  await a.click('.wd1-tabbar button[data-tab="settings"]');
  await a.sleep(400);
  await a.click('#darkOnChip');
  await a.sleep(300);
  a.check('点「深色」后 html 标记为深色并保存', (await a.ev("document.documentElement.getAttribute('data-color-mode')")) === 'dark' && (await a.ev("localStorage.getItem('cet6_dark_mode')")) === '1');
  a.check('切换项高亮跟随', await a.ev("document.getElementById('darkOnChip').classList.contains('active') && !document.getElementById('darkOffChip').classList.contains('active')"));
  a.check('页面底色换成深色', (await a.ev("getComputedStyle(document.body).backgroundColor")) === 'rgb(27, 29, 25)');
  a.check('颜色变量换成深色配色', (await a.ev("getComputedStyle(document.documentElement).getPropertyValue('--text').trim()")) === '#e8e5dc' &&
    (await a.ev("getComputedStyle(document.querySelector('#settings .card')).backgroundColor")) === 'rgba(38, 41, 35, 0.9)');

  // 对比度审查：每个有直接文字的可见元素，和它实际所在的底色（逐层合成）比较
  const AUDIT = `(function(root) {
    function parse(c) { var m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; var p = m[1].split(/[, /]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    function lum(c) { function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }
    function ratio(x, y) { var lx = lum(x), ly = lum(y); return (Math.max(lx, ly) + 0.05) / (Math.min(lx, ly) + 0.05); }
    function bgOf(el) {
      var stack = [], e = el, c, i, s;
      while (e && e.nodeType === 1) { c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } e = e.parentElement; }
      var base = stack.length ? stack[stack.length - 1] : { r: 27, g: 29, b: 25, a: 1 };
      var out = { r: base.r, g: base.g, b: base.b };
      for (i = stack.length - 2; i >= 0; i--) { s = stack[i]; out = { r: s.r * s.a + out.r * (1 - s.a), g: s.g * s.a + out.g * (1 - s.a), b: s.b * s.a + out.b * (1 - s.a) }; }
      return out;
    }
    var bad = [], total = 0, all = root.querySelectorAll('*'), i, el, text, cs, fg, bg, r, need, size;
    for (i = 0; i < all.length; i++) {
      el = all[i];
      if (el.closest('[style*="display:none"]') || !el.getClientRects().length) continue;
      text = Array.prototype.filter.call(el.childNodes, function(n) { return n.nodeType === 3; }).map(function(n) { return n.textContent; }).join('').trim();
      if (!text) continue;
      cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
      fg = parse(cs.color);
      if (!fg) continue;
      bg = bgOf(el);
      r = ratio(fg, bg);
      size = parseFloat(cs.fontSize);
      need = (size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 600)) ? 3 : 4.5;
      total++;
      if (r < need) bad.push({ sel: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : ''), text: text.slice(0, 14), r: Math.round(r * 100) / 100, color: cs.color, bg: 'rgb(' + Math.round(bg.r) + ',' + Math.round(bg.g) + ',' + Math.round(bg.b) + ')' });
    }
    bad.sort(function(x, y) { return x.r - y.r; });
    return JSON.stringify({ total: total, bad: bad });
  })`;

  const shots = {};
  const audit = async (label, rootSel) => {
    const res = JSON.parse(await a.ev(AUDIT + '(document.querySelector(' + JSON.stringify(rootSel) + '))'));
    console.log('  [' + label + '] 文字元素 ' + res.total + ' 个，不达标 ' + res.bad.length + ' 个' +
      (res.bad.length ? '：' + res.bad.slice(0, 6).map(b => b.sel + '「' + b.text + '」' + b.r + ' ' + b.color + ' on ' + b.bg).join(' ; ') : ''));
    shots[label] = res;
    return res;
  };

  let total = 0, bad = 0;
  const failures = [];
  for (const tab of ['memorize', 'literature', 'recall', 'errors', 'overview', 'notes', 'stats', 'settings']) {
    await a.ev("switchTab(" + JSON.stringify(tab) + "); true");
    await a.sleep(450);
    const r = await audit(tab, '#' + tab);
    total += r.total;
    bad += r.bad.length;
    if (tab === 'memorize' || tab === 'stats') await a.shot('dark-' + tab, true);
  }
  // 有数据的状态：错词本、诗词阅读页、单词弹窗、测评页
  await a.ev(`(function() {
    errorWords = vocabulary.slice(0, 3).map(function(w) { return { word: w.word, phonetic: w.phonetic, pos: w.pos, definition: w.definition, example: w.example, time: new Date().toISOString(), count: 1 }; });
    saveData();
    litWorks = [{ id: 'dark-test', title: '静夜思', author: '李白', zh: ['床前明月光，疑是地上霜。'], en: ['Moonlight spills before my bed like frost on the ground.'], time: Date.now(), model: '' }];
    litSave();
    return true;
  })()`);
  await a.ev("switchTab('errors'); true");
  await a.sleep(400);
  await a.shot('dark-errors', true);
  await a.ev("switchTab('literature'); litOpenWork('dark-test'); true");
  await a.sleep(400);
  let r = await audit('诗词阅读页', '#literature');
  total += r.total; bad += r.bad.length;
  await a.shot('dark-literature', true);
  await a.ev("litClozeHint = false; litOpenCloze(); true");
  await a.sleep(300);
  r = await audit('填空练习', '#literature');
  total += r.total; bad += r.bad.length;
  await a.ev("showWordDetail('abundant'); true");
  await a.sleep(300);
  r = await audit('单词弹窗', '#wordDetailPopup');
  total += r.total; bad += r.bad.length;
  await a.shot('dark-popup');
  await a.ev("closeWordDetail(); vtOpen(); vtStart(); true");
  await a.sleep(300);
  await a.ev("vtAnswer(vtState.questions[0].entry.word); true");
  await a.sleep(200);
  r = await audit('测评页', '#vocabtest');
  total += r.total; bad += r.bad.length;
  await a.shot('dark-vocabtest');
  await a.ev("vtBack(); true");

  console.log('  合计：文字元素 ' + total + ' 个，不达标 ' + bad + ' 个');
  a.check('深色模式下各页面的文字对比度都达标（共 ' + total + ' 处文字）', bad === 0, '不达标 ' + bad + ' 处');

  // 切回浅色
  await a.ev("switchTab('settings'); true");
  await a.sleep(300);
  await a.click('#darkOffChip');
  await a.sleep(200);
  a.check('切回浅色：标记复原、保存清除、底色回到主题', (await a.ev("document.documentElement.getAttribute('data-color-mode')")) === 'light' &&
    (await a.ev("localStorage.getItem('cet6_dark_mode')")) === null &&
    (await a.ev("getComputedStyle(document.body).backgroundColor")) !== 'rgb(27, 29, 25)');
  a.check('浅色下文字颜色没有被深色规则影响', (await a.ev("getComputedStyle(document.documentElement).getPropertyValue('--text').trim()")) === '#2e2b24');
  a.check('toggleDarkMode 来回切换', await a.ev("(function() { toggleDarkMode(); var d = isDarkMode(); toggleDarkMode(); return d === true && !isDarkMode(); })()"));

  await a.ev("errorWords = []; litWorks = []; litSave(); saveData(); litShowShelf(); switchTab('memorize'); true");
};
