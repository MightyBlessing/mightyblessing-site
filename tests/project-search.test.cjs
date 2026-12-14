const test = require('node:test');
const assert = require('node:assert/strict');
const { getAllPortfolios } = require('../lib/content.ts');
const { selectIndexProjects } = require('../lib/project-presentation.ts');
const { searchProjects } = require('../lib/project-search.ts');

test('the current unfiltered archive distinguishes each event by its one-line description', () => {
  const { projectSearchScope } = require('../lib/project-search.ts');
  const entries = selectIndexProjects(getAllPortfolios());
  const lines = new Map();
  for (const entry of entries) {
    const line = projectSearchScope(entry, '').trim();
    assert.ok(line, entry.slug);
    assert.ok(!lines.has(line), `${entry.slug} repeats ${lines.get(line)}: ${line}`);
    lines.set(line, entry.slug);
  }
});

test('a project has one card description while a matching duty takes precedence in search', () => {
  const { projectRoleLine } = require('../lib/project-presentation.ts');
  const { projectSearchScope } = require('../lib/project-search.ts');
  const { toSystemProject } = require('../lib/design-system.ts');
  const index = selectIndexProjects(getAllPortfolios());
  const entry = index.find(p => p.slug === 'campus-worship-2026');
  const line = projectRoleLine(entry.frontmatter);
  assert.match(line, /구역별 입장/);
  assert.equal(toSystemProject(entry).roleLine, line);
  assert.equal(projectSearchScope(entry, ''), line);
  assert.equal(projectSearchScope(entry, 'KBS 아레나'), line);
  assert.equal(projectSearchScope(entry, '자막'), '영상·자막 송출');
  assert.equal(projectSearchScope(entry, '포도나무'), '사전 등록과 현장 QR 체크인');
  const custom = { ...entry, frontmatter: { ...entry.frontmatter, shortRole: '  첫날 무대 전환  ' } };
  assert.deepEqual(searchProjects([custom], { query: '첫날무대' }), [custom]);
  assert.equal(projectSearchScope(custom, '첫날무대'), '첫날 무대 전환');
  assert.equal(projectRoleLine({ shortRole: ' ', roles: ['중계', '연출', '안내'] }), '중계 · 연출');
});

test('archive combines aliases, event type and year without widening publication scope', () => {
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'development';
    const index = selectIndexProjects(getAllPortfolios());
    assert.equal(index.length, 32);
    assert.ok(index.every(entry => entry.frontmatter.categories.length));
    assert.deepEqual(searchProjects(index, { query: 'ＣＢＳ 익산', category: '라이브 공연', year: '2024' }).map(p => p.slug), ['cbs-iksan-2024']);
    assert.equal(searchProjects(index, { query: 'CBS 익산', year: '2025' }).length, 0);
    assert.equal(searchProjects(index, { category: '등록되지 않은 유형' }).length, 0);
    assert.equal(searchProjects(index, { year: '202' }).length, 0);
    assert.deepEqual(searchProjects(index, { category: '온라인 행사', year: '2020' }).map(p => p.slug), ['digital-bible-conference-2020', 'kouny-online-worship-2020']);
    assert.ok(searchProjects(index, { query: 'LED', year: '2024' }).some(p => p.slug === 'cbs-iksan-2024'));
    assert.equal(searchProjects(index, { query: 'F.I.A' }).length, 0);
    process.env.NODE_ENV = 'production';
    const publicIndex = selectIndexProjects(getAllPortfolios());
    assert.equal(searchProjects(publicIndex, {}).length, 32);
    assert.ok(searchProjects(publicIndex, { query: 'CAMPUS' }).every(p => p.frontmatter.status === 'published' && p.slug !== 'fia-welove-2026'));
  } finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
});

test('Korean and English WELOVE aliases return the same published cases', () => {
  const index = selectIndexProjects(getAllPortfolios());
  const slugs = query => searchProjects(index, { query }).map(item => item.slug);
  assert.deepEqual(slugs('위러브'), slugs('WELOVE'));
  assert.ok(slugs('위러브').includes('campus-worship-2026'));
  assert.ok(!slugs('위러브').includes('fia-welove-2026'));
  assert.deepEqual(slugs('VJ'), ['anointing-worship-camp-2025']);
  assert.ok(slugs('QR 체크인').includes('campus-worship-2026'));
});

test('visitor terms find the corresponding work and respect filters', () => {
  const index = selectIndexProjects(getAllPortfolios());
  const slugs = (query, filters = {}) => searchProjects(index, { query, ...filters }).map(item => item.slug);
  assert.deepEqual(slugs('기업행사'), ['multitracks-korea-launch-2024']);
  assert.deepEqual(slugs('더센트'), ['the-sent-2025', 'the-sent-2024', 'the-sent-2023']);
  assert.deepEqual(slugs('은구 콘서트'), ['ngu-concert-2026']);
  assert.deepEqual(slugs('NGU 콘서트'), ['ngu-concert-2026']);
  assert.ok(slugs('콘서트').includes('ngu-concert-2026'));
  assert.deepEqual(slugs('공연 기획', { year: '2026' }), ['ngu-concert-2026', 'campus-worship-2026']);
  assert.deepEqual(slugs('비전 앤 뉴송'), ['vision-and-newsong-2026']);
  assert.deepEqual(slugs('기업행사', { year: '2026' }), []);
});

test('product aliases find only confirmed visible work and show the matching duty', () => {
  const { projectSearchScope } = require('../lib/project-search.ts');
  const index = selectIndexProjects(getAllPortfolios());
  const ids = (query, year) => searchProjects(index, { query, year }).map(item => item.slug);
  const qr = ids('QR 체크인');
  assert.equal(qr.length, 5);
  for (const word of ['ＱＲ체크인', 'qr  체크인', '포도나무', 'GrapeTree']) assert.deepEqual(ids(word), qr);
  assert.equal(ids('QR체크인', '2026').length, 4);
  assert.deepEqual(ids('라이브텍스트'), ids('LIVE TEXT'));
  assert.equal(ids('라이브 텍스트').length, 2);
  assert.deepEqual(ids('티켓'), ['campus-worship-2026', 'love-and-revival-2025', 'time-to-renew-2024']);
  for (const entry of searchProjects(index, { query: 'QR체크인' })) {
    const scope = projectSearchScope(entry, 'QR체크인');
    assert.match(scope, /QR.*체크인/);
    if (entry.slug === 'love-and-revival-2025') assert.doesNotMatch(scope, /사전 등록/);
  }
  assert.deepEqual(ids('F.I.A'), []);
  assert.deepEqual(ids('WORSHIP KBS'), []);
});

test('archive highlights are independent of home order and omit unavailable entries', () => {
  const {selectArchiveHighlights} = require('../lib/project-presentation.ts');
  const items = getAllPortfolios().reverse();
  const ids = entries => selectArchiveHighlights(entries).map(item => item.slug);
  const expected = ['vision-and-newsong-2026','ngu-concert-2026','multitracks-korea-launch-2024'];
  assert.deepEqual(ids(items),expected);
  const [a,b,c] = selectArchiveHighlights(items);
  assert.deepEqual(ids([{...a,frontmatter:{...a.frontmatter,status:'archived'}},
    {...b,frontmatter:{...b.frontmatter,heroMedia:undefined,thumbnail:undefined}},c,c]),[c.slug]);
});

test('shortcuts preserve draft filters, combine type and duty, and toggle only their own field', () => {
  const { projectShortcut } = require('../lib/portfolio-filters.ts');
  const empty = { query: '', category: '', year: '' };
  const draft = { ...empty, year: '2026' };
  const index = selectIndexProjects(getAllPortfolios());
  function apply(label, current, applied = current) {
    const { href } = projectShortcut(label, current, applied);
    const params = new URL(href, 'https://example.org').searchParams;
    return { query: params.get('q') || '', category: params.get('category') || '', year: params.get('year') || '' };
  }
  const qr = 'QR 체크인';
  assert.equal(searchProjects(index, apply(qr, draft, empty)).length, 4);
  const live = { ...draft, category: '라이브 공연' };
  const both = apply(qr, live);
  assert.deepEqual(searchProjects(index, both).map(x => x.slug), ['ngu-concert-2026', 'campus-worship-2026']);
  assert.deepEqual(apply(qr, both), live);
  const brand = apply('브랜드 행사', both);
  assert.deepEqual(brand, { ...both, category: '브랜드 행사' });
  assert.deepEqual(apply('브랜드 행사', brand), { ...both, category: '' });
  for (const query of ['QR체크인','ＱＲ 체크인','qr  체크인']) {
    const filters = { ...both, query };
    assert.equal(projectShortcut(qr, filters, filters).active, true);
    assert.deepEqual(apply(qr, filters), live);
    assert.deepEqual(apply(qr, filters, empty), both);
  }
});

test('different ways of writing venues, conferences and video duties find the same work', () => {
  const index = selectIndexProjects(getAllPortfolios());
  const ids = query => searchProjects(index, { query }).map(entry => entry.slug);
  assert.deepEqual(ids('컨퍼런스'), ids('콘퍼런스'));
  assert.equal(ids('컨퍼런스').length, 4);
  assert.deepEqual(ids('장신대학교'), ids('장로회신학대학교'));
  assert.deepEqual(ids('장신대'), ids('장로회신학대학교'));
  assert.equal(ids('장신대').length, 3);
  assert.deepEqual(ids('영상 송출'), ids('영상'));
  assert.equal(ids('영상 송출').length, 11);
  assert.ok(ids('영상 송출').includes('anointing-worship-camp-2025'));
  assert.ok(!ids('영상·자막 송출').includes('anointing-worship-camp-2025'));
  assert.ok(ids('공연 연출').includes('campus-worship-2026'));
  assert.ok(ids('무대 연출').includes('welove-reconciliation-2026'));
  assert.ok(ids('입장 안내').includes('multitracks-korea-launch-2024'));
  assert.ok(ids('장로회신학대').includes('the-sent-2023'));
  assert.deepEqual(ids('F.I.A'), []);
});

test('matching work supplements a card without repeating a phrase already on it', () => {
  const { projectSearchMatch } = require('../lib/project-search.ts');
  const index = selectIndexProjects(getAllPortfolios());
  const campus = index.find(item => item.slug === 'campus-worship-2026');
  assert.equal(projectSearchMatch(campus, ''), '');
  assert.equal(projectSearchMatch(campus, '입장 안내'), '');
  assert.equal(projectSearchMatch(campus, '영상 송출'), '영상·자막 송출');
  assert.equal(projectSearchMatch(campus, '포도나무'), '사전 등록과 현장 QR 체크인');
  const revival = index.find(item => item.slug === 'love-and-revival-2025');
  assert.equal(projectSearchMatch(revival, '포도나무'), '');
});

test('visitor phrasing follows the confirmed scope of each event', () => {
  const index = selectIndexProjects(getAllPortfolios());
  const ids = (query, year) => searchProjects(index, { query, year }).map(entry => entry.slug);
  assert.deepEqual(ids('QR 티켓'), ['campus-worship-2026', 'love-and-revival-2025']);
  assert.deepEqual(ids('ＱＲ티켓', '2025'), ['love-and-revival-2025']);
  assert.deepEqual(ids('위러브 투어'), ids('WELOVE 전국 투어'));
  assert.equal(ids('위러브 투어').length, 3);
  assert.deepEqual(ids('위러브 투어 부산'), ['welove-tour-busan-2022']);
  assert.deepEqual(ids('안녕 나의 소중한 일상'), ['ngu-concert-2026']);
  assert.deepEqual(ids('현장 진행'), ids('현장 운영'));
  assert.ok(ids('현장 운영').includes('welove-on-gimhae-2023'));
  assert.ok(!ids('현장 운영').includes('anointing-worship-camp-2025'));
  assert.ok(!ids('현장 운영').includes('digital-bible-conference-2020'));
  assert.ok(ids('입장 안내').includes('welove-hapsim-2024'));
  assert.ok(ids('입장 관리').includes('multitracks-korea-launch-2024'));
  assert.ok(ids('기획 연출').includes('love-and-revival-2025'));
  assert.ok(!ids('기획 연출').includes('the-sent-2025'));
});

test('public story and caption keywords distinguish tickets, wristbands and QR admission', () => {
  const { projectSearchMatch } = require('../lib/project-search.ts');
  const index = selectIndexProjects(getAllPortfolios());
  const ids = query => searchProjects(index, { query }).map(entry => entry.slug);
  assert.deepEqual(ids('입장 팔찌'), ['vision-and-newsong-2026', 'campus-worship-2026', 'love-and-revival-2025', 'sos-2025', 'sos-2024']);
  assert.deepEqual(ids('팔찌'), ids('입장 팔찌'));
  assert.deepEqual(ids('QR 입장'), ids('QR 체크인'));
  assert.deepEqual(ids('QR 코드'), ['ngu-concert-2026', 'vision-and-newsong-2026', 'welove-reconciliation-2026']);
  assert.deepEqual(ids('모바일 티켓'), ['time-to-renew-2024']);
  assert.deepEqual(ids('인터파크'), ids('모바일 티켓'));
  assert.deepEqual(ids('이벤터스'), ['love-and-revival-2025']);
  assert.deepEqual(ids('VIP 초청'), ['multitracks-korea-launch-2024']);
  assert.equal(projectSearchMatch(index.find(e => e.slug === 'time-to-renew-2024'), '티켓'), '인터파크 모바일 티켓');
  assert.equal(projectSearchMatch(index.find(e => e.slug === 'vision-and-newsong-2026'), '팔찌'), '입장 팔찌');
});

test('only published overviews with eligible individual events accompany a related query', () => {
  const { searchOverviews } = require('../lib/project-search.ts');
  const all = getAllPortfolios();
  const results = (query, year = '', category = '', entries = all) =>
    searchOverviews(entries, { query, year, category }).map(e => e.slug);
  for (const query of ['위러브 투어', 'WELOVE 전국투어', '꽃 장식', '조화']) {
    assert.deepEqual(results(query), ['welove-case']);
    assert.deepEqual(results(query, '2022', '라이브 공연'), ['welove-case']);
    assert.deepEqual(results(query, '2026'), []);
    assert.deepEqual(results(query, '2022', '브랜드 행사'), []);
  }
  assert.deepEqual(results('포토존').sort(), ['the-sent-case', 'welove-case']);
  assert.deepEqual(results('포토존', '2022'), ['welove-case']);
  assert.deepEqual(results('포토존', '2024'), []);
  assert.deepEqual(results('온라인 중계', '2020', '온라인 행사'), ['regional-worship-case']);
  assert.deepEqual(results('지역 예배'), ['regional-worship-case']);
  assert.deepEqual(results('THE SENT', '2024'), ['the-sent-case']);
  assert.deepEqual(results('더센트', '2026'), []);
  assert.deepEqual(results('THE SENT', '2024', '', all.filter(p => p.slug !== 'the-sent-2024')), []);
  const hidden = all.map(e => e.slug === 'welove-case' ? { ...e, frontmatter: { ...e.frontmatter, status: 'archived' } } : e);
  assert.deepEqual(results('꽃 장식', '', '', hidden), []);
  for (const query of ['', 'QR 체크인', 'F.I.A', '없는검색어']) assert.deepEqual(results(query), []);
  assert.equal(selectIndexProjects(all).length, 32);
  for (const overview of all.filter(e => e.slug.endsWith('-case'))) {
    for (const member of overview.frontmatter.related_cases) {
      assert.ok(all.find(e => e.slug === member).frontmatter.related_cases.includes(overview.slug), member);
    }
  }
});

test('visitor questions suggest a product or related topic without adding unsupported duties', () => {
  const { suggestProjectSearch } = require('../lib/project-search.ts');
  const index = selectIndexProjects(getAllPortfolios());
  for (const q of ['Q&A', 'ｑＮａ', '질의 응답', '관객 질문', '질문 송출']) {
    assert.equal(suggestProjectSearch(q).product, 'live-text');
    assert.deepEqual(searchProjects(index, { query: q }), []);
  }
  for (const q of ['현장 등록대', '접수대', '수동 체크인', '명단 조회']) {
    assert.equal(suggestProjectSearch(q).product, 'grapetree');
  }
  assert.equal(suggestProjectSearch('신제품 발표회').topic, '브랜드 행사');
  for (const q of ['', '다른 질문', '무관한 단어', 'QR 체크인']) assert.equal(suggestProjectSearch(q), null);
});
