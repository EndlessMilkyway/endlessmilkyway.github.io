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
- **이미지:** `public/images/<slug>/`에 webp로 둔다. `Gallery`에 넣는 `x.webp`는 `x.thumb.webp`도 필요하다. 두 파일의 `[너비, 높이]`를 `src/data/images.json`에 직접 추가한다. 빠뜨려도 빌드 오류 없이 `width`/`height` 속성만 사라진다.

## 지켜야 할 결정

배경은 `docs/superpowers/specs/`와 `docs/superpowers/plans/`에 있다.

- 본문이 길면 삭제하거나 줄이지 말고 접는다. 프로젝트마다 대표 사례 하나는 펼쳐 둔다.
- 카드와 요약에는 본문에 이미 있는 사실과 숫자만 쓴다.
- 스타일은 `src/styles/global.css`에만 쓴다. 컴포넌트에 `<style>`을 두면 Astro 범위 지정이 붙어 `check`의 `class="..."` 매칭이 깨질 수 있다.
- 색은 `global.css`의 CSS 변수만 쓴다. 다크 모드는 `prefers-color-scheme`에서 이 변수를 바꾸는 방식이다.
- 640px 이하에서 카드는 1열이고 페이지에 가로 스크롤이 없어야 한다.
- 커밋 메시지는 한국어로 쓰고 `feat:`/`fix:`/`docs:`/`test:`/`chore:` 접두사를 붙인다.
