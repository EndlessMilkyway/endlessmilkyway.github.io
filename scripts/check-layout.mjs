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
for (const s of ['Java·Spring Boot 백엔드', 'C#·.NET 현장 애플리케이션', '단독 납품 4건', '자동화 테스트 약 390개', '24시간 무인 운영', 'KDT 최우수상'])
  assert.ok(html.includes(s), `요약: ${s}`);
const desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
assert.ok(desc.includes('백엔드') && desc.includes('Java·Spring Boot'), 'meta description 키워드');
assert.ok(html.indexOf('class="highlights"') < html.indexOf('id="about"'), '요약이 소개보다 위');

console.log('check-layout: OK');
