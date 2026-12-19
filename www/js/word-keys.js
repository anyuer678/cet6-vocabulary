var wordKeysBound = false;

function wordKeysIsEditable(el) {
    if (!el) return false;
    var tag = el.tagName ? el.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
    return !!el.isContentEditable;
}

function wordKeysPopupOpen() {
    var popup = document.getElementById('wordDetailPopup');
    if (!popup) return false;
    return popup.style.display !== 'none' && getComputedStyle(popup).display !== 'none';
}

function wordKeysShow(word) {
    var orig = recentWordsRecord;
    recentWordsRecord = function() {};
    try {
        showWordDetail(word);
    } finally {
        recentWordsRecord = orig;
    }
}

function wordKeysMove(step) {
    if (typeof wdCurrentWord === 'undefined' || !wdCurrentWord) return;
    if (typeof recentWordsGet !== 'function') return;
    var list = recentWordsGet();
    var cur = list.indexOf(wdCurrentWord.word);
    if (cur === -1) return;
    var next = cur + step;
    if (next < 0) {
        showToast('已经是最新查看的词', 'info');
        return;
    }
    if (next >= list.length) {
        showToast('已经是最早查看的词', 'info');
        return;
    }
    wordKeysShow(list[next]);
}

function wordKeysOnKey(e) {
    if (!wordKeysPopupOpen()) return;
    if (wordKeysIsEditable(e.target)) return;
    var key = e.key;
    if (key !== 'Escape' && key !== 'Esc' && key !== 'ArrowLeft' && key !== 'ArrowRight') return;
    e.preventDefault();
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (key === 'Escape' || key === 'Esc') {
        closeWordDetail();
        return;
    }
    if (key === 'ArrowLeft') {
        wordKeysMove(1);
        return;
    }
    wordKeysMove(-1);
}

function wordKeysBind() {
    if (wordKeysBound) return;
    document.addEventListener('keydown', wordKeysOnKey, true);
    wordKeysBound = true;
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wordKeysBind);
} else {
    wordKeysBind();
}