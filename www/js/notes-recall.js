// 笔记页随机回顾：笔记页顶部「随机回顾」按钮，从当前列表（含搜索筛选）里有笔记的词里随机挑一个打开详情弹窗。
// 只读页面当前渲染的 #notesList，不写数据、不新增存储键；不改 js/app.js。

var notesRecallLast = '';

function notesRecallWords() {
    var items = document.querySelectorAll('#notesList .notes-item');
    var words = [], seen = {}, i, item, btn, word, note, text;
    for (i = 0; i < items.length; i++) {
        item = items[i];
        btn = item.querySelector('.notes-copy-btn') || item.querySelector('.notes-speak-btn');
        word = btn ? (btn.getAttribute('data-word') || '') : '';
        if (!word) {
            var title = item.querySelector('.notes-item-head > span');
            word = title ? String(title.textContent || '').trim() : '';
        }
        if (!word || seen[word]) continue;
        note = (typeof wordNotes === 'object' && wordNotes && wordNotes[word]) ? wordNotes[word] : '';
        text = String(note || '').trim();
        if (!text) continue;
        seen[word] = true;
        words.push(word);
    }
    return words;
}

function notesRecallPick(words, last) {
    if (!words || !words.length) return '';
    var idx = Math.floor(Math.random() * words.length);
    if (idx >= words.length) idx = words.length - 1;
    if (idx < 0) idx = 0;
    if (words.length > 1 && words[idx] === last) {
        idx = (idx + 1) % words.length;
    }
    return words[idx];
}

function notesRecallRandom() {
    var words = notesRecallWords();
    if (!words.length) {
        if (typeof showToast === 'function') showToast('当前列表里没有可回顾的笔记', 'info');
        return null;
    }
    var word = notesRecallPick(words, notesRecallLast);
    notesRecallLast = word;
    if (typeof showWordDetail === 'function') showWordDetail(word);
    if (typeof showToast === 'function') showToast('随机回顾 ' + word, 'info');
    return word;
}