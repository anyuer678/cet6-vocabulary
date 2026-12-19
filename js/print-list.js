// 打印生词表：把错词本 / 已收藏 / 待学词汇整理成一张白纸表格，浏览器打印时可以只打印这张表。
// 依赖 app.js 的全局变量 vocabulary、errorWords、masteredWords、favoriteWords，以及 showToast。

var printListRange = 'wrong';
var printListBlank = false;
var printListItems = [];

function printListRangeLabel(range) {
    if (range === 'favorite') return '已收藏';
    if (range === 'todo') return '待学（未掌握）';
    return '错词本';
}

function printListTitle(range) {
    if (range === 'favorite') return 'CET-6 收藏词表';
    if (range === 'todo') return 'CET-6 待学生词表';
    return 'CET-6 错词表';
}

function printListFindWord(word) {
    for (var i = 0; i < vocabulary.length; i++) {
        if (vocabulary[i].word === word) return vocabulary[i];
    }
    return null;
}

function printListEntry(w) {
    return {
        word: w.word || '',
        phonetic: w.phonetic || '',
        pos: w.pos || '',
        definition: w.definition || ''
    };
}

function printListCollect(range) {
    var list = [];
    var seen = {};
    if (range === 'wrong') {
        errorWords.forEach(function(w) {
            if (!w || !w.word || seen[w.word]) return;
            seen[w.word] = true;
            list.push(printListEntry(w));
        });
        list.sort(function(a, b) { return a.word < b.word ? -1 : (a.word > b.word ? 1 : 0); });
    } else if (range === 'favorite') {
        favoriteWords.forEach(function(word) {
            if (seen[word]) return;
            seen[word] = true;
            var full = printListFindWord(word);
            list.push(printListEntry(full || { word: word }));
        });
        list.sort(function(a, b) { return a.word < b.word ? -1 : (a.word > b.word ? 1 : 0); });
    } else if (range === 'todo') {
        var mastered = {};
        masteredWords.forEach(function(word) { mastered[word] = true; });
        vocabulary.forEach(function(w) {
            if (!w || !w.word || mastered[w.word] || seen[w.word]) return;
            seen[w.word] = true;
            list.push(printListEntry(w));
        });
    }
    return list;
}

function printListDateText() {
    var d = new Date();
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
}

function printListBuildOverlay() {
    var old = $('printListOverlay');
    if (old) return old;
    var overlay = document.createElement('div');
    overlay.id = 'printListOverlay';
    overlay.className = 'print-list-overlay';
    overlay.style.display = 'none';

    var toolbar = document.createElement('div');
    toolbar.className = 'print-list-toolbar';

    var row1 = document.createElement('div');
    row1.className = 'print-list-toolbar-row';
    var title = document.createElement('span');
    title.className = 'print-list-title';
    title.textContent = '打印生词表';
    var count = document.createElement('span');
    count.className = 'print-list-count';
    count.id = 'printListCount';
    row1.appendChild(title);
    row1.appendChild(count);
    toolbar.appendChild(row1);

    var row2 = document.createElement('div');
    row2.className = 'print-list-toolbar-row';
    var ranges = [['wrong', '错词本'], ['favorite', '已收藏'], ['todo', '待学']];
    ranges.forEach(function(item) {
        var chip = document.createElement('span');
        chip.className = 'print-list-chip';
        chip.setAttribute('data-range', item[0]);
        chip.textContent = item[1];
        chip.onclick = function() { printListSetRange(item[0]); };
        row2.appendChild(chip);
    });
    var label = document.createElement('label');
    label.className = 'print-list-blank-label';
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = 'printListBlankCheck';
    cb.onchange = function() { printListSetBlank(cb.checked); };
    label.appendChild(cb);
    label.appendChild(document.createTextNode('释义留空（默写自测）'));
    row2.appendChild(label);
    toolbar.appendChild(row2);

    var row3 = document.createElement('div');
    row3.className = 'print-list-toolbar-row';
    var printBtn = document.createElement('button');
    printBtn.className = 'print-list-btn print-list-btn-primary';
    printBtn.id = 'printListPrintBtn';
    printBtn.textContent = '打印';
    printBtn.onclick = function() { printListPrint(); };
    var closeBtn = document.createElement('button');
    closeBtn.className = 'print-list-btn';
    closeBtn.id = 'printListCloseBtn';
    closeBtn.textContent = '关闭';
    closeBtn.onclick = function() { printListClose(); };
    row3.appendChild(printBtn);
    row3.appendChild(closeBtn);
    toolbar.appendChild(row3);
    overlay.appendChild(toolbar);

    var scroll = document.createElement('div');
    scroll.className = 'print-list-scroll';
    var paper = document.createElement('div');
    paper.className = 'print-list-paper';
    var head = document.createElement('div');
    head.className = 'print-list-head';
    var h2 = document.createElement('h2');
    h2.id = 'printListTitle';
    var meta = document.createElement('p');
    meta.id = 'printListMeta';
    head.appendChild(h2);
    head.appendChild(meta);
    paper.appendChild(head);

    var table = document.createElement('table');
    table.className = 'print-list-table';
    table.id = 'printListTable';
    var thead = document.createElement('thead');
    var headRow = document.createElement('tr');
    ['#', '单词', '词性', '释义'].forEach(function(text) {
        var th = document.createElement('th');
        th.textContent = text;
        headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    var tbody = document.createElement('tbody');
    tbody.id = 'printListBody';
    table.appendChild(tbody);
    paper.appendChild(table);

    var empty = document.createElement('p');
    empty.className = 'print-list-empty';
    empty.id = 'printListEmpty';
    empty.textContent = '这个范围里还没有单词，换个范围试试。';
    empty.style.display = 'none';
    paper.appendChild(empty);
    scroll.appendChild(paper);
    overlay.appendChild(scroll);

    document.body.appendChild(overlay);
    return overlay;
}

function printListRender() {
    var overlay = printListBuildOverlay();
    printListItems = printListCollect(printListRange);
    var titleEl = $('printListTitle');
    var metaEl = $('printListMeta');
    var countEl = $('printListCount');
    var tbody = $('printListBody');
    var table = $('printListTable');
    var empty = $('printListEmpty');
    if (titleEl) titleEl.textContent = printListTitle(printListRange);
    if (metaEl) {
        metaEl.textContent = printListDateText() + ' · ' + printListRangeLabel(printListRange) + ' · 共 ' +
            printListItems.length + ' 个词' + (printListBlank ? ' · 释义已留空' : '');
    }
    if (countEl) countEl.textContent = '共 ' + printListItems.length + ' 个词';
    overlay.querySelectorAll('.print-list-chip').forEach(function(chip) {
        if (chip.getAttribute('data-range') === printListRange) chip.classList.add('active');
        else chip.classList.remove('active');
    });
    var cb = $('printListBlankCheck');
    if (cb) cb.checked = !!printListBlank;
    if (!tbody) return;

    tbody.textContent = '';
    printListItems.forEach(function(w, idx) {
        var tr = document.createElement('tr');
        var tdNum = document.createElement('td');
        tdNum.className = 'print-col-num';
        tdNum.textContent = String(idx + 1);
        tr.appendChild(tdNum);

        var tdWord = document.createElement('td');
        tdWord.className = 'print-col-word';
        var spanWord = document.createElement('span');
        spanWord.className = 'print-word';
        spanWord.textContent = w.word;
        tdWord.appendChild(spanWord);
        if (w.phonetic) {
            var ph = document.createElement('span');
            ph.className = 'print-phonetic';
            ph.textContent = w.phonetic;
            tdWord.appendChild(ph);
        }
        tr.appendChild(tdWord);

        var tdPos = document.createElement('td');
        tdPos.className = 'print-col-pos';
        tdPos.textContent = w.pos || '';
        tr.appendChild(tdPos);

        var tdDef = document.createElement('td');
        if (printListBlank) {
            var blank = document.createElement('span');
            blank.className = 'print-blank';
            tdDef.appendChild(blank);
        } else {
            tdDef.textContent = w.definition || '';
        }
        tr.appendChild(tdDef);
        tbody.appendChild(tr);
    });
    if (table) table.style.display = printListItems.length ? 'table' : 'none';
    if (empty) empty.style.display = printListItems.length ? 'none' : 'block';
}

function printListOpen(range) {
    printListRange = range || 'wrong';
    var overlay = printListBuildOverlay();
    overlay.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    printListRender();
}

function printListClose() {
    var overlay = $('printListOverlay');
    if (overlay) overlay.style.display = 'none';
    document.body.style.overflow = '';
}

function printListSetRange(range) {
    printListRange = range;
    printListRender();
}

function printListSetBlank(blank) {
    printListBlank = !!blank;
    printListRender();
}

function printListPrint() {
    if (!printListItems.length) {
        showToast('这个范围里还没有单词，换个范围再打印', 'info');
        return;
    }
    window.print();
}