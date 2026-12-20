// 笔记页随机回顾记录：记下最近随机回顾过的词（本机 cet6_notes_recall，最新在前、去重、最多 20 条），
// 「回顾记录」按钮展开/收起面板，点词打开详情弹窗；不改 js/app.js。

var NOTES_RECALL_HISTORY_KEY = 'cet6_notes_recall';
var NOTES_RECALL_HISTORY_MAX = 20;

function notesRecallHistoryGet() {
    try {
        var raw = localStorage.getItem(NOTES_RECALL_HISTORY_KEY);
        var arr = raw ? JSON.parse(raw) : [];
        var list = [], seen = {}, i, w;
        if (!Array.isArray(arr)) return [];
        for (i = 0; i < arr.length && list.length < NOTES_RECALL_HISTORY_MAX; i++) {
            w = typeof arr[i] === 'string' ? arr[i].trim() : '';
            if (!w || seen[w]) continue;
            seen[w] = true;
            list.push(w);
        }
        return list;
    } catch (e) {
        return [];
    }
}

function notesRecallHistorySave(list) {
    try {
        if (!list.length) localStorage.removeItem(NOTES_RECALL_HISTORY_KEY);
        else localStorage.setItem(NOTES_RECALL_HISTORY_KEY, JSON.stringify(list));
    } catch (e) {}
}

function notesRecallHistoryAdd(word) {
    word = String(word || '').trim();
    if (!word) return false;
    var list = notesRecallHistoryGet(), out = [word], i;
    for (i = 0; i < list.length && out.length < NOTES_RECALL_HISTORY_MAX; i++) {
        if (list[i] !== word) out.push(list[i]);
    }
    notesRecallHistorySave(out);
    if (notesRecallHistoryVisible()) notesRecallHistoryRender();
    return true;
}

function notesRecallHistoryClear() {
    notesRecallHistorySave([]);
    notesRecallHistoryRender();
    if (typeof showToast === 'function') showToast('已清空回顾记录', 'info');
}

function notesRecallHistoryOpen(word) {
    if (typeof showWordDetail === 'function') showWordDetail(word);
    if (typeof showToast === 'function') showToast('回顾 ' + word, 'info');
    return word;
}

function notesRecallHistoryVisible() {
    var box = document.getElementById('notesRecallHistory');
    return !!(box && box.style.display !== 'none');
}

function notesRecallHistoryRender() {
    var box = document.getElementById('notesRecallHistory');
    if (!box) return;
    var list = notesRecallHistoryGet(), i, head, title, clearBtn, row, chip;
    box.innerHTML = '';
    if (!list.length) {
        box.style.display = 'none';
        return;
    }
    head = document.createElement('div');
    head.className = 'notes-recall-history-head';
    title = document.createElement('span');
    title.className = 'notes-recall-history-title';
    title.textContent = '最近回顾 ' + list.length + ' 个词';
    head.appendChild(title);
    clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'btn btn-ghost btn-sm notes-recall-history-clear';
    clearBtn.textContent = '清空记录';
    clearBtn.addEventListener('click', notesRecallHistoryClear);
    head.appendChild(clearBtn);
    box.appendChild(head);
    row = document.createElement('div');
    row.className = 'notes-recall-history-row';
    for (i = 0; i < list.length; i++) {
        chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'filter-chip notes-recall-history-word';
        chip.setAttribute('data-word', list[i]);
        chip.textContent = list[i];
        chip.addEventListener('click', (function(w) {
            return function() { notesRecallHistoryOpen(w); };
        })(list[i]));
        row.appendChild(chip);
    }
    box.appendChild(row);
}

function notesRecallHistoryToggle() {
    var box = document.getElementById('notesRecallHistory');
    if (!box) return false;
    if (notesRecallHistoryVisible()) {
        box.style.display = 'none';
        return false;
    }
    if (!notesRecallHistoryGet().length) {
        if (typeof showToast === 'function') showToast('还没有回顾记录', 'info');
        return false;
    }
    notesRecallHistoryRender();
    box.style.display = '';
    return true;
}

/* 包一层随机回顾：抽到词就记进列表；原函数缺失时保持原样 */
(function() {
    if (typeof notesRecallRandom !== 'function') return;
    var orig = notesRecallRandom;
    notesRecallRandom = function() {
        var w = orig.apply(this, arguments);
        if (w) notesRecallHistoryAdd(w);
        return w;
    };
})();