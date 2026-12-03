#!/usr/bin/env node
'use strict';
// TDMCP bridge.
//
// Claude runs a plugin's server over stdio. TDMCP is an HTTP server inside
// TouchDesigner. This script sits between the two: each JSON-RPC message read
// from stdin is POSTed to http://127.0.0.1:<port>/mcp and the reply is written
// to stdout. It uses Node.js built-ins only and has no dependencies.
//
// Network: it connects to 127.0.0.1 and nowhere else. The host is fixed; only
// the port can be changed, with the TDMCP_PORT environment variable. During
// sign-in it also listens on a 127.0.0.1 port of its own for the redirect.
//
// Sign-in: when TDMCP answers 401, the bridge registers itself, opens the
// TDMCP sign-in page in the browser, and waits for someone to press Allow in
// the consent panel inside TouchDesigner (OAuth 2.1 authorization code with
// PKCE). The access token is kept, readable by this user only, in the TDMCP
// state folder beside TouchDesigner's preferences, and is sent only to TDMCP.
//
// Files: it reads its version from ../.claude-plugin/plugin.json and writes
// bridge_<port>.json and bridge_<port>.lock in the state folder. Nothing else.

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const readline = require('node:readline');
const { spawn } = require('node:child_process');

const DEFAULT_PORT = 13316;
const HOST = '127.0.0.1';
// The consent panel in TouchDesigner expires after five minutes.
const SIGN_IN_TIMEOUT_MS = 330 * 1000;
const CLIENT_NAME = 'Claude (TouchDesigner plugin)';

function log(msg) {
  process.stderr.write(`[tdmcp] ${msg}\n`);
}

function resolvePort() {
  const raw = (process.env.TDMCP_PORT || '').trim();
  if (!raw) return DEFAULT_PORT;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1024 || n > 65535) {
    log(`invalid TDMCP_PORT ${JSON.stringify(raw)}: expected an integer from 1024 to 65535`);
    process.exit(2);
  }
  return n;
}

// The plugin's version, sent on every request so TDMCP can warn when the
// plugin and the component come from different releases.
function pluginVersion() {
  try {
    const file = path.join(__dirname, '..', '.claude-plugin', 'plugin.json');
    const v = JSON.parse(fs.readFileSync(file, 'utf8')).version;
    return typeof v === 'string' && /^[\w.+-]{1,64}$/.test(v) ? v : '';
  } catch (err) {
    log(`could not read the plugin version: ${err.message}`);
    return '';
  }
}

// The folder TDMCP itself keeps its state in; its Storage page opens it.
function stateDir() {
  if (process.platform === 'win32') {
    const base = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(base, 'Derivative', 'TDMCP');
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'Derivative', 'TDMCP');
  }
  const base = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');
  return path.join(base, 'Derivative', 'TDMCP');
}

const port = resolvePort();
const base = `http://${HOST}:${port}`;
const version = pluginVersion();
const tokenFile = path.join(stateDir(), `bridge_${port}.json`);
const lockFile = path.join(stateDir(), `bridge_${port}.lock`);

// ── Token file ──────────────────────────────────────────────────────────────

function readToken() {
  try {
    const data = JSON.parse(fs.readFileSync(tokenFile, 'utf8'));
    if (typeof data.access_token === 'string' && data.access_token
        && typeof data.expires === 'number' && data.expires > Date.now()) {
      return data.access_token;
    }
  } catch (err) {
    // No file, or not ours: sign in.
  }
  return '';
}

function writeToken(accessToken, expiresInSeconds) {
  const data = { access_token: accessToken, expires: Date.now() + expiresInSeconds * 1000 };
  try {
    fs.mkdirSync(path.dirname(tokenFile), { recursive: true });
    const tmp = `${tokenFile}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
    fs.renameSync(tmp, tokenFile);
  } catch (err) {
    log(`could not save the sign-in (${err.message}); it lasts until this process ends`);
  }
}

function forgetToken(accessToken) {
  // Only when the file still holds the token TDMCP refused: another bridge
  // process may have signed in since.
  if (readToken() !== accessToken) return;
  try {
    fs.unlinkSync(tokenFile);
  } catch (err) {
    // Already gone.
  }
}

// ── Sign-in ─────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (err) {
    // Reported below with the status.
  }
  if (!res.ok || data === null || typeof data !== 'object') {
    const detail = data && (data.error_description || data.error);
    throw new Error(`${url} answered ${res.status}${detail ? `: ${detail}` : ''}`);
  }
  return data;
}

function openBrowser(url) {
  // Started without a shell, so nothing in the URL is interpreted.
  let command = 'xdg-open';
  let args = [url];
  if (process.platform === 'win32') {
    command = 'rundll32';
    args = ['url.dll,FileProtocolHandler', url];
  } else if (process.platform === 'darwin') {
    command = 'open';
  }
  try {
    const child = spawn(command, args, { stdio: 'ignore', detached: true });
    child.on('error', (err) => log(`could not open the browser (${err.message}); open ${url}`));
    child.unref();
  } catch (err) {
    log(`could not open the browser (${err.message}); open ${url}`);
  }
}

const CALLBACK_PAGE = (title, text) => '<!doctype html><meta charset="utf-8">'
  + `<title>TouchDesigner</title><body style="font-family:sans-serif;margin:3em">`
  + `<h2>${title}</h2><p>${text}</p></body>`;

// Listens on a free 127.0.0.1 port for the one redirect that ends the sign-in.
// Resolves with { redirectUri, result } where result is a promise of the code.
function listenForRedirect(state) {
  return new Promise((resolve, reject) => {
    let settle;
    const result = new Promise((res, rej) => { settle = { res, rej }; });
    result.catch(() => {});
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, base);
      if (url.pathname !== '/callback') {
        res.writeHead(404).end();
        return;
      }
      const code = url.searchParams.get('code');
      const ok = Boolean(code) && url.searchParams.get('state') === state;
      res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' });
      res.end(ok
        ? CALLBACK_PAGE('Connected', 'Claude is connected to TouchDesigner. You can close this tab.')
        : CALLBACK_PAGE('Not connected', 'The request was denied or has expired. Restart Claude to try again.'));
      server.close();
      if (ok) settle.res(code);
      else settle.rej(new Error(`sign-in was not allowed (${url.searchParams.get('error') || 'no code'})`));
    });
    const timer = setTimeout(() => {
      server.close();
      settle.rej(new Error('nobody answered the consent panel in TouchDesigner'));
    }, SIGN_IN_TIMEOUT_MS);
    server.on('close', () => clearTimeout(timer));
    server.on('error', reject);
    server.listen(0, HOST, () => {
      resolve({ redirectUri: `http://${HOST}:${server.address().port}/callback`, result });
    });
  });
}

// Claude can start a plugin's server twice at once. The lock lets one process
// run the sign-in while the other waits for the token it saves, so the user
// sees one browser tab and one consent panel.
let holdsLock = false;
process.on('exit', () => { if (holdsLock) releaseLock(); });

function takeLock() {
  try {
    fs.mkdirSync(path.dirname(lockFile), { recursive: true });
    fs.writeFileSync(lockFile, String(process.pid), { flag: 'wx' });
    holdsLock = true;
    return true;
  } catch (err) {
    try {
      if (Date.now() - fs.statSync(lockFile).mtimeMs > SIGN_IN_TIMEOUT_MS) {
        fs.unlinkSync(lockFile); // left by a process that died
        return takeLock();
      }
    } catch (statErr) {
      // Unreadable or just removed: wait as if another process holds it.
    }
    return false;
  }
}

function releaseLock() {
  holdsLock = false;
  try {
    fs.unlinkSync(lockFile);
  } catch (err) {
    // Already gone.
  }
}

async function waitForOtherSignIn() {
  log('another TDMCP bridge is signing in; waiting for it');
  const deadline = Date.now() + SIGN_IN_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await sleep(1000);
    const token = readToken();
    if (token) return token;
    if (!fs.existsSync(lockFile)) return '';
  }
  return '';
}

async function signIn() {
  while (!takeLock()) {
    const token = await waitForOtherSignIn();
    if (token) return token;
  }
  try {
    // A new registration for every sign-in: nothing cached can go stale when
    // registrations are cleared in TouchDesigner.
    const state = crypto.randomBytes(16).toString('base64url');
    const verifier = crypto.randomBytes(48).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    const { redirectUri, result } = await listenForRedirect(state);
    const client = await postJson(`${base}/register`, {
      client_name: CLIENT_NAME,
      redirect_uris: [redirectUri],
      grant_types: ['authorization_code'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    });
    const query = new URLSearchParams({
      response_type: 'code',
      client_id: client.client_id,
      redirect_uri: redirectUri,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state,
    });
    log('sign-in needed: press Allow in the consent panel in TouchDesigner');
    openBrowser(`${base}/authorize?${query}`);
    const code = await result;
    const token = await postJson(`${base}/token`, {
      grant_type: 'authorization_code',
      code,
      code_verifier: verifier,
      client_id: client.client_id,
      redirect_uri: redirectUri,
    });
    if (typeof token.access_token !== 'string' || !token.access_token) {
      throw new Error('TDMCP returned no access token');
    }
    writeToken(token.access_token, Number(token.expires_in) > 0 ? Number(token.expires_in) : 3600);
    log('signed in');
    return token.access_token;
  } finally {
    releaseLock();
  }
}

class SignInError extends Error {}

// One sign-in at a time in this process, however many requests are waiting.
let signingIn = null;
function freshToken(refused) {
  if (!signingIn) {
    forgetToken(refused);
    signingIn = (async () => readToken() || signIn())()
      .catch((err) => { throw new SignInError(`Sign-in to TouchDesigner failed: ${err.message}`); })
      .finally(() => { signingIn = null; });
  }
  return signingIn;
}

// ── Relay ───────────────────────────────────────────────────────────────────

let accessToken = readToken();

async function post(body, token) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (version) headers['X-TDMCP-Bridge'] = version;
  const res = await fetch(`${base}/mcp`, { method: 'POST', headers, body });
  // Always read the body, so the connection is left clean for the next request.
  return { status: res.status, text: await res.text() };
}

function reply(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

function replyError(message, text) {
  if (message && message.id !== undefined && message.id !== null) {
    reply({ jsonrpc: '2.0', id: message.id, error: { code: -32000, message: text } });
  }
}

async function relay(line) {
  let message = null;
  try {
    message = JSON.parse(line);
  } catch (err) {
    reply({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }
  let res;
  try {
    let sent = accessToken;
    res = await post(line, sent);
    if (res.status === 401) {
      // Signed out: revoked in TouchDesigner, expired, or never signed in.
      // If another request has signed in since this one was sent, use that.
      if (sent === accessToken) accessToken = await freshToken(sent);
      res = await post(line, accessToken);
    }
  } catch (err) {
    if (err instanceof SignInError) {
      log(err.message);
      replyError(message, err.message);
      return;
    }
    const cause = err && err.cause && err.cause.code ? ` (${err.cause.code})` : '';
    const text = `TouchDesigner is not answering on ${base}${cause}. `
      + 'Open the project that holds the tdmcp component and check that Active is on.';
    log(text);
    if (message && message.method === 'initialize') {
      // Nothing to connect to. Exit so Claude reports the server as not
      // started and tries again later.
      process.exit(1);
    }
    replyError(message, text);
    return;
  }
  if (res.status === 202 || (res.status === 200 && !res.text.trim())) return;
  let parsed = null;
  try {
    parsed = JSON.parse(res.text);
  } catch (err) {
    // Not JSON: reported below with the status.
  }
  if (parsed && typeof parsed === 'object' && parsed.jsonrpc) {
    reply(parsed);
    return;
  }
  const detail = parsed && typeof parsed.error === 'string' ? ` (${parsed.error})` : '';
  replyError(message, `TDMCP answered HTTP ${res.status}${detail}`);
}

function main() {
  log(`bridging stdio to ${base}/mcp${version ? ` (plugin ${version})` : ''}`);
  let pending = 0;
  let closed = false;
  const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  lines.on('line', (line) => {
    if (!line.trim()) return;
    pending += 1;
    relay(line).finally(() => {
      pending -= 1;
      if (closed && pending === 0) process.exit(0);
    });
  });
  lines.on('close', () => {
    closed = true;
    if (pending === 0) process.exit(0);
  });
}

main();
