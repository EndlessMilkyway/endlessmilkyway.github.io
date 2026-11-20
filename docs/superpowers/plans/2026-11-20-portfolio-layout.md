# 포트폴리오 구성 개편 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 히어로 라벨·문장 교체, 핵심 요약과 프로젝트 카드 6장 추가, 실무 프로젝트 본문 접기로 처음 보이는 분량을 줄인다.

**Architecture:** 단일 페이지(`src/pages/index.astro`)를 유지한다. 새 구역 두 개는 컴포넌트(`Highlights.astro`, `ProjectCards.astro`)로 만들고, 카드 문구는 각 `.mdx` frontmatter의 `card` 필드에 둔다. 본문 접기는 기존 `Case collapsed`와 `More`를 재사용한다. 검증은 빌드 결과(`dist/index.html`)를 읽는 의존성 없는 Node 스크립트로 한다.

**Tech Stack:** Astro 7, @astrojs/mdx, 순수 CSS(`src/styles/global.css` 토큰), Node 22+ (`node:fs`, `node:assert`)

**Spec:** `docs/superpowers/specs/2026-11-20-portfolio-layout-design.md`

## Global Constraints

- 라벨: `Software Engineer` (`Backend Developer`는 페이지 어디에도 남지 않는다)
- 소개 문장(정확히): `고객과 소통하며 규칙을 정의하고, 견고하고 오래 운영되는 제품을 만듭니다.`
- 요약 1행(정확히): `Java·Spring Boot 백엔드` / `C#·.NET 현장 애플리케이션`
- 요약 2행(정확히): `단독 납품 4건` · `자동화 테스트 약 390개` · `24시간 무인 운영` · `KDT 최우수상`
- 페이지 설명(meta description)에 `백엔드`와 `Java·Spring Boot`를 포함한다.
- 본문 내용은 삭제·축약하지 않는다. 접기만 한다. 고객사 정보는 그대로 둔다.
- 카드·요약 문구는 본문에 이미 있는 사실과 숫자만 쓴다.
- 스타일은 `global.css`에만 쓰고 컴포넌트에 `<style>`을 두지 않는다(기존 방식과 같고, Astro 범위 클래스가 붙으면 검사 스크립트의 `class="..."` 매칭이 깨진다).
- 색은 기존 CSS 변수만 쓴다(다크 모드 자동 대응). 모바일(≤640px)에서 카드 1열, 가로 스크롤 없음.
- 커밋 메시지는 한국어, `feat:`/`docs:`/`chore:` 접두사, 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Node는 `~/.nvm/versions/node/v26.13.1/bin`에 있다. 셸마다 `export PATH=~/.nvm/versions/node/v26.13.1/bin:$PATH`.

## Review Focus

1. **카드 앵커가 고정 상단바에 가려짐**: 카드를 누르면 프로젝트 제목이 상단바 아래에 보여야 한다. `html { scroll-padding-top: 72px }`가 이미 있으므로 유지되는지 확인(Task 4 브라우저 확인).
2. **카드 숫자와 본문 불일치**: 카드의 `metric` 문자열 속 숫자가 본문에 실제로 있어야 한다(Task 2 검사 스크립트 `metric 숫자가 본문에 존재`).
3. **좁은 화면에서 긴 카드 문구**: 375px 폭에서 카드가 1열이고 가로 스크롤이 없어야 한다(Task 4 브라우저 확인, `document.documentElement.scrollWidth <= innerWidth`).
4. **다크 모드 대비**: 카드 배경·테두리·태그가 다크 모드에서 보여야 한다(Task 4 브라우저 확인, `colorScheme: dark`).
5. **frontmatter 누락**: 어느 `.mdx`에 `card`가 빠지면 렌더링 중 TypeError로 빌드가 깨진다. `index.astro`의 `load()`가 파일 경로를 담은 오류로 먼저 멈추게 한다(최종 검토 후 수정). 검사 스크립트는 카드 6장 모두 headline·metric이 비어 있지 않은지 확인(Task 2).

---

## File Structure

| 파일 | 역할 | 작업 |
|---|---|---|
| `scripts/check-layout.mjs` | `dist/index.html`을 읽어 스펙 값을 단언 | 생성 (Task 1) |
| `package.json` | `"check": "astro build && node scripts/check-layout.mjs"` 추가 | 수정 (Task 1) |
| `src/components/Highlights.astro` | 핵심 요약 2행 | 생성 (Task 1) |
| `src/components/ProjectCards.astro` | 카드 6장 그리드 | 생성 (Task 2) |
| `src/pages/index.astro` | 라벨·문장·설명 교체, 두 컴포넌트 배치, `Project` 타입에 `card` 추가 | 수정 (Task 1, 2) |
| `src/content/*/*.mdx` (6개) | frontmatter `card` 추가 (Task 2), 실무 3건 접기 (Task 3) | 수정 |
| `src/styles/global.css` | `.highlights`, `.cards`, `.card*` 스타일 | 수정 (Task 1, 2) |

---

### Task 0: 정리된 히스토리 위에서 시작

로컬 `main`은 아직 이미지 원본이 든 옛 이력이다. 임시 클론(`$SP/rewrite`, 워터마크 커밋 `66c01f6` 포함)으로 옮긴 뒤 작업한다. 이 단계는 로컬에서만 일어나며, 원래 이력은 `$SP/site-backup-before-rewrite.bundle`에 있다.

- [ ] **Step 1:** `git stash push package-lock.json -m "local lockfile"` (기존 로컬 수정 보존)
- [ ] **Step 2:** `git fetch "$SP/rewrite" main` 후 `git reset --hard FETCH_HEAD`
- [ ] **Step 3:** `git stash pop`
- [ ] **Step 4:** 확인. `git log --oneline` 첫 줄이 `feat: 화면 캡처 추가 (워터마크 적용)`, `git status --short`에 `package-lock.json`과 `docs/`만 보인다.
- [ ] **Step 5:** 설계·계획 문서 커밋: `git add docs && git commit -m "docs: 포트폴리오 구성 개편 설계와 구현 계획"`

---

### Task 1: 히어로 교체와 핵심 요약

**Files:**
- Create: `scripts/check-layout.mjs`, `src/components/Highlights.astro`
- Modify: `package.json`, `src/pages/index.astro:60-97`, `src/styles/global.css`

**Interfaces:**
- Produces: `scripts/check-layout.mjs`는 `const html = readFileSync('dist/index.html','utf8')`와 `node:assert/strict`로 단언을 나열하는 구조. Task 2, 3이 단언을 덧붙인다.
- Produces: `<Highlights />` (props 없음), 루트 `<section class="highlights" aria-label="핵심 요약">`.

- [ ] **Step 1: 검사 스크립트 작성 (실패 확인용)**

```js
// scripts/check-layout.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const html = readFileSync('dist/index.html', 'utf8');
const count = (re) => (html.match(re) || []).length;

// Task 1: 히어로와 요약
assert.ok(html.includes('Software Engineer'), '라벨이 Software Engineer');
assert.ok(!html.includes('Backend Developer'), 'Backend Developer가 남아 있지 않음');
assert.ok(html.includes('고객과 소통하며 규칙을 정의하고, 견고하고 오래 운영되는 제품을 만듭니다.'), '소개 문장');
for (const s of ['Java·Spring Boot 백엔드', 'C#·.NET 현장 애플리케이션', '단독 납품 4건', '자동화 테스트 약 390개', '24시간 무인 운영', 'KDT 최우수상'])
  assert.ok(html.includes(s), `요약: ${s}`);
const desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
assert.ok(desc.includes('백엔드') && desc.includes('Java·Spring Boot'), 'meta description 키워드');
assert.ok(html.indexOf('class="highlights"') < html.indexOf('id="about"'), '요약이 소개보다 위');

console.log('check-layout: OK');
```

`package.json` scripts에 `"check": "astro build && node scripts/check-layout.mjs"` 추가.

- [ ] **Step 2: 실패 확인** — `npm run check` → `AssertionError: 라벨이 Software Engineer`
- [ ] **Step 3: 구현**
  - `index.astro`: `Base`의 `title="김영렬 · Software Engineer 포트폴리오"`, `description="고객과 소통하며 규칙을 정의하는 소프트웨어 엔지니어 김영렬의 포트폴리오. Java·Spring Boot 백엔드 팀 프로젝트 3건과 C#·.NET 제조 현장 시스템 4건(기아 광주공장)을 정리했습니다."`; `.hero-role`을 `Software Engineer`, `.hero-tagline`을 소개 문장으로.
  - `Highlights.astro`: 1행은 두 축을 `/`로 구분한 `<p class="highlights-axes">`, 2행은 4개 항목 `<ul class="highlights-stats">`. `index.astro`의 `</section>`(hero) 바로 뒤에 배치.
  - `global.css`: `.highlights`는 `--bg-soft` 배경, `--radius`, 패딩; `.highlights-stats`는 `flex-wrap: wrap`, 항목 사이 `·` 구분.
- [ ] **Step 4: 통과 확인** — `npm run check` → `check-layout: OK`
- [ ] **Step 5: 커밋** — `feat: 히어로를 Software Engineer와 새 소개 문장으로 바꾸고 핵심 요약 추가`

---

### Task 2: 프로젝트 카드 6장

**Files:**
- Create: `src/components/ProjectCards.astro`
- Modify: `src/content/*/*.mdx` frontmatter 6개, `src/pages/index.astro`, `src/styles/global.css`, `scripts/check-layout.mjs`

**Interfaces:**
- Consumes: `index.astro`의 `work`, `bootcamp` 배열 (`Project` 타입, `slug`는 파일명).
- Produces: frontmatter `card: { headline: string; metric: string }`; `Project.frontmatter.card` 타입 추가.
- Produces: `<ProjectCards groups={[{ label: '실무', projects: work }, { label: '부트캠프', projects: bootcamp }]} />` — 각 카드는 `<a class="card" href={`#${slug}`}>` 안에 `.card-tag`(label), `.card-title`(title), `.card-headline`, `.card-metric`.

카드 문구 (본문 사실에서만 뽑음):

| slug | headline | metric |
|---|---|---|
| hev | 24시간 무인 운영 현황판, 간헐적 테스트 실패에서 경쟁 상태를 찾아 해결 | 테스트 102개 |
| underbody | 레거시 없이 현장 운영 방식을 규칙으로 정의해 신규 구축 | 9일 만에 납품 |
| legacy | MFC 프로그램 2종을 현장 동작은 보존하며 C#·WPF로 이식 | 테스트 약 225개 |
| resumate | Redis 멀티디바이스 로그인과 LLM 분석 작업 모니터링 | 최우수상 |
| raillo | 넘겨받은 결제 도메인을 재설계하고 예매 흐름과 정합성 확보 | 통합 테스트 9개 |
| cafe | 로컬 캐시로 반복 조회의 DB 부하를 줄임 | 조회 응답 최대 89% 개선 |

- [ ] **Step 1: 검사 추가** (`console.log` 앞에)

```js
// Task 2: 카드
const slugs = ['hev', 'underbody', 'legacy', 'resumate', 'raillo', 'cafe'];
assert.equal(count(/class="card"/g), 6, '카드 6장');
for (const s of slugs) {
  assert.ok(html.includes(`href="#${s}"`), `카드 링크 #${s}`);
  assert.ok(html.includes(`id="${s}"`), `앵커 대상 #${s}`);
}
for (const m of html.matchAll(/class="card-(headline|metric)"[^>]*>([^<]*)</g))
  assert.ok(m[2].trim().length > 0, `빈 카드 ${m[1]}`);
const body = html.slice(html.indexOf('id="about"'));
for (const m of html.matchAll(/class="card-metric"[^>]*>([^<]*)</g)) {
  const num = m[1].match(/\d+/)?.[0];
  if (num) assert.ok(body.includes(num), `metric 숫자가 본문에 존재: ${m[1]}`);
}
assert.ok(html.indexOf('class="cards"') < html.indexOf('id="about"'), '카드가 소개보다 위');
```

- [ ] **Step 2: 실패 확인** — `npm run check` → `AssertionError: 카드 6장`
- [ ] **Step 3: 구현** — 위 표대로 frontmatter 추가, `ProjectCards.astro` 작성, `Highlights` 바로 뒤에 배치. CSS: `.cards`는 `grid-template-columns: repeat(3, 1fr)`, `@media (max-width: 1080px)` 2열, `(max-width: 640px)` 1열; `.card`는 `--border` 테두리, `--radius`, hover 시 `--accent` 테두리; `.card-metric`은 `--accent` 색; `.card-tag`는 `--accent-soft` 배경.
- [ ] **Step 4: 통과 확인** — `npm run check` → `check-layout: OK`
- [ ] **Step 5: 커밋** — `feat: 프로젝트 카드 6장 추가`

---

### Task 3: 실무 프로젝트 본문 접기

**Files:**
- Modify: `src/content/work/hev.mdx:79,102-107`, `src/content/work/underbody.mdx:77,101-105`, `src/content/work/legacy.mdx:83,108-끝`, `scripts/check-layout.mjs`

**Interfaces:**
- Consumes: `Case`의 `collapsed` prop, `More`의 `title` prop (기존).

- [ ] **Step 1: 검사 추가**

```js
// Task 3: 접기
assert.equal(count(/class="case case-collapsed"/g), 4, '접힌 사례 4개 (HEV②, 언더바디②, 레거시②, Resumate②)');
assert.equal(count(/<section class="case"/g), 6, '펼친 대표 사례 6개');
assert.equal(count(/class="more-title">[^<]*프로젝트 결과물/g), 6, '결과물 6곳 모두 More 안');
assert.ok(html.includes('납품 후 변경 요청 대응'), '언더바디 변경 대응은 펼쳐 둠');
```

- [ ] **Step 2: 실패 확인** — `npm run check` → `AssertionError: 접힌 사례 4개`
- [ ] **Step 3: 구현** — 세 파일의 `<Case no="②"`를 `<Case collapsed no="②"`로. `#### 프로젝트 결과물` 이하(갤러리와 레거시의 **굵은 소제목** 포함)를 `<More title="프로젝트 결과물">` … `</More>`로 감싼다(부트캠프 파일과 같은 형태, 안쪽 `#### 프로젝트 결과물` 제목은 유지). 시스템 구조도와 언더바디 "납품 후 변경 요청 대응"은 그대로 둔다.
- [ ] **Step 4: 통과 확인** — `npm run check` → `check-layout: OK`
- [ ] **Step 5: 커밋** — `feat: 실무 프로젝트의 두 번째 사례와 결과물을 접기`

---

### Task 4: 브라우저 확인

검사 스크립트가 못 보는 화면 문제를 확인한다. 코드 변경이 생기면 해당 Task 방식으로 고치고 `npm run check` 후 커밋.

- [ ] **Step 1:** `npm run build && npx astro preview` (기본 `http://localhost:4321`)를 띄우고 브라우저로 연다.
- [ ] **Step 2: 데스크톱** — 요약·카드가 히어로 아래 보이고, 카드 3열. 카드 하나를 눌러 프로젝트 제목이 상단바에 가리지 않는지 확인.
- [ ] **Step 3: 모바일 375px** — 카드 1열, `document.documentElement.scrollWidth <= window.innerWidth`가 `true`.
- [ ] **Step 4: 다크 모드** — 카드 테두리·태그·숫자가 배경과 구분된다.
- [ ] **Step 5:** 미리보기 종료. 푸시는 하지 않는다(사용자 확인 후 별도 진행).
