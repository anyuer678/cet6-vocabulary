// 单词详情弹窗快捷写笔记：弹窗里新增「我的笔记」一栏，可直接给当前词写、改或清空笔记。
// 与笔记页共用 wordNotes / cet6_notes，保存后同步刷新笔记页列表；不改 js/app.js 与弹窗 HTML。

function wdNoteEnsure() {
    var block = document.getElementById('wdNoteBlock');
    if (block) return block;
    var fam = document.getElementById('wdFamily');
    var box = fam ? fam.parentNode : null;
    if (!box) return null;
    block = document.createElement('div');
    block.id = 'wdNoteBlock';
    block.className = 'wd-note-block';
    var title = document.createElement('div');
    title.className = 'wd-note-title';
    title.textContent = '我的笔记';
    var view = document.createElement('div');
    view.id = 'wdNoteText';
    view.className = 'wd-note-text wd-note-empty';
    var row = document.createElement('div');
    row.className = 'wd-note-row';
    var input = document.createElement('textarea');
    input.id = 'wdNoteInput';
    input.className = 'wd-note-input';
    input.rows = 2;
    input.placeholder = '写点笔记，留空保存则删除';
    input.setAttribute('aria-label', '单词笔记');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'wdNoteSaveBtn';
    btn.className = 'btn btn-outline btn-sm wd-note-save';
    btn.textContent = '保存笔记';
    btn.addEventListener('click', wdNoteSave);
    row.appendChild(input);
    row.appendChild(btn);
    block.appendChild(title);
    block.appendChild(view);
    block.appendChild(row);
    fam.parentNode.insertBefore(block, fam.nextSibling);
    return block;
}

function wdNoteCurrent() {
    if (typeof wdCurrentWord === 'undefined' || !wdCurrentWord) return '';
    return wdCurrentWord.word || '';
}

function wdNoteSync() {
    wdNoteEnsure();
    var word = wdNoteCurrent();
    var view = document.getElementById('wdNoteText');
    var input = document.getElementById('wdNoteInput');
    if (!view || !input) return;
    var note = '';
    if (word && typeof getWordNote === 'function') note = getWordNote(word) || '';
    view.textContent = note || '还没有笔记';
    if (note) view.classList.remove('wd-note-empty');
    else view.classList.add('wd-note-empty');
    input.value = note;
}

function wdNoteSave() {
    var word = wdNoteCurrent();
    if (!word) return;
    var input = document.getElementById('wdNoteInput');
    if (!input) return;
    var val = input.value.trim();
    var had = (typeof getWordNote === 'function') ? !!getWordNote(word) : false;
    if (val) {
        if (typeof setWordNote === 'function') setWordNote(word, val);
        if (typeof showToast === 'function') showToast('已保存 ' + word + ' 的笔记', 'success');
    } else if (had) {
        if (typeof setWordNote === 'function') setWordNote(word, '');
        if (typeof showToast === 'function') showToast('已删除 ' + word + ' 的笔记', 'info');
    } else {
        if (typeof showToast === 'function') showToast('还没有笔记可删除', 'info');
    }
    wdNoteSync();
    if (typeof renderNotesList === 'function') renderNotesList();
    if (typeof updateWordCard === 'function') updateWordCard();
}

(function () {
    if (typeof showWordDetail !== 'function') return;
    var orig = showWordDetail;
    showWordDetail = function (word) {
        orig(word);
        if (typeof wdCurrentWord !== 'undefined' && wdCurrentWord && wdCurrentWord.word === word) wdNoteSync();
    };
})();

function wdNoteInit() {
    wdNoteEnsure();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wdNoteInit);
} else {
    wdNoteInit();
}