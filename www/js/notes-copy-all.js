// 笔记页全部笔记复制：笔记页顶部「复制全部」按钮，把当前列表里每条笔记按「单词：笔记」一行一条复制到剪贴板。
// 优先 navigator.clipboard，失败回退临时文本框选中复制；不改 js/app.js。

function notesCopyAllFallback(text) {
    if (typeof notesCopyFallback === 'function') return notesCopyFallback(text);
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

function notesCopyAllText(text, done) {
    if (typeof notesCopyText === 'function') {
        notesCopyText(text, done);
        return;
    }
    if (typeof wordCopyText === 'function') {
        wordCopyText(text, done);
        return;
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            navigator.clipboard.writeText(text).then(function () {
                done(true);
            }, function () {
                done(notesCopyAllFallback(text));
            });
            return;
        } catch (e) {}
    }
    done(notesCopyAllFallback(text));
}

function notesCopyAllBuild() {
    var items = document.querySelectorAll('#notesList .notes-item');
    var lines = [], i, item, btn, word, note, text;
    for (i = 0; i < items.length; i++) {
        item = items[i];
        btn = item.querySelector('.notes-copy-btn') || item.querySelector('.notes-speak-btn');
        word = btn ? (btn.getAttribute('data-word') || '') : '';
        if (!word) {
            var title = item.querySelector('.notes-item-head > span');
            word = title ? String(title.textContent || '').trim() : '';
        }
        if (!word) continue;
        note = (typeof wordNotes === 'object' && wordNotes && wordNotes[word]) ? wordNotes[word] : '';
        text = String(note || '').trim().replace(/\s*\r?\n+\s*/g, ' ');
        if (!text) continue;
        lines.push(word + '：' + text);
    }
    return lines;
}

function notesCopyAll() {
    var lines = notesCopyAllBuild();
    if (!lines.length) return;
    var count = lines.length;
    notesCopyAllText(lines.join('\n'), function (ok) {
        if (typeof showToast !== 'function') return;
        if (ok) showToast('已复制 ' + count + ' 条笔记', 'success');
        else showToast('复制失败，请手动长按复制', 'error');
    });
}