// 单词笔记卡片：把写了笔记的单词画成一张可保存的图片（单词、音标、词性、释义、笔记）。

var NOTES_CARD_MAX = 40;
var NOTES_CARD_NOTE_MAX = 240;

function notesCardCollect() {
    var list = [], keys = Object.keys(wordNotes || {}), i, k, note, entry;
    for (i = 0; i < keys.length; i++) {
        k = keys[i];
        note = wordNotes[k];
        if (typeof note !== 'string' || !note.trim()) continue;
        entry = null;
        if (typeof vocabulary !== 'undefined' && vocabulary) {
            entry = vocabulary.find(function(v) { return v.word === k; }) || vocabulary.find(function(v) { return v.word === String(k).toLowerCase(); }) || null;
        }
        list.push({
            word: String(k),
            note: note.trim(),
            phonetic: entry && entry.phonetic ? entry.phonetic : '',
            pos: entry && entry.pos ? entry.pos : '',
            definition: entry && entry.definition ? entry.definition : ''
        });
    }
    list.sort(function(a, b) { return a.word.localeCompare(b.word); });
    return list;
}

function notesCardWrap(ctx, text, maxWidth) {
    var lines = [], line = '', chars = String(text || '').split(''), i;
    for (i = 0; i < chars.length; i++) {
        if (chars[i] === '\n') { lines.push(line); line = ''; continue; }
        if (line && ctx.measureText(line + chars[i]).width > maxWidth) {
            lines.push(line);
            line = chars[i];
        } else {
            line += chars[i];
        }
    }
    if (line || !lines.length) lines.push(line);
    return lines;
}

function notesCardDraw(words) {
    var shown = words.slice(0, NOTES_CARD_MAX);
    var W = 400, padX = 24, tileW = W - padX * 2, innerX = padX + 16, innerW = tileW - 32;
    var headerH = 112, footerH = 48, gap = 10;
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    var defFont = poemSkinFont(13, false), items = [], y, i, total, line, h, noteText;
    var pal = poemSkinPalette('zhuyin');

    ctx.font = defFont;
    for (i = 0; i < shown.length; i++) {
        noteText = shown[i].note;
        if (noteText.length > NOTES_CARD_NOTE_MAX) noteText = noteText.slice(0, NOTES_CARD_NOTE_MAX) + '…';
        line = '笔记：' + noteText;
        items.push({
            w: shown[i],
            defLines: shown[i].definition ? notesCardWrap(ctx, shown[i].definition, innerW) : [],
            noteLines: notesCardWrap(ctx, line, innerW)
        });
        items[i].h = 48 + 18 * (items[i].defLines.length + items[i].noteLines.length);
    }
    y = headerH + 12;
    for (i = 0; i < items.length; i++) {
        items[i].y = y;
        y += items[i].h + gap;
    }
    total = items.length ? (y - gap) + footerH : headerH + footerH;
    canvas.width = W;
    canvas.height = total;

    poemSkinBg(ctx, W, total, pal);
    poemSkinFrame(ctx, W, total, pal);
    poemSkinSeal(ctx, W - 54, 24, 26, '记', pal);

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.soft;
    ctx.font = poemSkinFont(12, true);
    ctx.fillText('单词笔记卡片', W / 2, 34);
    ctx.fillStyle = pal.ink;
    ctx.font = poemSkinFont(22, true);
    ctx.fillText('我的单词笔记', W / 2, 64);
    ctx.font = poemSkinFont(12, false);
    ctx.fillStyle = pal.soft;
    ctx.fillText('共 ' + words.length + ' 条笔记', W / 2, 88);
    poemSkinDivider(ctx, W / 2 - 50, 96, 100, pal);

    for (i = 0; i < items.length; i++) {
        var item = items[i], w = item.w, ty = item.y, x = innerX, wordText, bound, h2;
        poemSkinTile(ctx, padX, ty, tileW, item.h, 10, pal);

        bound = padX + tileW - 12;
        ctx.textAlign = 'left';
        ctx.font = poemSkinFont(18, true);
        wordText = litCardFit(ctx, w.word, bound - x);
        ctx.fillStyle = pal.ink;
        ctx.fillText(wordText, x, ty + 27);
        x += ctx.measureText(wordText).width + 8;
        if (w.phonetic) {
            ctx.font = poemSkinFont(12, false);
            wordText = litCardFit(ctx, w.phonetic, bound - x);
            if (x + ctx.measureText(wordText).width <= bound) {
                ctx.fillStyle = pal.soft;
                ctx.fillText(wordText, x, ty + 26);
                x += ctx.measureText(wordText).width + 8;
            }
        }
        if (w.pos) {
            ctx.font = poemSkinFont(11, false);
            wordText = litCardFit(ctx, w.pos, bound - x);
            if (x + ctx.measureText(wordText).width <= bound) {
                ctx.fillStyle = pal.accent;
                ctx.fillText(wordText, x, ty + 25);
            }
        }

        ctx.font = defFont;
        ctx.fillStyle = pal.ink;
        for (h2 = 0; h2 < item.defLines.length; h2++) {
            ctx.fillText(litCardFit(ctx, item.defLines[h2], innerW), innerX, ty + 46 + h2 * 18);
        }
        ctx.fillStyle = pal.note;
        for (h2 = 0; h2 < item.noteLines.length; h2++) {
            ctx.fillText(litCardFit(ctx, item.noteLines[h2], innerW), innerX, ty + 52 + (item.defLines.length + h2) * 18);
        }
    }

    ctx.textAlign = 'center';
    ctx.font = poemSkinFont(11, false);
    ctx.fillStyle = pal.soft;
    var d = new Date();
    var dateText = d.getFullYear() + '-' + litCardPad(d.getMonth() + 1) + '-' + litCardPad(d.getDate());
    if (words.length > NOTES_CARD_MAX) {
        ctx.fillText('共 ' + words.length + ' 条笔记，卡片只画了前 ' + NOTES_CARD_MAX + ' 条 · ' + dateText, W / 2, total - 20);
    } else {
        ctx.fillText('CET-6 词汇学习 · ' + dateText + ' · 共 ' + words.length + ' 条笔记', W / 2, total - 20);
    }
    return canvas;
}

function notesCardFileName() {
    return 'CET6_笔记卡片_' + notesBackupDate() + '.png';
}

function notesCardSave(canvas) {
    var name = notesCardFileName();
    try {
        canvas.toBlob(function(blob) {
            var file;
            if (!blob) { showToast('生成失败', 'error'); return; }
            function download() {
                var url = URL.createObjectURL(blob), a = document.createElement('a');
                a.href = url;
                a.download = name;
                a.click();
                setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
                showToast('笔记卡片已保存', 'success');
            }
            if (navigator.share && navigator.canShare) {
                file = new File([blob], name, { type: 'image/png' });
                if (navigator.canShare({ files: [file] })) {
                    navigator.share({ files: [file], title: 'CET-6 单词笔记卡片' }).then(function() {
                        showToast('笔记卡片已分享', 'success');
                    }).catch(function(err) {
                        if (err && err.name === 'AbortError') return;
                        download();
                    });
                    return;
                }
            }
            download();
        }, 'image/png');
    } catch (e) {
        showToast('生成失败', 'error');
    }
}

function notesCardReset() {
    var box = $('notesCardBox'), btn = $('notesCardBtn');
    if (box) { box.style.display = 'none'; box.innerHTML = ''; }
    if (btn) btn.textContent = '笔记卡片';
}

function notesCardToggle() {
    var box = $('notesCardBox'), btn = $('notesCardBtn');
    var words, canvas, img, save;
    if (!box || !btn) return;
    if (box.style.display !== 'none') { notesCardReset(); return; }
    words = notesCardCollect();
    if (!words.length) { showToast('还没有单词笔记，先给单词写点笔记吧', 'info'); return; }
    canvas = notesCardDraw(words);
    box.innerHTML = '';
    img = document.createElement('img');
    img.className = 'report-card-img';
    img.alt = '单词笔记卡片';
    img.src = canvas.toDataURL('image/png');
    box.appendChild(img);
    save = document.createElement('button');
    save.type = 'button';
    save.className = 'btn btn-primary btn-sm';
    save.textContent = '保存图片';
    save.onclick = function() { notesCardSave(canvas); };
    box.appendChild(save);
    box.style.display = '';
    btn.textContent = '收起卡片';
    if (words.length > NOTES_CARD_MAX) showToast('卡片只画了前 ' + NOTES_CARD_MAX + ' 条笔记', 'info');
}