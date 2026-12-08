'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const source = fs.readFileSync(path.join(__dirname, '../public/src/client/topic/posts.js'), 'utf8');
const jquerySource = fs.readFileSync(require.resolve('jquery'), 'utf8');

describe('Newest discussion posts in the browser', () => {
	let dom;
	let window;
	let $;
	let posts;
	let loadRequest;

	beforeEach(() => {
		dom = new JSDOM(`<ul component="topic">
			<li component="post" data-pid="2" data-index="0">
				<a component="post/anchor" data-index="0" id="1"></a><a class="post-index">#1</a>
			</li><li component="post" data-pid="1" data-index="1"></li>
		</ul>`, { runScripts: 'outside-only' });
		window = dom.window;
		vm.runInContext(jquerySource, dom.getInternalVMContext());
		$ = window.jQuery;
		$.fn.timeago = () => {};
		window.config = { topicPostSort: 'oldest_to_newest', postsPerPage: 20 };
		window.ajaxify = { data: { tid: 1, mainPid: 1, uid: 9, sortOption: 'newest_to_oldest', postcount: 2, postSharing: [], privileges: {} } };
		window.utils = {
			toISOString: value => new Date(value).toISOString(),
			isNumber: value => !isNaN(value),
			params: () => ({}),
		};
		window.app = {
			user: { uid: 9 },
			parseAndTranslate(template, block, data, callback) {
				if (template === 'partials/topic/event') {
					return `<li component="topic/event">${block.type}</li>`;
				}
				callback($(data.posts.map(post => `<li component="post" data-pid="${post.pid}" data-index="${post.index}"></li>`).join('')));
			},
		};
		const dependencies = {
			'forum/pagination': {},
			'forum/infinitescroll': {
				removeExtra: () => $(),
				loadMore(event, data) { loadRequest = data; },
			},
			'forum/topic/postTools': { updatePostCount() {} },
			'forum/topic/images': {},
			navigator: {},
			components: { get(name, field, value) { return $(`[component="${name}"]${field ? `[data-${field}="${value}"]` : ''}`); } },
			translator: {},
			hooks: { fire() {} },
			helpers: { formattedNumber: value => value },
		};
		window.require = (names, callback) => callback({ onNewPost() {} });
		window.define = (name, names, factory) => {
			posts = factory(...names.map(dependency => dependencies[dependency]));
		};
		vm.runInContext(source, dom.getInternalVMContext());
		posts.onNewPostsAddedToDom = async () => {};
	});

	afterEach(() => dom.window.close());

	it('prepends a live reply and shifts every existing index, using the selected sort', async () => {
		posts.onNewPost({ posts: [{ pid: 3, tid: 1, uid: 8, timestamp: Date.now(), topic: {} }] });
		await new Promise(resolve => setImmediate(resolve));
		const elements = Array.from($('[component="post"]').toArray());
		assert.deepStrictEqual(elements.map(el => el.getAttribute('data-pid')), ['3', '2', '1']);
		assert.deepStrictEqual(elements.map(el => el.getAttribute('data-index')), ['0', '1', '2']);
		assert.strictEqual($('[data-pid="2"] [component="post/anchor"]').attr('id'), '2');
		assert.strictEqual($('[data-pid="2"] .post-index').text(), '#2');
	});

	it('loads older posts after the last visible post and can load back up to index zero', () => {
		posts.loadMorePosts(1);
		assert.strictEqual(loadRequest.after, 2);
		assert.strictEqual(loadRequest.topicPostSort, 'newest_to_oldest');
		$('[data-pid="2"]').remove();
		posts.loadMorePosts(-1);
		assert.strictEqual(loadRequest.after, 1);
		assert.strictEqual(loadRequest.direction, -1);
	});

	it('puts live topic events before the newest message', async () => {
		await posts.addTopicEvents([{ type: 'locked' }]);
		assert.strictEqual($('[component="topic"]').children().first().attr('component'), 'topic/event');
	});
});
