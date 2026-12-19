var randomWordLast = '';
var randomWordReady = false;

function randomWordButtonEnsure() {
    var btn = document.getElementById('randomWordBtn');
    if (btn) return btn;
    var overview = document.getElementById('overview');
    if (!overview) return null;
    var speakBtn = overview.querySelector('button[onclick="speakOverviewWord()"]');
    if (!speakBtn || !speakBtn.parentNode) return null;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'randomWordBtn';
    btn.className = 'btn btn-outline btn-sm';
    btn.textContent = '随机一词';
    btn.title = '从当前筛选和搜索结果里随机挑一个词看详情';
    btn.style.whiteSpace = 'nowrap';
    btn.addEventListener('click', randomWordDo);
    speakBtn.parentNode.insertBefore(btn, speakBtn);
    return btn;
}

function randomWordDo() {
    var list = (typeof overviewFilteredData !== 'undefined' && overviewFilteredData) ? overviewFilteredData : [];
    if (!list.length) {
        showToast('当前筛选下没有可抽的单词', 'info');
        return null;
    }
    var idx = Math.floor(Math.random() * list.length);
    if (idx >= list.length) idx = list.length - 1;
    if (idx < 0) idx = 0;
    if (list.length > 1 && list[idx].word === randomWordLast) {
        idx = (idx + 1) % list.length;
    }
    var word = list[idx].word;
    randomWordLast = word;
    showWordDetail(word);
    showToast('随机抽到 ' + word, 'info');
    return word;
}

function randomWordInit() {
    if (randomWordReady) return;
    randomWordButtonEnsure();
    randomWordReady = true;
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', randomWordInit);
} else {
    randomWordInit();
}