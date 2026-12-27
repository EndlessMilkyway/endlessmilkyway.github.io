# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 개요

김영렬의 포트폴리오 사이트. Astro + MDX로 만든 한국어 단일 페이지 정적 사이트이며, `main`에 push하면 GitHub Actions가 GitHub Pages(https://endlessmilkyway.github.io)로 배포한다.

## 명령

```sh
npm ci            # 설치 (배포 환경은 Node 24)
npm run dev       # 개발 서버
npm run build     # dist/ 빌드
npm run check     # 빌드 후 scripts/check-layout.mjs로 dist/index.html 검사
npm run pdf       # 빌드 후 제출용 PDF 생성 (output/, 커밋하지 않음)
```

- 린터와 테스트 프레임워크는 없다. 자동 검사는 `npm run check` 하나다.
- 배포 워크플로는 `build`만 실행하고 `check`는 실행하지 않는다. push 전에 로컬에서 `check`를 돌린다.
- 이미 빌드했다면 `node scripts/check-layout.mjs`만 실행해도 된다.

## 구조

페이지는 `src/pages/index.astro` 하나다. 이 파일이 `src/content/work/*.mdx`(실무)와 `src/content/bootcamp/*.mdx`(부트캠프)를 `import.meta.glob`으로 읽어 frontmatter의 `order` 순으로 정렬한다. Astro content collection이 아니므로 스키마 검증이 없고, `card` 누락만 `load()`가 파일 경로를 담은 오류로 막는다.

`.mdx` 파일 하나가 여러 곳에 쓰인다.

- 파일명 = slug = `<article id>` = 카드·목차 링크의 앵커
- frontmatter `nav` → 목차, `card.headline`/`card.metric` → 상단 카드, `title`·`subtitle`·`meta`·`gear`·`award`·`summary` → 프로젝트 머리말
- 본문 → 프로젝트 상세. `Case`(문제 해결 사례, `collapsed`면 접힘), `More`(접는 구역), `Gallery`/`Figure`(이미지), `diagrams/*`(구조도)를 MDX 안에서 import해 쓴다.

구조도는 `diagrams/Diagram.astro`가 SVG를 그리고, 프로젝트별 파일은 상자·선·라벨의 좌표 데이터만 넘긴다.

## 함께 바꿔야 하는 것

- **숫자:** 카드의 `metric` 수치는 해당 프로젝트 본문에 있어야 한다(`check`가 `개`·`일`·`%`가 붙은 숫자를 확인). `Highlights.astro`의 요약 수치는 하드코딩이며 본문과 자동으로 대조되지 않는다. "자동화 테스트 약 450개"는 실무 프로젝트 테스트 수의 합(148 + 약 60 + 약 250)이다.
- **프로젝트 추가나 접기 변경:** `check-layout.mjs`에 slug 목록, 카드 6장, 접힌 사례 4개, 펼친 사례 6개, 결과물 6곳, 히어로·요약 문구가 고정되어 있다. 의도한 변경이면 이 값도 같이 고친다.
- **PDF:** 본문 소제목(h4)이나 이미지를 바꾸면 아래 "제출용 PDF"를 따라 PDF도 다시 확인한다.
- **이미지:** `public/images/<slug>/`에 webp로 둔다. `Gallery`에 넣는 `x.webp`는 `x.thumb.webp`도 필요하다. 두 파일의 `[너비, 높이]`를 `src/data/images.json`에 직접 추가한다. 빠뜨려도 빌드 오류 없이 `width`/`height` 속성만 사라진다.

## 제출용 PDF

`npm run pdf`는 `scripts/make-pdf.mjs`로 `dist/`를 임시 서버에 띄우고, 설치된 Edge/Chrome(헤드리스)으로 인쇄해 `output/김영렬_포트폴리오.pdf`를 만든다. 추가 의존성은 없다. 다른 브라우저를 쓰려면 `BROWSER_PATH`를 지정한다.

PDF는 웹의 축약본이다. 분량은 15쪽 이내로 하고(2026-12-27 기준 11쪽), 가장 최근 프로젝트에 비중을 두고 나머지는 줄인다. 분량을 줄이려고 `.mdx`를 고치지 않는다. 축약은 인쇄 직전 브라우저 안의 DOM에만 적용되어 웹에는 영향이 없다.

- **내용 조절 (`make-pdf.mjs`)**
  - `FEATURED`: 줄이지 않고 그림을 크게 싣는 프로젝트의 slug
  - `TRIM`: 프로젝트별 축약 설정
    - `drop`: 뺄 소제목(h4) 문구
    - `cases`: 남길 사례 수 (앞에서부터)
    - `resultOnly`: 사례는 "결과"만 남기고 기술 표는 한 줄로 바꿈
    - `dialogs`, `diagramNotes`: `false`면 설정 창 화면, 구조도 아래 설명을 뺌
    - `smallShots`: 화면을 작게
  - `trimForPdf()`: 위 설정을 적용하고, 요약에서 C#·.NET을 앞으로 옮기고, 1쪽에 웹 포트폴리오 안내를 넣는다. 대상을 찾지 못하면 "PDF 분량 조절 대상을 찾지 못했습니다" 오류로 멈춘다. 본문 소제목이 바뀐 것이므로 `TRIM`을 맞춘다.
- **모양 (`global.css` 맨 아래 `@page`, `@media print`)**
  - 공통 인쇄 규칙은 브라우저에서 직접 인쇄할 때도 적용된다. `.pdf-featured`, `.pdf-small-shots`, `.pdf-compact`는 스크립트가 붙이는 클래스라 PDF에만 적용된다.
  - 사례 상자, 그림, 표의 행은 쪽 사이에서 나뉘지 않게 한다. 그래서 몇 pt만 넘쳐도 덩어리째 다음 쪽으로 밀려 거의 빈 쪽이 생긴다. 이때는 간격이나 그림 크기를 조금 줄인다.
- **확인:** 자동 검사가 없다. 만든 뒤 전체 쪽을 이미지로 렌더링해 쪽수, 나뉜 상자나 목록, 제목만 남은 쪽, 거의 빈 쪽이 없는지 눈으로 본다.
- `output/`은 커밋하지 않는다. PDF의 이미지 링크와 안내는 배포된 사이트를 가리키므로, 사이트를 먼저 배포한 뒤 제출한다.

## 지켜야 할 결정

배경은 `docs/superpowers/specs/`와 `docs/superpowers/plans/`에 있다.

- 본문이 길면 삭제하거나 줄이지 말고 접는다. 프로젝트마다 대표 사례 하나는 펼쳐 둔다.
- 카드와 요약에는 본문에 이미 있는 사실과 숫자만 쓴다.
- 스타일은 `src/styles/global.css`에만 쓴다. 컴포넌트에 `<style>`을 두면 Astro 범위 지정이 붙어 `check`의 `class="..."` 매칭이 깨질 수 있다.
- 색은 `global.css`의 CSS 변수만 쓴다. 다크 모드는 `prefers-color-scheme`에서 이 변수를 바꾸는 방식이다.
- 640px 이하에서 카드는 1열이고 페이지에 가로 스크롤이 없어야 한다.
- 커밋 메시지는 한국어로 쓰고 `feat:`/`fix:`/`docs:`/`test:`/`chore:` 접두사를 붙인다.
