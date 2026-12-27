// 빌드 결과(dist)를 설치된 Edge/Chrome으로 인쇄해 제출용 PDF를 만든다.
// 사용: npm run pdf  (다른 브라우저를 쓰려면 BROWSER_PATH 지정)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const OUT = 'output/김영렬_포트폴리오.pdf';
const SITE = 'https://endlessmilkyway.github.io';
const SCALE = 0.8; // 본문 16px → 약 9.6pt

// PDF에서만 분량을 조절한다. 웹 페이지와 본문 파일은 바뀌지 않는다.
// drop: 뺄 소제목(h4), cases: 남길 사례 수, resultOnly: 사례에서 결과만 남기고 기술 표는 한 줄로 바꿈
// dialogs: 설정 창 화면 포함 여부, diagramNotes: 구조도 아래 설명 목록 포함 여부, smallShots: 화면을 작게
const TRIM = {
  underbody: { drop: ['주요 기능'], cases: 1, dialogs: false },
  legacy: { drop: ['주요 기능'], cases: 1, dialogs: false, diagramNotes: false, smallShots: true },
  resumate: { drop: ['주요 기능', '시스템 구조', '프로젝트 결과물'], resultOnly: true },
  raillo: { drop: ['주요 기능', '시스템 구조', '프로젝트 결과물'], resultOnly: true },
  cafe: { drop: ['주요 기능', '시스템 구조', '인프라 구성', '프로젝트 결과물'], resultOnly: true },
};
const FEATURED = 'hev'; // 가장 최근 프로젝트: 줄이지 않고 그림을 크게 싣는다

// 브라우저 안에서 실행된다. 대상을 찾지 못하면 멈춰서, 본문이 바뀐 것을 모르고 지나가지 않게 한다.
function trimForPdf(trim, featured, site) {
  const need = (el, what) => {
    if (!el) throw new Error(`PDF 분량 조절 대상을 찾지 못했습니다: ${what}`);
    return el;
  };
  for (const [slug, t] of Object.entries(trim)) {
    const article = need(document.getElementById(slug), slug);
    for (const title of t.drop) {
      const h4 = need([...article.querySelectorAll('h4:not(.case-title)')].find((h) => h.textContent.trim() === title), `${slug} > ${title}`);
      while (h4.nextElementSibling && h4.nextElementSibling.tagName !== 'H4') h4.nextElementSibling.remove();
      h4.remove();
    }
    if (t.diagramNotes === false) need(article.querySelector('.diagram + ul'), `${slug} > 구조도 설명`).remove();
    if (t.smallShots) article.classList.add('pdf-small-shots');
    if (t.dialogs === false) article.querySelectorAll('.gallery-dialog').forEach((g) => g.remove());
    const cases = [...article.querySelectorAll('.case')];
    if (t.cases) cases.splice(t.cases).forEach((c) => c.remove());
    if (cases.length === 1) cases[0].querySelector('.case-label').textContent = '문제 해결';
    if (t.resultOnly) {
      const h4 = need([...article.querySelectorAll('h4')].find((h) => h.textContent.trim() === '사용 기술'), `${slug} > 사용 기술`);
      const table = need(h4.nextElementSibling?.matches('table') && h4.nextElementSibling, `${slug} > 사용 기술 표`);
      const line = document.createElement('p');
      line.className = 'project-gear';
      const label = document.createElement('span');
      label.textContent = '사용 기술';
      line.append(label, [...table.querySelectorAll('tbody td:last-child')].map((td) => td.textContent.trim()).join(', '));
      article.querySelector('.project-meta').after(line);
      table.remove();
      h4.remove();
      for (const c of cases) {
        const result = need([...c.querySelectorAll('h5')].find((h) => h.textContent.trim() === '결과'), `${slug} > 결과`);
        while (result.previousElementSibling) result.previousElementSibling.remove();
        result.remove();
      }
    }
  }
  need(document.getElementById(featured), featured).classList.add('pdf-featured');

  const bootcamp = need(document.getElementById('bootcamp'), 'bootcamp');
  bootcamp.classList.add('pdf-compact');

  // 요약에서 C#·.NET을 앞에 둔다
  const axes = need(document.querySelector('.highlights-axes'), '핵심 요약');
  axes.append(axes.children[1], axes.children[0]);

  const note = document.createElement('p');
  note.className = 'section-note';
  note.append('최근 프로젝트를 중심으로 간추린 문서입니다. 전체 내용은 웹 포트폴리오에서 볼 수 있습니다: ');
  const link = document.createElement('a');
  link.href = `${site}/`;
  link.textContent = site.replace('https://', '');
  note.append(link);
  need(document.querySelector('#about .prose'), '소개').append(note);
}

const browser = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!browser) throw new Error('Edge나 Chrome을 찾지 못했습니다. BROWSER_PATH로 지정하세요.');

const root = resolve('dist');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(root, path.endsWith('/') ? `${path}index.html` : path);
  if (!file.startsWith(root + sep) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));

const profile = mkdtempSync(join(tmpdir(), 'portfolio-pdf-'));
const proc = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let ws;
try {
  const portFile = join(profile, 'DevToolsActivePort');
  let port;
  for (let i = 0; i < 150 && !port; i++) {
    await sleep(100);
    if (existsSync(portFile)) port = readFileSync(portFile, 'utf8').split('\n')[0];
  }
  if (!port) throw new Error('브라우저가 시작되지 않았습니다.');
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });

  let id = 0;
  const pending = new Map();
  let loaded;
  const onLoad = new Promise((ok) => { loaded = ok; });
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === 'Page.loadEventFired') loaded();
    if (!m.id) return;
    const { ok, fail } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? fail(new Error(m.error.message)) : ok(m.result);
  };
  const send = (method, params = {}) => new Promise((ok, fail) => {
    pending.set(++id, { ok, fail });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Emulation.setEmulatedMedia', { media: 'print', features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
  await onLoad;

  // 접힌 내용을 펼치고, 지연 로딩 이미지를 모두 받고, 이미지 링크를 공개 주소로 바꾼다
  const prepared = await send('Runtime.evaluate', {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      (${trimForPdf})(${JSON.stringify(TRIM)}, ${JSON.stringify(FEATURED)}, ${JSON.stringify(SITE)});
      document.querySelectorAll('.case-collapsed, .more').forEach((d) => { d.open = true; });
      document.querySelectorAll('a[href^="/"]').forEach((a) => { a.href = '${SITE}' + a.getAttribute('href'); });
      const imgs = [...document.images];
      imgs.forEach((i) => { i.loading = 'eager'; });
      await Promise.all(imgs.map((i) => i.decode()));
      await document.fonts.ready;
      return imgs.length;
    })()`,
  });
  if (prepared.exceptionDetails) throw new Error(prepared.exceptionDetails.exception?.description ?? '페이지 준비 실패');

  const { data } = await send('Page.printToPDF', {
    printBackground: true, preferCSSPageSize: true, scale: SCALE, generateTaggedPDF: true, generateDocumentOutline: true,
  });
  mkdirSync('output', { recursive: true });
  writeFileSync(OUT, Buffer.from(data, 'base64'));
  console.log(`${OUT} 생성 (이미지 ${prepared.result.value}개)`);
  await send('Browser.close').catch(() => {});
} finally {
  ws?.close();
  server.close();
  if (proc.exitCode === null) {
    proc.kill();
    await Promise.race([new Promise((ok) => proc.once('exit', ok)), sleep(3000)]);
  }
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
