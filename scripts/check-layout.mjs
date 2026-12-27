// 빌드 결과(dist/index.html)가 구성 개편 설계와 맞는지 확인한다.
// 사용: npm run check
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync('dist/index.html', 'utf8');
const count = (re) => (html.match(re) || []).length;

// 히어로와 핵심 요약
assert.ok(html.includes('Software Engineer'), '라벨이 Software Engineer');
assert.ok(!html.includes('Backend Developer'), 'Backend Developer가 남아 있지 않음');
assert.ok(html.includes('고객과 소통하며 규칙을 정의하고, 견고하고 오래 운영되는 제품을 만듭니다.'), '소개 문장');
for (const s of ['Java·Spring Boot 백엔드', 'C#·.NET 현장 애플리케이션', '단독 납품 4건', '자동화 테스트 약 450개', '24시간 무인 운영', 'KDT 최우수상'])
  assert.ok(html.includes(s), `요약: ${s}`);
const desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
assert.ok(desc.includes('백엔드') && desc.includes('Java·Spring Boot'), 'meta description 키워드');
assert.ok(html.indexOf('class="highlights"') < html.indexOf('id="about"'), '요약이 소개보다 위');

// 프로젝트 카드
const slugs = ['hev', 'underbody', 'legacy', 'resumate', 'raillo', 'cafe'];
assert.equal(count(/class="card"/g), 6, '카드 6장');
for (const s of slugs) {
  assert.ok(html.includes(`href="#${s}"`), `카드 링크 #${s}`);
  assert.ok(html.includes(`id="${s}"`), `앵커 대상 #${s}`);
}
for (const m of html.matchAll(/class="card-(headline|metric)"[^>]*>([^<]*)</g))
  assert.ok(m[2].trim().length > 0, `빈 카드 ${m[1]}`);
// 카드의 숫자+단위(예: 102개, 9일, 89%)가 그 카드가 가리키는 프로젝트 본문에 있어야 한다
let metricsChecked = 0;
for (const m of html.matchAll(/<a class="card" href="#([^"]+)"[\s\S]*?class="card-metric"[^>]*>([^<]*)</g)) {
  const [, slug, metric] = m;
  metricsChecked++;
  const start = html.indexOf(`<article id="${slug}"`);
  assert.ok(start >= 0, `카드 대상 article #${slug}`);
  const article = html.slice(start, html.indexOf('</article>', start));
  for (const token of metric.match(/\d+(?:개|일|%)/g) ?? [])
    assert.ok(article.includes(token), `#${slug} 본문에 카드 수치 "${token}" 없음`);
}
assert.equal(metricsChecked, 6, '카드 수치 검사 대상 6장');
assert.ok(html.indexOf('class="cards"') < html.indexOf('id="about"'), '카드가 소개보다 위');

// 본문 접기
assert.equal(count(/class="case case-collapsed"/g), 4, '접힌 사례 4개 (HEV②, 언더바디②, 레거시②, Resumate②)');
assert.equal(count(/<section class="case"/g), 6, '펼친 대표 사례 6개');
assert.equal(count(/class="more-title">[^<]*프로젝트 결과물/g), 6, '결과물 6곳 모두 More 안');
// 납품 후 이력은 접힌 구역(<details>) 밖에 있어야 한다
const unfolded = html.replace(/<details[\s\S]*?<\/details>/g, '');
for (const s of ['납품 후 확장', '납품 후 변경 요청 대응', '납품 후 개선'])
  assert.ok(unfolded.includes(s), `펼쳐 둠: ${s}`);

console.log('check-layout: OK');
