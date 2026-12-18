// 词族关联：单词弹窗里列出同词族的其它词，点一下切换到那个词。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/word-family.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('词族模块已加载', await a.ev("typeof wordFamily === 'function' && typeof renderWordFamily === 'function'"));

  await a.ev("errorWords = []; masteredWords = []; saveData(); true");
  const stats = await a.ev("(function() { var seen = {}, n = 0, words = 0; vocabulary.forEach(function(v) { var f = wordFamily(v.word); if (f && !seen[f[0]]) { seen[f[0]] = true; n++; words += f.length; } }); return { families: n, words: words, total: vocabulary.length }; })()");
  console.log('  families: ' + JSON.stringify(stats));
  a.check('词库里找出一批词族（300 到 600 个），每个至少两个词', stats.families >= 300 && stats.families <= 600 && stats.words >= stats.families * 2, JSON.stringify(stats));

  const fam = await a.ev("JSON.stringify(wordFamily('abundant'))");
  a.check('abundant 的词族是 abundance / abundant（词库里没有 abundantly）', fam === JSON.stringify(['abundance', 'abundant']), fam);
  a.check('排除表生效：cape 与 capable 不算同族', await a.ev("(wordFamily('cape') || []).indexOf('capable') === -1"), await a.ev("JSON.stringify(wordFamily('cape'))"));
  a.check('排除表生效：mist 与 mission 不算同族', await a.ev("(wordFamily('mist') || []).indexOf('mission') === -1"));
  a.check('三词的词族：invest / investment / investor', (await a.ev("JSON.stringify(wordFamily('invest'))")) === JSON.stringify(['invest', 'investment', 'investor']));

  await a.ev("showWordDetail('abundant')");
  await a.sleep(300);
  a.check('单词弹窗出现「同族词」一栏', (await a.ev("getComputedStyle(document.getElementById('wdFamily')).display")) !== 'none' &&
    (await a.ev("(document.querySelector('#wdFamily .fam-title') || {}).textContent")) === '同族词');
  a.check('一栏里是整个词族，当前词高亮', (await a.ev("document.querySelectorAll('#wdFamily .fam-chip').length")) === 2 &&
    (await a.ev("(document.querySelector('#wdFamily .fam-chip.fam-current') || { textContent: '' }).textContent")).indexOf('abundant') === 0,
    await a.ev("document.getElementById('wdFamily').textContent"));
  await a.click('#wdFamily .fam-chip:not(.fam-current)');
  await a.sleep(300);
  a.check('点同族词，弹窗切换到那个词且不关闭', (await a.ev("document.getElementById('wdWord').textContent")) === 'abundance' &&
    (await a.ev("document.getElementById('wordDetailPopup').style.display")) === 'block');
  a.check('切换后高亮跟着变', await a.ev("(document.querySelector('#wdFamily .fam-chip.fam-current') || { textContent: '' }).textContent.indexOf('abundance') === 0"));

  await a.ev("errorWords = [{ word: 'abundance', definition: 'x' }]; masteredWords = ['invest']; showWordDetail('invest'); true");
  await a.sleep(200);
  a.check('同族词按学习状态着色：错词红、已掌握灰、待学绿', await a.ev("document.querySelectorAll('#wdFamily .fam-chip.fam-new').length === 2 && document.querySelectorAll('#wdFamily .fam-chip.fam-mastered.fam-current').length === 1"));
  await a.ev("showWordDetail('abundant')");
  await a.sleep(300);
  a.check('错词的同族词标红', (await a.ev("document.querySelectorAll('#wdFamily .fam-chip.fam-wrong').length")) === 1);
  await a.shot('family-popup', true);

  const alone = await a.ev("(function() { for (var i = 0; i < vocabulary.length; i++) if (!wordFamily(vocabulary[i].word)) return vocabulary[i].word; return ''; })()");
  a.check('存在没有同族词的词', !!alone, alone);
  await a.ev("showWordDetail(" + JSON.stringify(alone) + ")");
  await a.sleep(200);
  a.check('没有同族词时不显示这一栏', (await a.ev("getComputedStyle(document.getElementById('wdFamily')).display")) === 'none' && (await a.ev("document.getElementById('wdFamily').textContent")) === '');

  await a.ev("closeWordDetail(); errorWords = []; masteredWords = []; saveData(); true");
};
