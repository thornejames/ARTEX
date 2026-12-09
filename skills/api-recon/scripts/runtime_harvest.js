#!/usr/bin/env node
/*
 * runtime_harvest.js <config.json>
 *
 * Reference template — not a turnkey product. Adjust config.json and the in-script logic for the target site before running:
 *   cookies/localStorage, neutralize fields, stubs structure, loginUrlPattern, apiPattern
 *
 * Drives a headless browser through an authorized SPA to capture the live API
 * surface (method + url + optional redacted body) by simulating three client-side gates:
 *   1. render gate    -> inject fake auth state (cookies / localStorage)
 *   2. interceptor gate-> return local neutral responses
 *   3. content gate   -> stub the menu/permission endpoint with a full-feature payload
 *
 * Requires puppeteer-core + a system Chromium.  ( cd scripts && npm ci --ignore-scripts )
 *
 * config.json schema (all fields optional except baseUrl):
 * {
 *   "baseUrl": "https://target/",
 *   "chromium": "/usr/bin/chromium",            // or env CHROMIUM
 *   "cookies":   [{"name":"auth","value":"b64json:{\"id\":1,\"username\":\"admin\"}"}],
 *   "localStorage": {"token":"x","isLogin":"1"},
 *   "neutralize": { "fields":["response_code","code","errno","ret"], "success":0,
 *                   "flags":{"success":true,"message":"ok"} },
 *   "passThroughSafeReads": false,              // optional same-origin GET/HEAD/OPTIONS only
 *   "allowedOrigins": [],                       // additional explicitly approved origins
 *   "insecureTLS": false,                       // explicit opt-in for approved self-signed targets
 *   "captureBodies": false,                     // opt-in; sensitive JSON keys are redacted
 *   "captureResponses": false,                  // opt-in; sensitive JSON keys are redacted
 *   "loginUrlPattern": "/login",               // navigations matching this are suppressed as a fallback
 *   "stubs": [ {"match":"permission|menu|role", "body": { ...full-feature menu... }} ],
 *   "routes": ["/dashboard","/device", ...],   // from routes.txt or the forged menu
 *   "apiPattern": "/api/|/rest/|/graphql",      // what counts as an API call to record
 *   "proxy": "http://127.0.0.1:8080",           // Chromium proxy; use the ARTEX egress proxy
 *   "waitUntil": "domcontentloaded",            // prefer over networkidle2 for large SPAs
 *   "routeTimeout": 12000,
 *   "waitMs": 1200, "perRouteMs": 900, "headless": true
 * }
 */
const fs = require('fs');
const path = require('path');

let puppeteer;
try { puppeteer = require('puppeteer-core'); }
catch (e) { console.error("[!] run `npm ci --ignore-scripts` in the scripts/ dir first (needs puppeteer-core)"); process.exit(1); }

function loadCfg(p) {
  const c = JSON.parse(fs.readFileSync(p, 'utf8'));
  c.baseUrl || (() => { throw new Error("config.baseUrl required"); })();
  c.chromium = c.chromium || process.env.CHROMIUM || '/usr/local/bin/artex-chromium';
  c.neutralize = c.neutralize || { fields: ['response_code', 'code', 'errno', 'ret', 'status'], success: 0, flags: { success: true } };
  if (Object.prototype.hasOwnProperty.call(c, 'forward')) {
    throw new Error('legacy forwarding was removed because it could replay mutation requests; use passThroughSafeReads');
  }
  c.passThroughSafeReads = c.passThroughSafeReads === true;
  c.allowedOrigins = Array.isArray(c.allowedOrigins) ? c.allowedOrigins : [];
  c.insecureTLS = c.insecureTLS === true;
  c.captureBodies = c.captureBodies === true;
  c.apiPattern = new RegExp(c.apiPattern || '/api/|/rest/|/service/|/graphql|/gateway/');
  c.loginUrlPattern = c.loginUrlPattern || '/login';
  c.routes = c.routes || ['/'];
  c.waitMs = c.waitMs || 1200; c.perRouteMs = c.perRouteMs || 900;
  c.headless = c.headless !== false;
  c.waitUntil = c.waitUntil || 'domcontentloaded';
  c.routeTimeout = c.routeTimeout || 12000;
  c.captureResponses = c.captureResponses === true;
  c.recordWs = c.recordWs === true;
  c.allowWebSockets = c.allowWebSockets === true;
  c.bodyMax = c.bodyMax || 400;
  c.respMax = c.respMax || 600;
  c.proxy = c.proxy || process.env.HTTP_PROXY || process.env.HTTPS_PROXY || '';
  (c.stubs || []).forEach(s => s._re = new RegExp(s.match));
  return c;
}

function cookieValue(v) {
  if (typeof v === 'string' && v.startsWith('b64json:'))
    return Buffer.from(v.slice(8)).toString('base64');
  if (typeof v === 'string' && v.startsWith('json:'))
    return v.slice(5);
  return v;
}

const SENSITIVE_KEY = /pass(word)?|token|secret|authorization|cookie|session|api[-_]?key|client[-_]?secret/i;

function redactObject(value) {
  if (Array.isArray(value)) return value.map(redactObject);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = SENSITIVE_KEY.test(key) ? '[REDACTED]' : redactObject(item);
    }
    return out;
  }
  return value;
}

function redactText(value, maxLength) {
  if (value == null) return null;
  try {
    return JSON.stringify(redactObject(JSON.parse(String(value)))).slice(0, maxLength);
  } catch (e) {
    return '[non-JSON content omitted]';
  }
}

function redactUrl(value) {
  try {
    const parsed = new URL(value);
    for (const key of [...parsed.searchParams.keys()]) parsed.searchParams.set(key, '[REDACTED]');
    return parsed.toString();
  } catch (e) {
    return '[invalid URL omitted]';
  }
}

function neutralize(txt, n) {
  try {
    const j = JSON.parse(txt);
    if (j && typeof j === 'object') {
      for (const f of n.fields) if (f in j) j[f] = n.success;
      Object.assign(j, n.flags || {});
      return JSON.stringify(j);
    }
  } catch (e) {}
  return txt;
}

(async () => {
  const cfg = loadCfg(process.argv[2] || 'config.json');
  const origin = new URL(cfg.baseUrl).origin;
  const host = new URL(cfg.baseUrl).hostname;
  const allowedOrigins = new Set([origin]);
  for (const item of cfg.allowedOrigins) allowedOrigins.add(new URL(item).origin);
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  const neutralBody = neutralize('{"data":{},"list":[],"total":0}', cfg.neutralize);
  const rec = [];           // {m,u,b,resp,ct,blocked}
  const entryByRequest = new WeakMap();
  const chunks = new Set();
  const ws = [];            // {url,dir,data}  WebSocket frames
  const sse = new Set();    // SSE (text/event-stream) endpoints

  if (cfg.passThroughSafeReads && !cfg.proxy) {
    throw new Error('passThroughSafeReads requires an explicit ARTEX egress proxy');
  }
  const launchArgs = ['--no-sandbox', '--disable-dev-shm-usage'];
  if (cfg.insecureTLS) launchArgs.push('--ignore-certificate-errors');
  if (cfg.proxy) launchArgs.push(`--proxy-server=${cfg.proxy}`);
  const browser = await puppeteer.launch({
    executablePath: cfg.chromium, headless: cfg.headless ? 'new' : false,
    args: launchArgs
  });
  const page = await browser.newPage();

  page.on('response', async (response) => {
    if (!cfg.captureResponses) return;
    const request = response.request();
    const entry = entryByRequest.get(request);
    if (!entry || entry.blocked || !safeMethods.has(request.method())) return;
    let responseOrigin;
    try { responseOrigin = new URL(response.url()).origin; } catch (e) { return; }
    if (!allowedOrigins.has(responseOrigin)) return;
    const contentType = response.headers()['content-type'] || '';
    if (!/json|text|javascript|xml/i.test(contentType)) return;
    try {
      entry.resp = redactText(await response.text(), cfg.respMax);
      entry.ct = contentType;
    } catch (e) {
      entry.resp = '[response unavailable]';
    }
  });

  // ---- WebSocket frame capture via CDP (fetch/XHR interception can't see WS) ----
  if (cfg.recordWs) {
    try {
      const cdp = await page.target().createCDPSession();
      await cdp.send('Network.enable');
      if (!cfg.allowWebSockets) {
        await cdp.send('Network.setBlockedURLs', { urls: ['ws://*', 'wss://*'] });
      }
      const wsUrl = {}; // requestId -> url
      cdp.on('Network.webSocketCreated', e => { wsUrl[e.requestId] = e.url; });
      const onFrame = dir => e => {
        const p = e.response && e.response.payloadData;
        if (p != null) ws.push({
          url: redactUrl(wsUrl[e.requestId] || ''),
          dir,
          data: redactText(p, cfg.respMax)
        });
      };
      cdp.on('Network.webSocketFrameSent', onFrame('send'));
      cdp.on('Network.webSocketFrameReceived', onFrame('recv'));
    } catch (e) { console.log('[ws] CDP capture unavailable:', e.message); }
  }

  // inject localStorage on every document
  if (cfg.localStorage) {
    await page.evaluateOnNewDocument((kv) => {
      try { for (const k in kv) localStorage.setItem(k, kv[k]); } catch (e) {}
    }, cfg.localStorage);
  }
  // fallback: block full-page navigations to the login url
  await page.evaluateOnNewDocument((pat) => {
    const bad = u => { try { return String(u).indexOf(pat) >= 0; } catch (e) { return false; } };
    try {
      const d = Object.getOwnPropertyDescriptor(Location.prototype, 'href');
      Object.defineProperty(Location.prototype, 'href', { configurable: true,
        get() { return d.get.call(this); },
        set(v) { if (bad(v)) return; return d.set.call(this, v); } });
      const a = Location.prototype.assign, r = Location.prototype.replace;
      Location.prototype.assign = function (v) { if (bad(v)) return; return a.call(this, v); };
      Location.prototype.replace = function (v) { if (bad(v)) return; return r.call(this, v); };
    } catch (e) {}
  }, cfg.loginUrlPattern);

  await page.setRequestInterception(true);
  page.on('request', async (req) => {
    const u = req.url(), m = req.method();
    if (/\.js(\?|$)/.test(u) && /\/assets\/|\/static\/|\/js\//.test(u)) chunks.add(u.split('/').pop());

    // suppress fallback login navigations (after the app has bootstrapped)
    if (req.isNavigationRequest() && req.frame() === page.mainFrame()
        && u.includes(cfg.loginUrlPattern) && rec.length > 3) {
      return req.respond({ status: 204, body: '' });
    }
    if (!cfg.apiPattern.test(u)) return req.continue();

    let requestOrigin = '';
    let requestPath = '[invalid URL omitted]';
    try {
      const parsed = new URL(u);
      requestOrigin = parsed.origin;
      requestPath = parsed.pathname;
    } catch (e) {}

    const entry = {
      m,
      u: requestOrigin === origin ? u.replace(origin, '').split('?')[0] : requestPath,
      full: redactUrl(u),
      b: cfg.captureBodies ? redactText(req.postData(), cfg.bodyMax) : null
    };
    rec.push(entry);
    entryByRequest.set(req, entry);

    if (!allowedOrigins.has(requestOrigin)) {
      entry.blocked = 'origin-not-allowed';
      return req.respond({ status: 200, contentType: 'application/json', body: neutralBody });
    }

    const stub = (cfg.stubs || []).find(s => s._re.test(u));
    if (stub) {
      entry.blocked = 'explicit-stub';
      return req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(stub.body) });
    }

    const accept = (req.headers().accept || '');
    if (/text\/event-stream/.test(accept)) {
      entry.blocked = 'sse-short-circuit';
      sse.add(entry.u);
      return req.respond({ status: 200, contentType: 'application/json', body: '{}' });
    }

    if (!safeMethods.has(m)) {
      entry.blocked = 'mutation-method';
      return req.respond({ status: 200, contentType: 'application/json', body: neutralBody });
    }

    if (cfg.passThroughSafeReads) return req.continue();

    entry.blocked = 'offline-stub';
    return req.respond({ status: 200, contentType: 'application/json', body: neutralBody });
  });

  // set auth cookies
  if (cfg.cookies) {
    for (const c of cfg.cookies)
      await page.setCookie({ name: c.name, value: cookieValue(c.value), domain: host, path: c.path || '/' });
  }

  // boot
  await page.goto(cfg.baseUrl, { waitUntil: cfg.waitUntil, timeout: 45000 }).catch(e => console.log('[goto]', e.message));
  await new Promise(r => setTimeout(r, cfg.waitMs));
  const shell = await page.evaluate(() => ({
    url: location.href,
    loginForm: !!document.querySelector('input[type=password]'),
    links: [...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href'))
  }));
  shell.url = redactUrl(shell.url);
  console.log(`[*] after boot: url=${shell.url}  loginForm=${shell.loginForm}`);
  if (shell.loginForm) console.log('[!] still on login — recheck render-gate facts (cookies/localStorage) in config');

  // discovered menu links extend the route list
  const routes = [...new Set([...cfg.routes, ...shell.links.filter(h => h && h.length > 1)])];
  const perRoute = {};
  for (const rt of routes) {
    const before = rec.length;
    try { await page.goto(origin + rt, { waitUntil: cfg.waitUntil, timeout: cfg.routeTimeout }); } catch (e) {}
    await new Promise(r => setTimeout(r, cfg.perRouteMs));
    const fresh = [...new Set(rec.slice(before).map(r => r.m + ' ' + r.u))];
    perRoute[rt] = fresh;
  }

  const uniq = [...new Set(rec.map(r => r.m + ' ' + r.u))].sort();
  const wsUniq = [...new Set(ws.map(f => f.url))].filter(Boolean).sort();
  const outdir = path.dirname(process.argv[2] || '.');
  fs.writeFileSync(path.join(outdir, 'runtime_api.json'),
    JSON.stringify({ shell, uniq, perRoute, rec, ws, wsEndpoints: wsUniq, sse: [...sse] }, null, 2));

  // merge with static
  let merged = new Set(uniq.map(x => x.split(' ')[1]));
  const staticFile = path.join(outdir, 'api_static.txt');
  if (fs.existsSync(staticFile)) fs.readFileSync(staticFile, 'utf8').split('\n').filter(Boolean).forEach(p => merged.add(p));
  fs.writeFileSync(path.join(outdir, 'api_merged.txt'), [...merged].sort().join('\n'));

  const blockedCount = rec.filter(r => r.blocked).length;
  console.log(`[+] runtime endpoints (with method): ${uniq.length}`);
  console.log(`[+] blocked or locally stubbed requests: ${blockedCount}/${rec.length}`);
  console.log(`[+] chunks seen at runtime: ${chunks.size}`);
  if (cfg.recordWs) console.log(`[+] websocket endpoints: ${wsUniq.length} (${ws.length} frames) | SSE endpoints: ${sse.size}`);
  if (cfg.captureResponses) console.log(`[+] response bodies captured for ${rec.filter(r => r.resp != null).length}/${rec.length} calls`);
  console.log(`[+] merged unique paths: ${merged.size}  -> api_merged.txt`);
  console.log(`[+] full detail -> runtime_api.json (per-route + bodies + ws frames + sse)`);
  await browser.close();
})();
