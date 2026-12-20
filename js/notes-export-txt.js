// 笔记页导出 TXT：把当前列表里每条笔记按「单词：笔记」一行一条拼成纯文本，下载成本地 .txt 文件。
// 带 UTF-8 BOM 与 CRLF，方便 Windows 记事本打开；不改 js/app.js。

function notesExportTxtDate() {
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
}

function notesExportTxtName() {
    return 'CET6_单词笔记_' + notesExportTxtDate() + '.txt';
}

function notesExportTxtLines() {
    if (typeof notesCopyAllBuild === 'function') return notesCopyAllBuild();
    var items = document.querySelectorAll('#notesList .notes-item');
    var lines = [], i, item, btn, word, note, text;
    for (i = 0; i < items.length; i++) {
        item = items[i];
        btn = item.querySelector('.notes-copy-btn') || item.querySelector('.notes-speak-btn');
        word = btn ? (btn.getAttribute('data-word') || '') : '';
        if (!word) {
            var title = item.querySelector('.notes-item-head > span');
            word = title ? String(title.textContent || '').trim() : '';
        }
        if (!word) continue;
        note = (typeof wordNotes === 'object' && wordNotes && wordNotes[word]) ? wordNotes[word] : '';
        text = String(note || '').trim().replace(/\s*\r?\n+\s*/g, ' ');
        if (!text) continue;
        lines.push(word + '：' + text);
    }
    return lines;
}

function notesExportTxtText(lines) {
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function notesExportTxtDownload(name, content) {
    var blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
}

function notesExportTxt() {
    var lines = notesExportTxtLines();
    if (!lines.length) return false;
    try {
        notesExportTxtDownload(notesExportTxtName(), notesExportTxtText(lines));
        if (typeof showToast === 'function') showToast('已导出 ' + lines.length + ' 条笔记', 'success');
        return true;
    } catch (e) {
        if (typeof showToast === 'function') showToast('导出失败，请重试', 'error');
        return false;
    }
}