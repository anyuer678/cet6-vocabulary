var recentDelOrigPage = null;
var recentDelBound = false;

function recentDelDo(word) {
    if (typeof recentWordsRemove !== 'function' || !recentWordsRemove(word)) return;
    showToast('已删除最近查看 ' + word, 'info');
    renderOverview();
}

function recentDelMake(word) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recent-del-btn';
    btn.textContent = '×';
    btn.title = '删除最近查看 ' + word;
    btn.setAttribute('aria-label', '删除最近查看 ' + word);
    btn.addEventListener('click', function(e) {
        e.stopPropagation();
        e.preventDefault();
        recentDelDo(word);
    });
    return btn;
}

function recentDelUpdate() {
    if (window._overviewStatus !== 'recent') return;
    var list = document.getElementById('overviewList');
    if (!list) return;
    var items = list.querySelectorAll('.overview-word-item[data-word]');
    var i, item, row, word, btn;
    for (i = 0; i < items.length; i++) {
        item = items[i];
        if (item.querySelector('.recent-del-btn')) continue;
        word = item.getAttribute('data-word');
        if (!word) continue;
        row = item.querySelector('.flex.items-center');
        if (!row) continue;
        btn = recentDelMake(word);
        row.appendChild(btn);
    }
}

function recentDelInit() {
    if (recentDelBound) return;
    if (typeof window.renderOverviewPage === 'function' && !recentDelOrigPage) {
        recentDelOrigPage = window.renderOverviewPage;
        window.renderOverviewPage = function() {
            var r = recentDelOrigPage.apply(this, arguments);
            recentDelUpdate();
            return r;
        };
    }
    recentDelUpdate();
    recentDelBound = true;
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', recentDelInit);
} else {
    recentDelInit();
}