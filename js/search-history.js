var searchHistoryKey = 'cet6_search_history';
var searchHistoryMax = 10;
var searchHistoryMaxLen = 20;
var searchHistoryTimer = null;

function searchHistoryLoad() {
    var list = [];
    try {
        list = JSON.parse(localStorage.getItem(searchHistoryKey) || '[]');
    } catch (e) {
        list = [];
    }
    if (!Array.isArray(list)) list = [];
    var out = [], i, q;
    for (i = 0; i < list.length && out.length < searchHistoryMax; i++) {
        if (typeof list[i] !== 'string') continue;
        q = list[i].replace(/\s+/g, ' ').trim();
        if (!q || q.length > searchHistoryMaxLen) continue;
        if (out.indexOf(q) === -1) out.push(q);
    }
    return out;
}

function searchHistorySave(list) {
    try {
        localStorage.setItem(searchHistoryKey, JSON.stringify(list));
    } catch (e) {}
}

function searchHistoryNorm(text) {
    var q = String(text || '').replace(/\s+/g, ' ').trim();
    if (!q || q.length > searchHistoryMaxLen) return '';
    return q;
}

function searchHistoryPush(text) {
    var q = searchHistoryNorm(text);
    if (!q) return false;
    var list = searchHistoryLoad(), out = [q], i;
    for (i = 0; i < list.length; i++) {
        if (list[i].toLowerCase() !== q.toLowerCase()) out.push(list[i]);
    }
    out = out.slice(0, searchHistoryMax);
    searchHistorySave(out);
    searchHistoryRender(out);
    return true;
}

function searchHistoryRemove(q) {
    var key = String(q || '').toLowerCase();
    if (!key) return;
    var list = searchHistoryLoad(), out = [], i;
    for (i = 0; i < list.length; i++) {
        if (list[i].toLowerCase() !== key) out.push(list[i]);
    }
    if (out.length === list.length) return;
    searchHistorySave(out);
    searchHistoryRender(out);
    if (typeof showToast === 'function') showToast('已删除最近搜索 ' + q, 'info');
}

function searchHistoryClear() {
    searchHistorySave([]);
    searchHistoryRender([]);
    if (typeof showToast === 'function') showToast('已清空最近搜索', 'info');
}

function searchHistoryApply(q) {
    var input = document.getElementById('overviewSearch');
    if (!input) return;
    input.value = q;
    if (typeof renderOverview === 'function') renderOverview();
    searchHistoryPush(q);
}

function searchHistoryEnsureBox() {
    var input = document.getElementById('overviewSearch');
    if (!input) return null;
    var box = document.getElementById('searchHistoryBox');
    if (box) return box;
    box = document.createElement('div');
    box.id = 'searchHistoryBox';
    box.className = 'search-history';
    box.style.display = 'none';
    if (input.parentNode) input.parentNode.insertBefore(box, input.nextSibling);
    return box;
}

function searchHistoryRender(list) {
    var box = searchHistoryEnsureBox();
    if (!box) return;
    if (!list) list = searchHistoryLoad();
    while (box.firstChild) box.removeChild(box.firstChild);
    if (!list.length) {
        box.style.display = 'none';
        return;
    }
    box.style.display = 'flex';
    var label = document.createElement('span');
    label.className = 'search-history-label';
    label.textContent = '最近搜索';
    box.appendChild(label);
    for (var i = 0; i < list.length; i++) {
        var item = document.createElement('span');
        item.className = 'search-history-item';
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'search-history-chip';
        chip.textContent = list[i];
        chip.title = list[i];
        (function(q) {
            chip.addEventListener('click', function() { searchHistoryApply(q); });
        })(list[i]);
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'search-history-del';
        del.textContent = '×';
        del.title = '删除 ' + list[i];
        del.setAttribute('aria-label', '删除 ' + list[i]);
        (function(q) {
            del.addEventListener('click', function() { searchHistoryRemove(q); });
        })(list[i]);
        item.appendChild(chip);
        item.appendChild(del);
        box.appendChild(item);
    }
    var clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'search-history-clear';
    clear.textContent = '清空';
    clear.addEventListener('click', searchHistoryClear);
    box.appendChild(clear);
}

function searchHistoryFlush() {
    if (searchHistoryTimer) {
        clearTimeout(searchHistoryTimer);
        searchHistoryTimer = null;
    }
    var input = document.getElementById('overviewSearch');
    if (!input) return;
    searchHistoryPush(input.value);
}

function searchHistoryInit() {
    var input = document.getElementById('overviewSearch');
    if (!input) return;
    searchHistoryEnsureBox();
    searchHistoryRender();
    input.addEventListener('input', function() {
        if (searchHistoryTimer) clearTimeout(searchHistoryTimer);
        searchHistoryTimer = setTimeout(function() {
            searchHistoryTimer = null;
            searchHistoryPush(input.value);
        }, 700);
    });
    input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') searchHistoryFlush();
    });
    input.addEventListener('change', searchHistoryFlush);
}

searchHistoryInit();