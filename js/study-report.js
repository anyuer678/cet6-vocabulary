'use strict';

/* ============ 学习报告：本周 / 本月的学习量、新掌握、错词，可生成分享卡片 ============ */

/* 已掌握数的按天快照：{ 'YYYY-MM-DD': 当天最高的已掌握数 } */
var REPORT_MASTERED_KEY = 'cet6_daily_mastered';
var reportMode = 'week';

function reportPad(n) {
    return (n < 10 ? '0' : '') + n;
}

/* 本地日历日 YYYY-MM-DD */
function reportDayKey(d) {
    return d.getFullYear() + '-' + reportPad(d.getMonth() + 1) + '-' + reportPad(d.getDate());
}

function reportRead(key) {
    try {
        var value = JSON.parse(localStorage.getItem(key) || '{}');
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (e) {
        return {};
    }
}

/* 本周 = 周一到今天，本月 = 1 号到今天；prevStart 是上一个同样长度的区间（上周 / 上月同期）的起点 */
function reportRange(mode, now) {
    var end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var start = new Date(end), prevStart, days;
    if (mode === 'month') {
        start.setDate(1);
        prevStart = new Date(start.getFullYear(), start.getMonth() - 1, 1);
    } else {
        start.setDate(end.getDate() - ((end.getDay() + 6) % 7));
        prevStart = new Date(start);
        prevStart.setDate(prevStart.getDate() - 7);
    }
    days = Math.round((end - start) / 86400000) + 1;
    return { mode: mode, start: start, end: end, days: days, prevStart: prevStart };
}

function reportDayList(start, count) {
    var out = [], i, d;
    for (i = 0; i < count; i++) {
        d = new Date(start);
        d.setDate(d.getDate() + i);
        out.push(d);
    }
    return out;
}

/* 某一天的学习量；今天的历史可能还没写进去，所以和今天的计数取大 */
function reportLearned(d, history) {
    var count = history[reportDayKey(d)] || 0;
    if (reportDayKey(d) === reportDayKey(new Date()) && typeof todayLearned === 'number') count = Math.max(count, todayLearned);
    return count;
}

function reportSum(list, history) {
    var total = 0, i;
    for (i = 0; i < list.length; i++) total += reportLearned(list[i], history);
    return total;
}

/* 每次保存学习数据时记一笔：当天已掌握数的最高值 */
function recordDailyMastered() {
    var log = reportRead(REPORT_MASTERED_KEY), key = reportDayKey(new Date()), n = masteredWords.length;
    if ((log[key] || 0) >= n) return;
    log[key] = n;
    try { localStorage.setItem(REPORT_MASTERED_KEY, JSON.stringify(log)); } catch (e) {}
}

/* 一个区间内的全部统计 */
function reportCollect(range) {
    var history = reportRead('cet6_daily_history'), log = reportRead(REPORT_MASTERED_KEY), checkins = reportRead('cet6_checkin');
    var days = reportDayList(range.start, range.days), startKey = reportDayKey(range.start), endKey = reportDayKey(range.end);
    var out = { days: [], learned: 0, activeDays: 0, checkins: 0, newWrong: 0, wrongTotal: errorWords.length, max: 0, bestCount: 0, bestKey: '',
        prevLearned: 0, gain: null, logStart: '', todayMastered: typeof todayMastered === 'number' ? todayMastered : 0 };
    var i, key, count, logKeys, base = null, latest = null, from = range.start.getTime(), to = range.end.getTime() + 86400000, t;
    for (i = 0; i < days.length; i++) {
        key = reportDayKey(days[i]);
        count = reportLearned(days[i], history);
        out.days.push({ key: key, count: count });
        out.learned += count;
        if (count > 0) out.activeDays++;
        if (checkins[key]) out.checkins++;
        if (count > out.max) { out.max = count; out.bestCount = count; out.bestKey = key; }
    }
    out.prevLearned = reportSum(reportDayList(range.prevStart, range.days), history);
    // 期间新加入错词本的词
    for (i = 0; i < errorWords.length; i++) {
        t = errorWords[i].time ? new Date(errorWords[i].time).getTime() : 0;
        if (t >= from && t < to) out.newWrong++;
    }
    // 新掌握 = 区间内最后一次快照 − 区间开始前的最后一次快照
    logKeys = Object.keys(log).sort();
    if (logKeys.length) out.logStart = logKeys[0];
    for (i = 0; i < logKeys.length; i++) {
        if (logKeys[i] < startKey) base = log[logKeys[i]];
        else if (logKeys[i] <= endKey) latest = log[logKeys[i]];
    }
    if (base !== null && latest !== null) out.gain = Math.max(0, latest - base);
    return out;
}

function reportTitle(range) {
    function part(d) { return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
    return part(range.start) + ' – ' + part(range.end) + '（' + (range.mode === 'week' ? '周一到今天' : '月初到今天') + '，共 ' + range.days + ' 天）';
}

function reportCompare(cur, prev, label) {
    if (cur === prev) return '和' + label + '持平';
    return '比' + label + (cur > prev ? '多 ' : '少 ') + Math.abs(cur - prev) + ' 词';
}

/* 一句小结，文案是自编的 */
function reportInsight(data, range) {
    var best = '';
    if (!data.learned) return '这段时间还没有学习记录，今天先背几个词吧';
    if (data.bestKey) best = '，最多的一天是 ' + (+data.bestKey.slice(5, 7)) + ' 月 ' + (+data.bestKey.slice(8, 10)) + ' 日（' + data.bestCount + ' 词）';
    return '共学习 ' + data.learned + ' 词，日均 ' + Math.round(data.learned / range.days) + ' 词，' + data.activeDays + ' / ' + range.days + ' 天有学习记录' + best;
}

/* 柱子下面的标注：周报写星期（getDay 周日为 0），月报只写 1、8、15、22、29 日 */
function reportLabel(key, mode) {
    var day = +key.slice(8, 10);
    if (mode === 'week') return '日一二三四五六'[new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, day).getDay()];
    return (day - 1) % 7 === 0 ? String(day) : '';
}

function srEl(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
}

function reportCell(num, label) {
    var cell = srEl('div', 'report-cell');
    cell.appendChild(srEl('div', 'report-num', num));
    cell.appendChild(srEl('div', 'report-label', label));
    return cell;
}

function reportMasteredCell(data) {
    if (data.gain !== null) return reportCell(String(data.gain), '新掌握');
    if (data.logStart) return reportCell(String(data.todayMastered), '今日新掌握');
    return reportCell('0', '新掌握');
}

function renderStudyReport() {
    var body = $('reportBody'), range, data, grid, chart, col, wrap, bar, i, note;
    if (!body) return;
    range = reportRange(reportMode, new Date());
    data = reportCollect(range);
    $('reportChipWeek').classList.toggle('active', reportMode === 'week');
    $('reportChipMonth').classList.toggle('active', reportMode === 'month');
    body.innerHTML = '';
    body.appendChild(srEl('div', 'text-xs text-gray-500 mb-3', reportTitle(range)));
    grid = srEl('div', 'report-grid');
    grid.appendChild(reportCell(String(data.learned), '学习（词）'));
    grid.appendChild(reportMasteredCell(data));
    grid.appendChild(reportCell(String(data.newWrong), '新进错词'));
    grid.appendChild(reportCell(String(data.checkins), '打卡（天）'));
    body.appendChild(grid);
    body.appendChild(srEl('div', 'text-sm text-gray-500 mt-3', reportInsight(data, range)));
    note = reportCompare(data.learned, data.prevLearned, reportMode === 'week' ? '上周同期' : '上月同期') + '；错词本现有 ' + data.wrongTotal + ' 个词';
    if (data.gain === null) note += data.logStart ? '；新掌握的按天记录从 ' + data.logStart + ' 开始，之前的没有记录' : '；新掌握从现在开始按天记录';
    body.appendChild(srEl('div', 'text-xs text-gray-400 mt-1', note));
    chart = srEl('div', 'report-chart');
    for (i = 0; i < data.days.length; i++) {
        col = srEl('div', 'report-col' + (data.days[i].key === reportDayKey(new Date()) ? ' report-today' : ''));
        col.title = data.days[i].key + '：' + data.days[i].count + ' 词';
        wrap = srEl('span', 'report-bar-wrap');
        bar = srEl('span', 'report-bar' + (data.days[i].count ? '' : ' report-zero'));
        bar.style.height = Math.max(4, Math.round(data.days[i].count / (data.max || 1) * 100)) + '%';
        wrap.appendChild(bar);
        col.appendChild(wrap);
        col.appendChild(srEl('span', 'report-label', reportLabel(data.days[i].key, reportMode)));
        chart.appendChild(col);
    }
    body.appendChild(chart);
}

/* 圆角矩形路径：沿用 app.js 里的 roundRect */
function reportRound(ctx, x, y, w, h, r) {
    if (typeof roundRect === 'function') { roundRect(ctx, x, y, w, h, r); return; }
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

/* 分享卡片：画法和现有的统计卡片一致（渐变底、圆角块） */
function reportDrawCard(range, data) {
    var canvas = document.createElement('canvas'), W = 400, H = 470, ctx, grad, tiles, i, x, bw, bh;
    canvas.width = W;
    canvas.height = H;
    ctx = canvas.getContext('2d');
    grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#6366f1');
    grad.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('CET-6 学习' + (range.mode === 'week' ? '周报' : '月报'), W / 2, 48);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(reportTitle(range), W / 2, 72);

    tiles = [[String(data.learned), '学习（词）'], [data.gain !== null ? String(data.gain) : String(data.todayMastered), data.gain !== null ? '新掌握' : '今日新掌握'],
        [String(data.newWrong), '新进错词'], [String(data.checkins), '打卡（天）']];
    for (i = 0; i < tiles.length; i++) {
        x = 30 + i * 85;
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        reportRound(ctx, x, 96, 75, 76, 12);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText(tiles[i][0], x + 37.5, 138);
        ctx.font = '11px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillText(tiles[i][1], x + 37.5, 158);
    }

    ctx.textAlign = 'left';
    ctx.font = '12px sans-serif';
    ctx.fillText('每日学习量' + (data.bestCount ? '，最多一天 ' + data.bestCount + ' 词' : ''), 30, 204);
    bw = 340 / data.days.length;
    for (i = 0; i < data.days.length; i++) {
        bh = Math.max(3, Math.round(data.days[i].count / (data.max || 1) * 112));
        ctx.fillStyle = i === data.days.length - 1 ? '#ffffff' : 'rgba(255,255,255,0.6)';
        reportRound(ctx, 30 + i * bw + bw * 0.2, 332 - bh, Math.max(2, bw * 0.6), bh, 3);
        ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(30, 334, 340, 1);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(reportCompare(data.learned, data.prevLearned, range.mode === 'week' ? '上周同期' : '上月同期') + ' · 错词本现有 ' + data.wrongTotal + ' 个', 30, 372);
    ctx.textAlign = 'center';
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('CET-6 词汇学习', W / 2, H - 24);
    return canvas;
}

function reportCardName() {
    var d = new Date();
    return 'CET6_学习' + (reportMode === 'week' ? '周报' : '月报') + '_' + d.getFullYear() + reportPad(d.getMonth() + 1) + reportPad(d.getDate()) + '.png';
}

/* 保存流程和现有的统计卡片一样：能系统分享就分享，否则下载图片 */
function reportShare(canvas) {
    try {
        canvas.toBlob(function(blob) {
            var url, a, file;
            if (!blob) { showToast('生成失败', 'error'); return; }
            if (navigator.share && navigator.canShare) {
                file = new File([blob], reportCardName(), { type: 'image/png' });
                if (navigator.canShare({ files: [file] })) {
                    navigator.share({ files: [file], title: 'CET-6 学习报告' }).catch(function() {});
                    return;
                }
            }
            url = URL.createObjectURL(blob);
            a = document.createElement('a');
            a.href = url;
            a.download = reportCardName();
            a.click();
            showToast('分享卡片已保存', 'success');
        }, 'image/png');
    } catch (e) {
        showToast('生成失败', 'error');
    }
}

function reportToggleCard() {
    var box = $('reportCardBox'), range, canvas, img, save;
    var open = box.style.display === 'none';
    box.style.display = open ? '' : 'none';
    $('reportCardBtn').textContent = open ? '收起分享卡片' : '生成分享卡片';
    if (!open) return;
    range = reportRange(reportMode, new Date());
    canvas = reportDrawCard(range, reportCollect(range));
    box.innerHTML = '';
    img = document.createElement('img');
    img.className = 'report-card-img';
    img.alt = '学习报告分享卡片';
    img.src = canvas.toDataURL('image/png');
    box.appendChild(img);
    save = srEl('button', 'btn btn-primary btn-sm', '保存图片');
    save.type = 'button';
    save.onclick = function() { reportShare(canvas); };
    box.appendChild(save);
}

function reportSetMode(mode) {
    reportMode = mode;
    $('reportCardBox').style.display = 'none';
    $('reportCardBtn').textContent = '生成分享卡片';
    renderStudyReport();
}

recordDailyMastered();
renderStudyReport();
