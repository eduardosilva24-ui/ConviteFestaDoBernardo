const SPREADSHEET_ID = '12ADBYpx8PHh0lCksW5GAVH9zV9XXltCbjyYg1ovoQpk';
const SHEET_NAME = 'RSVP';

const HEADERS = [
  'received_at',
  'transmission_id',
  'event_name',
  'attendance',
  'attendance_label',
  'guest_name',
  'phone',
  'party_size',
  'message',
  'invite_version',
  'page_url',
  'user_agent',
];

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'Bernardo Pokemon RSVP',
    sheet: SHEET_NAME,
    timestamp: new Date().toISOString(),
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(8000);

  try {
    const payload = normalizePayload(e);
    validatePayload(payload);

    const sheet = getSheet();
    ensureHeaders(sheet);

    if (payload.transmission_id && alreadyRegistered(sheet, payload.transmission_id)) {
      return jsonResponse({
        ok: true,
        duplicate: true,
        transmission_id: payload.transmission_id,
      });
    }

    sheet.appendRow([
      new Date(),
      payload.transmission_id,
      payload.event_name,
      payload.attendance,
      payload.attendance_label,
      payload.guest_name,
      payload.phone,
      Number(payload.party_size),
      payload.message,
      payload.invite_version,
      payload.page_url,
      payload.user_agent,
    ]);

    return jsonResponse({
      ok: true,
      duplicate: false,
      transmission_id: payload.transmission_id,
    });
  } catch (error) {
    return jsonResponse({
      ok: false,
      error: error.message || String(error),
    });
  } finally {
    lock.releaseLock();
  }
}

function normalizePayload(e) {
  const params = Object.assign({}, e && e.parameter ? e.parameter : {});

  if (e && e.postData && e.postData.contents && e.postData.type === 'application/json') {
    const json = JSON.parse(e.postData.contents);
    Object.keys(json).forEach(function (key) {
      params[key] = json[key];
    });
  }

  return {
    transmission_id: clean(params.transmission_id, 120),
    event_name: clean(params.event_name, 120) || 'Aniversário do Bernardo',
    attendance: clean(params.attendance, 12) === 'no' ? 'no' : 'yes',
    attendance_label: clean(params.attendance_label, 40),
    guest_name: clean(params.guest_name, 80),
    phone: clean(params.phone, 20).replace(/\D+/g, ''),
    party_size: clean(params.party_size, 2),
    message: clean(params.message, 240),
    invite_version: clean(params.invite_version, 80),
    page_url: clean(params.page_url, 500),
    user_agent: clean(params.user_agent, 500),
  };
}

function validatePayload(payload) {
  if (!payload.guest_name || payload.guest_name.length < 2) {
    throw new Error('Nome do convidado inválido.');
  }

  if (!payload.phone || payload.phone.length < 10 || payload.phone.length > 13) {
    throw new Error('WhatsApp inválido.');
  }

  const partySize = Number(payload.party_size);
  if (payload.attendance === 'yes' && (!Number.isInteger(partySize) || partySize < 1 || partySize > 6)) {
    throw new Error('Quantidade de pessoas inválida.');
  }

  if (payload.attendance === 'no') {
    payload.party_size = '0';
  }

  if (!payload.attendance_label) {
    payload.attendance_label = payload.attendance === 'yes' ? 'Vai participar' : 'Não poderá participar';
  }

  if (!payload.transmission_id) {
    payload.transmission_id = Utilities.getUuid();
  }
}

function getSheet() {
  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  return spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
}

function ensureHeaders(sheet) {
  const range = sheet.getRange(1, 1, 1, HEADERS.length);
  const current = range.getValues()[0];
  const needsHeaders = HEADERS.some(function (header, index) {
    return current[index] !== header;
  });

  if (needsHeaders) {
    range.setValues([HEADERS]);
    range.setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, HEADERS.length);
  }
}

function alreadyRegistered(sheet, transmissionId) {
  if (sheet.getLastRow() < 2) {
    return false;
  }

  const finder = sheet
    .getRange(2, 2, sheet.getLastRow() - 1, 1)
    .createTextFinder(transmissionId)
    .matchEntireCell(true);

  return Boolean(finder.findNext());
}

function clean(value, maxLength) {
  return String(value || '')
    .trim()
    .slice(0, maxLength);
}

function jsonResponse(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
