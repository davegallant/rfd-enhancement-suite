# Changelog

## 1.7.1 - 2026-12-27

Classic layout now applies reliably on every page load.

### Fixed

- Classic layout no longer comes and goes between page loads in Firefox and Chrome.

## 1.7.0 - 2026-12-22

Repairs Classic layout after recent RFD changes, and updates no longer open a new tab.

### New

- After a feature update, the toolbar icon shows a NEW badge and the popup links to what changed, instead of a tab opening on its own.
- The What's new page lists every change in the current version series.

### Fixed

- Classic layout no longer shows a mix of RFD's old and new thread styles, and the reply date is back on the left of the red bar.

### Internal

- Generate the What's new page from the changelog with `npm run build:whats-new`; a unit test fails when it is out of date.

## 1.6.1 - 2026-12-22

Removes more tracking from links and keeps link rules up to date in Firefox.

### New

- Remove `linkCode`, `linkId` and `ascsubtag` from Amazon links, and `utm_*`, `gclid` and `fbclid` from links to any site.

### Fixed

- Firefox now gets rule updates even if you never keep it open for 6 hours. Rules are checked when the browser starts if the last successful update is over 6 hours old.
- The link tester no longer reports a change when a parameter rule matches a site but removes nothing.

### Internal

- Run the browser tests before publishing, and pin the Firefox publishing action to a commit.

## 1.6.0 - 2026-12-02

Link cleaning works from the first page you open after installing, and open tabs pick up new rules right away. Now requires Firefox 140 or Firefox for Android 142.

### New

- Open forum tabs apply rule changes immediately, and bundled rules are ready as soon as the extension is installed.
- The Tampermonkey userscript also cleans links added after the page loads, and uses the same link selector as the extension.

### Fixed

- Fix the popup's stale "What's new in 1.3" link and stop hard-coding the version on the update page.

### Internal

- Content scripts read link rules straight from extension storage and react to changes, replacing the background messaging and the broadcast to every open tab.
- Check for rule updates every 6 hours instead of hourly.
- Store the rules URL only when it is custom, so installs on the default follow future changes to the default URL. A stored copy of the default is removed on upgrade.
- Remove the one-time import of rules from the pre-1.1 database and the automatic move from the old rules repository URL. Installs that still use the old URL keep it; reset the rules URL in the popup if needed.
- Rename the Compact layout setting from `rfdm.enabled` to `rfdm.compactLayout`; the old key is read until the next settings save migrates it. Drop the version 1 settings migration and the cleanup of long-removed appearance keys.
- Load each forum content script once (settings were injected twice) and ship the Classic layout additions in its stylesheet instead of an inline style.
- Use the sized icons for the toolbar button and drop the duplicate `icon.png`.
- The minimum Firefox versions are the first that support the declared data collection permissions.
- The Tampermonkey userscript version follows the extension version instead of the build date.
- Build the store package from an allowlist staged in `dist/extension` instead of an ignore list.
- Merge the build, lint, and test workflows into one CI workflow and cache Playwright browsers. The publish workflow now builds one package for both stores and creates the GitHub Release from the changelog.

## 1.5.0 - 2026-11-24

- Add a default-on **Match system theme** option that sets RFD's light or dark mode to match the operating system and follows changes while the page is open.

## 1.4.0 - 2026-11-21

- Add a default-on Hide header banner option under Customize cleanup that removes the banner ad above the RFD site header, such as the Insurance Hub promotion.

## 1.3.0 - 2026-11-19

- Add a Classic layout option that restores RFD's previous thread look. It is mutually exclusive with Compact layout and reloads open RFD tabs when changed.
- Rename Modern layout to Compact layout.
- Remove the thick grey borders, box shadow and extra padding from Compact layout discussion replies, and hide the avatar on discussion posts.

## 1.2.0 - 2026-10-02

- New extension icon: the red R from the popup replaces the flag.

- Reject empty `hostPattern` and `pathPattern` rule values, which previously compiled to match-all patterns.
- Generate the Tampermonkey userscript from its template with `npm run build:userscript` instead of a separate templating step; the userscript is now named RFD Enhancement Suite.
- Show the update page on any major/minor release instead of a hardcoded version list.
- Keep both `background.scripts` and `background.service_worker` in the manifest: Firefox MV3 ignores `service_worker` and needs `scripts` (event page), while Chrome ignores `scripts`.
- Remove the unused `settings` parameter from the list/thread enhancers.
- Read the link-cleaning helpers in the popup through the explicit `RFDStripRedirect` namespace.
- Use a neutral status style for in-progress popup actions instead of the success style.
- Document that `destinationParam` takes precedence over `removeParams`/`removePathRef` on the same rule.

## 1.1.3 - 2026-09-28

- Give Hot Deals card and classic lists a quieter, text-first layout with compact, connected rows and less unused space.
- Show scores in small green, grey, or red badges with subtle backgrounds and borders, including when scores change dynamically and in dark mode.
- Expand browser and unit coverage for the updated lists and score states.

## 1.1.2 - 2026-09-27

- Soften quote attribution and dim disabled cleanup controls.
- Consolidate reply styles and add browser coverage for realistic replies, long usernames, voting, and menus.
- Point default rules and userscript updates to the renamed repository.
- Allow Chrome publishing to be paused while an earlier submission is under review.

## 1.1.1 - 2026-09-27

- Collapse reserved bottom ad slots together with the hidden footer, leaving 24px of bottom breathing room.
- Apply Hide sidebar to search results and reclaim the available width.
- Add more padding inside replies and between the author header and body.
- Add a default-on Hide footer option under Customize cleanup, independent of Modern layout.

## 1.1.0 - 2026-09-27

### Added

- Separate Clean links, Remove clutter, and Modern layout controls in a smaller popup.
- Let discussion threads use the available page width, with a bounded deal list width, clearer spacing and more readable metadata.
- Apply Hide sidebar on the forum home page.
- Use the same small side gutters on forum lists and thread lists as on threads.
- Connect discussion replies with thin borders on both sides, consistent dividers and tighter spacing.
- Use RFD's divider color on deal rows as well as discussion posts.
- Match reply avatar frames to their compact images so short posts do not reserve empty space.
- Release references to posts and rows removed without replacement.
- Match the popup accent to RFD red.
- Support hostname and query based redirect rules alongside existing regex rules.
- Migrate existing rule configuration from IndexedDB to extension storage.

### Changed

- Move reply authors and timestamps into a compact header, removing the grey author column and giving reply text the full width.
- Polish replies with rounded avatars, consistent author typography, softly rounded blue quote panels without a border, and compact action links.
- Replace solid red reply headers with plain, muted timestamps and post links.
- Use 17 px for original posts and replies, with smaller 15 px quotes; remove the text-size slider in favor of browser zoom.
- Consolidate repeated thread layout rules so spacing and text sizing each have one source.
- Hide signatures and secondary author details on new installations; preserve version 1 settings on upgrade.
- Allow clutter removal while Modern layout is off.
- Group the link tester, recent activity, rule source, and update status under Advanced.
- Serialize background rule updates to avoid overlapping saves.

### Fixed

- Preserve a version 1 user's disabled layout choice when initializing the new clutter control.
- Apply signature cleanup only to recognized discussion threads.
- Recognize supported content added after the page initially loads, and details inserted inside existing posts.
- Match bundled affiliate wrappers by hostname, avoiding lookalike URLs.
- Let RFD determine signature display when the extension does not hide it.

## 1.0.1 - 2026-09-27

### Fixed

- Refresh changed link-cleaning rules in already-open forum tabs, including links cleaned under the previous rules.
- Hide sponsored placements added dynamically outside the deal list or discussion thread.
- Report Chrome Web Store upload, submission and validation states in the publishing workflow.
- Remove a documentation link to an ignored local plan.

### Changed

- Cache compiled redirect rules and limit link rescans after unrelated class changes.
- Apply appearance setting changes without rebuilding existing page annotations.

## 1.0.0 - 2026-09-26

### Added

- Rename the extension to RFD Enhancement Suite.
- Add default-on layout improvements for Hot Deals card listings and discussion threads, with a switch for users who want link cleaning alone.
- Add a text size slider and switches for promotions, sidebars, signatures and author statistics.
- Add an update page that opens once when an existing installation upgrades to 1.0.0, with a preview link in the popup.
- Add an independent, default-on **Clean links on forum pages** switch. Turning it off stops rewrites and restores links the extension changed when the site has not changed them since.
- Add Chromium and Firefox rendering fixtures and instructions for loading the source extension in Brave.

### Changed

- Use the full available page width on supported lists and threads, with sidebars hidden by default and restorable from the popup. Classic Hot Deals lists retain their native rows and controls while gaining the sidebar switch.
- Remove gaps between deal rows and discussion posts, default post text to 18 px, and scale quotes, reply details and Hot Deals list text with the text-size slider.
- Keep join date, post count, upvotes and location visible by default, with an option to hide them together. Preserve RFD's own timestamp and emoji sizing.
- Show signatures present in the page by default and let the signature switch hide them independently of other appearance settings.
- Rename the Modern view switch to Simplify layout and keep it independent of the signature and link-cleaning switches.
- Leave page colours and light/dark mode under RFD's own controls.
- Hide recognized sponsored placements, labeled sponsored threads, pencil ads and the member header leaderboard when **Hide promotions and sponsored threads** is on.
- Leave search, account, profile, forum directory and unknown layouts in their native view.

### Fixed

- Reapply layout improvements when supported forum content is replaced dynamically, while preserving the user's appearance settings.
- Restore the main column's width after hiding RFD's sidebar, including the sidebar nested inside Hot Deals filters.
- Convert desktop deal cards into contiguous full-width rows and move the filter sidebar into RFD's existing More Filters drawer when hidden.
- Clean matching links in forum post content and deal buttons even when RFD omits its usual link classes, and update full-URL link text when the destination changes.

## 0.8.1 - 2026-09-22

### Changed

- Match the popup to the browser's light or dark color preference with a neutral GitHub-inspired palette

## 0.8.0 - 2026-09-21

### Added

- Clean affiliate links added to a forum page after it loads, including links whose URL or eligible class changes
- Use bundled redirect rules when cached or remote rules are unavailable, so the extension works on a fresh offline installation
- Show the current page's cleaned-link count, recent original/destination pairs, and rules-update status in the popup
- Add a popup link tester that previews the cleaned destination and each matching rule without opening the link
- Validate remote redirect rules before applying them and retain the last valid rules when an update fails

### Fixed

- Preserve Amazon seller, variant, unrelated parameters, fragments, and encoded query values while removing tracking data
- Stop cyclic or expanding redirect chains after a bounded number of transformations
- Keep the Tampermonkey userscript synchronized with the extension's URL-cleaning behavior

### Changed

- Exclude development tests and notes from packaged extension artifacts

## 0.7.0 - 2026-07-23

### Added

- Strip `adclick.g.doubleclick.net` Google Ads redirects
- Strip `njih.net` (Impact Radius) affiliate redirects
- Strip stray `subId1` tracking parameters left dangling on destination URLs
- Strip Amazon `ref_` and `social_share` tracking parameters from mobile/share links

### Fixed

- Redirect stripping no longer rewrites a link to a non-http(s) URL (e.g. `javascript:`), closing a click-triggered DOM XSS path where a crafted forum link's tracking parameter could be replayed back into `href`
- Tampermonkey userscript (`script.js`) now shares the exact same stripping logic as the browser extension, instead of a hand-copied version that had drifted out of sync (it was missing chained-redirect handling and query param preservation)

### Changed

- `stripRedirect` logic extracted into a shared module (`js/stripRedirect.js`) used by the extension, the userscript template, and the test suite, so the two can no longer diverge silently

## 0.6.1 - 2026-03-13

### Added

- Strip Amazon affiliate `tag` parameter from direct product URLs
- Strip Amazon internal `ref` tracking from both URL path segments and query parameters
- Multiple redirect rules can now be applied to the same URL in successive passes
- Unit tests for all redirect stripping rules using Node's built-in test runner
- GitHub Actions workflow to run tests on push and pull request
- Popup now shows success/error feedback when saving or resetting config
- URL validation on save — checks for valid URL format, reachability, and valid JSON response

### Changed

- Replaced `chrome.storage` with IndexedDB for persisting config and redirects
- Content script now requests redirects from the background script via messaging instead of reading from `chrome.storage` directly

### Removed

- `chrome.storage` dependency
