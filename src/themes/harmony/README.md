# IMRNES community workspace

This directory holds the forum's Harmony template overrides. `src/meta/templates.js`
loads them immediately after Harmony's templates and before later plugin templates.
Other themes use their normal templates. Keep these files in the repository; do
not edit the installed theme in `node_modules`.

The layout keeps Harmony's utility/account rails, adds a persistent channel
navigator, and supplies a mobile drawer, channel directory, empty-channel state,
compact guest invitation, and an inline reply form. NodeBB's original component
attributes, permission checks, topic tools, pagination, widgets, and composer
handlers remain in use. The template copies should be compared with Harmony
when upgrading it.

`public/src/imrnes.js` initializes the shell once during app startup. It fetches
permission-filtered `/api/categories` pages for the current visitor, builds links
using text nodes, and updates the active channel after ajaxify navigation. If the
request fails, the directory link stays usable and a retry button appears.
Filtering in the directory applies to the current page; the channel navigator
loads every directory page. Child categories follow the API's visibility and
trimming settings. External links and section headings remain in the directory.

On small screens, opening the drawer makes the main page inert, keeps keyboard
focus inside the drawer, and restores focus on Escape or close. At desktop widths
the same navigator stays visible. `/` focuses the directory filter, or the channel
search on other pages. Inputs and editable content keep their normal `/` key.

Signed-in visitors see the core inline reply form when they have reply permission;
the existing quickreply handler supplies draft storage, uploads, and Ctrl+Enter.
Drafts also persist on paste and flush before navigation or reload.
The regular full composer remains available. Guests get a short login invitation.
The first-run setup modal is limited to administrators.

## Validation

```sh
npx mocha test/imrnes.js
npx eslint public/src/imrnes.js public/src/app.js public/src/client/categories.js public/src/client/topic.js public/src/modules/quickreply.js src/meta/templates.js test/imrnes.js
node nodebb build
```

The installed Composer must match `install/package.json` (11.1.1 or the version
subsequently pinned there). Markdown 13.3.1 imports `composer/autoformat`, which
Composer 11.0.16 did not export.

Check categories, empty and populated channels, discussions, login, and search on
320px, 390px, 768px, 1024px, and desktop widths. Exercise directory filtering,
channel search, category → discussion → reply/login, drawer close/Escape/Tab,
active channel updates, and browser back/forward. With an authenticated test user,
check inline draft persistence and the full composer. Confirm the JS console has
no uncaught errors. Restart the development server after template builds to clear
its view cache.
