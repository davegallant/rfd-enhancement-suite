// Quiet "what's new" notice after a feature update: a toolbar badge until the
// popup is opened, and a line in the popup until it is dismissed or followed.
const NOTICE_KEY = 'updateNotice';

// Firefox for Android has no toolbar badge, so the badge calls are optional.
async function setBadge(text) {
  if (text) await chrome.action.setBadgeBackgroundColor?.({ color: '#c00' });
  await chrome.action.setBadgeText?.({ text });
}

async function readNotice() {
  return (await chrome.storage.local.get(NOTICE_KEY))[NOTICE_KEY];
}

export async function announceUpdate(version) {
  await chrome.storage.local.set({ [NOTICE_KEY]: { version, badge: true } });
  await setBadge('NEW');
}

// Browsers forget badge text when they close.
export async function restoreUpdateBadge() {
  if ((await readNotice())?.badge) await setBadge('NEW');
}

export async function initUpdateNotice(document) {
  const notice = await readNotice();
  if (!notice?.version) return;
  const line = document.getElementById('update-notice');
  document.getElementById('update-notice-version').textContent =
    `Updated to ${notice.version.split('.').slice(0, 2).join('.')}`;
  const dismiss = () => {
    line.hidden = true;
    chrome.storage.local.remove([NOTICE_KEY]).catch(console.error);
  };
  document.getElementById('update-notice-link').addEventListener('click', dismiss);
  document.getElementById('update-notice-dismiss').addEventListener('click', dismiss);
  line.hidden = false;
  if (notice.badge) {
    await chrome.storage.local.set({ [NOTICE_KEY]: { ...notice, badge: false } });
    await setBadge('');
  }
}
