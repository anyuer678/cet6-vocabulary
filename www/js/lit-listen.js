/* 诗词页听音默写：播放一句英文朗读，把句中的六级词写下来。复用 litLemma / litClozeIsBlank / litClozeNorm / addErrorWord。 */

var litListenList = null;
var litListenIdx = 0;
var litListenChecked = false;
var litListenDone = false;
var litListenCorrect = 0;
var litListenTotal = 0;
var litListenWrong = [];
var litListenCurWrong = [];
var litListenLast = [];

function litListenQueue(work) {
    var out = [], re = new RegExp(LIT_TOKEN_RE.source, 'g');
    for (var i = 0; i < work.zh.length; i++) {
        if (!work.en[i]) continue;
        re.lastIndex = 0;
        var m, tokens = [];
        while ((m = re.exec(work.en[i])) !== null) {
            if (litClozeIsBlank(m[0])) tokens.push({ lemma: litLemma(m[0]), surface: m[0] });
        }
        if (tokens.length) out.push({ line: i, tokens: tokens });
    }
    return out;
}

function litListenReset() {
    litListenIdx = 0;
    litListenChecked = false;
    litListenDone = false;
    litListenCorrect = 0;
    litListenTotal = 0;
    litListenWrong = [];
    litListenCurWrong = [];
    litListenLast = [];
}

function litOpenListen() {
    var work = litFind(litCurrentId);
    if (!work || litJob) return;
    litListenList = litListenQueue(work);
    if (!litListenList.length) { showToast('本文还没有可听写的六级词汇，请先翻译', 'info'); return; }
    litListenReset();
    litView = 'listen';
    renderLiterature();
    window.scrollTo(0, 0);
    litListenPlay();
}

function litCloseListen() {
    litView = 'read';
    renderLiterature();
    window.scrollTo(0, 0);
}

function litListenPlay() {
    var work = litFind(litCurrentId);
    if (!work || !litListenList || !litListenList[litListenIdx]) return;
    var text = work.en[litListenList[litListenIdx].line] || '';
    if (text) speakWord(text);
}

function litListenGrade(got, tok) {
    var v = litClozeNorm(got);
    if (!v) return 'bad';
    if (v === litClozeNorm(tok.surface) || v === litClozeNorm(tok.lemma)) return 'ok';
    return 'bad';
}

function litListenReadValues() {
    var inputs = document.querySelectorAll('#litListen .lit-listen-input'), vals = [];
    for (var i = 0; i < inputs.length; i++) vals.push(inputs[i].value);
    return vals;
}

function litListenCheck() {
    if (litListenChecked || litListenDone) return;
    var item = litListenList[litListenIdx];
    if (!item) return;
    var vals = litListenReadValues(), i, tok, res;
    litListenLast = vals;
    litListenCurWrong = [];
    var sentenceOk = 0;
    for (i = 0; i < item.tokens.length; i++) {
        tok = item.tokens[i];
        res = litListenGrade(vals[i], tok);
        litListenTotal++;
        if (res === 'ok') {
            litListenCorrect++;
            sentenceOk++;
        } else {
            if (litListenCurWrong.indexOf(tok.lemma) === -1) litListenCurWrong.push(tok.lemma);
            if (litListenWrong.indexOf(tok.lemma) === -1) litListenWrong.push(tok.lemma);
            if (litWordIndex[tok.lemma]) addErrorWord(litWordIndex[tok.lemma]);
        }
    }
    litListenChecked = true;
    litRenderListen();
    if (litListenCurWrong.length) {
        updateStats();
        showToast('这一句答对 ' + sentenceOk + ' / ' + item.tokens.length + ' 个词，答错的词已加入错词本', sentenceOk === item.tokens.length ? 'success' : 'info');
    } else {
        showToast('这一句全部答对', 'success');
    }
}

function litListenNext() {
    if (!litListenChecked) return;
    if (litListenIdx < litListenList.length - 1) {
        litListenIdx++;
        litListenChecked = false;
        litListenLast = [];
        litListenCurWrong = [];
        litRenderListen();
        litListenPlay();
    } else {
        litListenDone = true;
        litRenderListen();
        window.scrollTo(0, 0);
    }
}

function litListenRedo() {
    litListenReset();
    litRenderListen();
    litListenPlay();
}

function litListenAnswerChip(lemma, surface) {
    var chip = litEl('span', 'lit-blank-fix', '应为 ' + surface);
    chip.onclick = function() { showWordDetail(lemma); };
    return chip;
}

function litRenderListen() {
    var work = litFind(litCurrentId);
    if (!work) { litView = 'shelf'; renderLiterature(); return; }
    if (!litListenList) litListenList = litListenQueue(work);
    var body = $('litListenBody');
    body.innerHTML = '';
    $('litListenTitle').textContent = '听音默写';

    if (litListenDone) {
        $('litListenSummary').textContent = '《' + work.title + '》 · 听写完成';
        var card = litEl('div', 'lit-listen-zh');
        var allOk = litListenCorrect === litListenTotal;
        card.textContent = '共 ' + litListenList.length + ' 句、' + litListenTotal + ' 个词，答对 ' + litListenCorrect + ' 个' + (allOk ? '，全部正确。' : '。');
        body.appendChild(card);
        if (litListenWrong.length) {
            body.appendChild(litEl('div', 'font-medium mb-2 mt-3', '答错的词（已加入错词本）'));
            var review = litEl('div', 'lit-cloze-review');
            for (var k = 0; k < litListenWrong.length; k++) {
                review.appendChild(litVocabRow({ word: litListenWrong[k], entry: litWordIndex[litListenWrong[k]], count: 1, status: litStatus(litListenWrong[k]) }));
            }
            body.appendChild(review);
        }
        var btnRow = litEl('div', 'lit-listen-btns');
        var redo = litEl('button', 'btn btn-primary btn-sm', '重来');
        redo.id = 'litListenRedoBtn';
        redo.onclick = litListenRedo;
        btnRow.appendChild(redo);
        var back = litEl('button', 'btn btn-outline btn-sm', '返回阅读');
        back.onclick = litCloseListen;
        btnRow.appendChild(back);
        body.appendChild(btnRow);
        return;
    }

    var item = litListenList[litListenIdx];
    $('litListenSummary').textContent = '《' + work.title + '》 · 第 ' + (litListenIdx + 1) + ' / ' + litListenList.length + ' 句';
    body.appendChild(litEl('div', 'lit-hint', '点「播放朗读」听这一句英文，把句中的六级词依次写下来；中文译文仅供参考'));
    body.appendChild(litEl('div', 'lit-listen-zh', work.zh[item.line] || ''));

    var rows = litEl('div', 'lit-listen-rows');
    for (var i = 0; i < item.tokens.length; i++) {
        var tok = item.tokens[i];
        var row = litEl('div', 'lit-listen-row');
        row.appendChild(litEl('span', 'lit-listen-no', '第 ' + (i + 1) + ' 个词'));
        var input = document.createElement('input');
        input.type = 'text';
        input.className = 'lit-blank lit-listen-input';
        input.setAttribute('data-lemma', tok.lemma);
        input.setAttribute('data-answer', tok.surface);
        input.setAttribute('autocomplete', 'off');
        input.setAttribute('autocapitalize', 'off');
        input.setAttribute('autocorrect', 'off');
        input.setAttribute('spellcheck', 'false');
        input.maxLength = tok.surface.length + 8;
        input.style.width = Math.max(6, tok.surface.length + 3) + 'ch';
        if (litListenChecked) {
            input.value = litListenLast[i] || '';
            input.readOnly = true;
            var res = litListenGrade(input.value, tok);
            input.className += ' ' + res;
            row.appendChild(input);
            if (res === 'bad') row.appendChild(litListenAnswerChip(tok.lemma, tok.surface));
        } else {
            input.onkeydown = (function() {
                return function(e) {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    if (litListenChecked) litListenNext();
                    else litListenCheck();
                };
            })();
            row.appendChild(input);
        }
        rows.appendChild(row);
    }
    body.appendChild(rows);

    var btns = litEl('div', 'lit-listen-btns');
    var play = litEl('button', 'btn btn-primary btn-sm', '播放朗读');
    play.id = 'litListenPlayBtn';
    play.onclick = litListenPlay;
    btns.appendChild(play);
    if (!litListenChecked) {
        var check = litEl('button', 'btn btn-outline btn-sm', '检查');
        check.id = 'litListenCheckBtn';
        check.onclick = litListenCheck;
        btns.appendChild(check);
    } else {
        var next = litEl('button', 'btn btn-primary btn-sm', (litListenIdx < litListenList.length - 1) ? '下一句' : '完成');
        next.id = 'litListenNextBtn';
        next.onclick = litListenNext;
        btns.appendChild(next);
    }
    body.appendChild(btns);

    if (!litListenChecked) {
        var first = body.querySelector('.lit-listen-input');
        if (first) first.focus();
    }
}