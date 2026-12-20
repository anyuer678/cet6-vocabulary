// 笔记页单条笔记复制：笔记页每条笔记标题行「朗读」旁有「复制」按钮，点一下把该词的笔记文本复制到剪贴板，不会跳到背诵页。
// 优先 navigator.clipboard，失败回退临时文本框选中复制；不改 js/app.js。

function notesCopyNorm(note) {
    return String(note || '').trim();
}

function notesCopyFallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    var ok = false;
    try {
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        ok = document.execCommand('copy');
    } catch (e) {
        ok = false;
    }
    document.body.removeChild(ta);
    return ok;
}

function notesCopyText(text, done) {
    if (typeof wordCopyText === 'function') {
        wordCopyText(text, done);
        return;
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            navigator.clipboard.writeText(text).then(function () {
                done(true);
            }, function () {
                done(notesCopyFallback(text));
            });
            return;
        } catch (e) {}
    }
    done(notesCopyFallback(text));
}

function notesCopyItem(ev, word) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (ev && ev.preventDefault) ev.preventDefault();
    if (!word) return;
    var note = (typeof wordNotes === 'object' && wordNotes && wordNotes[word]) ? wordNotes[word] : '';
    var text = notesCopyNorm(note);
    if (!text) return;
    var w = word;
    notesCopyText(text, function (ok) {
        if (typeof showToast !== 'function') return;
        if (ok) showToast('已复制 ' + w + ' 的笔记', 'success');
        else showToast('复制失败，请手动长按复制', 'error');
    });
}

function notesCopyEnsureOne(item) {
    if (!item) return;
    var meta = item.querySelector('.notes-item-meta');
    if (!meta) {
        var head = item.querySelector('.notes-item-head');
        if (!head) return;
        meta = document.createElement('span');
        meta.className = 'notes-item-meta';
        head.appendChild(meta);
    }
    if (meta.querySelector('.notes-copy-btn')) return;
    var speak = meta.querySelector('.notes-speak-btn');
    var word = speak ? (speak.getAttribute('data-word') || '') : '';
    if (!word) {
        var title = item.querySelector('.notes-item-head > span');
        word = title ? (title.textContent || '') : '';
    }
    if (!word) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-outline notes-copy-btn';
    btn.textContent = '复制';
    btn.title = '复制笔记';
    btn.setAttribute('aria-label', '复制笔记');
    btn.setAttribute('data-word', word);
    btn.addEventListener('click', function (ev) {
        notesCopyItem(ev, word);
    });
    if (speak && speak.parentNode === meta) meta.insertBefore(btn, speak.nextSibling);
    else meta.appendChild(btn);
}

function notesCopySync() {
    var items = document.querySelectorAll('#notesList .notes-item');
    for (var i = 0; i < items.length; i++) notesCopyEnsureOne(items[i]);
}

(function () {
    if (typeof renderNotesList !== 'function') return;
    var orig = renderNotesList;
    renderNotesList = function () {
        orig.apply(this, arguments);
        notesCopySync();
    };
})();

function notesCopyInit() {
    notesCopySync();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', notesCopyInit);
} else {
    notesCopyInit();
}