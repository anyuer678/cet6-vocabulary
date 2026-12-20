'use strict';

/* ============ 宣纸皮肤：给页面套一层新中式纸感（纸纹底、双线卡片、衬线标题、朱印小标） ============
   开关存在本机 cet6_paper_skin；html 上的 data-skin="paper" 决定 css/paper-skin.css 是否生效。
   与深色模式、主题色互不冲突，默认关闭，不影响原有浅色外观。 */

var PAPER_SKIN_KEY = 'cet6_paper_skin';

function isPaperSkin() {
    try { return localStorage.getItem(PAPER_SKIN_KEY) === '1'; } catch (e) { return false; }
}

function applyPaperSkin(on) {
    var offChip = document.getElementById('paperSkinOffChip'), onChip = document.getElementById('paperSkinOnChip');
    document.documentElement.setAttribute('data-skin', on ? 'paper' : '');
    if (offChip) offChip.classList.toggle('active', !on);
    if (onChip) onChip.classList.toggle('active', !!on);
}

function setPaperSkin(on) {
    try {
        if (on) localStorage.setItem(PAPER_SKIN_KEY, '1');
        else localStorage.removeItem(PAPER_SKIN_KEY);
    } catch (e) {}
    applyPaperSkin(on);
    if (typeof showToast === 'function') showToast(on ? '已开启宣纸皮肤' : '已回到默认外观', 'info');
}

function togglePaperSkin() {
    setPaperSkin(!isPaperSkin());
}

applyPaperSkin(isPaperSkin());