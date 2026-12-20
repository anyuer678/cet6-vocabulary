// 单词详情弹窗笔记朗读：弹窗「我的笔记」标题行右侧有「读」按钮，点一下朗读这一条笔记，再点停止并还原。
// TTS 链路与笔记页朗读一致：安卓内置 AndroidTts 优先，Web Speech 兜底，中文用 zh-CN、英文沿用 cet6_accent，语速沿用 cet6_rate。

var wdNoteSpeakState = { word: '', text: '', speaking: false, token: 0 };

function wdNoteSpeakNorm(note) {
    return String(note || '').replace(/\s+/g, ' ').trim().slice(0, 500);
}

function wdNoteSpeakCurrent() {
    var word = (typeof wdNoteCurrent === 'function') ? wdNoteCurrent() : '';
    var note = '';
    if (word && typeof getWordNote === 'function') note = getWordNote(word) || '';
    return { word: word, note: note };
}

function wdNoteSpeakUpdateBtn() {
    var btn = document.getElementById('wdNoteSpeakBtn');
    if (!btn) return;
    var speaking = wdNoteSpeakState.speaking;
    btn.textContent = speaking ? '停止' : '读';
    btn.title = speaking ? '停止朗读笔记' : '朗读笔记';
    btn.setAttribute('aria-label', speaking ? '停止朗读笔记' : '朗读笔记');
    btn.setAttribute('aria-pressed', speaking ? 'true' : 'false');
    if (speaking) btn.classList.add('speaking');
    else btn.classList.remove('speaking');
}

function wdNoteSpeakStop() {
    var was = wdNoteSpeakState.speaking;
    wdNoteSpeakState.speaking = false;
    wdNoteSpeakState.word = '';
    wdNoteSpeakState.text = '';
    wdNoteSpeakState.token++;
    if (was) {
        try {
            if ('speechSynthesis' in window && window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel();
        } catch (e) {}
        try {
            if (window.AndroidTts && typeof window.AndroidTts.stop === 'function') window.AndroidTts.stop();
        } catch (e) {}
    }
    wdNoteSpeakUpdateBtn();
}

function wdNoteSpeakAndroid(text) {
    try {
        if (!window.AndroidTts || typeof window.AndroidTts.speak !== 'function') return false;
        var st = '';
        try { st = window.AndroidTts.getStatus ? window.AndroidTts.getStatus() : ''; } catch (e) {}
        if (st.indexOf('failed') === 0) {
            if (window.AndroidTts.speakLocal) {
                window.AndroidTts.speakLocal(String(text).slice(0, 500));
                return true;
            }
            return false;
        }
        var accent = localStorage.getItem('cet6_accent') || 'en-us';
        var rate = Math.round(parseInt(localStorage.getItem('cet6_rate') || '75') * 1.65);
        try { if (window.AndroidTts.setVoice) window.AndroidTts.setVoice(accent); } catch (e) {}
        try { if (window.AndroidTts.setRate) window.AndroidTts.setRate(rate); } catch (e) {}
        window.AndroidTts.speak(String(text).slice(0, 500));
        return true;
    } catch (e) {
        return false;
    }
}

function wdNoteSpeakPlay(text) {
    text = wdNoteSpeakNorm(text);
    if (!text) return false;
    if (wdNoteSpeakAndroid(text)) return true;
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') {
        if (typeof showToast === 'function') showToast('发音不可用：TTS 未就绪', 'error');
        return false;
    }
    var token = ++wdNoteSpeakState.token;
    var accent = localStorage.getItem('cet6_accent') || 'en-us';
    var rate = Math.round(parseInt(localStorage.getItem('cet6_rate') || '75') * 1.65);
    var cjk = /[\u3400-\u9fff]/.test(text);
    try { window.speechSynthesis.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(text);
    u.lang = cjk ? 'zh-CN' : accent;
    u.rate = cjk ? 0.95 : rate / 165;
    u.pitch = 1;
    if (!cjk) {
        try {
            var voices = window.speechSynthesis.getVoices();
            var enVoice = voices.find(function (v) { return v.lang && v.lang.startsWith(accent.split('-')[0]); });
            if (enVoice) u.voice = enVoice;
        } catch (e) {}
    }
    function done() {
        if (token !== wdNoteSpeakState.token) return;
        wdNoteSpeakState.speaking = false;
        wdNoteSpeakState.word = '';
        wdNoteSpeakState.text = '';
        wdNoteSpeakUpdateBtn();
    }
    u.onend = done;
    u.onerror = done;
    try {
        window.speechSynthesis.speak(u);
    } catch (e) {
        return false;
    }
    return true;
}

function wdNoteSpeakClick(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (ev && ev.preventDefault) ev.preventDefault();
    var cur = wdNoteSpeakCurrent();
    if (!cur.word || !cur.note) return;
    if (wdNoteSpeakState.speaking && wdNoteSpeakState.word === cur.word) {
        wdNoteSpeakStop();
        if (typeof showToast === 'function') showToast('已停止朗读', 'info');
        return;
    }
    wdNoteSpeakStop();
    wdNoteSpeakState.speaking = true;
    wdNoteSpeakState.word = cur.word;
    wdNoteSpeakState.text = wdNoteSpeakNorm(cur.note);
    wdNoteSpeakUpdateBtn();
    if (!wdNoteSpeakPlay(cur.note)) {
        if (wdNoteSpeakState.speaking) {
            wdNoteSpeakState.speaking = false;
            wdNoteSpeakState.word = '';
            wdNoteSpeakState.text = '';
            wdNoteSpeakState.token++;
            wdNoteSpeakUpdateBtn();
        }
    }
}

function wdNoteSpeakEnsure() {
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
    var btn = document.getElementById('wdNoteSpeakBtn');
    if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'wdNoteSpeakBtn';
        btn.className = 'wd-note-speak-btn';
        btn.addEventListener('click', wdNoteSpeakClick);
    }
    if (btn.parentNode !== head) head.appendChild(btn);
    return btn;
}

function wdNoteSpeakSync() {
    var cur = wdNoteSpeakCurrent();
    var note = wdNoteSpeakNorm(cur.note);
    if (wdNoteSpeakState.speaking && (wdNoteSpeakState.word !== cur.word || wdNoteSpeakState.text !== note)) wdNoteSpeakStop();
    var btn = wdNoteSpeakEnsure();
    if (!btn) return;
    if (!note) {
        if (wdNoteSpeakState.speaking) wdNoteSpeakStop();
        if (btn.parentNode) btn.parentNode.removeChild(btn);
        return;
    }
    wdNoteSpeakUpdateBtn();
}

(function () {
    if (typeof wdNoteSync !== 'function') return;
    var orig = wdNoteSync;
    wdNoteSync = function () {
        orig();
        wdNoteSpeakSync();
    };
})();

(function () {
    var prev = typeof onWordDetailClosed === 'function' ? onWordDetailClosed : null;
    window.onWordDetailClosed = function () {
        if (prev) prev();
        wdNoteSpeakStop();
    };
})();

function wdNoteSpeakInit() {
    wdNoteSpeakSync();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wdNoteSpeakInit);
} else {
    wdNoteSpeakInit();
}