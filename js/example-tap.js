'use strict';

/* ============ 例句点词查义：界面上的英文例句里，六级词汇可点 ============ */

/* 把例句渲染进容器：命中词库的词包成可点的 .tap-word，其余保持纯文本。
   prefix 是例句前的提示文字（如「例句：」），不参与匹配 */
function setExampleText(el, text, prefix) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
    if (!text) {
        el.removeAttribute('data-tap-example');
        el.removeAttribute('data-tap-prefix');
        return;
    }
    el.setAttribute('data-tap-example', text);
    if (prefix) el.setAttribute('data-tap-prefix', prefix);
    else el.removeAttribute('data-tap-prefix');
    if (prefix) el.appendChild(document.createTextNode(prefix));
    tapAppend(el, text);
}

function tapAppend(container, text) {
    if (typeof litLemma !== 'function') {
        container.appendChild(document.createTextNode(text));
        return;
    }
    var re = new RegExp(LIT_TOKEN_RE.source, 'g'), m, last = 0, lemma, s;
    while ((m = re.exec(text)) !== null) {
        if (m.index > last) container.appendChild(document.createTextNode(text.slice(last, m.index)));
        lemma = litLemma(m[0]);
        if (lemma) {
            s = document.createElement('span');
            s.className = 'tap-word tap-' + litStatus(lemma);
            s.textContent = m[0];
            s.setAttribute('data-lemma', lemma);
            container.appendChild(s);
        } else {
            container.appendChild(document.createTextNode(m[0]));
        }
        last = re.lastIndex;
    }
    if (last < text.length) container.appendChild(document.createTextNode(text.slice(last)));
}

/* 学习状态变化后，刷新已渲染例句里可点词的下划线样式 */
function tapRefresh() {
    var nodes = document.querySelectorAll('[data-tap-example]'), i;
    for (i = 0; i < nodes.length; i++) setExampleText(nodes[i], nodes[i].getAttribute('data-tap-example'), nodes[i].getAttribute('data-tap-prefix') || '');
}

/* 把用字符串拼出来的「例句：…」文本（词典页详情行）改成可点的 */
function tapRenderExamples(root) {
    var nodes = root.querySelectorAll('.overview-example'), i, text;
    for (i = 0; i < nodes.length; i++) {
        text = nodes[i].textContent.replace(/^例句：/, '');
        if (text && text !== '无') setExampleText(nodes[i], text, '例句：');
    }
}

/* 接在诗词页的钩子后面：单词弹窗关闭后两边的状态都刷新 */
(function() {
    var prev = typeof onWordDetailClosed === 'function' ? onWordDetailClosed : null;
    window.onWordDetailClosed = function() {
        if (prev) prev();
        tapRefresh();
    };
})();

/* 在捕获阶段处理，抢在整行的 onclick（词典页点行会打开本行的单词）之前 */
document.addEventListener('click', function(e) {
    var el = e.target && e.target.closest ? e.target.closest('.tap-word') : null;
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    showWordDetail(el.getAttribute('data-lemma'));
}, true);
