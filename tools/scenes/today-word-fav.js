// 今日一词一键收藏：背诵页「今日一词」卡片头部「收藏」按钮，点一下把今日单词加入或取消收藏，不打开详情弹窗。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/today-word-fav.js
//   测 www 副本加 --url=http://127.0.0.1:8765/www/index.html
module.exports = async a => {
  await a.sleep(1500);

  const backup = await a.ev("JSON.stringify({ d: localStorage.getItem('cet6_data'), s: localStorage.getItem('cet6_today_word_swap') })");
  await a.ev("errorWords = []; masteredWords = []; favoriteWords = []; saveData(); localStorage.removeItem('cet6_today_word_swap'); renderTodayWord(); true");
  await a.sleep(200);

  const state = "JSON.stringify({ exists: !!document.getElementById('todayWordFav'), text: document.getElementById('todayWordFav') ? document.getElementById('todayWordFav').textContent : '', cls: document.getElementById('todayWordFav') ? document.getElementById('todayWordFav').className : '', tag: document.getElementById('todayWordFav') ? document.getElementById('todayWordFav').tagName + ':' + document.getElementById('todayWordFav').type : '', inHead: (function(){ var b = document.getElementById('todayWordFav'); var h = document.querySelector('#todayWordBar .today-word-head'); return !!(b && h && h.contains(b) && b.previousElementSibling && b.previousElementSibling.id === 'todayWordSpeak' && b.nextElementSibling && (b.nextElementSibling.className.indexOf('today-word-more') !== -1 || b.nextElementSibling.id === 'todayWordReset')); })(), title: document.getElementById('todayWordFav') ? document.getElementById('todayWordFav').title : '', word: document.getElementById('todayWordText').textContent, cur: todayWordCurrent ? todayWordCurrent.word : '', popup: getComputedStyle(document.getElementById('wordDetailPopup')).display, swap: localStorage.getItem('cet6_today_word_swap'), favs: favoriteWords.slice(), saved: (function(){ try { return JSON.parse(localStorage.getItem('cet6_data')).favoriteWords || []; } catch (e) { return []; } })(), toast: document.getElementById('toastContainer').textContent })";

  // 1. 按钮存在：卡片头部「发音」之后、「详情」之前，文字「收藏」
  const b1 = JSON.parse(await a.ev(state));
  a.check('今日一词卡片头部出现「收藏」按钮，紧跟「发音」之后，初始文字「收藏」，弹窗默认关闭', b1.exists && b1.text === '收藏' && b1.tag === 'BUTTON:button' && b1.inHead && b1.popup === 'none' && b1.word.length > 0 && b1.favs.length === 0 && b1.title.length > 0, JSON.stringify(b1));
  await a.shot('today-word-fav-card', false);

  // 2. 点一下加入收藏：进 favoriteWords、写进 cet6_data、按钮变「已收藏」并高亮、提示已收藏、不打开弹窗
  await a.click('#todayWordFav');
  await a.sleep(250);
  const s1 = JSON.parse(await a.ev(state));
  a.check('点「收藏」把今日单词加入 favoriteWords 并写入存储，按钮变「已收藏」高亮，提示已收藏，不打开弹窗、不改换词次数', s1.favs.length === 1 && s1.favs[0] === s1.word && s1.saved.length === 1 && s1.saved[0] === s1.word && s1.text === '已收藏' && s1.cls.indexOf('today-word-fav-on') !== -1 && s1.toast.indexOf('已收藏 ' + s1.word) !== -1 && s1.popup === 'none' && s1.swap === null, JSON.stringify(s1));
  await a.shot('today-word-fav-on', false);

  // 3. 再点一下取消收藏：移出 favoriteWords、存储同步、按钮还原「收藏」、提示已取消收藏
  await a.click('#todayWordFav');
  await a.sleep(250);
  const s2 = JSON.parse(await a.ev(state));
  a.check('再点「收藏」取消收藏：移出 favoriteWords 并写回存储，按钮还原「收藏」，提示已取消收藏，不打开弹窗', s2.favs.length === 0 && s2.saved.length === 0 && s2.text === '收藏' && s2.cls.indexOf('today-word-fav-on') === -1 && s2.toast.indexOf('已取消收藏 ' + s2.word) !== -1 && s2.popup === 'none', JSON.stringify(s2));

  // 4. 收藏后换词：新词未收藏按钮显示「收藏」，换词不影响已收藏的旧词；新词也能单独收藏
  await a.click('#todayWordFav');
  await a.sleep(250);
  const beforeSwap = JSON.parse(await a.ev(state));
  await a.click('#todayWordSwap');
  await a.sleep(250);
  const s3 = JSON.parse(await a.ev(state));
  a.check('收藏后点「换一个」：新词未收藏显示「收藏」，旧词仍在收藏里', s3.word !== beforeSwap.word && s3.text === '收藏' && s3.cls.indexOf('today-word-fav-on') === -1 && s3.favs.indexOf(beforeSwap.word) !== -1 && s3.favs.indexOf(s3.word) === -1, JSON.stringify(s3));
  await a.click('#todayWordFav');
  await a.sleep(250);
  const s4 = JSON.parse(await a.ev(state));
  a.check('再收藏换过的新词：两个词都在 favoriteWords 里，按钮显示「已收藏」', s4.favs.length === 2 && s4.favs.indexOf(beforeSwap.word) !== -1 && s4.favs.indexOf(s4.word) !== -1 && s4.text === '已收藏' && s4.popup === 'none', JSON.stringify(s4));

  // 5. 重新渲染（模拟刷新）后按钮状态仍跟收藏一致
  await a.ev("renderTodayWord(); true");
  await a.sleep(150);
  const s5 = JSON.parse(await a.ev(state));
  a.check('重新渲染今日一词后，按钮仍显示「已收藏」高亮', s5.word === s4.word && s5.text === '已收藏' && s5.cls.indexOf('today-word-fav-on') !== -1, JSON.stringify(s5));

  // 6. 在详情弹窗里取消收藏后关闭弹窗，卡片按钮跟着还原（点卡片空白仍打开弹窗，原有行为不变）
  await a.ev("closeWordDetail(); document.getElementById('todayWordBar').click(); true");
  await a.sleep(250);
  const p1 = JSON.parse(await a.ev(state));
  const wd = await a.ev("document.getElementById('wdWord').textContent");
  a.check('点卡片空白处仍然打开详情弹窗并显示当前今日单词', p1.popup === 'block' && wd === p1.word, JSON.stringify(p1) + ' wd=' + wd);
  await a.click('#wdFavBtn');
  await a.sleep(200);
  await a.ev("closeWordDetail(); true");
  await a.sleep(200);
  const s6 = JSON.parse(await a.ev(state));
  a.check('在弹窗里取消收藏并关闭弹窗后，卡片按钮跟着还原为「收藏」', s6.popup === 'none' && s6.favs.indexOf(s6.word) === -1 && s6.text === '收藏' && s6.cls.indexOf('today-word-fav-on') === -1 && s6.favs.length === 1, JSON.stringify(s6));

  // 7. 在弹窗里收藏同一个词后关闭弹窗，卡片按钮跟着变「已收藏」
  await a.ev("document.getElementById('todayWordBar').click(); true");
  await a.sleep(200);
  await a.click('#wdFavBtn');
  await a.sleep(200);
  await a.ev("closeWordDetail(); true");
  await a.sleep(200);
  const s7 = JSON.parse(await a.ev(state));
  a.check('在弹窗里收藏今日单词并关闭弹窗后，卡片按钮跟着变「已收藏」', s7.favs.indexOf(s7.word) !== -1 && s7.favs.length === 2 && s7.text === '已收藏' && s7.cls.indexOf('today-word-fav-on') !== -1, JSON.stringify(s7));
  await a.shot('today-word-fav-done', false);

  // 8. 没有当前今日词时调用不抛错
  const noCur = await a.ev("(function(){ var saved = todayWordCurrent; todayWordCurrent = null; try { todayWordFav(); } catch (e) { todayWordCurrent = saved; return 'err:' + e.message; } todayWordCurrent = saved; return 'ok'; })()");
  a.check('没有当前今日词时调用 todayWordFav 不抛错', noCur === 'ok', noCur);

  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.d === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.d); if (b.s === null) localStorage.removeItem('cet6_today_word_swap'); else localStorage.setItem('cet6_today_word_swap', b.s); return true; })()");
};