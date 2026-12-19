var recentClearOrigPage = null;
var recentClearBound = false;

function recentClearBarEnsure() {
    var bar = document.getElementById('recentClearBar');
    if (bar) return bar;
    var list = document.getElementById('overviewList');
    if (!list || !list.parentNode) return null;
    bar = document.createElement('div');
    bar.id = 'recentClearBar';
    bar.className = 'flex items-center justify-between mb-2';
    bar.style.display = 'none';
    var tip = document.createElement('span');
    tip.id = 'recentClearTip';
    tip.className = 'text-xs text-gray-400';
    bar.appendChild(tip);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'recentClearBtn';
    btn.className = 'btn btn-outline btn-sm';
    btn.textContent = '清空最近查看';
    btn.style.whiteSpace = 'nowrap';
    btn.addEventListener('click', recentClearDo);
    bar.appendChild(btn);
    list.parentNode.insertBefore(bar, list);
    return bar;
}

function recentClearUpdate() {
    var bar = recentClearBarEnsure();
    if (!bar) return;
    var count = typeof recentWordsCount === 'function' ? recentWordsCount() : 0;
    if (window._overviewStatus === 'recent' && count > 0) {
        document.getElementById('recentClearTip').textContent = '最近查看 ' + count + ' 个词';
        bar.style.display = '';
    } else {
        bar.style.display = 'none';
    }
}

function recentClearDo() {
    if (typeof recentWordsClear === 'function') recentWordsClear();
    showToast('已清空最近查看记录', 'info');
    renderOverview();
}

function recentClearInit() {
    if (recentClearBound) return;
    if (typeof window.renderOverviewPage === 'function' && !recentClearOrigPage) {
        recentClearOrigPage = window.renderOverviewPage;
        window.renderOverviewPage = function() {
            var r = recentClearOrigPage.apply(this, arguments);
            recentClearUpdate();
            return r;
        };
    }
    recentClearUpdate();
    recentClearBound = true;
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', recentClearInit);
} else {
    recentClearInit();
}