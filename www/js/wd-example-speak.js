// 单词详情弹窗例句朗读：例句框右上角有「读」按钮，点一下只朗读这一条例句，再点停止并还原。
// TTS 链路与 speakWord() 一致：安卓内置 AndroidTts 优先，Web Speech 兜底，口音与语速沿用 cet6_accent / cet6_rate。

var wdExampleSpeakState = { text: '', speaking: false, token: 0 };

function wdExampleSpeakUpdateBtn() {
    var btn = document.getElementById('wdExampleSpeakBtn');
    if (!btn) return;
    var speaking = wdExampleSpeakState.speaking;
    btn.textContent = speaking ? '停止' : '读';
    btn.title = speaking ? '停止朗读例句' : '朗读例句';
    btn.setAttribute('aria-label', speaking ? '停止朗读例句' : '朗读例句');
    btn.setAttribute('aria-pressed', speaking ? 'true' : 'false');
    if (speaking) btn.classList.add('speaking');
    else btn.classList.remove('speaking');
}

function wdExampleSpeakStop() {
    var was = wdExampleSpeakState.speaking;
    wdExampleSpeakState.speaking = false;
    wdExampleSpeakState.text = '';
    wdExampleSpeakState.token++;
    if (was) {
        try {
            if ('speechSynthesis' in window && window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel();
        } catch (e) {}
        try {
            if (window.AndroidTts && typeof window.AndroidTts.stop === 'function') window.AndroidTts.stop();
        } catch (e) {}
    }
    wdExampleSpeakUpdateBtn();
}

function wdExampleSpeakAndroid(text) {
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

function wdExampleSpeakPlay(text) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 500);
    if (!text) return false;
    if (wdExampleSpeakAndroid(text)) return true;
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') {
        if (typeof showToast === 'function') showToast('发音不可用：TTS 未就绪', 'error');
        return false;
    }
    var token = ++wdExampleSpeakState.token;
    var accent = localStorage.getItem('cet6_accent') || 'en-us';
    var rate = Math.round(parseInt(localStorage.getItem('cet6_rate') || '75') * 1.65);
    try { window.speechSynthesis.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(text);
    u.lang = accent;
    u.rate = rate / 165;
    u.pitch = 1;
    try {
        var voices = window.speechSynthesis.getVoices();
        var enVoice = voices.find(function (v) { return v.lang && v.lang.startsWith(accent.split('-')[0]); });
        if (enVoice) u.voice = enVoice;
    } catch (e) {}
    function done() {
        if (token !== wdExampleSpeakState.token) return;
        wdExampleSpeakState.speaking = false;
        wdExampleSpeakState.text = '';
        wdExampleSpeakUpdateBtn();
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

function wdExampleSpeakClick(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (ev && ev.preventDefault) ev.preventDefault();
    var el = document.getElementById('wdExample');
    if (!el) return;
    var text = el.getAttribute('data-tap-example') || '';
    if (!text.replace(/\s+/g, '')) return;
    if (wdExampleSpeakState.speaking) {
        wdExampleSpeakStop();
        if (typeof showToast === 'function') showToast('已停止朗读', 'info');
        return;
    }
    wdExampleSpeakState.speaking = true;
    wdExampleSpeakState.text = text;
    wdExampleSpeakUpdateBtn();
    if (!wdExampleSpeakPlay(text)) {
        wdExampleSpeakState.speaking = false;
        wdExampleSpeakState.text = '';
        wdExampleSpeakState.token++;
        wdExampleSpeakUpdateBtn();
    }
}

function wdExampleSpeakWrap(el) {
    var p = el.parentNode;
    if (p && p.classList && p.classList.contains('wd-example-wrap')) return p;
    var wrap = document.createElement('div');
    wrap.className = 'wd-example-wrap';
    p.insertBefore(wrap, el);
    wrap.appendChild(el);
    return wrap;
}

function wdExampleSpeakSync(el) {
    if (!el) return;
    var text = el.getAttribute('data-tap-example') || '';
    var hasText = !!text.replace(/\s+/g, '');
    var wrap = wdExampleSpeakWrap(el);
    var btn = document.getElementById('wdExampleSpeakBtn');
    if (wdExampleSpeakState.speaking) wdExampleSpeakStop();
    if (!hasText) {
        if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
        wrap.classList.remove('wd-example-has-speak');
        return;
    }
    if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'wdExampleSpeakBtn';
        btn.className = 'wd-example-speak-btn';
        btn.addEventListener('click', wdExampleSpeakClick);
    }
    if (btn.parentNode !== wrap) wrap.appendChild(btn);
    wrap.classList.add('wd-example-has-speak');
    wdExampleSpeakUpdateBtn();
}

(function () {
    if (typeof setExampleText !== 'function') return;
    var orig = setExampleText;
    setExampleText = function (el, text, prefix) {
        orig(el, text, prefix);
        if (el && el.id === 'wdExample') wdExampleSpeakSync(el);
    };
})();

(function () {
    var prev = typeof onWordDetailClosed === 'function' ? onWordDetailClosed : null;
    window.onWordDetailClosed = function () {
        if (prev) prev();
        wdExampleSpeakStop();
    };
})();

function wdExampleSpeakInit() {
    var el = document.getElementById('wdExample');
    if (el && el.getAttribute('data-tap-example')) wdExampleSpeakSync(el);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wdExampleSpeakInit);
} else {
    wdExampleSpeakInit();
}