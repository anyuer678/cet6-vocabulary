'use strict';

/* ============ 自定义主题色：主色选择存在本机，html 上的 data-accent 决定 css/accent-color.css 是否生效 ============ */

var ACCENT_KEY = 'cet6_accent';
var ACCENT_LIST = [
    { id: 'olive', name: '橄榄绿' },
    { id: 'indigo', name: '黛蓝' },
    { id: 'teal', name: '松青' },
    { id: 'crimson', name: '绛红' },
    { id: 'plum', name: '墨紫' },
    { id: 'ochre', name: '赭石' }
];

function accentValid(id) {
    for (var i = 0; i < ACCENT_LIST.length; i++) {
        if (ACCENT_LIST[i].id === id) return true;
    }
    return false;
}

function accentName(id) {
    for (var i = 0; i < ACCENT_LIST.length; i++) {
        if (ACCENT_LIST[i].id === id) return ACCENT_LIST[i].name;
    }
    return '橄榄绿';
}

function getAccentColor() {
    try {
        var v = localStorage.getItem(ACCENT_KEY);
        if (v && accentValid(v)) return v;
    } catch (e) {}
    return 'olive';
}

function applyAccentColor(id) {
    if (!accentValid(id)) id = 'olive';
    document.documentElement.setAttribute('data-accent', id);
    for (var i = 0; i < ACCENT_LIST.length; i++) {
        var chip = $('accentChip_' + ACCENT_LIST[i].id);
        if (chip) chip.classList.toggle('active', ACCENT_LIST[i].id === id);
    }
}

function setAccentColor(id) {
    if (!accentValid(id)) return;
    try {
        if (id === 'olive') localStorage.removeItem(ACCENT_KEY);
        else localStorage.setItem(ACCENT_KEY, id);
    } catch (e) {}
    applyAccentColor(id);
    showToast('主题色已切换：' + accentName(id), 'success');
}

function renderAccentPicker() {
    var box = $('accentPicker');
    if (!box) return;
    box.innerHTML = '';
    var cur = getAccentColor();
    for (var i = 0; i < ACCENT_LIST.length; i++) {
        var item = ACCENT_LIST[i];
        var chip = document.createElement('span');
        chip.className = 'filter-chip accent-chip' + (item.id === cur ? ' active' : '');
        chip.id = 'accentChip_' + item.id;
        chip.setAttribute('data-accent-id', item.id);
        var dot = document.createElement('i');
        dot.className = 'accent-dot accent-dot-' + item.id;
        chip.appendChild(dot);
        chip.appendChild(document.createTextNode(item.name));
        chip.addEventListener('click', (function (id) {
            return function () { setAccentColor(id); };
        })(item.id));
        box.appendChild(chip);
    }
    applyAccentColor(cur);
}

renderAccentPicker();
applyAccentColor(getAccentColor());