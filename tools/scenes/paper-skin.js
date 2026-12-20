// 宣纸皮肤：设置页开关 + 页面纸感 + 三张导出卡片换成诗境五色纸底。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/paper-skin.js
const fs = require('fs'), path = require('path');

module.exports = async a => {
  await a.sleep(1500);
  a.check('宣纸皮肤与卡片底模块已加载', await a.ev("typeof setPaperSkin === 'function' && typeof isPaperSkin === 'function' && typeof poemSkinPalette === 'function' && typeof poemSkinBg === 'function' && typeof poemSkinFrame === 'function' && typeof poemSkinSeal === 'function'"));

  const backup = await a.ev("JSON.stringify({ skin: localStorage.getItem('cet6_paper_skin'), notes: localStorage.getItem('cet6_notes'), lit: localStorage.getItem('cet6_literature'), data: localStorage.getItem('cet6_data') })");
  await a.ev("localStorage.removeItem('cet6_paper_skin'); applyPaperSkin(false); switchTab('settings'); true");
  await a.sleep(300);

  const def = JSON.parse(await a.ev("JSON.stringify({ skin: document.documentElement.getAttribute('data-skin') || '', on: document.getElementById('paperSkinOnChip') ? document.getElementById('paperSkinOnChip').classList.contains('active') : null, off: document.getElementById('paperSkinOffChip') ? document.getElementById('paperSkinOffChip').classList.contains('active') : null, label: document.querySelector('#settings label + div') ? '' : '' })"));
  a.check('默认关闭宣纸皮肤：html 上没有 data-skin，设置页显示「默认」选中', def.skin === '' && def.on === false && def.off === true, JSON.stringify(def));

  await a.click('#paperSkinOnChip');
  await a.sleep(250);
  const on = JSON.parse(await a.ev("JSON.stringify({ skin: document.documentElement.getAttribute('data-skin'), on: document.getElementById('paperSkinOnChip').classList.contains('active'), off: document.getElementById('paperSkinOffChip').classList.contains('active'), store: localStorage.getItem('cet6_paper_skin'), toast: document.getElementById('toastContainer').textContent, chips: document.querySelectorAll('#paperSkinOnChip,#paperSkinOffChip').length })"));
  a.check('点「宣纸」后 html 加上 data-skin=paper，按钮高亮，本机记住，提示已开启', on.skin === 'paper' && on.on === true && on.off === false && on.store === '1' && on.toast.indexOf('已开启宣纸皮肤') >= 0, JSON.stringify(on));
  await a.shot('paper-skin-settings', false);
  await a.ev("switchTab('memorize'); true");
  await a.sleep(300);

  const look = JSON.parse(await a.ev("(function(){ var card = document.querySelector('#settings .card'); var cs = getComputedStyle(card), h3 = card.querySelector('h3'); return JSON.stringify({ bg: cs.backgroundColor, border: cs.borderTopColor, font: h3 ? getComputedStyle(h3).fontFamily : '', bodyBg: getComputedStyle(document.body).backgroundColor }); })()"));
  a.check('背诵页卡片套上宣纸配色（米白底、深米描边、标题衬线）', look.bg === 'rgb(250, 246, 236)' && look.border === 'rgb(214, 201, 178)' && /Songti|SimSun|KaiTi/i.test(look.font), JSON.stringify(look));
  await a.shot('paper-skin-memorize', false);

  // 三张导出卡片：画布左上角为对应纸色，带边框与朱印，导出 PNG 到临时目录
  const cards = JSON.parse(await a.ev(`(function(){
    wordNotes = { abnormal: '反常的（自编笔记）', abundant: '大量的（自编笔记）', abrupt: '突然的（自编笔记）' };
    var range = reportRange('week', new Date());
    var c1 = reportDrawCard(range, reportCollect(range));
    var c2 = notesCardDraw(notesCardCollect());
    errorWords = []; masteredWords = []; saveData();
    litWorks = [{ id: 'skin-test', title: '静夜思', author: '李白', zh: ['床前明月光，疑是地上霜。'], en: ['Moonlight spills before my bed like frost on the ground; I raise my head and gaze at the shining moon.'], time: Date.now(), model: '' }];
    litSave(); litOpts = { hideEn: false, onlyNew: false, vocab: false }; switchTab('literature'); litOpenWork('skin-test');
    var c3 = litCardDraw(litFind('skin-test'));
    function px(c){ var d = c.getContext('2d').getImageData(8, 8, 1, 1).data; return d[0] + ',' + d[1] + ',' + d[2]; }
    return JSON.stringify({ r: { w: c1.width, h: c1.height, px: px(c1), url: c1.toDataURL('image/png') }, n: { w: c2.width, h: c2.height, px: px(c2), url: c2.toDataURL('image/png') }, l: { w: c3.width, h: c3.height, px: px(c3), url: c3.toDataURL('image/png') } });
  })()`));
  const outDir = path.join(process.env.TEMP, 'cet6-shots');
  fs.writeFileSync(path.join(outDir, 'paper-card-report.png'), Buffer.from(cards.r.url.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(outDir, 'paper-card-notes.png'), Buffer.from(cards.n.url.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(outDir, 'paper-card-vocab.png'), Buffer.from(cards.l.url.split(',')[1], 'base64'));
  a.check('学习报告卡片：宣纸底 #F7F3EC', cards.r.w === 400 && cards.r.h === 470 && cards.r.px === '247,243,236', JSON.stringify({ w: cards.r.w, h: cards.r.h, px: cards.r.px }));
  a.check('笔记卡片：竹青底 #F6F3EC', cards.n.w === 400 && cards.n.px === '246,243,236', JSON.stringify({ w: cards.n.w, h: cards.n.h, px: cards.n.px }));
  a.check('生词卡片：青瓷底 #EFF3F2', cards.l.w === 400 && cards.l.px === '239,243,242', JSON.stringify({ w: cards.l.w, h: cards.l.h, px: cards.l.px }));
  a.check('四套纸色齐全且各有墨色、朱色、线色', await a.ev("['xuan','qingci','zhuyin','tanmu'].every(function(id){ var p = poemSkinPalette(id); return p && p.paper && p.ink && p.accent && p.line && p.tile; }) && poemSkinPalette('nope') === poemSkinPalette('xuan')"));

  // 深色 + 宣纸叠加仍可用；关掉时恢复、存储清掉
  await a.ev("switchTab('settings'); setDarkMode(true); true");
  await a.sleep(200);
  const dk = JSON.parse(await a.ev("(function(){ var cs = getComputedStyle(document.querySelector('#settings .card')); return JSON.stringify({ mode: document.documentElement.getAttribute('data-color-mode'), skin: document.documentElement.getAttribute('data-skin'), bg: cs.backgroundColor }); })()"));
  a.check('深色模式与宣纸皮肤可叠加（卡片深底 #232323）', dk.mode === 'dark' && dk.skin === 'paper' && dk.bg === 'rgb(35, 35, 35)', JSON.stringify(dk));
  await a.ev("setDarkMode(false); true");
  await a.sleep(150);

  await a.click('#paperSkinOffChip');
  await a.sleep(200);
  const off = JSON.parse(await a.ev("JSON.stringify({ skin: document.documentElement.getAttribute('data-skin') || '', store: localStorage.getItem('cet6_paper_skin'), toast: document.getElementById('toastContainer').textContent })"));
  a.check('点「默认」关掉皮肤，data-skin 清空，存储删除，提示已回到默认外观', off.skin === '' && off.store === null && off.toast.indexOf('已回到默认外观') >= 0, JSON.stringify(off));

  await a.ev("(function(){ var b = JSON.parse(" + JSON.stringify(backup) + "); if (b.skin === null) localStorage.removeItem('cet6_paper_skin'); else localStorage.setItem('cet6_paper_skin', b.skin); if (b.notes === null) localStorage.removeItem('cet6_notes'); else localStorage.setItem('cet6_notes', b.notes); if (b.lit === null) localStorage.removeItem('cet6_literature'); else localStorage.setItem('cet6_literature', b.lit); if (b.data === null) localStorage.removeItem('cet6_data'); else localStorage.setItem('cet6_data', b.data); applyPaperSkin(isPaperSkin()); switchTab('memorize'); return true; })()");
};