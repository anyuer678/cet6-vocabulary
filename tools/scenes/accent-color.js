// 自定义主题色：设置页选主色、是否保存、按钮 / 进度条 / 诗词圈词是否跟着变色，深色模式下的搭配。
// 用法（先在仓库根目录起本地静态服务：python -m http.server 8765 --bind 127.0.0.1）：
//   node tools/cdp.js tools/scenes/accent-color.js
module.exports = async a => {
  await a.sleep(1500);
  a.check('主题色模块已加载', await a.ev("typeof setAccentColor === 'function' && document.getElementById('accentPicker') !== null && document.getElementById('accentChip_indigo') !== null"));
  a.check('页面头部有提前应用的脚本，刷新时不会先闪一下默认色', await a.ev("document.head.innerHTML.indexOf(\"getItem('cet6_accent')\") !== -1"));

  await a.ev("localStorage.removeItem('cet6_accent'); localStorage.removeItem('cet6_dark_mode'); applyDarkMode(false); setAccentColor('olive'); true");
  a.check('默认是橄榄绿，主色变量为 #5a6b3a', (await a.ev("document.documentElement.getAttribute('data-accent')")) === 'olive' &&
    (await a.ev("getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()")) === '#5a6b3a');
  a.check('主题色选择里有 6 个选项，默认项高亮', (await a.ev("document.querySelectorAll('#accentPicker .accent-chip').length")) === 6 &&
    await a.ev("document.getElementById('accentChip_olive').classList.contains('active')"));

  await a.click('.wd1-tabbar button[data-tab="settings"]');
  await a.sleep(400);
  await a.click('#accentChip_indigo');
  await a.sleep(300);
  a.check('点「黛蓝」后 html 标记为 indigo 并保存', (await a.ev("document.documentElement.getAttribute('data-accent')")) === 'indigo' &&
    (await a.ev("localStorage.getItem('cet6_accent')")) === 'indigo');
  a.check('高亮跟着挪到黛蓝', await a.ev("document.getElementById('accentChip_indigo').classList.contains('active') && !document.getElementById('accentChip_olive').classList.contains('active')"));
  a.check('主色变量换成黛蓝', (await a.ev("getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()")) === '#3f5b8a');
  a.check('主按钮跟着变成黛蓝', (await a.ev("getComputedStyle(document.querySelector('#settings .btn-primary')).backgroundColor")) === 'rgb(63, 91, 138)');
  a.check('选中的主题色 chip 是黛蓝底白字', (await a.ev("getComputedStyle(document.getElementById('accentChip_indigo')).backgroundColor")) === 'rgb(63, 91, 138)' &&
    (await a.ev("getComputedStyle(document.getElementById('accentChip_indigo')).color")) === 'rgb(255, 255, 255)');

  a.check('进度条填充跟着变色', (await a.ev("(function(){var d=document.createElement('div');d.className='progress-bar';var f=document.createElement('div');f.className='progress-fill';f.style.width='50%';d.appendChild(f);document.body.appendChild(d);var c=getComputedStyle(f).backgroundColor;d.remove();return c;})()")) === 'rgb(63, 91, 138)');
  a.check('诗词页新圈词（.lit-new）边框和字色跟着变', (await a.ev("(function(){var s=document.createElement('span');s.className='lit-new';document.body.appendChild(s);var c=getComputedStyle(s);var r=c.borderTopColor+'|'+c.color; s.remove(); return r;})()")) === 'rgb(63, 91, 138)|rgb(48, 71, 109)');
  a.check('底部当前标签的高亮线跟着变', (await a.ev("(function(){var b=document.querySelector('.wd1-tabbar button.active'); return b ? getComputedStyle(b).boxShadow.indexOf('rgb(63, 91, 138)') !== -1 : false;})()")) === true);

  await a.shot('accent-indigo-settings', false);

  await a.click('#accentChip_plum');
  await a.sleep(250);
  a.check('换成墨紫后主色和保存值同步变', (await a.ev("getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()")) === '#694a7c' &&
    (await a.ev("localStorage.getItem('cet6_accent')")) === 'plum');

  await a.ev("setDarkMode(true)");
  await a.sleep(300);
  a.check('深色模式下主色换成浅一档的墨紫用于文字', (await a.ev("getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()")) === '#cdb2dd');
  a.check('深色模式下主按钮仍是足够深的紫底，不被深色模式改回橄榄绿', (await a.ev("getComputedStyle(document.querySelector('#settings .btn-primary')).backgroundColor")) === 'rgb(98, 68, 122)');
  await a.shot('accent-plum-dark-settings', false);
  await a.ev("setDarkMode(false)");
  await a.sleep(250);

  await a.ev("setAccentColor('olive')");
  await a.sleep(250);
  a.check('切回橄榄绿后恢复默认主色并清掉保存值', (await a.ev("getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()")) === '#5a6b3a' &&
    (await a.ev("localStorage.getItem('cet6_accent')")) === null);

  a.check('非法 id 不会被写入', await a.ev("(function(){setAccentColor('red'); var ok=document.documentElement.getAttribute('data-accent')==='olive' && localStorage.getItem('cet6_accent')===null; return ok;})()"));
};