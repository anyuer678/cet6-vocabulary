// 无头 Chrome / Edge 驱动，只依赖 Node 内置模块（Node >= 22），用于本地界面验证，不访问互联网。
// 用法（在仓库根目录执行）：
//   node tools/cdp.js <scenario.js> [--url=http://127.0.0.1:8765/index.html] [--w=400] [--h=860] [--scale=1]
//        [--out=<截图目录>] [--wait=1200] [--verbose] [--seed-<localStorage键>=<值>]
// scenario 导出 async function(api)，api 提供：
//   check(name, cond, detail)   断言并计数
//   ev(jsExpression)            在页面里执行表达式并返回结果（支持 await）
//   click(selector) / type(selector, text) / resize(w, h) / restore() / sleep(ms)
//   shot(name, fullPage)        截图保存到 --out 目录（默认系统临时目录下的 cet6-shots）
// 结束时打印 RESULT 行；有断言失败或页面出现未捕获异常时退出码为 1。
// 可用环境变量 CHROME_PATH 指定浏览器可执行文件。
'use strict';
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const sleep = ms => new Promise(r => setTimeout(r, ms));

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error('未找到 Chrome / Edge，可用环境变量 CHROME_PATH 指定浏览器路径');
}

async function main() {
  const args = process.argv.slice(2);
  const scenarioPath = args.find(a => !a.startsWith('--'));
  if (!scenarioPath) throw new Error('用法: node tools/cdp.js <scenario.js> [选项]');
  const opt = {};
  const seed = {};
  args.filter(a => a.startsWith('--')).forEach(a => {
    const i = a.indexOf('=');
    const k = i === -1 ? a.slice(2) : a.slice(2, i);
    const v = i === -1 ? 'true' : a.slice(i + 1);
    if (k.startsWith('seed-')) seed[k.slice(5)] = v; else opt[k] = v;
  });
  const url = opt.url || 'http://127.0.0.1:8765/index.html';
  const width = +(opt.w || 400), height = +(opt.h || 860), scale = +(opt.scale || 1);
  const verbose = !!opt.verbose;
  const outDir = opt.out || path.join(os.tmpdir(), 'cet6-shots');
  fs.mkdirSync(outDir, { recursive: true });

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-profile-'));
  const chrome = spawn(findBrowser(), [
    '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
    '--disable-extensions', '--mute-audio', '--window-size=600,900', 'about:blank'
  ], { stdio: 'ignore' });

  const cleanup = () => {
    try { execSync('taskkill /PID ' + chrome.pid + ' /T /F', { stdio: 'ignore' }); } catch (e) {}
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) {}
  };
  process.on('exit', cleanup);

  const portFile = path.join(profile, 'DevToolsActivePort');
  let port = null;
  for (let i = 0; i < 150 && !port; i++) {
    if (fs.existsSync(portFile)) port = (fs.readFileSync(portFile, 'utf8').split('\n')[0] || '').trim();
    if (!port) await sleep(100);
  }
  if (!port) throw new Error('浏览器没有启动');

  let page = null;
  for (let i = 0; i < 60 && !page; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
      page = list.find(t => t.type === 'page');
    } catch (e) {}
    if (!page) await sleep(100);
  }
  if (!page) throw new Error('找不到页面目标');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = m => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? p.rej(new Error(msg.error.message)) : p.res(msg.result);
    } else if (msg.method) {
      listeners.slice().forEach(l => l(msg));
    }
  };
  const send = (method, params) => new Promise((res, rej) => {
    const id = ++seq; pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });
  const once = method => new Promise(res => {
    const l = msg => { if (msg.method === method) { listeners.splice(listeners.indexOf(l), 1); res(msg.params); } };
    listeners.push(l);
  });

  const metrics = h => send('Emulation.setDeviceMetricsOverride', { width, height: h || height, deviceScaleFactor: scale, mobile: true });
  await send('Page.enable');
  await send('Runtime.enable');
  await metrics();

  const logs = [];
  const exceptions = [];
  listeners.push(msg => {
    if (msg.method === 'Runtime.consoleAPICalled') {
      const t = msg.params.type;
      logs.push('[console.' + t + '] ' + msg.params.args.map(a => a.value !== undefined ? String(a.value) : (a.description || '')).join(' '));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      const text = ((d.exception && d.exception.description) || d.text || '').split('\n')[0];
      exceptions.push(text);
      logs.push('[exception] ' + text);
    }
  });

  // 预置 localStorage（需要在应用脚本执行前写入，所以先打开同源的一个静态文件）
  if (Object.keys(seed).length) {
    await send('Page.navigate', { url: new URL(url).origin + '/manifest.json' });
    await sleep(300);
    await send('Runtime.evaluate', { expression: '(() => { const s = ' + JSON.stringify(seed) + '; for (const k in s) localStorage.setItem(k, s[k]); return true; })()' });
  }

  const loaded = once('Page.loadEventFired');
  await send('Page.navigate', { url });
  await Promise.race([loaded, sleep(20000)]);
  await sleep(+(opt.wait || 1200));

  let pass = 0, fail = 0;
  const api = {
    sleep, logs, url, outDir,
    check: (name, cond, detail) => {
      if (cond) { pass++; console.log('  PASS ' + name); }
      else { fail++; console.log('  FAIL ' + name + (detail !== undefined ? ' — ' + JSON.stringify(detail) : '')); }
    },
    ev: async expression => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) {
        const d = r.exceptionDetails;
        throw new Error('ev failed: ' + ((d.exception && d.exception.description) || d.text) + '\n' + expression);
      }
      return r.result.value;
    },
    click: selector => api.ev('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) throw new Error("no element: " + ' + JSON.stringify(selector) + '); el.click(); return true; })()'),
    type: (selector, value) => api.ev('(() => { const el = document.querySelector(' + JSON.stringify(selector) + '); if (!el) throw new Error("no element: " + ' + JSON.stringify(selector) + '); el.value = ' + JSON.stringify(value) + '; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); return true; })()'),
    resize: (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h || height, deviceScaleFactor: scale, mobile: false }),
    restore: () => metrics(),
    shot: async (name, full) => {
      let file = path.join(outDir, name + '.png');
      if (full) {
        const m = await send('Page.getLayoutMetrics');
        const h = Math.min(12000, Math.max(height, Math.ceil(m.cssContentSize.height)));
        await metrics(h);
        await sleep(250);
        const r = await send('Page.captureScreenshot', { format: 'png' });
        await metrics();
        fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
        return file;
      }
      const r = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
      return file;
    }
  };

  let failure = null;
  try {
    await require(path.resolve(scenarioPath))(api);
  } catch (e) {
    failure = e;
  } finally {
    ws.close();
  }
  cleanup();
  const shown = verbose ? logs : logs.filter(l => !l.startsWith('[console.log]'));
  if (shown.length) console.log(shown.join('\n'));
  console.log('RESULT: ' + pass + ' passed, ' + fail + ' failed' + (exceptions.length ? ', ' + exceptions.length + ' page exception(s)' : '') + ' | screenshots: ' + outDir);
  if (failure) { console.error('SCENARIO FAILED: ' + (failure.stack || failure)); process.exit(1); }
  process.exit(fail || exceptions.length ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
