'use strict';

// Only decorate the bridge's exact envelope; ordinary quotes and messages keep
// their original presentation. Stored post content and the editor stay intact.
export function formatDiscussion() {
	document.querySelectorAll('.topic [component="post/content"]').forEach((content) => {
		const paragraphs = [...content.children];
		const marker = paragraphs.at(-1);
		const source = paragraphs.find(el => el.matches('p') && el.children.length === 1 &&
			el.firstElementChild.matches('a[href]') &&
			/^https:\/\/discord\.com\/channels\/\d+\/\d+\/\d+$/.test(el.firstElementChild.getAttribute('href')));
		if (!marker || !marker.matches('p') || marker.children.length || marker.textContent.trim() !== '<!-- imrnes-bridge -->' || !source) {
			return;
		}
		marker.hidden = true;
		content.classList.add('imrnes-bridge-message');
		source.classList.add('imrnes-message-source');
		const author = paragraphs[0];
		if (author.matches('p') && author.children.length === 1 && author.firstElementChild.matches('strong') && author.textContent === author.firstElementChild.textContent) {
			author.classList.add('imrnes-message-author');
		}
	});
}

// The shell persists across ajaxify navigation. Page controls are delegated so
// opening a category never adds another set of event listeners.
export function init(hooks) {
	const sidebar = document.getElementById('imrnes-channels');
	if (!sidebar || sidebar.dataset.initialized) {
		return;
	}
	sidebar.dataset.initialized = 'true';
	const media = window.matchMedia('(max-width: 991.98px)');
	const backdrop = document.querySelector('.imrnes-backdrop');
	const channelList = document.getElementById('imrnes-channel-list');
	const search = document.getElementById('imrnes-channel-search');
	const retry = sidebar.querySelector('.imrnes-retry');
	let returnFocus;
	let inertElements = [];
	let isOpen = false;

	function closeDrawer(restoreFocus = true) {
		isOpen = false;
		document.body.classList.remove('imrnes-drawer-open');
		backdrop.hidden = true;
		sidebar.removeAttribute('aria-modal');
		sidebar.removeAttribute('role');
		inertElements.forEach(({ element, inert }) => { element.inert = inert; });
		inertElements = [];
		document.querySelectorAll('.imrnes-channel-toggle').forEach(el => el.setAttribute('aria-expanded', 'false'));
		sidebar.inert = media.matches;
		if (restoreFocus && returnFocus && returnFocus.isConnected) {
			returnFocus.focus({ preventScroll: true });
		}
	}

	function openDrawer(button) {
		if (!media.matches) {
			return;
		}
		returnFocus = button;
		isOpen = true;
		sidebar.inert = false;
		document.body.classList.add('imrnes-drawer-open');
		backdrop.hidden = false;
		sidebar.setAttribute('role', 'dialog');
		sidebar.setAttribute('aria-modal', 'true');
		button.setAttribute('aria-expanded', 'true');
		inertElements = [...document.querySelectorAll('#panel, .sidebar, .bottombar, .mobile-header')].map(element => ({ element, inert: element.inert }));
		inertElements.forEach(({ element }) => { element.inert = true; });
		search.focus({ preventScroll: true });
	}

	document.addEventListener('click', (event) => {
		const toggle = event.target.closest('.imrnes-channel-toggle');
		if (toggle) {
			openDrawer(toggle);
		} else if (event.target.closest('.imrnes-channel-close, .imrnes-backdrop')) {
			closeDrawer();
		} else if (event.target.closest('#imrnes-channels a')) {
			closeDrawer(false);
		}
	});

	document.addEventListener('keydown', (event) => {
		if (isOpen && event.key === 'Escape') {
			event.preventDefault();
			closeDrawer();
		} else if (isOpen && event.key === 'Tab') {
			const focusable = [...sidebar.querySelectorAll('a[href], button, input')].filter(el => !el.hidden && el.getClientRects().length);
			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			if (!sidebar.contains(document.activeElement)) {
				event.preventDefault();
				(event.shiftKey ? last : first).focus({ preventScroll: true });
			} else if (event.shiftKey && document.activeElement === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		} else if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.closest('input, textarea, select, [contenteditable="true"]')) {
			const filter = document.getElementById('imrnes-directory-filter');
			if (filter) {
				event.preventDefault();
				filter.focus();
			} else {
				event.preventDefault();
				if (media.matches) {
					openDrawer(document.querySelector('.imrnes-channel-toggle'));
				} else {
					search.focus({ preventScroll: true });
				}
			}
		}
	});
	media.addEventListener('change', () => closeDrawer(false));
	closeDrawer(false);

	function filterChannels() {
		const query = search.value.trim().toLocaleLowerCase();
		const links = [...channelList.querySelectorAll('[data-cid]')];
		links.forEach(link => { link.hidden = !link.textContent.toLocaleLowerCase().includes(query); });
		sidebar.querySelector('.imrnes-channel-empty').hidden = !links.length || links.some(link => !link.hidden);
	}
	search.addEventListener('input', filterChannels);

	document.addEventListener('input', (event) => {
		if (event.target.id !== 'imrnes-directory-filter') {
			return;
		}
		const query = event.target.value.trim().toLocaleLowerCase();
		const cards = [...document.querySelectorAll('.imrnes-channel-card')];
		cards.forEach(card => {
			const text = [card.querySelector('.title'), card.querySelector('.description')].filter(Boolean).map(el => el.textContent).join(' ');
			card.classList.toggle('imrnes-filtered', !text.toLocaleLowerCase().includes(query));
		});
		document.getElementById('imrnes-directory-empty').hidden = cards.some(card => !card.classList.contains('imrnes-filtered'));
	});

	function updateLocation() {
		const data = ajaxify.data || {};
		const cid = data.cid || (data.category && data.category.cid);
		const route = window.location.pathname.slice(config.relative_path.length).split('/')[1] || 'categories';
		sidebar.querySelectorAll('a[data-cid], a[data-imrnes-route]').forEach(link => {
			const active = link.dataset.cid ? String(cid) === link.dataset.cid : link.dataset.imrnesRoute === route;
			link.classList.toggle('is-active', active);
			if (active) {
				link.setAttribute('aria-current', 'page');
			} else {
				link.removeAttribute('aria-current');
			}
		});
		const active = channelList.querySelector('.is-active') || sidebar.querySelector('.imrnes-shortcuts .is-active');
		const location = document.querySelector('[data-imrnes-location]');
		if (active && location) {
			location.textContent = active.textContent.replace(/^\s*#\s*/, '').trim();
			location.parentElement.href = active.href;
		} else if (location) {
			const heading = document.querySelector('#content h1');
			location.textContent = heading ? heading.textContent.trim() : config.siteTitle;
			location.parentElement.href = `${config.relative_path}/categories`;
		}
	}

	async function loadChannels() {
		retry.hidden = true;
		channelList.setAttribute('aria-busy', 'true');
		try {
			const items = [];
			let page = 1;
			let pages = 1;
			do {
				// Category pages are fetched in order to avoid unbounded request bursts.
				// eslint-disable-next-line no-await-in-loop
				const response = await fetch(`${config.relative_path}/api/categories?page=${page}`, { credentials: 'same-origin' });
				if (!response.ok) {
					throw new Error(`Channels: ${response.status}`);
				}
				// eslint-disable-next-line no-await-in-loop
				const data = await response.json();
				items.push(...(data.categories || []));
				pages = data.pagination ? data.pagination.pageCount || 1 : 1;
				page += 1;
			} while (page <= pages);
			const fragment = document.createDocumentFragment();
			const seen = new Set();
			function appendChannels(categories, depth) {
				categories.forEach((category) => {
					if (seen.has(category.cid)) {
						return;
					}
					seen.add(category.cid);
					// External links and section headings are available in the full
					// directory. Only actual forum channels belong in this navigator.
					if (!category.isSection && !category.link) {
						const link = document.createElement('a');
						link.href = `${config.relative_path}/category/${category.slug}`;
						link.dataset.cid = category.cid;
						link.className = 'imrnes-channel-link';
						link.style.setProperty('--channel-depth', Math.min(depth, 3));
						const hash = document.createElement('span');
						hash.className = 'imrnes-hash';
						hash.setAttribute('aria-hidden', 'true');
						hash.textContent = '#';
						const label = document.createElement('span');
						label.textContent = utils.decodeHTMLEntities(category.name);
						link.append(hash, label);
						if (category['unread-class'] === 'unread') {
							link.classList.add('is-unread');
						}
						fragment.append(link);
					}
					appendChannels(category.children || [], depth + 1);
				});
			}
			appendChannels(items, 0);
			if (fragment.childNodes.length) {
				channelList.replaceChildren(fragment);
			}
			filterChannels();
			updateLocation();
		} catch (err) {
			// The server-rendered directory link remains usable if this request fails.
			retry.hidden = false;
		} finally {
			channelList.removeAttribute('aria-busy');
		}
	}
	retry.addEventListener('click', loadChannels);
	hooks.on('action:ajaxify.start', () => closeDrawer(false));
	hooks.on('action:ajaxify.end', () => {
		updateLocation();
		formatDiscussion();
	});
	hooks.on('action:topic.loaded', formatDiscussion);
	hooks.on('action:posts.loaded', formatDiscussion);
	hooks.on('action:posts.edited', formatDiscussion);
	formatDiscussion();
	loadChannels();
}
