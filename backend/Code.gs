/**
 * Eco Twin reports backend (Google Apps Script).
 * Saves reports to the "Reports" sheet and photos to a Drive folder.
 * Setup steps: docs/BACKEND.md
 *
 * Moderation: new reports get status "pending". A moderator changes the status cell to
 * "approved" (shown on the public map) or "hidden" (never shown). Only "approved" rows are served.
 */

const SHEET_NAME = 'Reports';
const PHOTO_FOLDER_NAME = 'Eco Twin report photos';
const CATEGORIES = ['litter', 'dumping', 'oil', 'wildlife', 'water', 'offroad', 'marine', 'other'];
const HEADERS = ['id', 'createdAt', 'lat', 'lng', 'category', 'description', 'photoUrl', 'status', 'cleanupStatus'];
// Rough box around Al Dhafra and the western region of Abu Dhabi (lat/lng).
const BOUNDS = { minLat: 22.5, maxLat: 25.2, minLng: 51.4, maxLng: 54.9 };
const MAX_PHOTO_CHARS = 1500000; // about 1.1 MB of JPEG

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function photoFolder_() {
  const it = DriveApp.getFoldersByName(PHOTO_FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER_NAME);
}

function savePhoto_(id, dataUrl) {
  if (!dataUrl) return '';
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || dataUrl.length > MAX_PHOTO_CHARS) return '';
  const blob = Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', id + '.jpg');
  const file = photoFolder_().createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w800';
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.website) return json_({ ok: true }); // honeypot field: bots fill it, people don't

    const lat = Number(d.lat), lng = Number(d.lng);
    const id = String(d.id || '').slice(0, 40);
    if (!/^[A-Za-z0-9-]{8,40}$/.test(id)) return json_({ ok: false, error: 'bad id' });
    if (!(lat >= BOUNDS.minLat && lat <= BOUNDS.maxLat && lng >= BOUNDS.minLng && lng <= BOUNDS.maxLng)) {
      return json_({ ok: false, error: 'outside area' });
    }
    if (CATEGORIES.indexOf(d.category) < 0) return json_({ ok: false, error: 'bad category' });

    const sh = sheet_();
    const ids = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().flat();
    if (ids.indexOf(id) >= 0) return json_({ ok: true, duplicate: true }); // offline retry

    const description = String(d.description || '').slice(0, 500);
    const photoUrl = savePhoto_(id, d.photo);
    sh.appendRow([id, new Date().toISOString(), lat, lng, d.category, description, photoUrl, 'pending', 'open']);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  const sh = sheet_();
  const rows = sh.getDataRange().getValues();
  const head = rows.shift();
  const col = (name) => head.indexOf(name);
  const reports = rows
    .filter((r) => r[col('status')] === 'approved')
    .map((r) => ({
      id: r[col('id')],
      createdAt: r[col('createdAt')],
      lat: r[col('lat')],
      lng: r[col('lng')],
      category: r[col('category')],
      description: r[col('description')],
      photoUrl: r[col('photoUrl')],
      cleanupStatus: r[col('cleanupStatus')] || 'open',
    }));
  return json_({ ok: true, reports: reports });
}
