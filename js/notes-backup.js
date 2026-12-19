// 单词笔记导出 / 导入：把 cet6_notes 存成本地 JSON 文件，换设备或备份时再导入合并。
// 只导出单词笔记本身，不含翻译服务的密钥等设置（cet6_ai_settings）。

function notesBackupDate() {
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
}

function notesBackupStamp() {
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

function notesBackupCleanWord(word) {
    var w = String(word == null ? '' : word).trim();
    if (!w || w.length > 60) return '';
    if (!/^[A-Za-z][A-Za-z' -]*$/.test(w)) return '';
    return w;
}

function notesBackupBuildPayload() {
    var keys = Object.keys(wordNotes).sort(), notes = {}, count = 0, i, k, v;
    for (i = 0; i < keys.length; i++) {
        k = notesBackupCleanWord(keys[i]);
        v = wordNotes[keys[i]];
        if (!k || typeof v !== 'string' || !v.trim()) continue;
        notes[k] = v.trim();
        count++;
    }
    return {
        app: 'cet6-vocabulary',
        type: 'word-notes',
        version: 1,
        exportedAt: notesBackupStamp(),
        count: count,
        notes: notes
    };
}

function notesBackupExport() {
    var payload = notesBackupBuildPayload();
    if (!payload.count) { showToast('还没有单词笔记可导出', 'info'); return; }
    var text = JSON.stringify(payload, null, 2);
    var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'CET6_单词笔记_' + notesBackupDate() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
    showToast('已导出 ' + payload.count + ' 条笔记', 'success');
}

function notesBackupParse(text) {
    var data;
    try {
        data = JSON.parse(String(text || '').replace(/^\uFEFF/, ''));
    } catch (e) {
        return { ok: false, error: '文件不是有效的 JSON' };
    }
    var raw = null, i, item;
    if (Array.isArray(data)) raw = data;
    else if (data && typeof data === 'object' && data.notes && typeof data.notes === 'object') raw = data.notes;
    else if (data && typeof data === 'object' && !Array.isArray(data)) raw = data;
    if (!raw) return { ok: false, error: '文件里没有找到单词笔记' };
    var notes = {}, skipped = 0, count = 0;
    if (Array.isArray(raw)) {
        for (i = 0; i < raw.length; i++) {
            item = raw[i];
            if (!item || typeof item !== 'object') { skipped++; continue; }
            var w = notesBackupCleanWord(item.word), t = typeof item.note === 'string' ? item.note.trim() : '';
            if (!w || !t) { skipped++; continue; }
            notes[w] = t.slice(0, 2000);
            count++;
        }
    } else {
        var keys = Object.keys(raw);
        for (i = 0; i < keys.length; i++) {
            var k = notesBackupCleanWord(keys[i]), v = raw[keys[i]];
            if (!k || typeof v !== 'string' || !v.trim()) { skipped++; continue; }
            notes[k] = v.trim().slice(0, 2000);
            count++;
        }
    }
    if (!count) return { ok: false, error: '文件里没有可用的笔记' };
    if (count > 5000) return { ok: false, error: '笔记条数过多（超过 5000 条）' };
    return { ok: true, notes: notes, count: count, skipped: skipped };
}

function notesBackupImportText(text) {
    var parsed = notesBackupParse(text);
    if (!parsed.ok) {
        showToast('导入失败：' + parsed.error, 'error');
        return { added: 0, skipped: 0, error: parsed.error };
    }
    var merged = {}, keys = Object.keys(wordNotes), i;
    for (i = 0; i < keys.length; i++) if (typeof wordNotes[keys[i]] === 'string') merged[keys[i]] = wordNotes[keys[i]];
    var added = 0, kept = 0, incoming = Object.keys(parsed.notes);
    for (i = 0; i < incoming.length; i++) {
        var w = incoming[i];
        if (merged[w] && merged[w].trim()) { kept++; continue; }
        merged[w] = parsed.notes[w];
        added++;
    }
    if (!added) {
        showToast('没有可导入的新笔记' + (kept ? '（' + kept + ' 条同词笔记已存在，保留本机内容）' : ''), 'info');
        return { added: 0, kept: kept, skipped: parsed.skipped };
    }
    try {
        localStorage.setItem('cet6_notes', JSON.stringify(merged));
    } catch (e) {
        showToast('导入失败：浏览器存储不可用', 'error');
        return { added: 0, kept: kept, skipped: parsed.skipped, error: '保存失败' };
    }
    wordNotes = merged;
    if (typeof renderNotesList === 'function') renderNotesList();
    showToast('已导入 ' + added + ' 条笔记' + (kept ? '，保留本机 ' + kept + ' 条同词笔记' : '') + (parsed.skipped ? '，跳过 ' + parsed.skipped + ' 条无效' : ''), 'success');
    return { added: added, kept: kept, skipped: parsed.skipped };
}

function notesBackupPick() {
    var input = $('notesBackupInput');
    if (!input) return;
    input.value = '';
    input.click();
}

function notesBackupPicked(ev) {
    var input = ev && ev.target ? ev.target : $('notesBackupInput');
    var file = input && input.files && input.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
        showToast('文件太大（超过 5MB），不像是单词笔记备份', 'error');
        input.value = '';
        return;
    }
    var reader = new FileReader();
    reader.onload = function() {
        notesBackupImportText(reader.result);
        input.value = '';
    };
    reader.onerror = function() {
        showToast('读取文件失败', 'error');
        input.value = '';
    };
    reader.readAsText(file, 'UTF-8');
}