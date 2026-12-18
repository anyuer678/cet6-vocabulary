// 本地模拟的 OpenAI 兼容 chat/completions 接口，用来验证翻译等功能，不产生任何费用、不访问互联网。
// 用法：node tools/mock-llm.js [端口，默认 8766]
//   POST http://127.0.0.1:<端口>/<模式>/chat/completions
//   模式：ok | fenced | strings | reordered | flaky | partial | notemp | auth | badmodel | rate | nocontent | slow
//   GET /log 返回请求日志，GET /reset 清空日志
'use strict';
const http = require('http');
const PORT = +(process.argv[2] || 8766);
const log = [];

const server = http.createServer((req, res) => {
  const cors = {
    'Access-Control-Allow-Origin': req.headers.origin || '*',
    'Access-Control-Allow-Headers': 'authorization,content-type',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Access-Control-Max-Age': '600'
  };
  const path = req.url.split('?')[0];
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  if (path === '/log') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(log));
    return;
  }
  if (path === '/reset') { log.length = 0; res.writeHead(204); res.end(); return; }
  let body = '';
  req.on('data', c => { body += c; });
  req.on('end', () => {
    const mode = path.split('/')[1] || 'ok';
    let data = {};
    try { data = JSON.parse(body); } catch (e) {}
    const msgs = data.messages || [];
    let lines = [];
    try { lines = JSON.parse((msgs[1] || {}).content || ''); } catch (e) {}
    const count = log.filter(l => l.mode === mode).length + 1;
    log.push({
      mode, n: count, model: data.model, lines: lines.length,
      auth: req.headers.authorization || '', hasTemp: 'temperature' in data, maxTokens: data.max_tokens,
      sys: String((msgs[0] || {}).content || '').slice(0, 12)
    });
    const send = (status, obj) => {
      res.writeHead(status, Object.assign({ 'Content-Type': 'application/json' }, cors));
      res.end(JSON.stringify(obj));
    };
    const content = c => send(200, { id: 'mock', choices: [{ message: { role: 'assistant', content: c } }] });
    const translated = lines.map(zh => ({ zh, en: 'Mock line: ' + zh }));
    if (mode === 'ok') return setTimeout(() => content(JSON.stringify(translated)), 300);
    if (mode === 'fenced') return content('```json\n' + JSON.stringify(translated) + '\n```');
    if (mode === 'strings') return content(JSON.stringify(lines.map(zh => 'Str: ' + zh)));
    if (mode === 'reordered') return content(JSON.stringify(translated.slice().reverse()));
    if (mode === 'flaky') return count === 1 ? content('Sorry, I cannot help with that request.') : content(JSON.stringify(translated));
    if (mode === 'partial') return content(JSON.stringify(translated.slice(0, -1)));
    if (mode === 'notemp') {
      if ('temperature' in data) return send(400, { error: { message: 'Unsupported parameter: temperature' } });
      return content(JSON.stringify(translated));
    }
    if (mode === 'auth') return send(401, { error: { message: 'Invalid API key' } });
    if (mode === 'badmodel') return send(404, { error: { message: 'Model Not Found' } });
    if (mode === 'rate') return send(429, { error: { message: 'Rate limit reached' } });
    if (mode === 'nocontent') return send(200, { choices: [{ message: { role: 'assistant', content: '' } }] });
    if (mode === 'slow') return setTimeout(() => content(JSON.stringify(translated)), 8000);
    send(404, { error: { message: 'unknown mode' } });
  });
});
server.listen(PORT, '127.0.0.1', () => console.log('mock llm listening on ' + PORT));
