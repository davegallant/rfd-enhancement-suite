import { updateRedirects, initStorage, storageGet } from "../js/utils.js"

const ALARM = 'update-redirects';
const UPDATE_PERIOD_MINUTES = 360;

// True when moving to a release with a higher major or minor version, so the
// update page appears for feature releases while patch releases stay quiet.
function isNewerMinorOrMajor(previous, current) {
  const parse = version => String(version).split('.').map(Number);
  const [previousMajor = 0, previousMinor = 0] = parse(previous);
  const [currentMajor = 0, currentMinor = 0] = parse(current);
  return currentMajor > previousMajor ||
    (currentMajor === previousMajor && currentMinor > previousMinor);
}

// Recreate the alarm when its period changes so upgrades pick up a new schedule.
function setAlarm() {
  chrome.alarms.get(ALARM, alarm => {
    if (alarm?.periodInMinutes !== UPDATE_PERIOD_MINUTES) {
      chrome.alarms.create(ALARM, { periodInMinutes: UPDATE_PERIOD_MINUTES });
    }
  });
}

// Firefox drops alarms when it closes, so a new alarm alone would never fire in
// sessions shorter than the update period.
async function updateIfStale() {
  const status = await storageGet('updateStatus');
  const age = Date.now() - Date.parse(status?.lastSuccess);
  // A missing, invalid, or future timestamp also counts as stale.
  if (age >= 0 && age < UPDATE_PERIOD_MINUTES * 60 * 1000) return;
  await updateRedirects();
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) updateRedirects().catch(console.error);
});

chrome.runtime.onInstalled.addListener((details) => {
  initStorage().then(() => updateRedirects()).catch(console.error);
  setAlarm();
  const version = chrome.runtime.getManifest().version;
  if (details.reason === 'update' && details.previousVersion && isNewerMinorOrMajor(details.previousVersion, version)) {
    chrome.tabs.create({ url: chrome.runtime.getURL('html/whats-new.html') }, () => {
      if (chrome.runtime.lastError) console.warn('Could not open the update page:', chrome.runtime.lastError.message);
    });
  }
});

chrome.runtime.onStartup.addListener(() => {
  setAlarm();
  updateIfStale().catch(console.error);
});

// The popup delegates rule updates here so they finish even if it closes.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'updateRedirects') {
    updateRedirects(message.configUrl).then(redirects => sendResponse({ redirects }))
      .catch(error => sendResponse({ error: error.message }));
    return true;
  }
});
