// 单词笔记朗读：笔记页每条笔记右侧有「朗读」按钮，先读单词再读笔记，再点一次停止。
// TTS 链路与 speakWord() 保持一致：安卓内置 AndroidTts 优先，Web Speech 兜底，朗读语速与口音沿用 cet6_accent / cet6_rate。

var notesSpeakState = { word: '', speaking: false, token: 0 };

function notesSpeakNoteText(note) {
    return String(note || '').replace(/\s+/g, ' ').trim().slice(0, 300);
}

function notesSpeakHasCjk(text) {
    return /[\u3400-\u9fff]/.test(text);
}

function notesSpeakResetButtons() {
    var btns = document.querySelectorAll('.notes-speak-btn'), i;
    for (i = 0; i < btns.length; i++) {
        btns[i].textContent = '朗读';
        btns[i].classList.remove('speaking');
    }
}

function notesSpeakStop() {
    notesSpeakState.speaking = false;
    notesSpeakState.word = '';
    notesSpeakState.token++;
    try {
        if ('speechSynthesis' in window && window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel();
    } catch (e) {}
    notesSpeakResetButtons();
}

function notesSpeakAndroidSpeak(part) {
    try {
        if (!window.AndroidTts || typeof window.AndroidTts.speak !== 'function') return false;
        var st = '';
        try { st = window.AndroidTts.getStatus ? window.AndroidTts.getStatus() : ''; } catch (e) {}
        if (st.indexOf('failed') === 0) {
            if (window.AndroidTts.speakLocal) {
                window.AndroidTts.speakLocal(String(part).slice(0, 500));
                return true;
            }
            return false;
        }
        var accent = localStorage.getItem('cet6_accent') || 'en-us';
        var rate = Math.round(parseInt(localStorage.getItem('cet6_rate') || '75') * 1.65);
        try { if (window.AndroidTts.setVoice) window.AndroidTts.setVoice(accent); } catch (e) {}
        try { if (window.AndroidTts.setRate) window.AndroidTts.setRate(rate); } catch (e) {}
        window.AndroidTts.speak(String(part).slice(0, 500));
        return true;
    } catch (e) {
        return false;
    }
}

function notesSpeakPlay(word, note) {
    var parts = [String(word || '')], n = notesSpeakNoteText(note), i, token;
    if (n) parts.push(n);
    if (!parts[0]) return false;

    if (notesSpeakAndroidSpeak(parts[0])) {
        for (i = 1; i < parts.length; i++) notesSpeakAndroidSpeak(parts[i]);
        return true;
    }

    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance !== 'function') {
        if (typeof showToast === 'function') showToast('发音不可用：TTS 未就绪', 'error');
        return false;
    }

    try { window.speechSynthesis.cancel(); } catch (e) {}
    token = ++notesSpeakState.token;
    var idx = 0;
    var accent = localStorage.getItem('cet6_accent') || 'en-us';
    var rate = Math.round(parseInt(localStorage.getItem('cet6_rate') || '75') * 1.65);

    function next() {
        if (token !== notesSpeakState.token) return;
        if (idx >= parts.length) {
            notesSpeakState.speaking = false;
            notesSpeakState.word = '';
            notesSpeakResetButtons();
            return;
        }
        var text = parts[idx++], u = new SpeechSynthesisUtterance(text), cjk = notesSpeakHasCjk(text);
        u.lang = cjk ? 'zh-CN' : accent;
        u.rate = cjk ? 0.95 : rate / 165;
        u.pitch = 1;
        u.onend = next;
        u.onerror = next;
        try { window.speechSynthesis.speak(u); } catch (e) { next(); }
    }

    next();
    return true;
}

function notesSpeakItem(ev, word) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (ev && ev.preventDefault) ev.preventDefault();
    var btn = ev && ev.currentTarget ? ev.currentTarget : null;
    var note = (typeof wordNotes === 'object' && wordNotes && wordNotes[word]) ? wordNotes[word] : '';
    if (notesSpeakState.speaking && notesSpeakState.word === word) {
        notesSpeakStop();
        showToast('已停止朗读', 'info');
        return;
    }
    notesSpeakStop();
    if (!word) return;
    notesSpeakState.speaking = true;
    notesSpeakState.word = word;
    if (!btn) btn = document.querySelector('.notes-speak-btn');
    if (btn) { btn.textContent = '停止'; btn.classList.add('speaking'); }
    if (!notesSpeakPlay(word, note)) {
        notesSpeakState.speaking = false;
        notesSpeakState.word = '';
        notesSpeakResetButtons();
    }
}