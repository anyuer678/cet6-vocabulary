'use strict';

/* ============ 诗词页：导入中文诗文 → 英译 → 圈选六级词汇 ============ */

var LIT_STORE_KEY = 'cet6_literature';
var LIT_AI_KEY = 'cet6_ai_settings';
var LIT_CHUNK_LINES = 16;
var LIT_CHUNK_CHARS = 1000;
var LIT_TOKEN_RE = /[A-Za-z]+(?:['\u2019][A-Za-z]+)*(?:-[A-Za-z]+)*/g;

var LIT_PRESETS = [
    { id: 'zhipu', name: '智谱 GLM（免费模型）', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4.7-flash' },
    { id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
    { id: 'kimi', name: 'Kimi', baseUrl: 'https://api.moonshot.cn/v1', model: 'kimi-k3' },
    { id: 'siliconflow', name: '硅基流动（免费模型）', baseUrl: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen3-8B' },
    { id: 'qwen', name: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-long' },
    { id: 'custom', name: '自定义接口', baseUrl: '', model: '' }
];

var LIT_SAMPLES = [
    { title: '静夜思', author: '李白', text: '床前明月光，疑是地上霜。\n举头望明月，低头思故乡。' },
    { title: '春晓', author: '孟浩然', text: '春眠不觉晓，处处闻啼鸟。\n夜来风雨声，花落知多少。' },
    { title: '登鹳雀楼', author: '王之涣', text: '白日依山尽，黄河入海流。\n欲穷千里目，更上一层楼。' },
    { title: '天净沙·秋思', author: '马致远', text: '枯藤老树昏鸦，小桥流水人家，古道西风瘦马。\n夕阳西下，断肠人在天涯。' }
];

var LIT_SYSTEM_PROMPT = [
    '你是文学翻译，擅长把中文诗词和文学作品译成地道、优美的英文。',
    '用户消息是一个 JSON 数组，每个元素是一行中文。请逐行翻译，行序和行数必须与输入一致。',
    '忠实原意，保留意象与节奏；诗词译文尽量简练，可以押韵，但不要为了押韵牺牲准确。',
    '只输出一个 JSON 数组，不要输出解释、标题或代码块标记。数组元素格式：{"zh": 原文行, "en": 英文译文}'
].join('\n');

/* 不规则形式 → 原形（只收录原形在词库里的词；规则可推导的 -s/-ed/-ing 不在此列） */
var LIT_IRREGULAR = {"arose":"arise","arisen":"arise","bred":"breed","crept":"creep","forbade":"forbid","forbidden":"forbid","froze":"freeze","frozen":"freeze","knelt":"kneel","leant":"lean","sought":"seek","sewed":"sew","sewn":"sew","shook":"shake","shaken":"shake","shone":"shine","shrank":"shrink","shrunk":"shrink","sank":"sink","sunk":"sink","slid":"slide","sowed":"sow","sown":"sow","spun":"spin","stole":"steal","stolen":"steal","stuck":"stick","stung":"sting","stank":"stink","stunk":"stink","struck":"strike","strung":"string","strove":"strive","striven":"strive","swore":"swear","sworn":"swear","swept":"sweep","swelled":"swell","swollen":"swell","swung":"swing","tore":"tear","torn":"tear","undertook":"undertake","undertaken":"undertake","woke":"wake","woken":"wake","wove":"weave","woven":"weave","wept":"weep","withdrew":"withdraw","withdrawn":"withdraw","wrung":"wring","criteria":"criterion","phenomena":"phenomenon","crises":"crisis","theses":"thesis","axes":"axis","indices":"index","nuclei":"nucleus","radii":"radius","stimuli":"stimulus","alumni":"alumnus","curricula":"curriculum","formulae":"formula","nebulae":"nebula","foci":"focus","oases":"oasis","emphases":"emphasis","hypotheses":"hypothesis","syntheses":"synthesis","united":"unite","skiing":"ski","skied":"ski"};

/* 词义已偏移的副词，不按 -ly 还原成形容词 */
var LIT_NO_LEMMA = { barely: 1, hardly: 1, scarcely: 1, merely: 1 };

var litWorks = [];
var litView = 'shelf';
var litCurrentId = null;
var litOpts = { hideEn: false, onlyNew: false, vocab: false };
var litAiOpen = false;
var litJob = null;
var litWordIndex = {};
var litLemmaCache = {};

/* ---------- 圈选匹配 ---------- */

function litBuildIndex() {
    var words = typeof vocabulary === 'undefined' ? [] : vocabulary;
    for (var i = 0; i < words.length; i++) litWordIndex[words[i].word] = words[i];
}

function litUndouble(s) {
    var n = s.length;
    if (n > 2 && s.charAt(n - 1) === s.charAt(n - 2) && !/[aeiou]/.test(s.charAt(n - 1))) return s.slice(0, -1);
    return '';
}

function litCandidates(t) {
    var n = t.length, out = [], stem;
    if (n > 4 && t.slice(-3) === 'ies') out.push(t.slice(0, -3) + 'y');
    if (n > 3 && t.charAt(n - 1) === 's' && t.charAt(n - 2) !== 's') {
        out.push(t.slice(0, -1));
        // -es 只在 s/x/z/ch/sh/o 结尾的词上还原，避免 kites→kit、copes→cop 这类误命中
        if (/(?:[sxzo]|ch|sh)$/.test(t.slice(0, -2))) out.push(t.slice(0, -2));
        out.push(t.slice(0, -2) + 'is');
    }
    if (n > 4 && t.slice(-3) === 'ves') out.push(t.slice(0, -3) + 'f', t.slice(0, -3) + 'fe');
    if (n > 4 && t.slice(-3) === 'ied') {
        out.push(t.slice(0, -3) + 'y');
    } else if (n > 3 && t.slice(-2) === 'ed') {
        out = out.concat(litVerbStem(t.slice(0, -2)));
    }
    if (n > 5 && t.slice(-3) === 'ing') {
        out = out.concat(litVerbStem(t.slice(0, -3)));
    }
    if (n > 4 && t.slice(-2) === 'ly' && !LIT_NO_LEMMA[t]) {
        stem = t.slice(0, -2);
        out.push(stem, stem + 'e', stem + 'le');
    }
    return out;
}

/* 去掉 -ed/-ing 后的词干还原。以"元音+辅音"结尾的词干优先补 e（scared→scare 而不是 scar，
   因为 scar 的过去式是 scarred）；三字母短词干只在 x/w/y/e 结尾时直接采用（taxed→tax、vowed→vow，
   而 coped 不会误命中 cop） */
function litVerbStem(stem) {
    var bare = (stem.length >= 4 || /[xwye]$/.test(stem)) ? stem : '';
    var withE = stem + 'e', doubled = litUndouble(stem);
    return /[aeiou][^aeiouwxy]$/.test(stem) ? [withE, bare, doubled] : [bare, withE, doubled];
}

function litSpellVariants(t) {
    var out = [], m = /(?:[cs]is|ys)(e|ed|ing|ation|ations|er|ers)$/.exec(t);
    if (m) out.push(t.slice(0, m.index) + m[0].slice(0, m[0].length - m[1].length - 1) + 'z' + m[1]);
    if (/our(?:s|ed|ing)?$/.test(t)) out.push(t.replace(/our(?=(?:s|ed|ing)?$)/, 'or'));
    if (/re(?:s|d)?$/.test(t)) out.push(t.replace(/re(?=(?:s|d)?$)/, 'er'));
    return out;
}

function litLookup(t) {
    if (litWordIndex[t]) return t;
    var v = litSpellVariants(t);
    for (var i = 0; i < v.length; i++) if (litWordIndex[v[i]]) return v[i];
    return '';
}

function litLookupInflected(t) {
    var c = litCandidates(t);
    for (var i = 0; i < c.length; i++) {
        if (!c[i]) continue;
        var f = litLookup(c[i]);
        if (f) return f;
    }
    return '';
}

function litLemma(token) {
    var t = token.toLowerCase().replace(/['\u2019]s$/, '').replace(/['\u2019]$/, '');
    if (litLemmaCache.hasOwnProperty(t)) return litLemmaCache[t];
    var found = '';
    if (LIT_IRREGULAR[t] && litWordIndex[LIT_IRREGULAR[t]]) {
        found = LIT_IRREGULAR[t];
    } else {
        found = litLookup(t);
        if (!found) {
            if (t.indexOf('-') !== -1) {
                var parts = t.split('-');
                for (var i = 0; i < parts.length && !found; i++) found = litLookup(parts[i]) || litLookupInflected(parts[i]);
            } else {
                found = litLookupInflected(t);
            }
        }
    }
    litLemmaCache[t] = found;
    return found;
}

function litAppendEn(container, text) {
    var re = new RegExp(LIT_TOKEN_RE.source, 'g'), m, last = 0;
    while ((m = re.exec(text)) !== null) {
        if (m.index > last) container.appendChild(document.createTextNode(text.slice(last, m.index)));
        var lemma = litLemma(m[0]);
        if (lemma) {
            var s = document.createElement('span');
            var status = litStatus(lemma);
            s.className = 'lit-word lit-' + status;
            if (typeof favoriteWords !== 'undefined' && favoriteWords.indexOf(lemma) !== -1) s.className += ' lit-fav';
            if (status === 'mastered' && litOpts.onlyNew) s.className += ' lit-quiet';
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

/* ---------- 学习状态与统计 ---------- */

function litStatus(word) {
    var i;
    if (typeof errorWords !== 'undefined') {
        for (i = 0; i < errorWords.length; i++) if (errorWords[i].word === word) return 'wrong';
    }
    if (typeof masteredWords !== 'undefined' && masteredWords.indexOf(word) !== -1) return 'mastered';
    return 'new';
}

function litAnalyze(work) {
    var seen = {}, words = [], re = new RegExp(LIT_TOKEN_RE.source, 'g'), i, m, lemma;
    for (i = 0; i < work.zh.length; i++) {
        if (!work.en[i]) continue;
        re.lastIndex = 0;
        while ((m = re.exec(work.en[i])) !== null) {
            lemma = litLemma(m[0]);
            if (!lemma) continue;
            if (!seen[lemma]) {
                seen[lemma] = { word: lemma, entry: litWordIndex[lemma], count: 0, line: i, status: litStatus(lemma) };
                words.push(seen[lemma]);
            }
            seen[lemma].count++;
        }
    }
    var pending = 0, wrong = 0;
    for (i = 0; i < words.length; i++) {
        if (words[i].status === 'wrong') wrong++;
        if (words[i].status !== 'mastered') pending++;
    }
    return { words: words, pending: pending, wrong: wrong };
}

/* ---------- 文本处理 ---------- */

function litSplitZh(text) {
    var out = [], raw = String(text || '').split(/\r?\n/), i, j, line, parts;
    for (i = 0; i < raw.length; i++) {
        line = raw[i].trim();
        if (!line) continue;
        if (line.length > 80) {
            parts = line.match(/[^。！？；!?;]+[。！？；!?;]?/g) || [];
            for (j = 0; j < parts.length; j++) if (parts[j].trim()) out.push(parts[j].trim());
        } else {
            out.push(line);
        }
    }
    return out;
}

function litSplitEn(text) {
    var out = [], raw = String(text || '').split(/\r?\n/), i, j, line, parts;
    for (i = 0; i < raw.length; i++) {
        line = raw[i].replace(/\s+/g, ' ').trim();
        if (!line) continue;
        if (line.length > 200) {
            parts = line.match(/[^.!?]+[.!?]+["')\]]*/g) || [];
            if (!parts.length) parts = [line];
            for (j = 0; j < parts.length; j++) if (parts[j].trim()) out.push(parts[j].trim());
        } else {
            out.push(line);
        }
    }
    return out;
}

function litIsEnOnly(work) {
    for (var i = 0; i < work.zh.length; i++) if (work.zh[i]) return false;
    return true;
}

function litMissing(work) {
    var out = [];
    for (var i = 0; i < work.zh.length; i++) if (!work.en[i]) out.push(i);
    return out;
}

/* ---------- 存储 ---------- */

function litLoad() {
    try {
        var data = JSON.parse(localStorage.getItem(LIT_STORE_KEY) || '[]');
        if (!Array.isArray(data)) return [];
        return data.filter(function(w) { return w && typeof w.id === 'string' && Array.isArray(w.zh) && Array.isArray(w.en); });
    } catch (e) {
        return [];
    }
}

function litSave() {
    try {
        localStorage.setItem(LIT_STORE_KEY, JSON.stringify(litWorks));
        return true;
    } catch (e) {
        showToast('保存失败：浏览器存储空间不足', 'error');
        return false;
    }
}

function litFind(id) {
    for (var i = 0; i < litWorks.length; i++) if (litWorks[i].id === id) return litWorks[i];
    return null;
}

function litLoadAI() {
    try {
        return JSON.parse(localStorage.getItem(LIT_AI_KEY) || '{}') || {};
    } catch (e) {
        return {};
    }
}

/* 表单里的配置填全了就用表单的（并顺手保存），否则用上次保存的 */
function litEffectiveAI() {
    var cfg = litReadAIInputs();
    if (cfg.baseUrl && cfg.model && cfg.apiKey) {
        try { localStorage.setItem(LIT_AI_KEY, JSON.stringify(cfg)); } catch (e) {}
        return cfg;
    }
    return litLoadAI();
}

/* ---------- 翻译服务（OpenAI 兼容接口，浏览器直连） ---------- */

function litPreset(id) {
    for (var i = 0; i < LIT_PRESETS.length; i++) if (LIT_PRESETS[i].id === id) return LIT_PRESETS[i];
    return null;
}

function litReadAIInputs() {
    return { baseUrl: $('litAiUrl').value.trim(), model: $('litAiModel').value.trim(), apiKey: $('litAiKey').value.trim() };
}

function litEndpoint(url) {
    url = (url || '').trim().replace(/\/+$/, '');
    if (url && !/\/chat\/completions$/.test(url)) url += '/chat/completions';
    return url;
}

function litCheckAI(cfg) {
    if (!cfg.baseUrl || !cfg.model || !cfg.apiKey) {
        showToast('请先在导入页配置翻译服务，或直接粘贴英文译文', 'error');
        litAiOpen = true;
        litView = 'import';
        renderLiterature();
        return false;
    }
    return true;
}

function litApiError(status, data) {
    var msg = (data && data.error && data.error.message) || (data && data.message) || '';
    if (status === 401 || status === 403) return 'API Key 无效或没有权限（' + status + '）';
    if (status === 404) return '接口地址或模型名不存在（404）';
    if (status === 429) return '请求过于频繁或额度不足（429）';
    return '翻译服务返回错误 ' + status + (msg ? '：' + msg : '');
}

function litErrMsg(e) {
    if (!e) return '未知错误';
    if (e.name === 'AbortError') return '请求超时，请稍后重试';
    if (e.name === 'TypeError') return '无法连接翻译服务，请检查网络和接口地址';
    return e.message || '未知错误';
}

function litChat(cfg, messages, signal, maxTokens) {
    var endpoint = litEndpoint(cfg.baseUrl);
    var body = { model: cfg.model, messages: messages, temperature: 0.4, max_tokens: maxTokens || 4096, stream: false };
    var send = function() {
        return fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.apiKey },
            body: JSON.stringify(body),
            signal: signal
        }).then(function(res) {
            return res.json().catch(function() { return null; }).then(function(data) {
                if (!res.ok) {
                    var err = new Error(litApiError(res.status, data));
                    err.status = res.status;
                    throw err;
                }
                var choice = data && data.choices && data.choices[0];
                var content = choice && choice.message && choice.message.content;
                if (Array.isArray(content)) content = content.map(function(p) { return p && p.text ? p.text : ''; }).join('');
                if (typeof content !== 'string' || !content.trim()) throw new Error('翻译服务没有返回文本内容');
                return content;
            });
        });
    };
    // 个别模型不接受 temperature，返回 400 时去掉该参数重试
    return send().catch(function(e) {
        if (e && e.status === 400 && body.temperature !== undefined) {
            delete body.temperature;
            return send();
        }
        throw e;
    });
}

function litParseTranslation(content, lines) {
    var text = String(content).trim(), arr, out = [], result = new Array(lines.length), used = {}, i, j, idx, item;
    var fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
    if (fence) text = fence[1].trim();
    var start = text.indexOf('['), end = text.lastIndexOf(']');
    if (start === -1 || end <= start) throw new Error('翻译结果不是 JSON 数组');
    try { arr = JSON.parse(text.slice(start, end + 1)); } catch (e) { throw new Error('翻译结果不是合法 JSON'); }
    if (!Array.isArray(arr)) throw new Error('翻译结果不是 JSON 数组');
    for (i = 0; i < arr.length; i++) {
        item = arr[i];
        if (typeof item === 'string') out.push({ zh: '', en: item });
        else if (item && typeof item === 'object') out.push({ zh: String(item.zh || item.source || item.original || ''), en: String(item.en || item.english || item.translation || item.target || '') });
    }
    // 优先按原文行对齐，对不上再按顺序
    for (i = 0; i < out.length; i++) {
        if (!out[i].en.trim()) continue;
        idx = -1;
        if (out[i].zh.trim()) {
            for (j = 0; j < lines.length; j++) if (!used[j] && lines[j] === out[i].zh.trim()) { idx = j; break; }
        }
        if (idx === -1 && i < lines.length && !used[i]) idx = i;
        if (idx !== -1) {
            result[idx] = out[i].en.trim();
            used[idx] = true;
        }
    }
    return result;
}

function litTranslateChunk(cfg, lines, signal) {
    var tries = 0, best = [];
    var attempt = function() {
        tries++;
        return litChat(cfg, [
            { role: 'system', content: LIT_SYSTEM_PROMPT },
            { role: 'user', content: JSON.stringify(lines) }
        ], signal).then(function(content) {
            var result = litParseTranslation(content, lines);
            if (!result.filter(Boolean).length) throw new Error('翻译结果格式不正确');
            best = result.map(function(r, i) { return r || best[i]; });
            if (best.filter(Boolean).length < lines.length && tries < 2) return attempt();
            return best;
        });
    };
    // 首次失败重试一次；鉴权类错误重试无意义，直接抛出
    return attempt().catch(function(e) {
        if (signal.aborted) throw e;
        if (best.filter(Boolean).length) return best;
        if (tries >= 2 || (e && e.status && e.status !== 429 && e.status !== 408)) throw e;
        return attempt();
    });
}

/* ---------- 翻译任务 ---------- */

function litChunkIndexes(work, indexes) {
    var chunks = [], cur = [], chars = 0, len;
    for (var i = 0; i < indexes.length; i++) {
        len = work.zh[indexes[i]].length;
        if (cur.length && (cur.length >= LIT_CHUNK_LINES || chars + len > LIT_CHUNK_CHARS)) {
            chunks.push(cur);
            cur = [];
            chars = 0;
        }
        cur.push(indexes[i]);
        chars += len;
    }
    if (cur.length) chunks.push(cur);
    return chunks;
}

function litProgress(job) {
    $('litProgressText').textContent = job.total > 1 ? '第 ' + (job.done + 1) + ' / ' + job.total + ' 段' : '正在请求翻译服务…';
    $('litProgressFill').style.width = Math.round(job.done / job.total * 100) + '%';
}

function litFinishJob(job) {
    clearTimeout(job.timer);
    litJob = null;
    var work = litFind(job.workId);
    litSave();
    if (!work) { litView = 'shelf'; renderLiterature(); return; }
    litOpenWork(work.id);
    var missing = litMissing(work).length;
    if (missing) showToast((job.cancelled ? '已取消，' : '') + missing + ' 行未翻译，可稍后继续', 'info');
    else showToast('翻译完成', 'success');
}

function litStartJob(work, indexes) {
    var cfg = litEffectiveAI();
    var chunks = litChunkIndexes(work, indexes);
    if (!chunks.length) { litOpenWork(work.id); return; }
    var job = { workId: work.id, abort: new AbortController(), cancelled: false, done: 0, total: chunks.length, timer: null };
    litJob = job;
    litView = 'job';
    renderLiterature();
    litProgress(job);
    var fail = function(e) {
        clearTimeout(job.timer);
        if (job.cancelled) { litFinishJob(job); return; }
        litJob = null;
        litSave();
        litOpenWork(work.id);
        showToast('翻译中断：' + litErrMsg(e), 'error');
    };
    var run = function(k) {
        var lines = [], j;
        for (j = 0; j < chunks[k].length; j++) lines.push(work.zh[chunks[k][j]]);
        job.timer = setTimeout(function() { job.abort.abort(); }, 120000);
        litTranslateChunk(cfg, lines, job.abort.signal).then(function(result) {
            clearTimeout(job.timer);
            for (j = 0; j < chunks[k].length; j++) if (result[j]) work.en[chunks[k][j]] = result[j];
            job.done++;
            litSave();
            if (job.done >= chunks.length) {
                $('litProgressFill').style.width = '100%';
                litFinishJob(job);
            } else {
                litProgress(job);
                run(k + 1);
            }
        }).catch(fail);
    };
    run(0);
}

function litCancelTranslate() {
    if (!litJob) return;
    litJob.cancelled = true;
    $('litProgressText').textContent = '正在取消…';
    litJob.abort.abort();
}

function litContinueWork(id) {
    var work = litFind(id);
    if (!work) return;
    if (litJob) { showToast('正在翻译中，请稍候', 'info'); return; }
    if (!litCheckAI(litEffectiveAI())) return;
    litStartJob(work, litMissing(work));
}

function litRetranslate() {
    var work = litFind(litCurrentId);
    if (!work || litJob) return;
    if (!litCheckAI(litEffectiveAI())) return;
    var missing = litMissing(work);
    if (!missing.length) {
        if (!confirm('重新翻译会再次调用翻译服务并覆盖现有译文，是否继续？')) return;
        work.en = [];
        litSave();
        missing = litMissing(work);
    }
    litStartJob(work, missing);
}

/* ---------- 视图 ---------- */

function litEl(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
}

function renderLiterature() {
    var root = $('literature');
    if (!root) return;
    $('litShelf').style.display = litView === 'shelf' ? '' : 'none';
    $('litImport').style.display = litView === 'import' ? '' : 'none';
    $('litReader').style.display = litView === 'read' ? '' : 'none';
    $('litProgress').style.display = litView === 'job' ? '' : 'none';
    $('litCloze').style.display = litView === 'cloze' ? '' : 'none';
    $('litListen').style.display = litView === 'listen' ? '' : 'none';
    if (litView === 'shelf') litRenderShelf();
    else if (litView === 'import') litRenderImport();
    else if (litView === 'read') litRenderReader();
    else if (litView === 'cloze') litRenderCloze();
    else if (litView === 'listen' && typeof litRenderListen === 'function') litRenderListen();
}

function litWorkRow(work) {
    var row = litEl('div', 'lit-work');
    var main = litEl('div', 'lit-work-main');
    var info = litAnalyze(work);
    var missing = litMissing(work).length;
    main.appendChild(litEl('div', 'lit-work-title', '《' + work.title + '》'));
    main.appendChild(litEl('div', 'lit-work-meta', (work.author ? work.author + ' · ' : '') + (litIsEnOnly(work) ? '纯英文 · ' : '') + work.zh.length + ' 行 · 六级词汇 ' + info.words.length + ' · 待学 ' + info.pending));
    main.onclick = function() { litOpenWork(work.id); };
    row.appendChild(main);
    if (missing) {
        var go = litEl('button', 'btn btn-primary btn-sm', '翻译 (' + missing + ')');
        go.onclick = function() { litContinueWork(work.id); };
        row.appendChild(go);
    }
    var del = litEl('button', 'btn btn-ghost btn-sm', '删除');
    del.onclick = function() { litDeleteWork(work.id); };
    row.appendChild(del);
    return row;
}

function litSampleRow(i) {
    var s = LIT_SAMPLES[i];
    var row = litEl('div', 'lit-work');
    var main = litEl('div', 'lit-work-main');
    main.appendChild(litEl('div', 'lit-work-title', '《' + s.title + '》'));
    main.appendChild(litEl('div', 'lit-work-meta', s.author + ' · ' + s.text.split('\n').length + ' 行'));
    main.onclick = function() { litUseSample(i); };
    row.appendChild(main);
    var btn = litEl('button', 'btn btn-outline btn-sm', '使用');
    btn.onclick = function() { litUseSample(i); };
    row.appendChild(btn);
    return row;
}

function litRenderShelf() {
    var box = $('litShelfList'), i;
    box.innerHTML = '';
    $('litShelfCount').textContent = litWorks.length ? '(' + litWorks.length + ' 篇)' : '';
    if (!litWorks.length) {
        box.appendChild(litEl('p', 'text-gray-500 text-sm', '导入一首古诗或一段文学段落，自动翻译成英文，并把译文里的六级词汇圈出来。'));
        box.appendChild(litEl('div', 'font-medium mt-4 mb-2', '内置示例'));
        for (i = 0; i < LIT_SAMPLES.length; i++) box.appendChild(litSampleRow(i));
        return;
    }
    for (i = 0; i < litWorks.length; i++) box.appendChild(litWorkRow(litWorks[i]));
}

function litUpdateAIStatus() {
    var cfg = litReadAIInputs(), ok = !!(cfg.baseUrl && cfg.model && cfg.apiKey);
    $('litAiStatus').textContent = ok ? '已配置' : '未配置';
    $('litAiStatus').className = 'text-xs ' + (ok ? 'lit-status-ok' : 'lit-status-no');
}

function litDetectPreset() {
    var url = $('litAiUrl').value.trim().replace(/\/+$/, ''), model = $('litAiModel').value.trim(), id = 'custom';
    for (var i = 0; i < LIT_PRESETS.length; i++) if (LIT_PRESETS[i].baseUrl === url && LIT_PRESETS[i].model === model) id = LIT_PRESETS[i].id;
    $('litAiPreset').value = id;
}

function litRenderImport() {
    $('litAiPanel').style.display = litAiOpen ? '' : 'none';
    litUpdateAIStatus();
}

function litSetChip(id, active, text) {
    var chip = $(id);
    chip.classList.toggle('active', active);
    if (text) chip.textContent = text;
}

function litLineNode(work, i) {
    var line = litEl('div', 'lit-line' + (litOpts.hideEn ? ' lit-hide-en' : ''));
    var zhRow = litEl('div', 'lit-zh-row');
    if (work.zh[i]) zhRow.appendChild(litEl('div', 'lit-zh', work.zh[i]));
    if (work.en[i]) {
        var btn = litEl('button', 'btn btn-ghost btn-sm lit-speak', '朗读');
        btn.onclick = (function(text) { return function(e) { e.stopPropagation(); speakWord(text); }; })(work.en[i]);
        zhRow.appendChild(btn);
    }
    line.appendChild(zhRow);
    var en = litEl('div', 'lit-en');
    if (work.en[i]) litAppendEn(en, work.en[i]);
    else en.appendChild(litEl('span', 'lit-missing', '（未翻译）'));
    line.appendChild(en);
    return line;
}

function litVocabRow(w) {
    var row = litEl('div', 'word-list-item lit-vocab-row');
    var main = litEl('div', 'lit-vocab-main');
    var head = litEl('div', 'lit-vocab-head');
    head.appendChild(litEl('span', 'status-dot lit-dot-' + w.status));
    head.appendChild(litEl('span', 'word', w.word));
    if (w.entry && w.entry.pos) head.appendChild(litEl('span', 'lit-vocab-pos', w.entry.pos));
    if (w.count > 1) head.appendChild(litEl('span', 'lit-vocab-count', '×' + w.count));
    main.appendChild(head);
    main.appendChild(litEl('div', 'def', w.entry ? w.entry.definition : ''));
    row.appendChild(main);
    var sp = litEl('button', 'btn btn-ghost btn-sm lit-speak', '发音');
    sp.onclick = function(e) { e.stopPropagation(); speakWord(w.word); };
    row.appendChild(sp);
    row.onclick = function() { showWordDetail(w.word); };
    return row;
}

function litRenderReader() {
    var work = litFind(litCurrentId), i;
    if (!work) { litView = 'shelf'; renderLiterature(); return; }
    $('litReadTitle').textContent = '《' + work.title + '》';
    $('litReadAuthor').textContent = (work.author ? work.author : '') + (work.model ? (work.author ? ' · ' : '') + '译文：' + work.model : '');
    litSetChip('litChipHide', litOpts.hideEn, '隐藏译文');
    litSetChip('litChipNew', litOpts.onlyNew, '只圈生词');
    litSetChip('litChipVocab', litOpts.vocab, '词汇表');
    var info = litAnalyze(work);
    $('litReadSummary').textContent = '六级词汇 ' + info.words.length + ' · 待学 ' + info.pending + (info.wrong ? '（错词 ' + info.wrong + '）' : '');
    var vocab = $('litVocab');
    vocab.innerHTML = '';
    vocab.style.display = litOpts.vocab ? '' : 'none';
    if (litOpts.vocab) for (i = 0; i < info.words.length; i++) vocab.appendChild(litVocabRow(info.words[i]));
    var box = $('litLines');
    box.innerHTML = '';
    for (i = 0; i < work.zh.length; i++) box.appendChild(litLineNode(work, i));
    $('litStudyBtn').textContent = '学习本文生词 (' + info.pending + ')';
    $('litRetranslateBtn').textContent = litMissing(work).length ? '翻译剩余行' : '重新翻译';
    var enOnly = litIsEnOnly(work);
    $('litRetranslateBtn').style.display = enOnly ? 'none' : '';
    $('litClozeBtn').style.display = enOnly ? 'none' : '';
}

/* ---------- 交互入口（内联 onclick 调用） ---------- */

function litOpenImport() {
    litView = 'import';
    renderLiterature();
    window.scrollTo(0, 0);
}

function litShowShelf() {
    litView = 'shelf';
    renderLiterature();
    window.scrollTo(0, 0);
}

function litOpenWork(id) {
    litCurrentId = id;
    litView = 'read';
    if (typeof litCardReset === 'function') litCardReset();
    renderLiterature();
    window.scrollTo(0, 0);
}

function litUseSample(i) {
    var s = LIT_SAMPLES[i];
    if (!s) return;
    litView = 'import';
    litAiOpen = !litLoadAI().apiKey;
    renderLiterature();
    $('litTitle').value = s.title;
    $('litAuthor').value = s.author;
    $('litZh').value = s.text;
    $('litEn').value = '';
    window.scrollTo(0, 0);
    if (litAiOpen) showToast('填入翻译服务的 API Key 后即可自动翻译', 'info');
}

function litPickFile() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,text/plain';
    input.onchange = function(e) {
        var file = e.target.files[0];
        if (!file) return;
        var apply = function(text) {
            text = String(text || '').replace(/^\uFEFF/, '').trim();
            if (!text) { showToast('文件内容为空', 'error'); return; }
            $('litZh').value = $('litZh').value.trim() ? $('litZh').value.trim() + '\n' + text : text;
            if (!$('litTitle').value) $('litTitle').value = file.name.replace(/\.[^.]+$/, '').slice(0, 30);
        };
        var reader = new FileReader();
        // 中文 TXT 常见 GBK 编码：先按 UTF-8 严格解码，失败再按 GBK
        reader.onload = function(ev) {
            var bytes = new Uint8Array(ev.target.result), text;
            try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
            catch (err) {
                try { text = new TextDecoder('gbk').decode(bytes); }
                catch (err2) { text = new TextDecoder().decode(bytes); }
            }
            apply(text);
        };
        reader.onerror = function() { showToast('读取文件失败', 'error'); };
        reader.readAsArrayBuffer(file);
    };
    input.click();
}

function litToggleAI() {
    litAiOpen = !litAiOpen;
    $('litAiPanel').style.display = litAiOpen ? '' : 'none';
}

function litApplyPreset() {
    var p = litPreset($('litAiPreset').value);
    if (p && p.id !== 'custom') {
        $('litAiUrl').value = p.baseUrl;
        $('litAiModel').value = p.model;
    }
    litUpdateAIStatus();
}

function litSaveAI() {
    var cfg = litReadAIInputs();
    if (!cfg.baseUrl || !cfg.model) { showToast('请填写接口地址和模型名', 'error'); return; }
    if (!cfg.apiKey) { showToast('请填写 API Key', 'error'); return; }
    try { localStorage.setItem(LIT_AI_KEY, JSON.stringify(cfg)); }
    catch (e) { showToast('保存失败：浏览器存储不可用', 'error'); return; }
    litUpdateAIStatus();
    showToast('翻译服务已保存', 'success');
}

function litTestAI() {
    var cfg = litReadAIInputs();
    if (!litCheckAI(cfg)) return;
    var controller = new AbortController();
    var timer = setTimeout(function() { controller.abort(); }, 30000);
    showToast('正在测试连接…', 'info');
    litChat(cfg, [{ role: 'user', content: '只回复两个字母：OK' }], controller.signal, 2048).then(function() {
        clearTimeout(timer);
        showToast('连接成功（' + cfg.model + '）', 'success');
    }).catch(function(e) {
        clearTimeout(timer);
        showToast('连接失败：' + litErrMsg(e), 'error');
    });
}

function litSubmitImport() {
    if (litJob) { showToast('正在翻译中，请稍候', 'info'); return; }
    var zh = litSplitZh($('litZh').value);
    var enText = $('litEn').value, i, enOnly = false, enLines = [], fallbackTitle = '';
    if (!zh.length) {
        enLines = litSplitEn(enText);
        if (!enLines.length) { showToast('请先粘贴中文原文，或把纯英文文章粘贴到「英文译文」一栏', 'error'); return; }
        zh = enLines.map(function() { return ''; });
        enOnly = true;
        fallbackTitle = enLines[0];
    } else {
        fallbackTitle = zh[0];
    }
    fallbackTitle = fallbackTitle.replace(/[，。！？；,.!?;].*$/, '').split(/\s+/).slice(0, 4).join(' ').slice(0, 30);
    var work = {
        id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        title: $('litTitle').value.trim() || fallbackTitle,
        author: $('litAuthor').value.trim(),
        zh: zh,
        en: [],
        time: Date.now(),
        model: ''
    };
    if (enOnly) {
        work.en = enLines;
        litWorks.unshift(work);
        litSave();
        showToast('已导入英文文章（共 ' + work.en.length + ' 行）', 'success');
        litOpenWork(work.id);
        return;
    }
    if (enText.trim()) {
        var en = enText.split(/\r?\n/).map(function(l) { return l.trim(); }).filter(function(l) { return l; });
        if (en.length !== zh.length && !confirm('中文 ' + zh.length + ' 行，英文 ' + en.length + ' 行，行数不一致。\n将按顺序逐行对应，多出的行会被忽略。是否继续？')) return;
        for (i = 0; i < zh.length; i++) work.en[i] = en[i] || '';
        litWorks.unshift(work);
        litSave();
        showToast('已导入（使用自带译文）', 'success');
        litOpenWork(work.id);
        return;
    }
    var cfg = litEffectiveAI();
    if (!litCheckAI(cfg)) return;
    work.model = cfg.model;
    litWorks.unshift(work);
    litSave();
    litStartJob(work, litMissing(work));
}

function litDeleteWork(id) {
    var work = litFind(id);
    if (!work) return;
    if (!confirm('删除《' + work.title + '》？译文也会一并删除。')) return;
    litWorks.splice(litWorks.indexOf(work), 1);
    litSave();
    if (litCurrentId === id) { litCurrentId = null; litView = 'shelf'; }
    renderLiterature();
    showToast('已删除', 'info');
}

function litToggle(opt) {
    litOpts[opt] = !litOpts[opt];
    litRenderReader();
}

function litOnLinesClick(e) {
    var wordEl = e.target.closest ? e.target.closest('.lit-word') : null;
    if (wordEl && !wordEl.classList.contains('lit-quiet')) {
        showWordDetail(wordEl.getAttribute('data-lemma'));
        return;
    }
    var line = e.target.closest ? e.target.closest('.lit-line') : null;
    if (line && litOpts.hideEn) line.classList.toggle('lit-reveal');
}

function onWordDetailClosed() {
    if (litView === 'read') litRenderReader();
    else if (litView === 'shelf') litRenderShelf();
}

function litStudy() {
    var work = litFind(litCurrentId);
    if (!work) return;
    var words = litAnalyze(work).words.filter(function(w) { return w.status !== 'mastered'; }).map(function(w) { return w.entry; });
    if (!words.length) { showToast('本文词汇已全部掌握', 'info'); return; }
    switchTab('memorize');
    startReviewMode('literature', words, '《' + work.title + '》生词');
}

function litSpeakAll() {
    var work = litFind(litCurrentId);
    if (!work) return;
    var text = [];
    for (var i = 0; i < work.en.length; i++) if (work.en[i]) text.push(work.en[i]);
    if (!text.length) { showToast('本文还没有译文', 'info'); return; }
    speakWord(text.join(' '));
}

/* ---------- 填空练习：把译文里的六级词挖空，拼写填回 ---------- */

var litClozeDone = false;
var litClozeHint = false;

/* 有六级词可挖的译文行号；开了「只圈生词」时已掌握的词不挖 */
function litClozeLines(work) {
    var out = [], re = new RegExp(LIT_TOKEN_RE.source, 'g');
    for (var i = 0; i < work.zh.length; i++) {
        if (!work.en[i]) continue;
        re.lastIndex = 0;
        var m;
        while ((m = re.exec(work.en[i])) !== null) {
            if (litClozeIsBlank(m[0])) { out.push(i); break; }
        }
    }
    return out;
}

function litClozeIsBlank(token) {
    var lemma = litLemma(token);
    return !!lemma && !(litOpts.onlyNew && litStatus(lemma) === 'mastered');
}

function litClozeNorm(text) {
    return String(text || '').trim().toLowerCase().replace(/[\u2018\u2019]/g, "'");
}

function litOpenCloze() {
    var work = litFind(litCurrentId);
    if (!work || litJob) return;
    if (!litClozeLines(work).length) { showToast('本文还没有可填空的六级词汇，请先翻译', 'info'); return; }
    litClozeDone = false;
    litView = 'cloze';
    renderLiterature();
    window.scrollTo(0, 0);
}

function litCloseCloze() {
    litView = 'read';
    renderLiterature();
    window.scrollTo(0, 0);
}

function litClozeRedo() {
    litClozeDone = false;
    // 先清掉已填的内容，否则重绘时会原样保留
    $('litClozeLines').innerHTML = '';
    litRenderCloze();
}

function litClozeToggleHint() {
    litClozeHint = !litClozeHint;
    litRenderCloze();
}

function litClozeCheck() {
    if (litClozeDone) return;
    litClozeGrade(true);
}

function litClozeBlank(lemma, surface, value) {
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'lit-blank';
    input.setAttribute('data-lemma', lemma);
    input.setAttribute('data-answer', surface);
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('spellcheck', 'false');
    input.maxLength = surface.length + 6;
    input.style.width = Math.max(4, surface.length + 2) + 'ch';
    if (litClozeHint) input.placeholder = surface.charAt(0) + '\u2026';
    if (value) input.value = value;
    return input;
}

function litClozeAppendBlanks(container, text, typed) {
    var re = new RegExp(LIT_TOKEN_RE.source, 'g'), m, last = 0;
    while ((m = re.exec(text)) !== null) {
        if (m.index > last) container.appendChild(document.createTextNode(text.slice(last, m.index)));
        if (litClozeIsBlank(m[0])) container.appendChild(litClozeBlank(litLemma(m[0]), m[0], typed.length ? typed.shift() : ''));
        else container.appendChild(document.createTextNode(m[0]));
        last = re.lastIndex;
    }
    if (last < text.length) container.appendChild(document.createTextNode(text.slice(last)));
}

function litRenderCloze() {
    var work = litFind(litCurrentId);
    if (!work) { litView = 'shelf'; renderLiterature(); return; }
    var box = $('litClozeLines'), i;
    // 重绘前记住已经输入的内容
    var old = box.querySelectorAll('.lit-blank'), typed = [];
    for (i = 0; i < old.length; i++) typed.push(old[i].value);
    box.innerHTML = '';
    var lines = litClozeLines(work);
    for (i = 0; i < lines.length; i++) {
        var line = litEl('div', 'lit-line');
        line.appendChild(litEl('div', 'lit-zh', work.zh[lines[i]]));
        var en = litEl('div', 'lit-en');
        litClozeAppendBlanks(en, work.en[lines[i]], typed);
        line.appendChild(en);
        box.appendChild(line);
    }
    var inputs = box.querySelectorAll('.lit-blank'), total = inputs.length, j;
    for (j = 0; j < total; j++) inputs[j].setAttribute('data-idx', j);
    $('litClozeTitle').textContent = '填空练习';
    $('litClozeSummary').textContent = '《' + work.title + '》 · ' + lines.length + ' 句 · ' + total + ' 个空';
    litSetChip('litChipHint', litClozeHint, '首字母提示');
    $('litClozeCheck').style.display = litClozeDone ? 'none' : '';
    $('litClozeRedo').style.display = litClozeDone ? '' : 'none';
    $('litClozeReview').style.display = 'none';
    $('litClozeReview').innerHTML = '';
    // 从别的标签页切回来时批改结果还在
    if (litClozeDone) litClozeGrade(false);
}

/* record 为真时把答错的词记进错词本 */
function litClozeGrade(record) {
    var inputs = document.querySelectorAll('#litCloze .lit-blank');
    var ok = 0, wrong = [], i, input, want, lemma, got, fix;
    for (i = 0; i < inputs.length; i++) {
        input = inputs[i];
        input.readOnly = true;
        want = input.getAttribute('data-answer');
        lemma = input.getAttribute('data-lemma');
        got = litClozeNorm(input.value);
        if (got && got === litClozeNorm(want)) {
            ok++;
            input.className = 'lit-blank ok';
        } else if (got && got === lemma) {
            // 填的是原形：算对，但提示这一句用的是变形
            ok++;
            input.className = 'lit-blank ok';
            input.parentNode.insertBefore(litEl('span', 'lit-blank-fix lit-blank-form', '此处用 ' + want), input.nextSibling);
        } else {
            input.className = 'lit-blank bad';
            fix = litEl('span', 'lit-blank-fix', want);
            fix.onclick = (function(word) { return function() { showWordDetail(word); }; })(lemma);
            input.parentNode.insertBefore(fix, input.nextSibling);
            if (wrong.indexOf(lemma) === -1) wrong.push(lemma);
            if (record && litWordIndex[lemma]) addErrorWord(litWordIndex[lemma]);
        }
    }
    $('litClozeSummary').textContent = '《' + (litFind(litCurrentId) || {}).title + '》 · 答对 ' + ok + ' / ' + inputs.length;
    var review = $('litClozeReview');
    review.innerHTML = '';
    if (wrong.length) {
        review.appendChild(litEl('div', 'font-medium mb-2', '答错的词（已加入错词本）'));
        for (i = 0; i < wrong.length; i++) review.appendChild(litVocabRow({ word: wrong[i], entry: litWordIndex[wrong[i]], count: 1, status: litStatus(wrong[i]) }));
    }
    review.style.display = wrong.length ? '' : 'none';
    litClozeDone = true;
    $('litClozeCheck').style.display = 'none';
    $('litClozeRedo').style.display = '';
    if (record) {
        updateStats();
        showToast(ok === inputs.length ? '全部答对' : '答对 ' + ok + ' / ' + inputs.length + (wrong.length ? '，' + wrong.length + ' 个词已加入错词本' : ''), ok === inputs.length ? 'success' : 'info');
    }
}

/* ---------- 初始化 ---------- */

function litInit() {
    var root = $('literature');
    if (!root) return;
    litWorks = litLoad();
    var cfg = litLoadAI();
    litAiOpen = !cfg.apiKey;
    var sel = $('litAiPreset');
    sel.innerHTML = '';
    for (var i = 0; i < LIT_PRESETS.length; i++) {
        var o = document.createElement('option');
        o.value = LIT_PRESETS[i].id;
        o.textContent = LIT_PRESETS[i].name;
        sel.appendChild(o);
    }
    $('litAiUrl').value = cfg.baseUrl || '';
    $('litAiModel').value = cfg.model || '';
    $('litAiKey').value = cfg.apiKey || '';
    litDetectPreset();
    litUpdateAIStatus();
    $('litLines').addEventListener('click', litOnLinesClick);
    // 填空里按回车跳到下一空，最后一空直接批改
    $('litClozeLines').addEventListener('keydown', function(e) {
        var inputs, i, idx = -1;
        if (e.key !== 'Enter' || litClozeDone) return;
        inputs = this.querySelectorAll('.lit-blank');
        for (i = 0; i < inputs.length; i++) if (inputs[i] === e.target) idx = i;
        if (idx === -1) return;
        e.preventDefault();
        if (idx + 1 < inputs.length) inputs[idx + 1].focus();
        else litClozeCheck();
    });
}

litBuildIndex();
litInit();
