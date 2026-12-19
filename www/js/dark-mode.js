'use strict';

/* ============ 深色模式：开关存在本机；html 上的 data-color-mode 决定 css/dark-mode.css 是否生效 ============ */

var DARK_KEY = 'cet6_dark_mode';

function isDarkMode() {
    try { return localStorage.getItem(DARK_KEY) === '1'; } catch (e) { return false; }
}

function applyDarkMode(on) {
    var offChip = $('darkOffChip'), onChip = $('darkOnChip');
    document.documentElement.setAttribute('data-color-mode', on ? 'dark' : 'light');
    if (offChip) offChip.classList.toggle('active', !on);
    if (onChip) onChip.classList.toggle('active', !!on);
}

function setDarkMode(on) {
    try {
        if (on) localStorage.setItem(DARK_KEY, '1');
        else localStorage.removeItem(DARK_KEY);
    } catch (e) {}
    applyDarkMode(on);
    showToast(on ? '已切换到深色模式' : '已切换到浅色模式', 'info');
}

function toggleDarkMode() {
    setDarkMode(!isDarkMode());
}

applyDarkMode(isDarkMode());
