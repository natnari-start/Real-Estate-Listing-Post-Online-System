const RELPOS_FORM_ID = '1Q3h9q6jmCqhMwS45ZSls8iSjC5JDCF-tIrJbqvL-TMY';

function relposForm_() {
  const form = FormApp.getActiveForm();
  if (!form || form.getId() !== RELPOS_FORM_ID) throw new Error('Open the designated RELPOS form project.');
  return form;
}

function relposSettings_() {
  const props = PropertiesService.getScriptProperties();
  const url = props.getProperty('WEBHOOK_URL');
  const secret = props.getProperty('WEBHOOK_SECRET');
  if (!url || !/^https:\/\/[^\s]+$/.test(url) || !secret || secret.length < 32) {
    throw new Error('Set WEBHOOK_URL and WEBHOOK_SECRET in Script Properties.');
  }
  const bypass = props.getProperty('VERCEL_AUTOMATION_BYPASS_SECRET');
  return { url: url, secret: secret, bypass: bypass };
}

function installTrigger() {
  const form = relposForm_();
  relposSettings_();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const exists = ScriptApp.getProjectTriggers().some(function (trigger) {
      return trigger.getHandlerFunction() === 'onRelposFormSubmit'
        && trigger.getEventType() === ScriptApp.EventType.ON_FORM_SUBMIT
        && trigger.getTriggerSourceId() === form.getId();
    });
    if (!exists) ScriptApp.newTrigger('onRelposFormSubmit').forForm(form).onFormSubmit().create();
    console.info(exists ? 'RELPOS trigger already installed.' : 'RELPOS trigger installed.');
  } finally {
    lock.releaseLock();
  }
}

function logAllItemIds() {
  const form = relposForm_();
  console.info(JSON.stringify(form.getItems().map(function (item) {
    return { item_id: String(item.getId()), position: item.getIndex() + 1, type: String(item.getType()) };
  })));
}

function onRelposFormSubmit(event) {
  if (!event || !event.source || event.source.getId() !== RELPOS_FORM_ID || !event.response) {
    throw new Error('This handler requires a submission event from the RELPOS form.');
  }
  sendRelposResponse_(event.response);
}

function retryResponse() {
  const form = relposForm_();
  const id = PropertiesService.getScriptProperties().getProperty('RETRY_RESPONSE_ID');
  if (!id) throw new Error('Set RETRY_RESPONSE_ID in Script Properties.');
  sendRelposResponse_(form.getResponse(id));
}

function sendRelposResponse_(response) {
  const settings = relposSettings_();
  const responseId = response.getId();
  try {
    const answers = {};
    response.getItemResponses().forEach(function (entry) {
      const item = entry.getItem();
      const answer = entry.getResponse();
      answers[String(item.getId())] = String(item.getType()) === 'FILE_UPLOAD'
        ? (answer || []).map(function (id) {
            const file = DriveApp.getFileById(id);
            return { file_id: id, name: file.getName(), mime_type: file.getMimeType(), size: file.getSize() };
          })
        : answer instanceof Date ? Utilities.formatDate(answer, 'Asia/Bangkok', 'yyyy-MM-dd') : answer;
    });
    const payload = {
      form_id: RELPOS_FORM_ID,
      response_id: responseId,
      submitted_at: response.getTimestamp().toISOString(),
      answers: answers,
      source: 'google_forms'
    };
    const email = response.getRespondentEmail();
    if (email) payload.respondent_email = email;
    const headers = { Authorization: 'Bearer ' + settings.secret };
    if (settings.bypass) headers['x-vercel-protection-bypass'] = settings.bypass;
    const result = UrlFetchApp.fetch(settings.url, {
      method: 'post',
      contentType: 'application/json',
      headers: headers,
      payload: JSON.stringify(payload),
      followRedirects: false,
      muteHttpExceptions: true
    });
    const status = result.getResponseCode();
    if (status < 200 || status >= 300) throw new Error('HTTP_' + status);
    const receipt = JSON.parse(result.getContentText());
    if (receipt.status !== 'complete' && receipt.status !== 'deleted') throw new Error('INVALID_RECEIPT');
    console.info(JSON.stringify({ response_id: responseId, property_id: receipt.propertyId, status: receipt.status }));
  } catch (error) {
    const reason = /^(HTTP_\d{3}|INVALID_RECEIPT)$/.test(error.message) ? error.message : 'SYNC_FAILED';
    throw new Error('RELPOS response ' + responseId + ': ' + reason);
  }
}
