'use strict';

/* ============ 今日一词：背诵页顶部按日期轮换展示一个词，未掌握的优先 ============ */

var todayWordCurrent = null;

function todayWordPad(n) {
    return (n < 10 ? '0' : '') + n;
}

/* 当地日期键 YYYY-MM-DD */
function todayWordDateKey(d) {
    return d.getFullYear() + '-' + todayWordPad(d.getMonth() + 1) + '-' + todayWordPad(d.getDate());
}

/* 当地日历日的序号，用来按天轮换（同一天永远同一个位置，第二天顺延） */
function todayWordDayNumber(d) {
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

function todayWordPickDate(words, mastered, dayNumber, dateKey) {
    if (!words || !words.length) {
        todayWordCurrent = null;
        return null;
    }
    var done = {};
    var i, item;
    mastered = mastered || [];
    for (i = 0; i < mastered.length; i++) done[mastered[i]] = true;
    var pool = [];
    for (i = 0; i < words.length; i++) {
        item = words[i];
        if (item && item.word && !done[item.word]) pool.push(item);
    }
    if (!pool.length) pool = words;
    var idx = ((dayNumber % pool.length) + pool.length) % pool.length;
    todayWordCurrent = pool[idx];
    var bar = $('todayWordBar');
    if (bar) {
        $('todayWordDate').textContent = dateKey || '';
        $('todayWordText').textContent = todayWordCurrent.word || '';
        $('todayWordPhonetic').textContent = todayWordCurrent.phonetic || '';
        $('todayWordPos').textContent = todayWordCurrent.pos || '';
        $('todayWordDef').textContent = todayWordCurrent.definition || '';
        bar.style.display = '';
    }
    return todayWordCurrent;
}

/* 按日期选词：优先从还没掌握的词里按天轮换，全部掌握后从整个词库轮换 */
function todayWordPick(words, mastered, date) {
    var d = date || new Date();
    return todayWordPickDate(words, mastered, todayWordDayNumber(d), todayWordDateKey(d));
}

function renderTodayWord(date) {
    var bar = $('todayWordBar');
    if (!bar) return;
    if (typeof vocabulary === 'undefined' || !vocabulary || !vocabulary.length) {
        todayWordCurrent = null;
        bar.style.display = 'none';
        return;
    }
    todayWordPick(vocabulary, (typeof masteredWords !== 'undefined' ? masteredWords : []), date);
}

function todayWordOpen() {
    if (todayWordCurrent && todayWordCurrent.word && typeof showWordDetail === 'function') {
        showWordDetail(todayWordCurrent.word);
    }
}

renderTodayWord();