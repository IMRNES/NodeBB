'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');
const { transformSync } = require('esbuild');

const jquerySource = fs.readFileSync(require.resolve('jquery'), 'utf8');
const source = transformSync(fs.readFileSync(path.join(__dirname, '../public/src/imrnes.js'), 'utf8'), { format: 'cjs' }).code;

describe('IMRNES channel workspace', () => {
	let dom;
	let window;
	let hooks;
	let init;
	let calls;
	const categories = [
		{ cid: 1, name: 'General &amp; help', slug: '1/general', children: [{ cid: 2, name: 'Questions', slug: '2/questions' }] },
		{ cid: 3, name: 'External', link: 'https://example.com' },
		{ cid: 4, name: 'Section', isSection: true, children: [{ cid: 5, name: '<img src=x onerror=alert(1)>', slug: '5/safe' }] },
	];

	beforeEach(() => {
		dom = new JSDOM(`<!doctype html><body>
			<button class="imrnes-channel-toggle" aria-expanded="false">Channels</button><button class="imrnes-backdrop" hidden></button>
			<aside id="imrnes-channels"><button class="imrnes-channel-close">Close</button><input id="imrnes-channel-search" />
			<nav class="imrnes-shortcuts"><a href="/forum/categories" data-imrnes-route="categories">Browse</a></nav>
			<nav id="imrnes-channel-list"><a href="/forum/categories">Browse channels</a></nav><p class="imrnes-channel-empty" hidden></p><button class="imrnes-retry" hidden>Retry</button></aside>
			<main id="panel"><a><span data-imrnes-location></span></a><div id="content"><h1>Community</h1><input id="imrnes-directory-filter" />
			<ul><li class="imrnes-channel-card"><h2 class="title">General</h2><p class="description">Help here</p></li><li class="imrnes-channel-card"><h2 class="title">News</h2></li></ul>
			<p id="imrnes-directory-empty" hidden></p></div></main><nav class="sidebar"></nav><div class="bottombar"></div></body>`, { url: 'http://localhost/forum/categories', runScripts: 'outside-only' });
		window = dom.window;
		window.matchMedia = () => ({ matches: true, addEventListener() {} });
		window.config = { relative_path: '/forum', siteTitle: 'Forum' };
		window.ajaxify = { data: {} };
		window.utils = { decodeHTMLEntities(text) { const el = window.document.createElement('textarea'); el.innerHTML = text; return el.value; } };
		calls = [];
		window.fetch = async (url) => {
			calls.push(url);
			return { ok: true, json: async () => ({ categories, pagination: { pageCount: 1 } }) };
		};
		window.module = { exports: {} };
		vm.runInContext(source, dom.getInternalVMContext());
		init = window.module.exports.init;
		hooks = { on(name, fn) { this[name] = fn; } };
	});

	afterEach(() => dom.window.close());

	async function ready() {
		init(hooks);
		await new Promise(resolve => setImmediate(resolve));
	}

	it('loads nested channels with subdirectory URLs and renders names as text', async () => {
		await ready();
		const links = window.document.querySelectorAll('#imrnes-channel-list a');
		assert.strictEqual(links.length, 3);
		assert.strictEqual(links[0].pathname, '/forum/category/1/general');
		assert.strictEqual(links[0].textContent, '#General & help');
		assert.strictEqual(links[2].querySelector('img'), null);
		assert.ok(links[2].textContent.includes('<img'));
	});

	it('fetches subsequent category pages without duplicating channels', async () => {
		window.fetch = async (url) => {
			calls.push(url);
			return { ok: true, json: async () => ({ categories, pagination: { pageCount: 2 } }) };
		};
		await ready();
		assert.deepStrictEqual(calls, ['/forum/api/categories?page=1', '/forum/api/categories?page=2']);
		assert.strictEqual(window.document.querySelectorAll('#imrnes-channel-list a').length, 3);
	});

	it('keeps the directory accessible on fetch failure and supports retry', async () => {
		let failure = true;
		window.fetch = async () => ({ ok: !failure, status: 503, json: async () => ({ categories }) });
		await ready();
		const retry = window.document.querySelector('.imrnes-retry');
		assert.strictEqual(retry.hidden, false);
		assert.strictEqual(window.document.querySelector('#imrnes-channel-list a').pathname, '/forum/categories');
		failure = false;
		retry.click();
		await new Promise(resolve => setImmediate(resolve));
		assert.strictEqual(retry.hidden, true);
		assert.strictEqual(window.document.querySelectorAll('#imrnes-channel-list a').length, 3);
	});

	it('opens and closes the mobile drawer, restoring focus and background interaction', async () => {
		await ready();
		const button = window.document.querySelector('.imrnes-channel-toggle');
		const sidebar = window.document.getElementById('imrnes-channels');
		const panel = window.document.getElementById('panel');
		button.click();
		assert.strictEqual(sidebar.getAttribute('aria-modal'), 'true');
		assert.strictEqual(button.getAttribute('aria-expanded'), 'true');
		assert.strictEqual(panel.inert, true);
		assert.strictEqual(window.document.activeElement.id, 'imrnes-channel-search');
		window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		assert.strictEqual(sidebar.inert, true);
		assert.ok(!panel.inert);
		assert.strictEqual(window.document.activeElement, button);
	});

	it('keeps a drawer opened during initial load open until navigation starts', async () => {
		await ready();
		window.document.querySelector('.imrnes-channel-toggle').click();
		hooks['action:ajaxify.end']();
		assert.strictEqual(window.document.getElementById('imrnes-channels').getAttribute('aria-modal'), 'true');
		hooks['action:ajaxify.start']();
		assert.strictEqual(window.document.getElementById('imrnes-channels').getAttribute('aria-modal'), null);
	});

	it('filters channels and page cards, announces empty results, and resets', async () => {
		await ready();
		const search = window.document.getElementById('imrnes-channel-search');
		search.value = 'questions';
		search.dispatchEvent(new window.Event('input', { bubbles: true }));
		assert.strictEqual([...window.document.querySelectorAll('#imrnes-channel-list a')].filter(el => !el.hidden).length, 1);
		search.value = 'missing';
		search.dispatchEvent(new window.Event('input', { bubbles: true }));
		assert.strictEqual(window.document.querySelector('.imrnes-channel-empty').hidden, false);
		const filter = window.document.getElementById('imrnes-directory-filter');
		filter.value = 'help';
		filter.dispatchEvent(new window.Event('input', { bubbles: true }));
		assert.strictEqual(window.document.querySelectorAll('.imrnes-filtered').length, 1);
		filter.value = '';
		filter.dispatchEvent(new window.Event('input', { bubbles: true }));
		assert.strictEqual(window.document.querySelectorAll('.imrnes-filtered').length, 0);
	});

	it('retains one shell across navigation and updates the active channel and title link', async () => {
		await ready();
		init(hooks);
		assert.strictEqual(calls.length, 1);
		window.ajaxify.data = { category: { cid: 2 } };
		hooks['action:ajaxify.end']();
		assert.strictEqual(window.document.querySelector('[data-cid="2"]').getAttribute('aria-current'), 'page');
		assert.strictEqual(window.document.querySelector('[data-imrnes-location]').textContent, 'Questions');
		assert.strictEqual(window.document.querySelector('[data-imrnes-location]').parentElement.pathname, '/forum/category/2/questions');
	});
});

describe('IMRNES discussion formatting', () => {
	it('decorates only exact bridge envelopes, including dynamically loaded messages', () => {
		const dom = new JSDOM('<div class="topic"></div>', { runScripts: 'outside-only' });
		dom.window.module = { exports: {} };
		vm.runInContext(source, dom.getInternalVMContext());
		const topic = dom.window.document.querySelector('.topic');
		const bridge = '<p><strong>Discord author</strong></p><blockquote><p>Message</p></blockquote><p><a href="https://discord.com/channels/1/2/3">Source</a></p><p>&lt;!-- imrnes-bridge --&gt;</p>';
		topic.innerHTML = `<div component="post/content">${bridge}</div><div component="post/content"><p>Normal quote</p><blockquote>Keep this</blockquote></div><div component="post/content"><p>&lt;!-- imrnes-bridge --&gt;</p></div>`;
		const format = dom.window.module.exports.formatDiscussion;
		format();
		format();
		assert.strictEqual(topic.querySelectorAll('.imrnes-bridge-message').length, 1);
		assert.strictEqual(topic.querySelectorAll('[hidden]').length, 1);
		assert.strictEqual(topic.querySelector('.imrnes-message-author').textContent, 'Discord author');
		assert.strictEqual(topic.querySelector('.imrnes-message-source a').getAttribute('href'), 'https://discord.com/channels/1/2/3');
		assert.strictEqual(topic.querySelectorAll('blockquote').length, 2);
		topic.insertAdjacentHTML('beforeend', `<div component="post/content">${bridge}</div>`);
		format();
		assert.strictEqual(topic.querySelectorAll('.imrnes-bridge-message').length, 2);
		dom.window.close();
	});
});

describe('Quick reply draft continuity', () => {
	let dom;
	let $;
	let storage;
	let quickreply;
	let debounce;

	beforeEach(() => {
		dom = new JSDOM('<textarea component="topic/quickreply/text"></textarea><button component="topic/quickreply/expand"></button>', { url: 'http://localhost', runScripts: 'outside-only' });
		vm.runInContext(jquerySource, dom.getInternalVMContext());
		$ = dom.window.jQuery;
		const values = new Map();
		storage = {
			getItem: key => values.get(key),
			setItem: (key, value) => values.set(key, value),
			removeItem: key => values.delete(key),
		};
		debounce = fn => fn;
		vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/src/modules/quickreply.js'), 'utf8'), {
			window: dom.window,
			$,
			ajaxify: { data: { tid: 42 } },
			utils: { debounce: fn => debounce(fn) },
			define(name, deps, factory) {
				quickreply = factory(
					{ get: name => $(`[component="${name}"]`) },
					{ setup: () => ({ destroy() {}, hide() {} }) },
					{}, {}, { init() {} }, { bind() {} }, storage, { fire() {} }, {}
				);
			},
		});
	});

	afterEach(() => dom.window.close());

	it('stores pasted input and clears an erased draft', () => {
		quickreply.init({ body: { tid: 42 } });
		const input = $('[component="topic/quickreply/text"]');
		input.val('Pasted reply').trigger('input');
		assert.strictEqual(storage.getItem('qr:draft:tid:42'), 'Pasted reply');
		input.val('').trigger('input');
		assert.strictEqual(storage.getItem('qr:draft:tid:42'), undefined);
	});

	it('flushes the last edit on navigation before the debounce timer fires', () => {
		debounce = () => () => {};
		quickreply.init({ body: { tid: 42 } });
		$('[component="topic/quickreply/text"]').val('Last edit').trigger('input');
		assert.strictEqual(storage.getItem('qr:draft:tid:42'), undefined);
		$(dom.window).trigger('action:ajaxify.start');
		assert.strictEqual(storage.getItem('qr:draft:tid:42'), 'Last edit');
		quickreply.init({ body: { tid: 42 } });
		assert.strictEqual($('[component="topic/quickreply/text"]').val(), 'Last edit');
	});

	it('flushes on page hide and removes old page listeners after navigation', () => {
		debounce = () => () => {};
		quickreply.init({ body: { tid: 42 } });
		$('[component="topic/quickreply/text"]').val('Before reload');
		dom.window.dispatchEvent(new dom.window.Event('pagehide'));
		assert.strictEqual(storage.getItem('qr:draft:tid:42'), 'Before reload');
		$(dom.window).trigger('action:ajaxify.start');
		$('[component="topic/quickreply/text"]').val('Detached old input');
		dom.window.dispatchEvent(new dom.window.Event('pagehide'));
		assert.strictEqual(storage.getItem('qr:draft:tid:42'), 'Before reload');
	});
});

describe('First-run onboarding', () => {
	[false, true].forEach((isAdmin) => {
		it(`shows setup instructions only to administrators (isAdmin=${isAdmin})`, async () => {
			let categories;
			let dialogs = 0;
			vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/src/client/categories.js'), 'utf8'), {
				app: { user: { isAdmin }, enterRoom() {} },
				ajaxify: { data: { firstRun: true } },
				$: () => ({}),
				define(name, deps, factory) {
					categories = factory({ init() {} }, { dialog() { dialogs += 1; } }, { render: async () => '' });
				},
			});
			await categories.init();
			assert.strictEqual(dialogs, isAdmin ? 1 : 0);
		});
	});
});
