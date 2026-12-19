// 诗词作品导入 / 导出：把书架上的作品（含译文）导出成 JSON 文件，换设备时再导入。
// 只导出作品本身，不含翻译服务的密钥等设置（cet6_ai_settings）。

function litBackupSanitize(work) {
    var zh = Array.isArray(work.zh) ? work.zh.map(function(l) { return String(l == null ? '' : l); }) : [];
    var en = Array.isArray(work.en) ? work.en.map(function(l) { return String(l == null ? '' : l); }) : [];
    while (en.length < zh.length) en.push('');
    if (en.length > zh.length) en = en.slice(0, zh.length);
    return {
        id: typeof work.id === 'string' ? work.id : '',
        title: String(work.title || '').trim() || '未命名',
        author: String(work.author || '').trim(),
        zh: zh,
        en: en,
        time: typeof work.time === 'number' ? work.time : 0,
        model: String(work.model || '')
    };
}

function litBackupBuildPayload() {
    var works = [];
    for (var i = 0; i < litWorks.length; i++) {
        works.push(litBackupSanitize(litWorks[i]));
    }
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return {
        app: 'cet6-vocabulary',
        type: 'literature-works',
        version: 1,
        exportedAt: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()),
        works: works
    };
}

function litBackupExport() {
    if (!litWorks.length) { showToast('书架上还没有作品可导出', 'info'); return; }
    var payload = litBackupBuildPayload();
    var text = JSON.stringify(payload, null, 2);
    var blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    a.href = url;
    a.download = '诗词书架_' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 2000);
    showToast('已导出 ' + payload.works.length + ' 篇作品', 'success');
}

function litBackupParse(text) {
    var data;
    try {
        data = JSON.parse(String(text || '').replace(/^\uFEFF/, ''));
    } catch (e) {
        return { ok: false, error: '文件不是有效的 JSON' };
    }
    var arr = null;
    if (Array.isArray(data)) arr = data;
    else if (data && typeof data === 'object' && Array.isArray(data.works)) arr = data.works;
    if (!arr) return { ok: false, error: '文件里没有找到诗词作品列表' };
    if (arr.length > 500) arr = arr.slice(0, 500);
    var works = [], skipped = 0;
    for (var i = 0; i < arr.length; i++) {
        var item = arr[i];
        if (!item || typeof item !== 'object' || !Array.isArray(item.zh)) { skipped++; continue; }
        var zh = [];
        for (var j = 0; j < item.zh.length; j++) {
            if (typeof item.zh[j] === 'string' && item.zh[j].trim()) zh.push(item.zh[j].trim());
        }
        if (!zh.length) { skipped++; continue; }
        var en = [];
        if (Array.isArray(item.en)) {
            for (var k = 0; k < zh.length; k++) en.push(typeof item.en[k] === 'string' ? item.en[k].trim() : '');
        } else {
            for (var m = 0; m < zh.length; m++) en.push('');
        }
        works.push({
            id: typeof item.id === 'string' ? item.id : '',
            title: typeof item.title === 'string' && item.title.trim() ? item.title.trim().slice(0, 80) : zh[0].replace(/[，。！？；,.!?;].*$/, '').slice(0, 12),
            author: typeof item.author === 'string' ? item.author.trim().slice(0, 60) : '',
            zh: zh,
            en: en,
            time: typeof item.time === 'number' && item.time > 0 ? item.time : Date.now(),
            model: typeof item.model === 'string' ? item.model : ''
        });
    }
    return { ok: true, works: works, skipped: skipped };
}

function litBackupNewId(usedIds) {
    var id;
    do {
        id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    } while (usedIds[id]);
    return id;
}

function litBackupImportText(text) {
    var parsed = litBackupParse(text);
    if (!parsed.ok) {
        showToast('导入失败：' + parsed.error, 'error');
        return { added: 0, skipped: 0, error: parsed.error };
    }
    var usedIds = {}, seen = {}, i;
    for (i = 0; i < litWorks.length; i++) {
        usedIds[litWorks[i].id] = true;
        seen[litWorks[i].title + '\u0001' + litWorks[i].zh.join('\n')] = true;
    }
    var fresh = [], skipped = parsed.skipped;
    for (i = 0; i < parsed.works.length; i++) {
        var w = parsed.works[i];
        var key = w.title + '\u0001' + w.zh.join('\n');
        if (seen[key]) { skipped++; continue; }
        seen[key] = true;
        if (!w.id || usedIds[w.id]) w.id = litBackupNewId(usedIds);
        usedIds[w.id] = true;
        fresh.push(w);
    }
    if (!fresh.length) {
        showToast(parsed.works.length + parsed.skipped ? '没有可导入的新作品，跳过 ' + skipped + ' 篇（重复或格式不对）' : '文件里没有作品', 'info');
        return { added: 0, skipped: skipped };
    }
    litWorks = fresh.concat(litWorks);
    if (!litSave()) {
        litWorks = litWorks.slice(fresh.length);
        return { added: 0, skipped: skipped, error: '保存失败' };
    }
    if (litView !== 'shelf') litView = 'shelf';
    renderLiterature();
    showToast('已导入 ' + fresh.length + ' 篇作品' + (skipped ? '，跳过 ' + skipped + ' 篇（重复或无效）' : ''), 'success');
    return { added: fresh.length, skipped: skipped };
}

function litBackupPick() {
    var input = $('litBackupInput');
    if (!input) return;
    input.value = '';
    input.click();
}

function litBackupPicked(ev) {
    var input = ev && ev.target ? ev.target : $('litBackupInput');
    var file = input && input.files && input.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
        showToast('文件太大（超过 5MB），不像是诗词书架备份', 'error');
        input.value = '';
        return;
    }
    var reader = new FileReader();
    reader.onload = function() {
        litBackupImportText(reader.result);
        input.value = '';
    };
    reader.onerror = function() {
        showToast('读取文件失败', 'error');
        input.value = '';
    };
    reader.readAsText(file, 'UTF-8');
}