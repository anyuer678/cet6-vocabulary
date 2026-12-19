// 生词表导出：在打印生词表预览层的范围选择基础上，把当前范围的词导出成本地 TXT 或 JSON 文件。
// 依赖 print-list.js 的 printListCollect / printListTitle / printListRangeLabel / printListDateText 与全局 printListRange、printListBlank。

function listExportDateText() {
    var d = new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
}

function listExportSlug(range) {
    if (range === 'favorite') return '已收藏';
    if (range === 'todo') return '待学词';
    return '错词本';
}

function listExportFileName(range, ext) {
    return 'CET6_' + listExportSlug(range) + '_' + listExportDateText() + '.' + ext;
}

function listExportItems(range) {
    return printListCollect(range);
}

function listExportText(range, items, blank) {
    var lines = [];
    lines.push(printListTitle(range));
    lines.push(printListDateText() + ' · ' + printListRangeLabel(range) + ' · 共 ' + items.length + ' 个词');
    lines.push('');
    for (var i = 0; i < items.length; i++) {
        var w = items[i];
        var line = (i + 1) + '. ' + w.word;
        if (w.phonetic) line += '  ' + w.phonetic;
        if (w.pos) line += '  ' + w.pos;
        if (!blank && w.definition) line += '  ' + w.definition;
        lines.push(line);
    }
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function listExportJson(range, items) {
    var words = [];
    for (var i = 0; i < items.length; i++) {
        words.push({
            word: items[i].word || '',
            phonetic: items[i].phonetic || '',
            pos: items[i].pos || '',
            definition: items[i].definition || ''
        });
    }
    var payload = {
        app: 'cet6-vocabulary',
        type: 'word-list',
        version: 1,
        range: range,
        rangeLabel: printListRangeLabel(range),
        exportedAt: new Date().toISOString(),
        count: words.length,
        words: words
    };
    return JSON.stringify(payload, null, 2);
}

function listExportDownload(name, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
}

function listExportRun(format) {
    var range = printListRange;
    var items = listExportItems(range);
    if (!items.length) {
        showToast('这个范围里还没有单词，换个范围再导出', 'info');
        return false;
    }
    try {
        if (format === 'json') {
            listExportDownload(listExportFileName(range, 'json'), listExportJson(range, items), 'application/json;charset=utf-8');
            showToast('已导出 JSON 文件（共 ' + items.length + ' 个词）', 'success');
        } else {
            listExportDownload(listExportFileName(range, 'txt'), listExportText(range, items, printListBlank), 'text/plain;charset=utf-8');
            showToast('已导出 TXT 文件（共 ' + items.length + ' 个词）', 'success');
        }
        return true;
    } catch (e) {
        showToast('导出失败，请重试', 'error');
        return false;
    }
}

function listExportAttach(overlay) {
    if (!overlay || overlay.querySelector('#listExportTxtBtn')) return;
    var rows = overlay.querySelectorAll('.print-list-toolbar-row');
    if (!rows.length) return;
    var row = rows[rows.length - 1];
    var txtBtn = document.createElement('button');
    txtBtn.className = 'print-list-btn';
    txtBtn.id = 'listExportTxtBtn';
    txtBtn.textContent = '导出 TXT';
    txtBtn.onclick = function() { listExportRun('txt'); };
    var jsonBtn = document.createElement('button');
    jsonBtn.className = 'print-list-btn';
    jsonBtn.id = 'listExportJsonBtn';
    jsonBtn.textContent = '导出 JSON';
    jsonBtn.onclick = function() { listExportRun('json'); };
    var closeBtn = overlay.querySelector('#printListCloseBtn');
    if (closeBtn && closeBtn.parentNode === row) {
        row.insertBefore(txtBtn, closeBtn);
        row.insertBefore(jsonBtn, closeBtn);
    } else {
        row.appendChild(txtBtn);
        row.appendChild(jsonBtn);
    }
}

(function() {
    if (typeof printListBuildOverlay !== 'function') return;
    var origBuild = printListBuildOverlay;
    printListBuildOverlay = function() {
        var overlay = origBuild.apply(this, arguments);
        listExportAttach(overlay);
        return overlay;
    };
})();