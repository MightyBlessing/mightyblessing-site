const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const matter = require('gray-matter');
const { listAdminPortfolios, portfolioDocumentToPayload, saveAdminPortfolio } = require('../lib/admin/portfolio-admin.ts');
const { markdownImageSources } = require('../lib/markdown-media.ts');
const { normalizePortfolioFrontmatter, searchPortfolios } = require('../lib/content.ts');
const { toProjectLink, homeProjectTitle, selectIndexProjects, selectHomeProjects, projectDisplayDate } = require('../lib/project-presentation.ts');

function compile(relative) {
  const filename = path.join(__dirname, '..', relative);
  return ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true }, fileName: filename,
  }).outputText;
}
const editorCode = compile('components/admin/PortfolioEditor.tsx');
const routeCode = compile('app/api/admin/portfolio/route.ts');
const source = fs.readFileSync(path.join(__dirname, '../content/portfolio/campus-worship-2026.md'), 'utf8');

async function fixture() {
  const image = await require('sharp')({ create: { width: 2, height: 2, channels: 3, background: '#7500ff' } }).webp().toBuffer();
  const files = new Map([['content/portfolio/campus-worship-2026.md', Buffer.from(source).toString('base64')]]);
  const uploads = [], commits = [];
  const services = {
    repository: {
      async listFiles() { return [...files.keys()]; },
      async readFile(file) { return files.get(file) || null; },
      async commitChanges(changes) {
        commits.push(changes);
        for (const file of changes.upserts) files.set(file.path, file.contentBase64);
        for (const file of changes.deletes) files.delete(file);
      },
    },
    async upload(key) { uploads.push(key); return { storageKey: key, publicUrl: 'https://example.invalid/' + key }; },
    async remove() {},
  };
  const route = {};
  vm.runInNewContext(routeCode, {
    exports: route, File, Buffer, Response,
    require: name => {
      if (name === '@/lib/admin/portfolio-admin') return { saveAdminPortfolio: (payload, media, action) => saveAdminPortfolio(payload, media, action, services) };
      if (name === '@/lib/admin/session') return { getAdminSession: async () => ({ email: 'test@example.invalid' }) };
      return require(name);
    },
  });
  return {
    files, uploads, commits, image, repository: services.repository,
    payload: portfolioDocumentToPayload((await listAdminPortfolios(services.repository))[0]),
    request: (url, options) => route.POST(new Request('https://local.invalid' + url, options)),
  };
}

// Run real editor handlers and the real multipart route/save implementation.
// Hooks, storage, navigation and uploads are isolated; no network or disk save.
function editor(initialValue, fetchMock, mode = 'edit') {
  const slots = [], navigation = [], requests = [];
  let cursor = 0, tree;
  const hooks = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], next => { slots[index] = typeof next === 'function' ? next(slots[index]) : next; }];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = { current: initial };
      return slots[index];
    },
    useEffect() {}, useMemo: fn => fn(), useId: () => 'test-editor',
  };
  const exports = {};
  vm.runInNewContext(editorCode, {
    exports, FormData,
    fetch: (url, options) => { requests.push(options.body); return fetchMock(url, options); },
    require: name => name === 'react' ? hooks : name === 'next/navigation' ? {
      useRouter: () => ({ push: url => navigation.push(url), refresh() {} }),
    } : require(name),
  });
  function nodes(node = tree) {
    if (node === null || typeof node !== 'object') return [];
    if (Array.isArray(node)) return node.flatMap(child => nodes(child));
    return [node, ...nodes(node.props?.children ?? null)];
  }
  function text(node) {
    if (node === null || node === undefined || typeof node === 'boolean') return '';
    if (typeof node !== 'object') return String(node);
    if (Array.isArray(node)) return node.map(text).join('');
    return text(node.props?.children);
  }
  function render() {
    cursor = 0;
    tree = exports.PortfolioEditor({ mode, initialValue, relatedCaseOptions: [], roleSuggestions: [], categorySuggestions: [] });
  }
  render();
  return {
    render, nodes, text, navigation, requests,
    get tree() { return tree; },
    field(value) { return nodes().find(node => ['input', 'textarea'].includes(node.type) && node.props.value === value); },
    fileInputs() { return nodes().filter(node => node.type === 'input' && node.props.type === 'file'); },
    save(label = '초안 저장') { return nodes().find(node => node.type === 'button' && text(node) === label).props.onClick(); },
  };
}

test('replacement save refreshes editor Markdown/media and clears uploads before a second save', async () => {
  const state = await fixture();
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const ui = editor(state.payload, async (url, options) => { await pending; return state.request(url, options); });
  const uploadInput = ui.fileInputs()[1];
  uploadInput.props.onChange({ target: { files: [new File([state.image], 'replacement.webp', { type: 'image/webp' })] } });
  ui.render();
  const firstSave = ui.save();
  await ui.save(); // Same handler frame, before React has re-rendered.
  ui.render();
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.tree.type, 'fieldset');
  assert.equal(ui.tree.props.disabled, true, 'all editable controls are natively disabled until the committed payload is applied');
  release(); await firstSave; ui.render();
  assert.equal(ui.tree.props.disabled, false);
  assert.equal(state.uploads.length, 1);
  const saved = matter(Buffer.from(state.files.values().next().value, 'base64').toString());
  const body = ui.nodes().find(node => node.type === 'textarea' && String(node.props.value).includes('##'));
  assert.equal(body.props.value, saved.content.trim());
  assert.equal(markdownImageSources(body.props.value)[0].includes('/versions/'), true);
  assert.notEqual(ui.fileInputs()[1].key, uploadInput.key, 'native selected file is cleared by remounting just the upload control');
  await ui.save(); ui.render();
  assert.equal(state.uploads.length, 1, 'the cleared file queue cannot upload the old selection a second time');
  assert.equal(state.commits.length, 2);
  const secondPayload = JSON.parse(ui.requests[1].get('payload'));
  assert.equal(secondPayload.content, saved.content.trim());
  assert.ok(secondPayload.gallery[0].existingStorageKey.includes('/versions/'));
  assert.equal(secondPayload.internalEvidence, undefined);
  assert.equal(secondPayload.storedFrontmatter, undefined);
});

test('failed save retains title and pending files while the saved address stays locked', async () => {
  const state = await fixture();
  let fail = true;
  const ui = editor(state.payload, (url, options) => fail ? Promise.resolve(Response.json({ error: '업로드 실패' }, { status: 500 })) : state.request(url, options));
  assert.equal(ui.field(state.payload.slug).props.readOnly, true);
  ui.field(state.payload.title).props.onChange({ target: { value: 'Updated title' } });
  ui.fileInputs()[1].props.onChange({ target: { files: [new File([state.image], 'replacement.webp', { type: 'image/webp' })] } });
  ui.render();
  await ui.save(); ui.render();
  assert.equal(ui.tree.props.disabled, false);
  assert.ok(ui.field('Updated title'));
  assert.equal(ui.navigation.length, 0);
  assert.equal(state.commits.length, 0);
  fail = false;
  await ui.save(); ui.render();
  assert.equal(state.uploads.length, 1, 'failed save leaves the selected file ready for a retry');
  assert.deepEqual(ui.navigation, ['/admin/portfolio/campus-worship-2026']);
  assert.equal(state.files.has('content/portfolio/campus-worship-2026.md'), true);
  await ui.save();
  const next = JSON.parse(ui.requests.at(-1).get('payload'));
  assert.equal(next.previousSlug, 'campus-worship-2026');
  assert.equal(next.slug, 'campus-worship-2026');
  assert.equal(state.uploads.length, 1);
});

test('editor draft, publish and archive buttons save their named state', async () => {
  const state = await fixture(), ui = editor(state.payload, state.request);
  for (const [button, expected] of [['초안 저장','draft'],['공개 상태로 저장','published'],['보관','archived']]) {
    await ui.save(button); ui.render();
    const saved = (await listAdminPortfolios(state.repository))[0];
    assert.equal(saved.frontmatter.status, expected);
    assert.equal(state.commits.at(-1).deletes.length, 0);
  }
});

test('new published projects use the current schema and appear in the public index', async () => {
  const state = await fixture();
  const initial = {...state.payload, previousSlug:undefined, revision:undefined, schemaVersion:undefined, homeOrder:null, slug:'new-event', title:'New event'};
  const ui = editor(initial, state.request, 'create');
  await ui.save('공개 상태로 저장');
  const items = await listAdminPortfolios(state.repository);
  const added = items.find(item => item.slug === 'new-event');
  assert.equal(added.frontmatter.schemaVersion, 2, 'server sets schema even for an older client');
  assert.equal(added.frontmatter.status, 'published');
  assert.ok(selectIndexProjects(items).some(item => item.slug === 'new-event'));
  assert.deepEqual(ui.navigation, ['/admin/portfolio/new-event']);
});

test('deleting a gallery row clears both pending file queues before multipart save', async () => {
  const state = await fixture();
  state.payload.gallery[0].type = 'video';
  const ui = editor(state.payload,state.request);
  const target = () => ui.nodes().find(node => node.key === state.payload.gallery[0].id);
  const inputs = ui.nodes(target()).filter(node => node.type === 'input' && node.props.type === 'file');
  for (const input of inputs) input.props.onChange({target:{files:[new File([state.image],'pending.webp',{type:'image/webp'})]}});
  ui.render();
  ui.nodes(target()).find(node => node.type === 'button' && node.props.children === '삭제').props.onClick();
  ui.render(); await ui.save('공개 상태로 저장');
  assert.equal(state.commits.length,1);
  assert.equal(state.uploads.length,0);
  const form = ui.requests[0];
  assert.equal(form.has(`galleryFile:${state.payload.gallery[0].id}`),false);
  assert.equal(form.has(`galleryPosterFile:${state.payload.gallery[0].id}`),false);
  assert.equal((await listAdminPortfolios(state.repository))[0].frontmatter.gallery.length,1);
});

test('date changes refresh public display and filters while custom precision survives unrelated saves', async () => {
  const state=await fixture(), ui=editor(state.payload,state.request);
  const field=label=>ui.nodes().find(node=>node.type==='input'&&node.props['aria-label']===label);
  await ui.save('공개 상태로 저장'); ui.render();
  assert.equal((await listAdminPortfolios(state.repository))[0].frontmatter.displayDate,'2026.07.25');
  field('날짜').props.onChange({target:{value:'2027-01-02'}});
  ui.render(); assert.equal(field('표시 날짜').props.value,'');
  await ui.save('공개 상태로 저장'); ui.render();
  let saved=(await listAdminPortfolios(state.repository))[0];
  assert.equal(projectDisplayDate(saved.frontmatter),'2027.01.02');
  assert.equal(toProjectLink(saved).year,'2027');
  field('표시 날짜').props.onChange({target:{value:'2027.01.02–03'}});
  ui.render(); await ui.save('공개 상태로 저장'); ui.render();
  await ui.save('공개 상태로 저장');
  saved=(await listAdminPortfolios(state.repository))[0];
  assert.equal(projectDisplayDate(saved.frontmatter),'2027.01.02–03');
});

test('saved slugs cannot be renamed through the API in any content state', async () => {
  for (const status of ['draft','published','archived']) {
    const state=await fixture();
    const response=await state.request('/api/admin/portfolio',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'update',payload:{...state.payload,slug:'renamed-campus',status}})});
    assert.equal(response.status,400);
    assert.match((await response.json()).error,/주소는 변경할 수 없습니다/);
    assert.equal(state.commits.length,0);
    assert.equal(state.uploads.length,0);
    assert.equal(state.files.has('content/portfolio/campus-worship-2026.md'),true);
  }
});

test('home order control changes current selection and resolves the occupied slot without losing metadata', async () => {
  const state=await fixture();
  const original=matter(source);
  state.files.set('content/portfolio/campus-worship-2026.md', Buffer.from(matter.stringify(original.content, {...original.data, homeOrder: 1})).toString('base64'));
  state.files.set('content/portfolio/other.md',Buffer.from(matter.stringify('Other story',{...original.data,slug:'other',title:'Other',homeOrder:2,internalEvidence:{keep:true}})).toString('base64'));
  const payload=portfolioDocumentToPayload((await listAdminPortfolios(state.repository)).find(item=>item.slug==='other'));
  const ui=editor(payload,state.request);
  ui.nodes().find(node=>node.props?.id==='home-project-order').props.onChange({target:{value:'1'}});
  ui.render(); await ui.save('공개 상태로 저장'); ui.render();
  let items=await listAdminPortfolios(state.repository);
  assert.equal(selectHomeProjects(items)[0].slug,'other');
  assert.equal(items.find(item=>item.slug==='campus-worship-2026').frontmatter.homeOrder,undefined);
  assert.equal(items.find(item=>item.slug==='other').storedFrontmatter.internalEvidence.keep,true);
  ui.nodes().find(node=>node.props?.id==='home-project-order').props.onChange({target:{value:''}});
  ui.render(); await ui.save('공개 상태로 저장');
  items=await listAdminPortfolios(state.repository);
  assert.equal(items.find(item=>item.slug==='other').frontmatter.homeOrder,undefined);
});

test('editor round-trips separate titles and an explicit clear restores the detail-title fallback', async () => {
  const state = await fixture();
  const ui = editor(state.payload, (url, options) => state.request(url, options));
  const field = label => ui.nodes().find(node => node.type === 'input' && node.props['aria-label'] === label);
  field('상세 제목').props.onChange({target:{value:'새로운 공식 행사명 2026'}});
  field('목록용 제목').props.onChange({target:{value:'  목록에서 찾는 이름 2026  '}});
  field('목록용 한 줄 설명').props.onChange({target:{value:'  무대 전환과 입장 안내  '}});
  ui.render();
  const preview = ui.nodes().find(node => node.props?.['aria-label'] === '목록 제목 미리보기');
  assert.ok(preview.props.children.includes('목록에서 찾는 이름'));
  await ui.save(); ui.render();
  const read = () => normalizePortfolioFrontmatter(matter(Buffer.from(state.files.values().next().value, 'base64').toString()).data);
  const saved = read();
  assert.equal(saved.title, '새로운 공식 행사명 2026');
  assert.equal(saved.shortTitle, '목록에서 찾는 이름 2026');
  assert.equal(saved.shortRole, '무대 전환과 입장 안내');
  assert.equal(field('목록용 한 줄 설명').props.value, saved.shortRole);
  assert.equal(field('목록용 제목').props.value, saved.shortTitle);
  assert.equal(homeProjectTitle(toProjectLink({slug:saved.slug,frontmatter:saved})), '목록에서 찾는 이름');
  assert.equal(state.payload.title, 'WELOVE Retouched V — CAMPUS WORSHIP 2026');
  field('목록용 제목').props.onChange({target:{value:'   '}});
  field('목록용 한 줄 설명').props.onChange({target:{value:''}});ui.render();
  await ui.save();ui.render();
  assert.equal(read().shortTitle, undefined);
  assert.equal(read().shortRole, undefined);
  assert.equal(field('목록용 제목').props.value, '');
  assert.equal(homeProjectTitle(toProjectLink({slug:saved.slug,frontmatter:read()})), '새로운 공식 행사명');
});

test('a list-only name remains searchable without duplicating it in aliases', () => {
  const originalRead = fs.readFileSync;
  const previousEnv = process.env.NODE_ENV;
  const fixture = matter(source);
  fixture.data.shortTitle = '목록전용검증이름';
  fs.readFileSync = function(file, ...args) {
    if (String(file) === path.resolve('content/portfolio/campus-worship-2026.md')) return matter.stringify(fixture.content, fixture.data);
    return originalRead.call(this, file, ...args);
  };
  try {
    process.env.NODE_ENV='development';
    assert.deepEqual(searchPortfolios('목록전용검증이름').map(p=>p.slug), ['campus-worship-2026']);
  } finally {
    fs.readFileSync=originalRead;
    if (previousEnv===undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV=previousEnv;
  }
});

test('the editor keeps the summary when the compact project header is toggled', async () => {
  const state = await fixture();
  const ui = editor(state.payload, (url, options) => state.request(url, options));
  const checkbox = () => {
    const label = ui.nodes().find(node => node.type === 'label' && ui.text(node).includes('상세 상단에 장소와 규모'));
    assert.ok(label);
    return ui.nodes(label).find(node => node.type === 'input' && node.props.type === 'checkbox');
  };
  for (const checked of [true,false]) {
    checkbox().props.onChange({target:{checked}});
    ui.render();
    await ui.save();
    ui.render();
    const saved = matter(Buffer.from(state.files.values().next().value, 'base64').toString()).data;
    assert.equal(Boolean(saved.compactIntro), checked);
    assert.equal(checkbox().props.checked, checked);
    assert.equal(saved.summary, state.payload.summary);
  }
});
