'use strict';

/* ============ 最近查看：记录在单词弹窗里查过的词，词典页可以按「最近查看」筛选 ============ */

var RECENT_WORDS_KEY = 'cet6_recent_words';
var RECENT_WORDS_MAX = 50;

/* 读出记录：最新的在前，去重、去掉无效条目 */
function recentWordsLoad() {
    try {
        var data = JSON.parse(localStorage.getItem(RECENT_WORDS_KEY) || '[]');
        if (!Array.isArray(data)) return [];
        var out = [], seen = {}, i, word, item;
        for (i = 0; i < data.length; i++) {
            item = data[i];
            word = item && typeof item === 'object' ? item.word : (typeof item === 'string' ? item : '');
            if (!word || seen[word]) continue;
            seen[word] = true;
            out.push({ word: word, time: (item && item.time) || 0 });
        }
        return out.slice(0, RECENT_WORDS_MAX);
    } catch (e) {
        return [];
    }
}

function recentWordsSave(list) {
    try {
        localStorage.setItem(RECENT_WORDS_KEY, JSON.stringify(list));
        return true;
    } catch (e) {
        return false;
    }
}

/* 查过一次就记一笔：再查同一个词只是提到最前面，总数最多 50 个 */
function recentWordsRecord(word) {
    if (!word) return;
    var list = recentWordsLoad().filter(function(item) { return item.word !== word; });
    list.unshift({ word: word, time: Date.now() });
    recentWordsSave(list.slice(0, RECENT_WORDS_MAX));
}

function recentWordsGet() {
    return recentWordsLoad().map(function(item) { return item.word; });
}

/* 词典页「最近查看」排序用：词 → 名次（越小越新） */
function recentWordsOrder() {
    var list = recentWordsLoad(), map = {}, i;
    for (i = 0; i < list.length; i++) map[list[i].word] = i;
    return map;
}

function recentWordsCount() {
    return recentWordsLoad().length;
}

function recentWordsClear() {
    try {
        localStorage.removeItem(RECENT_WORDS_KEY);
    } catch (e) {}
}

/* 只删一个词的查看记录，其余顺序不变；删到没有时直接清掉存储 */
function recentWordsRemove(word) {
    if (!word) return false;
    var list = recentWordsLoad();
    var kept = list.filter(function(item) { return item.word.toLowerCase() !== String(word).toLowerCase(); });
    if (kept.length === list.length) return false;
    if (!kept.length) recentWordsClear();
    else recentWordsSave(kept);
    return true;
}