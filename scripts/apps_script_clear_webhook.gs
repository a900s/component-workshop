/**
 * Optional Apps Script webhook (JSON POST → Clears tab).
 * Prefer Form Response URL on Vercel when Script API deploy is unavailable.
 *
 * Sheet: 元件工坊・通關紀錄
 */
const SHEET_ID = '1fTxdusyI8E2ra2MwYTE2sfhG-tMPbpVRqBG9YGylzGQ';
const TAB = 'Clears';

function doPost(e) {
  try {
    const raw = e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sh = ss.getSheetByName(TAB) || ss.getSheets()[0];
    sh.appendRow([
      data.timestamp || new Date().toISOString(),
      data.mission_id || '',
      data.class || '',
      data.seat || '',
      data.name || '',
      data.score != null ? data.score : '',
      data.passed === true || data.passed === 'true' || data.passed === 'TRUE',
      data.attempts != null ? data.attempts : '',
      data.detail_json || '',
    ]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
      ContentService.MimeType.JSON,
    );
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) }),
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'component-workshop-clears' }),
  ).setMimeType(ContentService.MimeType.JSON);
}
