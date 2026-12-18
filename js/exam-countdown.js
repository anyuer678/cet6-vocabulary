'use strict';

/* ============ 考试倒计时：背诵页顶部显示距考试的天数，并估算按每日目标能否在考前过完剩下的词 ============ */

var EXAM_KEY = 'cet6_exam_date';

function examPad(n) {
    return (n < 10 ? '0' : '') + n;
}

/* 'YYYY-MM-DD' 按当地日历解析成当天零点；格式不对返回 null */
function examParse(text) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ''));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (isNaN(d.getTime())) return null;
    // 2 月 30 日这类日期会被自动进位，不算有效
    return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}

function examIso(d) {
    return d.getFullYear() + '-' + examPad(d.getMonth() + 1) + '-' + examPad(d.getDate());
}

/* 距考试还有几天：按日历日算，当天为 0，过了为负 */
function examDaysLeft(exam, from) {
    var start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    return Math.round((exam - start) / 86400000);
}

function examLoad() {
    var raw = localStorage.getItem(EXAM_KEY) || '';
    return examParse(raw) ? raw : '';
}

/* 还没掌握 remaining 个词、每天过 goal 个、还剩 days 天：给一句估算 */
function examPlan(days, remaining, goal) {
    var capacity = goal * days;
    if (days === 0) return '还没掌握的词有 ' + remaining + ' 个，今天考试，祝顺利';
    if (days < 0) return '这个日期已经过了，改成下一次考试，倒计时会重新计算';
    if (remaining <= 0) return '词库里的词已全部掌握，考前把错词再过一遍';
    if (capacity >= remaining) return '还没掌握的词有 ' + remaining + ' 个，按每天 ' + goal + ' 个，大约 ' + Math.ceil(remaining / goal) + ' 天能过完，考前来得及';
    return '还没掌握的词有 ' + remaining + ' 个，按每天 ' + goal + ' 个考前只能过 ' + capacity + ' 个，来不及；要过完每天至少 ' + Math.ceil(remaining / days) + ' 个';
}

function renderExamCountdown() {
    var bar = $('examBar'), raw, exam, days, goal;
    if (!bar) return;
    raw = examLoad();
    goal = parseInt($('dailyGoal').value) || 50;
    if (!raw) {
        $('examDays').textContent = '考试倒计时：还没设置日期';
        $('examDays').className = 'exam-days';
        $('examEditBtn').textContent = '设置';
        $('examHint').textContent = '设一个考试日期，看看按每日目标能不能在考前把剩下的词过完';
        return;
    }
    exam = examParse(raw);
    days = examDaysLeft(exam, new Date());
    if (days > 0) $('examDays').textContent = '距离考试还有 ' + days + ' 天 · ' + raw;
    else if (days === 0) $('examDays').textContent = '今天考试 · ' + raw;
    else $('examDays').textContent = '考试日期 ' + raw + ' 已经过去';
    $('examDays').className = 'exam-days' + (days >= 0 && days <= 7 ? ' exam-soon' : '');
    $('examEditBtn').textContent = '修改';
    $('examHint').textContent = examPlan(days, vocabulary.length - masteredWords.length, goal);
}

function examToggleForm() {
    var form = $('examForm'), open = form.style.display === 'none';
    form.style.display = open ? '' : 'none';
    if (open) $('examDateInput').value = examLoad();
}

function examSave() {
    var value = $('examDateInput').value;
    if (!examParse(value)) { showToast('请先选一个有效日期', 'error'); return; }
    localStorage.setItem(EXAM_KEY, value);
    $('examForm').style.display = 'none';
    renderExamCountdown();
    showToast('已设置考试日期', 'success');
}

/* 快捷选择：从今天起 days 天后 */
function examQuick(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    $('examDateInput').value = examIso(d);
    examSave();
}

function examClear() {
    localStorage.removeItem(EXAM_KEY);
    $('examForm').style.display = 'none';
    renderExamCountdown();
}

renderExamCountdown();
