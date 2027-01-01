# Changelog

## [1.3.8](https://github.com/Shir0o/shared-calendar/compare/v1.3.7...v1.3.8) (2027-01-01)


### Bug Fixes

* **ui:** prevent gate screen clipping on short and landscape viewports ([#145](https://github.com/Shir0o/shared-calendar/issues/145)) ([b69adfe](https://github.com/Shir0o/shared-calendar/commit/b69adfea3c9ac3642a91a69c07908fbaf6c5c615))

## [1.3.7](https://github.com/Shir0o/shared-calendar/compare/v1.3.6...v1.3.7) (2026-12-31)


### Bug Fixes

* **deps:** patch glob and ws via npm overrides (closes [#142](https://github.com/Shir0o/shared-calendar/issues/142)) ([#143](https://github.com/Shir0o/shared-calendar/issues/143)) ([8f85b6f](https://github.com/Shir0o/shared-calendar/commit/8f85b6fd1b9d557681a0bb7f3638e7e642e2e5e7))

## [1.3.6](https://github.com/Shir0o/shared-calendar/compare/v1.3.5...v1.3.6) (2026-12-31)


### Bug Fixes

* **privacy:** sanitize ICS logs and fail closed on MCP_AUTH_TOKEN ([#140](https://github.com/Shir0o/shared-calendar/issues/140)) ([12a9ff4](https://github.com/Shir0o/shared-calendar/commit/12a9ff4a37d5898a9c1550b20ff413d332e79042))

## [1.3.5](https://github.com/Shir0o/shared-calendar/compare/v1.3.4...v1.3.5) (2026-12-29)


### Bug Fixes

* **ui:** clarify gate password placeholder and invalid state ([#135](https://github.com/Shir0o/shared-calendar/issues/135)) ([77aa9ea](https://github.com/Shir0o/shared-calendar/commit/77aa9ea5e0051479783d7b172327d9a13111c69d))

## [1.3.4](https://github.com/Shir0o/shared-calendar/compare/v1.3.3...v1.3.4) (2026-12-28)


### Bug Fixes

* **security:** isolate consent rate limits, pin ICS DNS, SHA-pin actions ([#133](https://github.com/Shir0o/shared-calendar/issues/133)) ([5b250ee](https://github.com/Shir0o/shared-calendar/commit/5b250ee61991b29469926c2ae4e9269047b98814))

## [1.3.3](https://github.com/Shir0o/shared-calendar/compare/v1.3.2...v1.3.3) (2026-12-28)


### Bug Fixes

* **privacy:** restrict Sentry dataCollection and add security headers ([#130](https://github.com/Shir0o/shared-calendar/issues/130)) ([d04c882](https://github.com/Shir0o/shared-calendar/commit/d04c88212f74db25a9cd6cc0127317028b01241e))

## [1.3.2](https://github.com/Shir0o/shared-calendar/compare/v1.3.1...v1.3.2) (2026-12-27)


### Bug Fixes

* **privacy:** guard ICS DNS SSRF and rate-limit MCP consent ([#127](https://github.com/Shir0o/shared-calendar/issues/127)) ([463441d](https://github.com/Shir0o/shared-calendar/commit/463441d37a6eb7d7cea30ea6c6e9a0329e708672))

## [1.3.1](https://github.com/Shir0o/shared-calendar/compare/v1.3.0...v1.3.1) (2026-12-25)


### Bug Fixes

* **ui:** polish gate accessibility, focus rings, and touch targets ([#125](https://github.com/Shir0o/shared-calendar/issues/125)) ([76f748e](https://github.com/Shir0o/shared-calendar/commit/76f748e709257ad07bd024141c493a82fa265209))

## [1.3.0](https://github.com/Shir0o/shared-calendar/compare/v1.2.10...v1.3.0) (2026-12-22)


### Features

* **privacy:** add in-app control to withdraw Sentry telemetry consent (closes [#114](https://github.com/Shir0o/shared-calendar/issues/114)) ([#119](https://github.com/Shir0o/shared-calendar/issues/119)) ([53b0149](https://github.com/Shir0o/shared-calendar/commit/53b014942ccf6078877e24280219264b4d2cb68a))

## [1.2.10](https://github.com/Shir0o/shared-calendar/compare/v1.2.9...v1.2.10) (2026-12-22)


### Bug Fixes

* **ui:** lazy-load firebase shell so config screen renders ([#117](https://github.com/Shir0o/shared-calendar/issues/117)) ([959e138](https://github.com/Shir0o/shared-calendar/commit/959e138275989edec7056704ceb6b3e3e9304d03))

## [1.2.9](https://github.com/Shir0o/shared-calendar/compare/v1.2.8...v1.2.9) (2026-12-22)


### Bug Fixes

* **privacy:** disable Sentry DOM breadcrumbs and tracing ([#115](https://github.com/Shir0o/shared-calendar/issues/115)) ([433f398](https://github.com/Shir0o/shared-calendar/commit/433f39884e133454778548101fb1d5c85813c964))

## [1.2.8](https://github.com/Shir0o/shared-calendar/compare/v1.2.7...v1.2.8) (2026-12-19)


### Bug Fixes

* **ui:** add disabled button states and guard busy gate ([#112](https://github.com/Shir0o/shared-calendar/issues/112)) ([2dbea23](https://github.com/Shir0o/shared-calendar/commit/2dbea2369bdd986b910fec23460a24402f92dbc9))

## [1.2.7](https://github.com/Shir0o/shared-calendar/compare/v1.2.6...v1.2.7) (2026-12-17)


### Bug Fixes

* **privacy:** scrub Sentry PII, gate consent, scope /admins, sanitize MCP errors ([#110](https://github.com/Shir0o/shared-calendar/issues/110)) ([fdb1c74](https://github.com/Shir0o/shared-calendar/commit/fdb1c74bf778c330e68a43ce07717145ac76ed7c))

## [1.2.6](https://github.com/Shir0o/shared-calendar/compare/v1.2.5...v1.2.6) (2026-12-16)


### Bug Fixes

* **auth:** identify the owner by custom claim, not a hard-coded address ([#106](https://github.com/Shir0o/shared-calendar/issues/106)) ([6e326d8](https://github.com/Shir0o/shared-calendar/commit/6e326d8bc6046aa075730166f3880ae39b23ebc9))

## [1.2.5](https://github.com/Shir0o/shared-calendar/compare/v1.2.4...v1.2.5) (2026-12-15)


### Bug Fixes

* **privacy:** enforce member rules, https ICS fetch, and Sentry scrubbing ([#103](https://github.com/Shir0o/shared-calendar/issues/103)) ([f85340b](https://github.com/Shir0o/shared-calendar/commit/f85340bf67c59d770f7282c1e58f4c00d7b3a3b6))

## [1.2.4](https://github.com/Shir0o/shared-calendar/compare/v1.2.3...v1.2.4) (2026-12-12)


### Bug Fixes

* **privacy:** self-host IBM Plex Mono ([#98](https://github.com/Shir0o/shared-calendar/issues/98)) ([5e44c5e](https://github.com/Shir0o/shared-calendar/commit/5e44c5ecc4909e8f519874c0ffad478160116831))

## [1.2.3](https://github.com/Shir0o/shared-calendar/compare/v1.2.2...v1.2.3) (2026-12-10)


### Bug Fixes

* **ui:** improve gate form accessibility and dark error contrast ([#96](https://github.com/Shir0o/shared-calendar/issues/96)) ([34d71ce](https://github.com/Shir0o/shared-calendar/commit/34d71cee71b0d0e0af99b7576e47608500b63657))

## [1.2.2](https://github.com/Shir0o/shared-calendar/compare/v1.2.1...v1.2.2) (2026-12-05)


### Bug Fixes

* **deps:** bump websocket-driver override in mcp (alerts [#98](https://github.com/Shir0o/shared-calendar/issues/98)-[#102](https://github.com/Shir0o/shared-calendar/issues/102)) ([#91](https://github.com/Shir0o/shared-calendar/issues/91)) ([f0c9b68](https://github.com/Shir0o/shared-calendar/commit/f0c9b68a1b643ce3a48a3cb0193b1c04a6721dee))
* **ui:** add settings sliders icon and panel accessibility ([#93](https://github.com/Shir0o/shared-calendar/issues/93)) ([6a92260](https://github.com/Shir0o/shared-calendar/commit/6a922604a0139873a546ac0c1b5de075beef1e49))

## [1.2.1](https://github.com/Shir0o/shared-calendar/compare/v1.2.0...v1.2.1) (2026-11-29)


### Bug Fixes

* **ui:** prevent month cell clipping and week-row overflow ([#80](https://github.com/Shir0o/shared-calendar/issues/80)) ([93eb382](https://github.com/Shir0o/shared-calendar/commit/93eb382d7b43b6201ebff4f0edda220cfddd0dbf))

## [1.2.0](https://github.com/Shir0o/shared-calendar/compare/v1.1.1...v1.2.0) (2026-11-25)


### Features

* add production-only Sentry error tracking ([#78](https://github.com/Shir0o/shared-calendar/issues/78)) ([bb37622](https://github.com/Shir0o/shared-calendar/commit/bb3762292a445ef5c1a95c0f929ca0940c829a97))
* **sentry:** cap error events at 20 per browser session ([200e9c9](https://github.com/Shir0o/shared-calendar/commit/200e9c99e898559159456d15b3bef6597013f332))

## [1.1.1](https://github.com/Shir0o/shared-calendar/compare/v1.1.0...v1.1.1) (2026-11-22)


### Bug Fixes

* **mcp:** refuse GET on the stateless worker to stop reconnect loop ([#73](https://github.com/Shir0o/shared-calendar/issues/73)) ([428329a](https://github.com/Shir0o/shared-calendar/commit/428329a011ed1c241254115b416524e2b6f3e877))
* **ui:** align week view all-day columns and truncate pill titles ([#75](https://github.com/Shir0o/shared-calendar/issues/75)) ([3b2a322](https://github.com/Shir0o/shared-calendar/commit/3b2a322df1234d8c96362ea280007778d361c604))

## [1.1.0](https://github.com/Shir0o/shared-calendar/compare/v1.0.1...v1.1.0) (2026-11-19)


### Features

* **mcp:** standardize package layout and worker bearer auth ([#71](https://github.com/Shir0o/shared-calendar/issues/71)) ([83ff01b](https://github.com/Shir0o/shared-calendar/commit/83ff01ba021d1fe466a443b99dafd1a6b8774ce8))

## [1.0.1](https://github.com/Shir0o/shared-calendar/compare/v1.0.0...v1.0.1) (2026-11-17)


### Bug Fixes

* **ci:** pin googleapis/release-please-action SHA (alert [#1](https://github.com/Shir0o/shared-calendar/issues/1)) ([#66](https://github.com/Shir0o/shared-calendar/issues/66)) ([a388a48](https://github.com/Shir0o/shared-calendar/commit/a388a48c1b0ba6e783b46ef3fb9ac05082826647))
* **ui:** fix mobile agenda layout overflow and topbar button labels ([#68](https://github.com/Shir0o/shared-calendar/issues/68)) ([2138bbd](https://github.com/Shir0o/shared-calendar/commit/2138bbd7590e45b27b5306f71846734cf1a50a50))

## 1.0.0 (2026-11-11)


### Features

* add undo for event mutations ([560809d](https://github.com/Shir0o/shared-calendar/commit/560809dd5c0a7d3e0709883ff4013b70ae030fc7))
* bulk event import + one-way Google Calendar sync ([bb58c62](https://github.com/Shir0o/shared-calendar/commit/bb58c62f1dc66c19b0fbdfeed819efa4b1e746c2))
* bulk event import and Google Calendar sync ([b8f0281](https://github.com/Shir0o/shared-calendar/commit/b8f0281ed2948a64351161b0bbae885161cf7847))
* connect multiple Google Calendars ([b4a3bf9](https://github.com/Shir0o/shared-calendar/commit/b4a3bf9ef621b18102b29c5c8273272de870cbdb))
* connect multiple Google Calendars ([315d7be](https://github.com/Shir0o/shared-calendar/commit/315d7bed5c5917f004203aeaef7e60d40d19755b))
* display Sunday as first column in calendar views ([6f3395b](https://github.com/Shir0o/shared-calendar/commit/6f3395b2bf021fcff7080c8c0adfc2c63067140d))
* editable category labels/hues + orphaned gcal-feed recovery ([91d95b8](https://github.com/Shir0o/shared-calendar/commit/91d95b8f4798409c184a626da0e29f743d84338f))
* hide Timeline view, fix topbar overlap, vary sidebar width by view ([2fc4c74](https://github.com/Shir0o/shared-calendar/commit/2fc4c740969bbc1770561371352f0c886e61c611))
* implement SoftSchedule team calendar SPA ([b7df62e](https://github.com/Shir0o/shared-calendar/commit/b7df62e161d9670d6e6b0ef4e0069db8ade10213))
* **mcp:** expose the calendar to Claude over stdio and OAuth HTTP ([#59](https://github.com/Shir0o/shared-calendar/issues/59)) ([a835339](https://github.com/Shir0o/shared-calendar/commit/a83533938e6a9895fea011e36187d9348d03be4f))
* mobile shell + YEARLY/MONTHLY-BYDAY recurrence support ([923809a](https://github.com/Shir0o/shared-calendar/commit/923809a0ca29e3cea7f7ba21b789762bf27c4724))
* multi-day all-day events + custom duration + per-instance recurrence edits ([d6f5cf2](https://github.com/Shir0o/shared-calendar/commit/d6f5cf2082527a1088e8e748c4948537e304c9f2))
* multi-day all-day events, custom duration, per-instance recurrence edits ([3866bdc](https://github.com/Shir0o/shared-calendar/commit/3866bdc92fa875b516d04e6af818af721bdbac22))
* restrict Google login to owner-managed allowlist ([25f7c5c](https://github.com/Shir0o/shared-calendar/commit/25f7c5c3957dd4eb177d94ae5045f60a18c59e01))
* shared event calendar with Firebase auth + Cloudflare hosting ([7b3141e](https://github.com/Shir0o/shared-calendar/commit/7b3141eb8f55627a38f05fabe8419c755d3d9a6e))
* specify event calendar origin and feed label ([5ac2fa7](https://github.com/Shir0o/shared-calendar/commit/5ac2fa7c75e0d642c44ae1234ae65f67b292c0b6))
* specify event calendar origin and feed label ([a15b08e](https://github.com/Shir0o/shared-calendar/commit/a15b08e35b2461d36d6ceb3b3dab62284d6a572d))
* treat simultaneous events as normal ([a34f18e](https://github.com/Shir0o/shared-calendar/commit/a34f18efa1074c34479d80035d36baeb5c69dd7b))
* treat simultaneous events as normal ([e3f700c](https://github.com/Shir0o/shared-calendar/commit/e3f700c45792fd58190d53615d22b1667bddd4bd))


### Bug Fixes

* address PR review (admin doc lookup, CSV quoting, fetch timeout) ([aab73cf](https://github.com/Shir0o/shared-calendar/commit/aab73cf37c6c0e6c9d2f17b62f82db3d1f67b169))
* address PR review (atomic instance detach, stable onClose) ([ad5c46e](https://github.com/Shir0o/shared-calendar/commit/ad5c46e8e8e795b100fab503fd38e064c763ff79))
* address PR review (gcalConnect regression + .select projection) ([c82f4d1](https://github.com/Shir0o/shared-calendar/commit/c82f4d134afa7d7a9e0f6d2cb080b5a95eb05c26))
* address PR review (nested merge, atomic disconnect, paginated purge) ([35d5d1e](https://github.com/Shir0o/shared-calendar/commit/35d5d1e4016ef7caf7b547e91a2325cd82612033))
* address PR review feedback ([8ec7f8b](https://github.com/Shir0o/shared-calendar/commit/8ec7f8b18e43bd7a8811d5dac624b33e020a448f))
* **ci:** allow GITHUB_TOKEN fallback for release-please ([#64](https://github.com/Shir0o/shared-calendar/issues/64)) ([fa82845](https://github.com/Shir0o/shared-calendar/commit/fa82845a1729673db4ad076489e38ce2cd300bab))
* **deps:** bump @babel/core and protobufjs (alerts [#10](https://github.com/Shir0o/shared-calendar/issues/10), [#13](https://github.com/Shir0o/shared-calendar/issues/13), [#17](https://github.com/Shir0o/shared-calendar/issues/17)) ([#52](https://github.com/Shir0o/shared-calendar/issues/52)) ([d095973](https://github.com/Shir0o/shared-calendar/commit/d095973762ec06ab2ce432003925123926048c8f))
* **deps:** bump @grpc/grpc-js to &gt;=1.13.6 via override (alerts [#35](https://github.com/Shir0o/shared-calendar/issues/35), [#36](https://github.com/Shir0o/shared-calendar/issues/36)) ([#46](https://github.com/Shir0o/shared-calendar/issues/46)) ([7497b91](https://github.com/Shir0o/shared-calendar/commit/7497b91ed7e90810c4359652b9325e412d7b1280))
* **deps:** bump glob and minimatch in functions (alerts [#48](https://github.com/Shir0o/shared-calendar/issues/48), [#49](https://github.com/Shir0o/shared-calendar/issues/49)) ([#50](https://github.com/Shir0o/shared-calendar/issues/50)) ([be7b7cb](https://github.com/Shir0o/shared-calendar/commit/be7b7cb51af27b6c5200ef34c6625df6ecd3a584))
* **deps:** bump minimatch to &gt;=11.0.1 via override (alert [#47](https://github.com/Shir0o/shared-calendar/issues/47)) ([#49](https://github.com/Shir0o/shared-calendar/issues/49)) ([57ece95](https://github.com/Shir0o/shared-calendar/commit/57ece95e19c5db522d051651ebbe77c65ed81844))
* **deps:** override qs and uuid in functions (alerts [#1](https://github.com/Shir0o/shared-calendar/issues/1), [#8](https://github.com/Shir0o/shared-calendar/issues/8), [#46](https://github.com/Shir0o/shared-calendar/issues/46)) ([#48](https://github.com/Shir0o/shared-calendar/issues/48)) ([63d6d29](https://github.com/Shir0o/shared-calendar/commit/63d6d29fa736635cddb91729d2cea8dcb5013d39))
* **deps:** update vulnerable dependencies via npm audit fix ([#43](https://github.com/Shir0o/shared-calendar/issues/43)) ([06395e7](https://github.com/Shir0o/shared-calendar/commit/06395e7bb522f23c0cc4f1bd3c97f01d574978ee))
* guard view shortcuts against modifiers, respect reduced motion ([d6574c1](https://github.com/Shir0o/shared-calendar/commit/d6574c104549aa3d735ad3b97c900ce1c846e358))
* harden add-admin form (loading state, error handling, submit) ([f0eb0b7](https://github.com/Shir0o/shared-calendar/commit/f0eb0b7121d578fb32093e2d8490f11d829b6284))
* make all-day event imports timezone-agnostic ([292d216](https://github.com/Shir0o/shared-calendar/commit/292d216077c9e5fe7acbdb5895781de9f5004a20))
* make all-day event imports timezone-agnostic ([a13c140](https://github.com/Shir0o/shared-calendar/commit/a13c140a55879c4914a02d020782d9581f4b859b))
* PR review feedback for multi-calendar UI ([2b00a5e](https://github.com/Shir0o/shared-calendar/commit/2b00a5e9acaa9baffb9612ff547af6e6b8398e20))
* rename Topbar.tsx to TopBar.tsx to match import casing ([e85ab9a](https://github.com/Shir0o/shared-calendar/commit/e85ab9a063c8cb28559d0eaf66e19de957f26594))
* replace missing OkResult type with inline shape ([8b6d367](https://github.com/Shir0o/shared-calendar/commit/8b6d3675a7b867cca81de88adaf5106afe4247ba))
* **ui:** improve dark mode text contrast and color scheme ([#63](https://github.com/Shir0o/shared-calendar/issues/63)) ([0890f51](https://github.com/Shir0o/shared-calendar/commit/0890f51d88d879b2904a23768e88931ec3ba52bb))
* update Firebase storage bucket to firebasestorage.app domain ([52fdd9e](https://github.com/Shir0o/shared-calendar/commit/52fdd9e79b0b37cd54ea3c7130795d9b8a94b79f))
* update Firebase storage bucket to firebasestorage.app domain ([d94b5e5](https://github.com/Shir0o/shared-calendar/commit/d94b5e591637b8d858e18183e3f84ece8429e18f))


### Performance

* batch event deletes for bulk-import undo ([124039e](https://github.com/Shir0o/shared-calendar/commit/124039e11920bc12f1f87a19d7c98e7ddb20c718))
* **gcal:** skip Firestore writes when ICS LAST-MODIFIED is unchanged ([7e4430e](https://github.com/Shir0o/shared-calendar/commit/7e4430efc51ad81aeded289c698b2642aaf0e600))


### Refactoring

* address review comments on timezone logic and test reuse ([2dd7894](https://github.com/Shir0o/shared-calendar/commit/2dd7894e1fa40149c7a0db1a7a6958c35603fa69))
* scope GCal sync per feed (N=1 case) ([248eb43](https://github.com/Shir0o/shared-calendar/commit/248eb43a2332ad1f555687a54927d0262cd94332))
* scope GCal sync per feed (N=1 case) ([1bafc85](https://github.com/Shir0o/shared-calendar/commit/1bafc85dc283d52a960848ff1311481ad99a9c8d))
