var wordCopyBtnAdded = false;

function wordCopyFormat(w) {
    if (!w) return '';
    var parts = [];
    parts.push(w.word || '');
    if (w.phonetic) parts.push(w.phonetic);
    var tail = '';
    if (w.pos) tail += w.pos + ' ';
    tail += w.definition || '';
    tail = tail.replace(/\s+$/, '');
    if (tail) parts.push(tail);
    return parts.join(' ');
}

function wordCopyFallback(text) {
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

function wordCopyText(text, done) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            navigator.clipboard.writeText(text).then(function() {
                done(true);
            }, function() {
                done(wordCopyFallback(text));
            });
            return;
        } catch (e) {
        }
    }
    done(wordCopyFallback(text));
}

function wordCopyCurrent() {
    if (typeof wdCurrentWord === 'undefined' || !wdCurrentWord) return;
    var text = wordCopyFormat(wdCurrentWord);
    if (!text) return;
    var word = wdCurrentWord.word;
    wordCopyText(text, function(ok) {
        if (ok) {
            showToast('已复制 ' + word + ' 的释义', 'success');
        } else {
            showToast('复制失败，请手动长按复制', 'error');
        }
    });
}

function wordCopyEnsureBtn() {
    if (wordCopyBtnAdded) return;
    var favBtn = document.getElementById('wdFavBtn');
    if (!favBtn || !favBtn.parentNode) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'wdCopyBtn';
    btn.className = 'btn btn-outline btn-sm';
    btn.textContent = '复制';
    btn.addEventListener('click', wordCopyCurrent);
    favBtn.parentNode.insertBefore(btn, favBtn.nextSibling);
    wordCopyBtnAdded = true;
}

function wordCopyInit() {
    wordCopyEnsureBtn();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wordCopyInit);
} else {
    wordCopyInit();
}