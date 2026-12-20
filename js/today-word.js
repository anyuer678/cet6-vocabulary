'use strict';

/* ============ 今日一词：背诵页顶部按日期轮换展示一个词，未掌握的优先 ============ */

var todayWordCurrent = null;
var todayWordShownKey = null;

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

function todayWordPickDate(words, mastered, dayNumber, dateKey, offset) {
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
    var idx = (((dayNumber + (offset || 0)) % pool.length) + pool.length) % pool.length;
    todayWordCurrent = pool[idx];
    var bar = $('todayWordBar');
    if (bar) {
        $('todayWordDate').textContent = dateKey || '';
        $('todayWordText').textContent = todayWordCurrent.word || '';
        $('todayWordPhonetic').textContent = todayWordCurrent.phonetic || '';
        $('todayWordPos').textContent = todayWordCurrent.pos || '';
        $('todayWordDef').textContent = todayWordCurrent.definition || '';
        bar.style.display = '';
        todayWordFavUpdate();
        todayWordResetUpdate(dateKey);
    }
    return todayWordCurrent;
}

/* 本机记当天手动换了几个词：{date: 'YYYY-MM-DD', count: N}，换天即失效 */
var TODAY_WORD_SWAP_KEY = 'cet6_today_word_swap';

function todayWordSwapRead(dateKey) {
    try {
        var raw = localStorage.getItem(TODAY_WORD_SWAP_KEY);
        if (!raw) return 0;
        var saved = JSON.parse(raw);
        if (!saved || saved.date !== dateKey) return 0;
        var n = parseInt(saved.count, 10);
        return (isFinite(n) && n > 0) ? n : 0;
    } catch (e) {
        return 0;
    }
}

function todayWordSwapSave(dateKey, count) {
    try {
        localStorage.setItem(TODAY_WORD_SWAP_KEY, JSON.stringify({ date: dateKey, count: count }));
    } catch (e) {}
}

/* 按日期选词：优先从还没掌握的词里按天轮换，全部掌握后从整个词库轮换；当天手动换过则顺延 */
function todayWordPick(words, mastered, date) {
    var d = date || new Date();
    var key = todayWordDateKey(d);
    return todayWordPickDate(words, mastered, todayWordDayNumber(d), key, todayWordSwapRead(key));
}

function renderTodayWord(date) {
    var bar = $('todayWordBar');
    if (!bar) return;
    if (typeof vocabulary === 'undefined' || !vocabulary || !vocabulary.length) {
        todayWordCurrent = null;
        todayWordShownKey = null;
        bar.style.display = 'none';
        return;
    }
    todayWordPick(vocabulary, (typeof masteredWords !== 'undefined' ? masteredWords : []), date);
    todayWordShownKey = todayWordDateKey(date || new Date());
}

/* 跨天自动刷新：卡片日期不是今天就按新的一天重新选词并提示，返回是否刷新过 */
function todayWordCheckDate(nowDate) {
    var d = nowDate || new Date();
    var key = todayWordDateKey(d);
    if (!todayWordShownKey || todayWordShownKey === key) return false;
    renderTodayWord(d);
    if (!todayWordCurrent || !todayWordCurrent.word) return false;
    if (typeof showToast === 'function') showToast('新的一天，今日一词换成了 ' + todayWordCurrent.word, 'info');
    return true;
}

/* 应用一直开着跨过零点：每分钟查一次，切回页面或窗口获得焦点时也查一次 */
function todayWordAutoStart() {
    setInterval(function() { todayWordCheckDate(); }, 60000);
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden) todayWordCheckDate();
    });
    window.addEventListener('focus', function() { todayWordCheckDate(); });
}

function todayWordOpen() {
    if (todayWordCurrent && todayWordCurrent.word && typeof showWordDetail === 'function') {
        showWordDetail(todayWordCurrent.word);
    }
}

/* 「发音」：朗读当前卡片上的今日单词，不打开详情弹窗 */
function todayWordSpeak() {
    if (todayWordCurrent && todayWordCurrent.word && typeof speakWord === 'function') {
        speakWord(todayWordCurrent.word);
    }
}

/* 「换一个」：当天顺延到词池里的下一个词，并记下次数，同一天刷新不变 */
function todayWordSwap() {
    if (typeof vocabulary === 'undefined' || !vocabulary || !vocabulary.length) return;
    var d = new Date();
    var key = todayWordDateKey(d);
    todayWordSwapSave(key, todayWordSwapRead(key) + 1);
    renderTodayWord(d);
    if (todayWordCurrent && todayWordCurrent.word && typeof showToast === 'function') {
        showToast('已换到 ' + todayWordCurrent.word, 'info');
    }
}

/* 刷新「收藏」按钮的文字和样式，跟着当前今日单词是否已收藏走 */
function todayWordFavUpdate() {
    var btn = $('todayWordFav');
    if (!btn) return;
    var fav = false;
    if (todayWordCurrent && todayWordCurrent.word && typeof favoriteWords !== 'undefined' && favoriteWords) {
        fav = favoriteWords.indexOf(todayWordCurrent.word) !== -1;
    }
    btn.textContent = fav ? '已收藏' : '收藏';
    btn.className = fav ? 'today-word-swap today-word-fav-on' : 'today-word-swap';
    btn.title = fav ? '把今日单词移出收藏' : '把今日单词加入收藏';
}

/* 「收藏」：把当前卡片上的今日单词加入或取消收藏，不打开详情弹窗 */
function todayWordFav() {
    if (!todayWordCurrent || !todayWordCurrent.word) return;
    if (typeof favoriteWords === 'undefined' || !favoriteWords || typeof saveData !== 'function') return;
    var word = todayWordCurrent.word;
    var idx = favoriteWords.indexOf(word);
    if (idx === -1) {
        favoriteWords.push(word);
        saveData();
        if (typeof showToast === 'function') showToast('已收藏 ' + word, 'success');
    } else {
        favoriteWords.splice(idx, 1);
        saveData();
        if (typeof showToast === 'function') showToast('已取消收藏 ' + word, 'info');
    }
    todayWordFavUpdate();
}

/* 刷新「还原」按钮：当天换过词才显示，没换过隐藏 */
function todayWordResetUpdate(dateKey) {
    var btn = $('todayWordReset');
    if (!btn) return;
    var todayKey = todayWordDateKey(new Date());
    var swapped = (!dateKey || dateKey === todayKey) && todayWordSwapRead(todayKey) > 0;
    btn.style.display = swapped ? '' : 'none';
}

/* 「还原」：清掉当天换词次数，回到按日期轮换的今日原词，不打开详情弹窗 */
function todayWordReset() {
    if (typeof vocabulary === 'undefined' || !vocabulary || !vocabulary.length) return;
    var d = new Date();
    var key = todayWordDateKey(d);
    if (todayWordSwapRead(key) <= 0) return;
    try {
        localStorage.removeItem(TODAY_WORD_SWAP_KEY);
    } catch (e) {}
    renderTodayWord(d);
    if (todayWordCurrent && todayWordCurrent.word && typeof showToast === 'function') {
        showToast('已回到今日原词 ' + todayWordCurrent.word, 'info');
    }
}

/* 接在单词弹窗关闭钩子后面：弹窗里改过收藏，卡片按钮跟着刷新 */
(function() {
    var prev = typeof onWordDetailClosed === 'function' ? onWordDetailClosed : null;
    window.onWordDetailClosed = function() {
        if (prev) prev();
        todayWordFavUpdate();
    };
})();

renderTodayWord();
todayWordAutoStart();