// 单词详情弹窗笔记复制：弹窗「我的笔记」标题行右侧有「复制」按钮，已有笔记时显示，点一下把这条笔记文本复制到剪贴板。
// 优先 navigator.clipboard，失败回退临时文本框选中复制；不改 js/app.js、弹窗 HTML 与 js/wd-note.js。

function wdNoteCopyNorm(note) {
    return String(note || '').trim();
}

function wdNoteCopyCurrent() {
    var word = (typeof wdNoteCurrent === 'function') ? wdNoteCurrent() : '';
    var note = '';
    if (word && typeof getWordNote === 'function') note = getWordNote(word) || '';
    return { word: word, note: note };
}

function wdNoteCopyFallback(text) {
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

function wdNoteCopyText(text, done) {
    if (typeof wordCopyText === 'function') {
        wordCopyText(text, done);
        return;
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            navigator.clipboard.writeText(text).then(function () {
                done(true);
            }, function () {
                done(wdNoteCopyFallback(text));
            });
            return;
        } catch (e) {}
    }
    done(wdNoteCopyFallback(text));
}

function wdNoteCopyClick(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (ev && ev.preventDefault) ev.preventDefault();
    var cur = wdNoteCopyCurrent();
    var text = wdNoteCopyNorm(cur.note);
    if (!cur.word || !text) return;
    var word = cur.word;
    wdNoteCopyText(text, function (ok) {
        if (typeof showToast !== 'function') return;
        if (ok) showToast('已复制 ' + word + ' 的笔记', 'success');
        else showToast('复制失败，请手动长按复制', 'error');
    });
}

function wdNoteCopyEnsure() {
    var block = document.getElementById('wdNoteBlock');
    if (!block && typeof wdNoteEnsure === 'function') block = wdNoteEnsure();
    if (!block) return null;
    var head = block.querySelector('.wd-note-head');
    if (!head) {
        var title = block.querySelector('.wd-note-title');
        if (!title) return null;
        head = document.createElement('div');
        head.className = 'wd-note-head';
        block.insertBefore(head, title);
        head.appendChild(title);
    }
    var btn = document.getElementById('wdNoteCopyBtn');
    if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'wdNoteCopyBtn';
        btn.className = 'wd-note-speak-btn wd-note-copy-btn';
        btn.textContent = '复制';
        btn.title = '复制笔记';
        btn.setAttribute('aria-label', '复制笔记');
        btn.addEventListener('click', wdNoteCopyClick);
    }
    var speakBtn = document.getElementById('wdNoteSpeakBtn');
    if (speakBtn && speakBtn.parentNode === head) {
        if (btn.parentNode !== head || btn.previousElementSibling !== speakBtn) head.insertBefore(btn, speakBtn.nextSibling);
    } else if (btn.parentNode !== head) {
        head.appendChild(btn);
    }
    return btn;
}

function wdNoteCopySync() {
    var cur = wdNoteCopyCurrent();
    var note = wdNoteCopyNorm(cur.note);
    var btn = wdNoteCopyEnsure();
    if (!btn) return;
    if (!cur.word || !note) {
        if (btn.parentNode) btn.parentNode.removeChild(btn);
    }
}

(function () {
    if (typeof wdNoteSync !== 'function') return;
    var orig = wdNoteSync;
    wdNoteSync = function () {
        orig();
        wdNoteCopySync();
    };
})();

function wdNoteCopyInit() {
    wdNoteCopySync();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wdNoteCopyInit);
} else {
    wdNoteCopyInit();
}