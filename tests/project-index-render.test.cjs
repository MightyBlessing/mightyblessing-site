const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// Render the actual home/internal shells without a running Next router or CSS loader.
let pathname = '/';
const originalLoad = Module._load;
Module._load = function (request, ...args) {
  if (request === 'next/navigation') return { usePathname: () => pathname, useRouter: () => ({}) };
  // Node resolves the same-named JSON before the TypeScript module.
  if (request === '@/lib/home-film') request += '.ts';
  return originalLoad.call(this, request, ...args);
};
require.extensions['.css'] = () => {};
require.extensions['.tsx'] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    fileName: filename,
  }).outputText, filename);
};
const { Header } = require('../components/Header.tsx');
const { SiteFrame } = require('../components/redesign/SiteFrame.tsx');
const { getAllPortfolios } = require('../lib/content.ts');
const { selectRailProjects, groupProjectsByYear } = require('../lib/project-presentation.ts');

function withEnvironment(value, run) {
  const previous = process.env.NODE_ENV;
  try { process.env.NODE_ENV = value; run(); }
  finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
}
function renderIndexes(projects, preview = false) {
  return ['desktop', 'mobile'].map(surface => {
    const html = renderToStaticMarkup(React.createElement(surface === 'desktop' ? SiteFrame : Header, { projects, preview }));
    const nav = html.match(new RegExp(`<nav[^>]*data-project-index="${surface}"[^>]*>([\\s\\S]*?)</nav>`))?.[1];
    assert.ok(nav, surface);
    return { surface, nav, slugs: [...nav.matchAll(/href="\/portfolio\/([^"]+)"/g)].map(match => match[1]) };
  });
}

test('home, archive, company and mobile shells render every event in the same order, including text-only work', () => withEnvironment('development', () => {
  const projects = selectRailProjects(getAllPortfolios());
  assert.equal(projects.length, 32);
  for (const route of ['/', '/portfolio', '/about', '/products']) {
    pathname = route;
    for (const {surface, slugs, nav} of renderIndexes(projects)) {
      assert.deepEqual(slugs, projects.map(p => p.slug), `${route} ${surface}`);
      assert.equal(new Set(slugs).size, 32);
      assert.ok(!slugs.includes('fia-welove-2026'));
      assert.ok(slugs.includes('kouny-online-worship-2020'));
      assert.equal(slugs.at(-1), 'kouny-online-worship-2020');
      assert.equal((nav.match(/년 프로젝트/g) || []).length, 7);
    }
  }
}));

test('a deep detail marks only the matching event in both indexes and the design preview retains all events', () => withEnvironment('development', () => {
  const projects = selectRailProjects(getAllPortfolios());
  pathname = '/portfolio/kouny-online-worship-2020';
  for (const {nav} of renderIndexes(projects)) {
    assert.equal((nav.match(/aria-current="page"/g) || []).length, 1);
    const active = nav.match(/<a[^>]*aria-current="page"[^>]*>/)?.[0];
    assert.match(active, /href="\/portfolio\/kouny-online-worship-2020"/);
  }
  pathname = '/design-system';
  for (const {slugs} of renderIndexes(projects, true)) assert.deepEqual(slugs, projects.map(p => p.slug));
}));

test('production home shells contain only the published set and do not fill the index with review drafts', () => withEnvironment('production', () => {
  pathname = '/';
  const projects = selectRailProjects(getAllPortfolios());
  for (const {slugs} of renderIndexes(projects)) {
    assert.equal(slugs.length, 32);
    assert.deepEqual(slugs, groupProjectsByYear(projects).flatMap(group => group.projects.map(p => p.slug)));
    assert.ok(!slugs.includes('fia-welove-2026'));
  }
}));

test('home distinguishes selected work, matching inquiries and recent events', () => {
  const { ProductionHome } = require('../components/redesign/ProductionHome.tsx');
  const html = renderToStaticMarkup(React.createElement(ProductionHome));
  const work = html.split('id="work"')[1].split('</section>')[0];
  assert.match(work, /행사 규모 3,000명/);
  assert.match(work, /홍대 온맘씨어터 · VIP 100명 초청/);
  assert.deepEqual([...work.matchAll(/href="\/inquiry\?project=([^"]+)"/g)].map(m => m[1]),
    ['campus-worship-2026', 'multitracks-korea-launch-2024']);
  assert.deepEqual([...work.split('class="recent-work"')[1].matchAll(/href="\/portfolio\/([^"]+)"/g)].map(m => m[1]),
    ['ngu-concert-2026', 'vision-and-newsong-2026']);
});

test('each selected work reads in mobile order and the large field photo gets its own size', () => {
  const { ProductionHome } = require('../components/redesign/ProductionHome.tsx');
  const html = renderToStaticMarkup(React.createElement(ProductionHome));
  const cases = [...html.matchAll(/<article class="editorial-project [^"]+">([\s\S]*?)<\/article>/g)];
  assert.equal(cases.length, 2);
  for (const [, item] of cases) {
    assert.match(item, /<h3>[\s\S]*?case-facts[\s\S]*?<img [\s\S]*?editorial-project-description[\s\S]*?case-actions/);
    assert.equal((item.match(/<img /g) || []).length, 1);
    assert.match(item, /sizes="auto, [^"]*calc\(100vw - 16px\)"/);
  }
  const field = html.split('class="field-images"')[1].split('</a>')[0];
  const photos = [...field.matchAll(/<img [^>]*sizes="([^"]+)"/g)];
  assert.equal(photos.length, 3);
  assert.match(photos[1][1], /^auto, \(max-width:696px\) calc\(100vw - 16px\)/);
  assert.equal(photos[0][1], photos[2][1]);
  assert.notEqual(photos[0][1], photos[1][1]);
});

test('the two-line lyrics demo has a visible action and announces the new tab', () => {
  const Products = require('../app/products/page.tsx').default;
  const html = renderToStaticMarkup(React.createElement(Products));
  const link = html.match(/<a href="https:\/\/twoline\.kr\/how-it-works"[^>]*>([\s\S]*?)<\/a>/)?.[1];
  assert.match(link, /<img [\s\S]*?>두줄자막 데모 보기 [\s\S]*?\(새 탭\)/);
});

test('the mobile and desktop inquiry links carry the case and the inquiry page omits the mobile shortcut', () => {
  const projects = selectRailProjects(getAllPortfolios());
  pathname = '/portfolio/campus-worship-2026';
  for (const shell of [Header, SiteFrame]) {
    const html = renderToStaticMarkup(React.createElement(shell, { projects }));
    assert.match(html, /class="(mobile-inquiry|home-rail-contact)"[^>]*href="\/inquiry\?project=campus-worship-2026"/);
  }
  pathname = '/inquiry';
  const mobile = renderToStaticMarkup(React.createElement(Header, { projects }));
  const desktop = renderToStaticMarkup(React.createElement(SiteFrame, { projects }));
  assert.doesNotMatch(mobile, /class="mobile-inquiry"/);
  assert.doesNotMatch(mobile + desktop, /href="\/inquiry"/);
  assert.match(mobile, /<button[^>]*aria-current="page"[^>]*>프로젝트 문의<small>작성 화면으로 돌아가기/);
  assert.match(desktop, /<span class="home-rail-contact" aria-current="page">문의 작성 중<\/span>/);
});

async function renderArchive(params) {
  pathname = '/portfolio';
  const Portfolio = require('../app/portfolio/page.tsx').default;
  return renderToStaticMarkup(await Portfolio({ searchParams: Promise.resolve(params) }));
}

test('archive distinguishes related collections from individual matches, including collection-only results', async () => {
  const both = await renderArchive({q: '포토존'});
  assert.match(both, /프로젝트 5건 · 관련 모음 2건/);
  assert.match(both, /<h2 id="archive-overviews-title">관련 사례 모음<\/h2>/);
  assert.equal((both.match(/class="archive-overview"/g) || []).length, 2);
  assert.equal((both.match(/class="archive-row"/g) || []).length, 5);
  const only = await renderArchive({q: '꽃 장식'});
  assert.match(only, /프로젝트 0건 · 관련 모음 1건/);
  assert.doesNotMatch(only, /archive-empty|class="archive-row"/);
  const all = await renderArchive({});
  assert.doesNotMatch(all, /archive-overviews|archive-empty/);
  assert.equal((all.match(/class="archive-featured-card"/g) || []).length, 3);
  assert.equal((all.match(/class="archive-row"/g) || []).length, 32);
});

test('empty results offer single filters that lead to actual cases, without dropping overview-only matches', async () => {
  const alternatives = async params => {
    const html = await renderArchive(params);
    const links = html.match(/class="archive-alternatives">([\s\S]*?)<\/div>/)?.[1] || '';
    return [...links.matchAll(/href="([^"]+)"/g)].map(([,href]) => {
      const dest = new URL(href, 'https://example.org');
      assert.equal(dest.pathname + dest.hash, '/portfolio#portfolio-archive');
      return Object.fromEntries(dest.searchParams);
    });
  };
  assert.deepEqual(await alternatives({q:'QR 체크인', category:'브랜드 행사'}), [{q:'QR 체크인'}, {category:'브랜드 행사'}]);
  assert.deepEqual(await alternatives({q:'꽃 장식', year:'2026'}), [{q:'꽃 장식'}, {year:'2026'}]);
  assert.deepEqual(await alternatives({q:'없는검색어', category:'브랜드 행사', year:'2026'}), [{category:'브랜드 행사'}, {year:'2026'}]);
  assert.deepEqual(await alternatives({q:'없는검색어'}), []);
  assert.deepEqual(await alternatives({q:'QR 체크인', year:'2026'}), []);
});

test('home explains both lines of work and partial assignments before the first project', () => {
  const { ProductionHome } = require('../components/redesign/ProductionHome.tsx');
  const html = renderToStaticMarkup(React.createElement(ProductionHome));
  const hero = html.split('class="home-film-definition"')[1].split('</p>')[0];
  assert.match(hero, /공연과 행사를 기획하고 현장을 운영합니다/);
  assert.match(hero, /참가 신청과 관객 참여 도구도 직접 만듭니다/);
  const work = html.split('id="work"')[1].split('</section>')[0];
  assert.match(work.split('<article')[0], /입장 안내나 영상 송출만/);
  assert.match(work, /MultiTracks 한국 론칭[\s\S]*초청객 입장 안내 · 패널토크 진행/);
  assert.match(html, /id="home-capabilities-title">첫 회의부터 마지막 큐까지/);
  pathname = '/';
  const rail = renderToStaticMarkup(React.createElement(SiteFrame, { projects: [] }));
  assert.match(rail, /class="rail-all" href="\/portfolio#portfolio-archive">전체 프로젝트 검색/);
});

test('home products show one field photo, an explainer and a published case in reading order', () => {
  const { ProductionHome } = require('../components/redesign/ProductionHome.tsx');
  const html = renderToStaticMarkup(React.createElement(ProductionHome));
  const section = html.split('id="products"')[1].split('</section>')[0];
  assert.equal((section.match(/<article /g) || []).length, 2);
  for (const [id, field, action, slug] of [
    ['grapetree', 'registration', '등록과 입장 과정 보기', 'campus-worship-2026'],
    ['live-text', 'live-text-field', '질문 승인 과정 보기', 'welove-reconciliation-2026'],
  ]) {
    const content = JSON.parse(fs.readFileSync(`content/products/${id}.json`, 'utf8'));
    const article = section.split(`data-product="${id}"`)[1].split('</article>')[0];
    assert.deepEqual([...article.matchAll(/<img [^>]*src="([^"]+)"/g)].map(m => m[1]), [`/media/products/${field}.webp`]);
    assert.match(article, /<h3>[\s\S]*<figure>[\s\S]*<figcaption>[\s\S]*<p>[\s\S]*<a /);
    assert.ok(article.includes(content.homeDescription));
    assert.ok(article.includes(action));
    assert.deepEqual([...article.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [`/products#${id}`, `/portfolio/${slug}`]);
    assert.ok(!html.includes(content.screen.src));
    assert.ok(!html.includes(content.screen.caption));
  }
});

test('operator guidance separates sample data from field photos and shows the approved question', () => {
  const Products = require('../app/products/page.tsx').default;
  const html = renderToStaticMarkup(React.createElement(Products));
  assert.ok(html.includes('/media/products/grapetree.webp'));
  assert.match(html, /QR을 찾지 못한다면[\s\S]*수동 체크인 예시[\s\S]*가상 참가자/);
  assert.match(html, /입장 대기[\s\S]*김참가 1명 체크인[\s\S]*입장 완료/);
  assert.match(html, /주최 측이 직접 운영할 때[\s\S]*현장 운영도 맡길 때/);
  assert.match(html, /승인[\s\S]*바로 무대 화면[\s\S]*실시간 채팅과 자동 송출/);
  assert.match(html, /livetext-approval.webp[\s\S]*승인 후 무대 화면 예시[\s\S]*오늘 토크에서/);
  assert.equal((html.match(/class="stage-example"/g) || []).length, 1);
});

test('empty project searches offer relevant products separately from confirmed results', async () => {
  for (const [q, product, term] of [['질의응답','live-text','관객 참여'], ['등록대','grapetree','등록 부스']]) {
    const html = await renderArchive({ q, year: '2026' });
    assert.match(html, /검색 결과 0건/);
    assert.doesNotMatch(html, /class="archive-row"/);
    assert.ok(html.includes('href="/products#' + product + '"'));
    const href = html.split('class="archive-suggestion"')[1].match(/href="(\/portfolio[^"]+)"/)[1];
    const url = new URL(href.replaceAll('&amp;', '&'), 'https://example.org');
    assert.deepEqual(Object.fromEntries(url.searchParams), {q:term, year:'2026'});
    assert.equal(url.hash, '#portfolio-archive');
  }
  const filtered = await renderArchive({ q: '질문', year: '2025' });
  assert.match(filtered, /LIVE TEXT 알아보기/);
  assert.doesNotMatch(filtered, /관객 참여 사례 보기/);
  assert.match(await renderArchive({q:'신제품'}), /브랜드 행사 사례 보기/);
  assert.doesNotMatch(await renderArchive({q:'신제품', year:'2026'}), /브랜드 행사 사례 보기/);
  for (const q of ['무관한검색어','관객 참여','QR 체크인','F.I.A','꽃 장식']) {
    assert.doesNotMatch(await renderArchive({q}), /class="archive-suggestion"/);
  }
});
