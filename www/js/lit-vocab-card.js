'use strict';

/* ============ 诗词页生词卡片：把一篇作品的待学词汇画成一张可保存的图片 ============ */

var LIT_CARD_MAX = 60;

function litCardPad(n) {
    return (n < 10 ? '0' : '') + n;
}

function litCardRound(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

/* 按测量宽度逐字折行（中英混排通用） */
function litCardWrap(ctx, text, maxWidth) {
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

function litCardFit(ctx, text, maxWidth) {
    text = String(text || '');
    if (ctx.measureText(text).width <= maxWidth) return text;
    while (text.length > 1 && ctx.measureText(text + '…').width > maxWidth) text = text.slice(0, -1);
    return text + '…';
}

/* 一篇作品里还没掌握的词汇（待学 + 错词），按译文出现顺序 */
function litCardWords(work) {
    if (!work) return [];
    return litAnalyze(work).words.filter(function(w) { return w.status !== 'mastered'; });
}

/* 画生词卡片：橄榄绿渐变底，每个词一块白色圆角卡片 */
function litCardDraw(work) {
    var words = litCardWords(work), shown = words.slice(0, LIT_CARD_MAX);
    var W = 400, padX = 24, tileW = W - padX * 2, innerX = padX + 16, innerW = tileW - 32;
    var headerH = 112, footerH = 48, gap = 10;
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    var defFont = '13px sans-serif', items = [], y, i, total, line, h, wrong;

    ctx.font = defFont;
    for (i = 0; i < shown.length; i++) {
        line = (shown[i].entry && shown[i].entry.definition) ? shown[i].entry.definition : '（暂无释义）';
        items.push({ w: shown[i], lines: litCardWrap(ctx, line, innerW) });
    }
    y = headerH + 12;
    for (i = 0; i < items.length; i++) {
        h = 46 + items[i].lines.length * 18;
        items[i].y = y;
        items[i].h = h;
        y += h + gap;
    }
    total = items.length ? (y - gap) + footerH : headerH + footerH;
    canvas.width = W;
    canvas.height = total;

    var grad = ctx.createLinearGradient(0, 0, 0, total);
    grad.addColorStop(0, '#5a6b3a');
    grad.addColorStop(1, '#8a9a63');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, total);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('生词卡片', W / 2, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(litCardFit(ctx, '《' + (work.title || '未命名') + '》', tileW), W / 2, 64);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    wrong = 0;
    for (i = 0; i < words.length; i++) if (words[i].status === 'wrong') wrong++;
    ctx.fillText(litCardFit(ctx, (work.author ? work.author + ' · ' : '') + '待学 ' + words.length + ' 词' + (wrong ? '（错词 ' + wrong + '）' : ''), tileW), W / 2, 88);

    for (i = 0; i < items.length; i++) {
        var item = items[i], w = item.w, ty = item.y, rightX = padX + tileW - 12, pill, pillW, pillX, countText, x, wordText, bound;
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        litCardRound(ctx, padX, ty, tileW, item.h, 12);
        ctx.fill();

        ctx.font = '11px sans-serif';
        pill = w.status === 'wrong' ? '错词' : '待学';
        pillW = ctx.measureText(pill).width + 14;
        pillX = rightX - pillW;
        ctx.fillStyle = w.status === 'wrong' ? '#fbe3da' : '#e8eedd';
        litCardRound(ctx, pillX, ty + 10, pillW, 18, 9);
        ctx.fill();
        ctx.fillStyle = w.status === 'wrong' ? '#a8483a' : '#4f6234';
        ctx.textAlign = 'center';
        ctx.fillText(pill, pillX + pillW / 2, ty + 23);

        countText = w.count > 1 ? '×' + w.count : '';
        ctx.fillStyle = '#7a7f72';
        ctx.textAlign = 'right';
        if (countText) ctx.fillText(countText, pillX - 8, ty + 23);

        bound = pillX - (countText ? ctx.measureText(countText).width + 8 : 0) - 8;
        x = innerX;
        ctx.textAlign = 'left';
        ctx.font = 'bold 18px sans-serif';
        wordText = litCardFit(ctx, w.word, bound - x);
        ctx.fillStyle = '#2f3a24';
        ctx.fillText(wordText, x, ty + 27);
        x += ctx.measureText(wordText).width + 8;
        if (w.entry && w.entry.phonetic) {
            ctx.font = '12px sans-serif';
            wordText = litCardFit(ctx, w.entry.phonetic, bound - x);
            if (x + ctx.measureText(wordText).width <= bound) {
                ctx.fillStyle = '#6f7568';
                ctx.fillText(wordText, x, ty + 26);
                x += ctx.measureText(wordText).width + 8;
            }
        }
        if (w.entry && w.entry.pos) {
            ctx.font = '11px sans-serif';
            wordText = litCardFit(ctx, w.entry.pos, bound - x);
            if (x + ctx.measureText(wordText).width <= bound) {
                ctx.fillStyle = '#5a6b3a';
                ctx.fillText(wordText, x, ty + 25);
            }
        }

        ctx.font = defFont;
        ctx.fillStyle = '#4a4f45';
        for (h = 0; h < item.lines.length; h++) {
            ctx.fillText(litCardFit(ctx, item.lines[h], innerW), innerX, ty + 46 + h * 18);
        }
    }

    ctx.textAlign = 'center';
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    var d = new Date();
    var dateText = d.getFullYear() + '-' + litCardPad(d.getMonth() + 1) + '-' + litCardPad(d.getDate());
    if (words.length > LIT_CARD_MAX) {
        ctx.fillText('共 ' + words.length + ' 个待学词，卡片只画了前 ' + LIT_CARD_MAX + ' 个 · ' + dateText, W / 2, total - 20);
    } else {
        ctx.fillText('CET-6 词汇学习 · ' + dateText + ' · 共 ' + words.length + ' 词', W / 2, total - 20);
    }
    return canvas;
}

function litCardFileName(work) {
    var d = new Date();
    var title = String((work && work.title) || '未命名').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 24);
    return 'CET6_生词卡片_' + title + '_' + d.getFullYear() + litCardPad(d.getMonth() + 1) + litCardPad(d.getDate()) + '.png';
}

/* 保存流程和分享卡片一样：能系统分享就分享，否则下载图片 */
function litCardSave(canvas, work) {
    var name = litCardFileName(work);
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
                showToast('生词卡片已保存', 'success');
            }
            if (navigator.share && navigator.canShare) {
                file = new File([blob], name, { type: 'image/png' });
                if (navigator.canShare({ files: [file] })) {
                    navigator.share({ files: [file], title: 'CET-6 生词卡片' }).then(function() {
                        showToast('生词卡片已分享', 'success');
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

function litCardReset() {
    var box = $('litCardBox'), btn = $('litCardBtn');
    if (box) { box.style.display = 'none'; box.innerHTML = ''; }
    if (btn) btn.textContent = '生词卡片';
}

function litToggleVocabCard() {
    var box = $('litCardBox'), btn = $('litCardBtn'), work = litFind(litCurrentId);
    var info, canvas, img, save;
    if (!box || !btn || !work) return;
    if (box.style.display !== 'none') { litCardReset(); return; }
    info = litAnalyze(work);
    if (!info.words.length) { showToast('本文还没有可导出的六级词汇，请先翻译', 'info'); return; }
    if (!litCardWords(work).length) { showToast('本文词汇已全部掌握，没有待学词', 'info'); return; }
    canvas = litCardDraw(work);
    box.innerHTML = '';
    img = document.createElement('img');
    img.className = 'report-card-img';
    img.alt = '《' + (work.title || '未命名') + '》生词卡片';
    img.src = canvas.toDataURL('image/png');
    box.appendChild(img);
    save = document.createElement('button');
    save.type = 'button';
    save.className = 'btn btn-primary btn-sm';
    save.textContent = '保存图片';
    save.onclick = function() { litCardSave(canvas, work); };
    box.appendChild(save);
    box.style.display = '';
    btn.textContent = '收起卡片';
}