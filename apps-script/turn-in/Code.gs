/**
 * the desk — Turn In
 *
 * A small web app that receives student work from the hubs on grant-desk.com.
 * It is its own Apps Script project, separate from Hall Pass, so a rush of
 * turn ins at the bell can never slow down check ins or passes.
 *
 * Students identify themselves with the same five or six digit PIN they use for the
 * hall pass. This script reads the Hall Pass roster (read only) to match a PIN
 * to a student, then writes to its own private workbook:
 *
 *   Turn Ins   one row per press of Turn In
 *   Progress   current answers and In progress / Finished status
 *   Drafts     autosaved work, so a student can pick up on another Chromebook
 *   Load Test  rows written only by the synthetic load test
 *
 * Every sheet write happens under the script lock and is flushed before the
 * lock is released. A live load test on Oct 5 2026 showed that 35 concurrent
 * appendRow calls without the lock kept only 5 rows, so the lock is required.
 * Nothing here edits the roster.
 */

const TI_VERSION = '2026-11-30-turn-in-v19';
const TI_TURNIN_LOCK_MS = 25000;
const TI_DRAFT_LOCK_MS = 6000;
const TI_TOKEN_SECONDS = 4 * 60 * 60;
const TI_ROSTER_CACHE_SECONDS = 10 * 60;
const TI_DRAFT_CACHE_SECONDS = 6 * 60 * 60;
const TI_SUBMISSION_CACHE_SECONDS = 15 * 60;
const TI_FAIL_WINDOW_SECONDS = 10 * 60;
const TI_FAILS_PER_DEVICE = 8;
const TI_FAILS_GLOBAL = 60;
const TI_MAX_FIELDS = 80;
const TI_MAX_ANSWER_CHARS = 6000;
const TI_MAX_QUESTION_CHARS = 400;
const TI_MAX_PAYLOAD_CHARS = 45000;
const TI_DRAFT_SCAN_ROWS = 4000;
const TI_DRAFT_KEEP_DAYS = 30;
const TI_TIMELINE_MAX_CHARS = 48000;

const TI_SHEETS = {
  TURN_INS: 'Turn Ins',
  DRAFTS: 'Drafts',
  PROGRESS: 'Progress',
  REVIEW_ROSTER: 'Review Roster',
  CLASSROOM_LINKS: 'Classroom Links',
  LOAD_TEST_PROGRESS: 'Load Test Progress',
  LOAD_TEST: 'Load Test',
  TIMELINE: 'Writing Timeline',
  TEAMS: 'Project Teams',
  TEACHER_KEY: 'Teacher Key',
};

const TI_HEADERS = {
  TURN_INS: ['Turned In', 'Class / Period', 'Student Name', 'Student Email', 'Hub', 'Hub Title', 'Answered', 'Words', 'Answers', 'Page', 'Submission ID', 'Data', 'How'],
  DRAFTS: ['Saved At', 'Student Email', 'Hub', 'Data'],
  PROGRESS: ['Saved At', 'Class / Period', 'Student Name', 'Student Email', 'Hub', 'Hub Title', 'Answered', 'Words', 'Answers', 'Page', 'Record Key', 'Data', 'Status', 'Last Finished'],
  REVIEW_ROSTER: ['Student Name', 'Student Email', 'Class / Period'],
  CLASSROOM_LINKS: ['Class / Period', 'Hub', 'Classroom Assignment URL', 'Hub Title'],
  TIMELINE: ['Turned In', 'Class / Period', 'Student Name', 'Student Email', 'Hub', 'Submission ID', 'Writing Minutes',
    'Typed', 'Pasted', 'Largest Single Add', 'Times Away', 'Flags', 'Replay Data'],
  TEAMS: ['Updated', 'Hub', 'Class / Period', 'Team ID', 'Join Code', 'Mode', 'Choice', 'Member A Name', 'Member A Email',
    'Member B Name', 'Member B Email', 'Status', 'History'],
};
TI_HEADERS.LOAD_TEST = TI_HEADERS.TURN_INS;

const TI_COURSE_WORDS = {
  ush9: ['us history', 'u.s. history', 'ush', 'american history', 'history 9'],
  hh: ['hidden history', 'hidden', 'hh'],
  bts: ['beyond the scoreboard', 'scoreboard', 'bts'],
};

/* ---------------------------------------------------------------- web app -- */

function doGet() {
  const props = PropertiesService.getScriptProperties();
  return json_({
    ok: true,
    service: 'the desk turn in',
    version: TI_VERSION,
    writeProtocol: 1,
    checkedWritesRequired: props.getProperty('REQUIRE_CHECKED_WRITES') === 'true',
    ready: Boolean(props.getProperty('ROSTER_SPREADSHEET_ID') && props.getProperty('PIN_SALT') && props.getProperty('TURNIN_SPREADSHEET_ID')),
  });
}

/** Run in the Apps Script editor to check the actual dependencies without writing to Sheets. */
function checkTurnInSignInHealth() {
  let result;
  let stage = 'roster';
  try {
    if (!PropertiesService.getScriptProperties().getProperty('PIN_SALT')) {
      throw refuse_('not_ready', 'The PIN salt is missing.', 'pin_lookup', 'pin_salt_missing');
    }
    const roster = rosterByHash_(false);
    if (!Object.values(roster).some((entry) => entry.emails.length === 1)) {
      throw refuse_('not_ready', 'The roster has no usable entries.', 'roster', 'roster_no_usable_credentials');
    }
    stage = 'account_load';
    if (!workbook_().getSheetByName(TI_SHEETS.DRAFTS)) {
      throw refuse_('not_ready', 'The Drafts tab is missing.', stage, 'drafts_sheet_missing');
    }
    result = { ready: true, version: TI_VERSION };
  } catch (error) {
    result = {
      ready: false,
      version: TI_VERSION,
      stage: error && error.studentMessage && error.stage || stage,
      reason: error && error.studentMessage && error.reason || 'dependency_unreadable',
    };
  }
  console.log(JSON.stringify(result));
  return result;
}

function doPost(e) {
  let request;
  try {
    request = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (error) {
    return json_({ ok: false, code: 'bad_request', error: 'That request could not be read.' });
  }
  try {
    return json_(route_(request || {}));
  } catch (error) {
    const expected = error && error.studentMessage;
    const result = expected
      ? { ok: false, code: error.code || 'refused', error: error.studentMessage }
      : { ok: false, code: 'server', error: 'Something went wrong on our end. Press the button again.' };
    if (request && request.action === 'signin') {
      result.supportId = logSignInFailure_(request.hub, error);
    } else if (!expected) {
      console.error(error && error.stack || error);
    }
    return json_(result);
  }
}

function logSignInFailure_(hub, error) {
  const supportId = 'TI-' + Utilities.getUuid().replace(/-/g, '').slice(-16).toUpperCase();
  const expected = error && error.studentMessage;
  // Only log the assignment slug and fixed diagnostic labels. Never log a
  // request, account token, PIN, email, or a raw Google exception.
  console.log(JSON.stringify({
    event: 'turn_in_signin_failed',
    supportId,
    version: TI_VERSION,
    hub: typeof hub === 'string' && /^[a-z][a-z0-9-]{0,79}$/.test(hub) ? hub : '',
    stage: expected && error.stage || 'signin',
    reason: expected && (error.reason || error.code) || 'unexpected',
  }));
  return supportId;
}

let TI_REQUEST = null;

function route_(request) {
  Object.keys(TI_DRAFT_MEMO).forEach((key) => { delete TI_DRAFT_MEMO[key]; });
  const action = String(request.action || '');
  if (action === 'ping') return { ok: true, version: TI_VERSION };
  if (!['signin', 'save', 'turnin', 'team', 'teacher'].includes(action)) throw refuse_('bad_request', 'That request could not be read.');
  const started = Date.now();
  const requestState = { rosterMs: 0, draftMs: 0, lockWaitMs: 0 };
  TI_REQUEST = requestState;
  try {
    if (action === 'signin') return signIn_(request);
    if (action === 'save') return saveDraft_(request);
    if (action === 'team') return team_(request);
    if (action === 'teacher') return teacher_(request);
    return turnIn_(request);
  } finally {
    TI_REQUEST = null;
    const totalMs = Date.now() - started;
    if (totalMs >= 10000) console.log(JSON.stringify({
      event: 'turn_in_slow_request', version: TI_VERSION, action, totalMs,
      rosterMs: requestState.rosterMs, draftMs: requestState.draftMs, lockWaitMs: requestState.lockWaitMs,
    }));
  }
}

function tryStudentWriteLock_(lock, timeoutMs) {
  const started = Date.now();
  try { return lock.tryLock(timeoutMs); }
  finally { if (TI_REQUEST) TI_REQUEST.lockWaitMs += Date.now() - started; }
}

/* ---------------------------------------------------------------- actions -- */

function signIn_(request) {
  const hub = cleanHub_(request.hub);
  const identity = identify_(request);
  const token = makeToken_(identity.email, identity.test);
  const classPeriod = pickClass_(identity.classes, request.course);
  let classroomUrl = '', draft = null;
  if (!identity.test) {
    try {
      classroomUrl = classroomLink_(hub, classPeriod);
      draft = findDraft_(identity.email, hub);
    } catch (error) {
      if (error && error.studentMessage) throw error;
      throw refuse_('server', 'Could not load your assignment account. Try again or ask your teacher.',
        'account_load', 'assignment_workbook_unreadable');
    }
  }
  return {
    ok: true,
    token,
    identityKey: sign_('identity:' + identity.email),
    writeProtocol: 1,
    firstName: firstName_(identity.name),
    classes: identity.classes,
    classPeriod,
    classroomUrl,
    draft,
  };
}

function saveDraft_(request) {
  const hub = cleanHub_(request.hub);
  const session = readToken_(request.token);
  let answers = cleanAnswers_(request.answers);
  if (!session.test) answers = ownedMedalAnswers_(hub, session.email, request.classPeriod, request.course, answers);
  if (!session.test && !Object.values(rosterByHash_()).some((entry) => entry.emails.length === 1 && entry.emails[0] === session.email)) {
    throw refuse_('signed_out', 'Ask your teacher to check your account before saving again.');
  }
  const savedAt = new Date();
  const identity = session.test ? { email: session.email, name: 'Load Test ' + session.email.split('@')[0], classes: ['Load Test'], test: true } : identityByEmail_(session.email);
  const classPeriod = identity ? chooseClass_(identity.classes, request.classPeriod, request.course) : '';
  const record = { hub, answers, revision: Utilities.getUuid(), savedAt: savedAt.toISOString(), autoEligible: Boolean(classPeriod),
    position: cleanPosition_(request.position, answers),
    reading: cleanReading_(request.reading), interest: cleanInterest_(request.interest),
    classPeriod, title: String(request.title || '').slice(0, 200), page: String(request.page || '').slice(0, 300), ...writerOf_(request) };
  const book = workbook_();
  if (session.test) {
    const testLock = LockService.getScriptLock();
    if (!tryStudentWriteLock_(testLock, TI_DRAFT_LOCK_MS)) throw refuse_('busy', 'Lots of students are saving right now. Your page will try again.');
    try {
      const prior = guardedDraft_(book, identity, hub, request, answers);
      if (prior) return { ok: true, savedAt: prior.savedAt, revision: prior.revision || prior.savedAt };
      record.savedAt = nextWriteTime_(book, identity, hub).toISOString();
      updateProgress_(book, identity, record, false); SpreadsheetApp.flush();
    }
    finally { testLock.releaseLock(); }
    return { ok: true, savedAt: record.savedAt, revision: record.revision };
  }
  // A save is acknowledged only after a durable write. Cache alone can be evicted.
  const drafts = book.getSheetByName(TI_SHEETS.DRAFTS);
  const lock = LockService.getScriptLock();
  if (!tryStudentWriteLock_(lock, TI_DRAFT_LOCK_MS)) throw refuse_('busy', 'Lots of students are saving right now. Your page will try again.');
  try {
    const prior = guardedDraft_(book, identity, hub, request, answers);
    if (prior) return { ok: true, savedAt: prior.savedAt, revision: prior.revision || prior.savedAt };
    record.savedAt = nextWriteTime_(book, identity, hub).toISOString();
    CacheService.getScriptCache().remove(draftCacheKey_(session.email, hub));
    const progress = updateProgress_(book, identity, record, false);
    if (progress) {
      Object.assign(record, progress);
    }
    drafts.appendRow([new Date(record.savedAt), session.email, hub, JSON.stringify(record)]);
    SpreadsheetApp.flush();
    optionalCachePut_(draftCacheKey_(session.email, hub), JSON.stringify(record), TI_DRAFT_CACHE_SECONDS);
  } finally {
    lock.releaseLock();
  }
  return { ok: true, savedAt: record.savedAt, revision: record.revision };
}

function turnIn_(request) {
  const hub = cleanHub_(request.hub);
  const submissionId = String(request.submissionId || '');
  if (!/^[A-Za-z0-9-]{1,64}$/.test(submissionId)) throw refuse_('bad_request', 'That request could not be read.');

  const cache = CacheService.getScriptCache();
  const identity = turnInIdentity_(request);
  const submissionKey = `sub:${identity.email}:${hub}:${submissionId}`;
  let answers = cleanAnswers_(request.answers);
  if (!identity.test) answers = ownedMedalAnswers_(hub, identity.email, request.classPeriod, request.course, answers);
  // Authenticate and validate the complete body even when retrying a cached ID.
  if (request.accountToken && readToken_(request.accountToken).email !== identity.email) throw refuse_('wrong_account', 'That PIN belongs to a different account. Sign out before changing students.');
  if (!answers.some((entry) => entry.a.trim())) throw refuse_('bad_request', 'Write at least one answer first.');
  const classPeriod = chooseClass_(identity.classes, request.classPeriod, request.course);
  if (!classPeriod) {
    return { ok: false, code: 'pick_class', classes: identity.classes, firstName: firstName_(identity.name), error: 'Pick your class, then press Turn In again.' };
  }

  // Read link configuration outside the student-write lock, and only for this class.
  const classroomUrl = identity.test ? '' : classroomLink_(hub, classPeriod);

  const answered = answers.filter((entry) => entry.a.trim()).length;
  const words = answers.reduce((sum, entry) => sum + countWords_(entry.a), 0);
  // A missing or malformed timeline never blocks a Turn In.
  let timeline = null;
  if (!identity.test) { try { timeline = timelineSummary_(request.timeline, answers, hub, submissionId); } catch (error) { console.error(error && error.stack || error); } }
  const title = String(request.title || '').slice(0, 200);
  const page = String(request.page || '').slice(0, 300);
  let turnedInAt = new Date();
  const record = { hub, answers, revision: Utilities.getUuid(), submissionId, savedAt: turnedInAt.toISOString(), turnedIn: true,
    position: cleanPosition_(request.position, answers),
    reading: cleanReading_(request.reading), interest: cleanInterest_(request.interest),
    finishedAt: turnedInAt.toISOString(), classPeriod, title, page, ...writerOf_(request) };

  // Open the sheet before taking the lock so the lock is held only for the write itself.
  const book = workbook_();
  const sheet = book.getSheetByName(identity.test ? TI_SHEETS.LOAD_TEST : TI_SHEETS.TURN_INS);
  const lock = LockService.getScriptLock();
  if (!tryStudentWriteLock_(lock, TI_TURNIN_LOCK_MS)) {
    throw refuse_('busy', 'Lots of students are turning in right now. Press Turn In again.');
  }
  try {
    // A retry of this same press may have finished while this one waited for the lock.
    const landed = cache.get(submissionKey);
    if (landed) {
      const cached = JSON.parse(landed);
      if (cached.answerSignature !== payloadSignature_(answers) || (request.classPeriod && cached.classPeriod !== request.classPeriod)) throw refuse_('bad_request', 'These answers or class changed. Press Turn In again to send a new version.');
      return cached;
    }
    // Cache eviction or a delayed retry must not create a second submission.
    const lastRow = sheet.getLastRow();
    const ids = lastRow >= 2 ? sheet.getRange(2, 11, lastRow - 1, 1).getValues() : [];
    const found = ids.findIndex((row) => String(row[0]) === submissionId);
    if (found !== -1) {
      const existing = sheet.getRange(found + 2, 1, 1, 12).getValues()[0];
      if (existing[3] !== identity.email || existing[4] !== hub) throw refuse_('bad_request', 'That submission needs a new turn in. Press the button again.');
      const data = JSON.parse(existing[11]);
      if (String(existing[1]) !== classPeriod || JSON.stringify(data.answers) !== JSON.stringify(answers)) throw refuse_('bad_request', 'These answers changed. Press Turn In again to send the new version.');
      if (!data.stale) updateProgress_(book, identity, { ...data, classPeriod, title, page }, true);
      SpreadsheetApp.flush();
      const result = resultFor_(identity, String(existing[1]), new Date(data.savedAt), data.answers.filter((entry) => entry.a.trim()).length, data.answers.length, classroomUrl, submissionId, data.revision, answers);
      optionalCachePut_(submissionKey, JSON.stringify(result), TI_SUBMISSION_CACHE_SECONDS);
      return result;
    }
    // A press is the student's own submission, so it is always recorded. When another
    // tab or device holds a newer account version, that version stays the current
    // progress and this row is marked stale so it is never mistaken for it.
    let stale = false;
    try { guardedDraft_(book, identity, hub, request, answers); }
    catch (error) { if (error && error.code === 'conflict') stale = true; else throw error; }
    if (stale) record.stale = true;
    turnedInAt = nextWriteTime_(book, identity, hub);
    record.savedAt = turnedInAt.toISOString(); record.finishedAt = record.savedAt;
    if (!identity.test) cache.remove(draftCacheKey_(identity.email, hub));
    turnInRow_(sheet, [
      turnedInAt,
      classPeriod,
      identity.name,
      identity.email,
      hub,
      title,
      `${answered} of ${answers.length}`,
      words,
      readableAnswers_(answers),
      page,
      submissionId,
      JSON.stringify(record),
      'Pressed',
    ], true);
    if (timeline) {
      try {
        turnInRow_(timelineSheet_(book), [turnedInAt, classPeriod, identity.name, identity.email, hub, submissionId, timeline.minutes,
          timeline.typed, timeline.pasted, timeline.largest, timeline.away, timeline.flags, timeline.data], true);
      } catch (error) { console.error(error && error.stack || error); }
    }
    if (!stale) updateProgress_(book, identity, record, true);
    SpreadsheetApp.flush();
    optionalCachePut_(submissionKey, JSON.stringify(resultFor_(identity, classPeriod, turnedInAt, answered, answers.length, classroomUrl, submissionId, record.revision, answers)), TI_SUBMISSION_CACHE_SECONDS);
    if (!identity.test && !stale) optionalCachePut_(draftCacheKey_(identity.email, hub), JSON.stringify(record), TI_DRAFT_CACHE_SECONDS);
  } finally {
    lock.releaseLock();
  }

  return resultFor_(identity, classPeriod, turnedInAt, answered, answers.length, classroomUrl, submissionId, record.revision, answers);
}

/* ------------------------------------------------------- writing timeline -- */

// Optional: run once from the editor to see the Writing Timeline tab before the first Turn In creates it.
function addWritingTimelineSheet() {
  timelineSheet_(workbook_());
  console.log('Writing Timeline sheet is ready.');
}

function timelineSheet_(book) {
  return book.getSheetByName(TI_SHEETS.TIMELINE) || ensureSheet_(book, TI_SHEETS.TIMELINE, TI_HEADERS.TIMELINE);
}

/**
 * Summarize the page's writing timeline for the teacher. Every flag is a reason
 * to look or ask, never a finding: the timeline covers one browser tab, cannot
 * see other devices, and cannot tell who was typing.
 */
function timelineSummary_(raw, answers, hub, submissionId) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const num = (value) => (Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : 0);
  const labels = {};
  const finals = {};
  answers.forEach((entry) => { labels[entry.k] = entry.q || entry.k; finals[entry.k] = entry.a; });
  const short = (key) => {
    const text = String(labels[key] || key).replace(/\s+/g, ' ').trim();
    return text.length > 48 ? text.slice(0, 45).trim() + '...' : text;
  };
  const fields = {};
  const source = raw.fields && typeof raw.fields === 'object' ? raw.fields : {};
  Object.keys(source).slice(0, TI_MAX_FIELDS).forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(labels, key)) return;
    const rec = source[key] || {};
    const ops = (Array.isArray(rec.ops) ? rec.ops : []).slice(0, 4000)
      .filter((op) => Array.isArray(op) && op.length === 5 && typeof op[3] === 'string' && /^[tpbxulri]$/.test(op[4]))
      .map((op) => [num(op[0]), num(op[1]), num(op[2]), op[3].slice(0, TI_MAX_ANSWER_CHARS), op[4]]);
    const notable = (Array.isArray(rec.notable) ? rec.notable : []).slice(0, 40)
      .filter((n) => Array.isArray(n) && /^[pbx]$/.test(n[1])).map((n) => [num(n[0]), n[1], num(n[2])]);
    const hist = (Array.isArray(rec.hist) ? rec.hist : []).slice(0, 7).map(num);
    while (hist.length < 7) hist.push(0);
    fields[key] = { ops, notable, typed: num(rec.typed), del: num(rec.del), pasted: num(rec.pasted), hist, ms: num(rec.ms) };
  });
  const away = (Array.isArray(raw.away) ? raw.away : []).slice(-300)
    .filter((a) => Array.isArray(a) && a.length === 2).map((a) => [num(a[0]), num(a[1])]);
  const marks = (Array.isArray(raw.marks) ? raw.marks : []).slice(-100)
    .filter((m) => Array.isArray(m) && typeof m[1] === 'string').map((m) => [num(m[0]), m[1].slice(0, 40)]);

  const events = [];
  let typed = 0, pasted = 0, ms = 0, largest = 0;
  const flags = [];
  Object.keys(fields).forEach((key) => {
    const f = fields[key];
    typed += f.typed; pasted += f.pasted; ms += f.ms;
    const big = f.ops.filter((op) => /^[pbx]$/.test(op[4])).map((op) => [op[0], op[4], op[3].length]).concat(f.notable);
    big.forEach((n) => { largest = Math.max(largest, n[2]); });
    const pastes = big.filter((n) => n[1] === 'p' && n[2] >= 100);
    if (pastes.length) flags.push(`Pasted ${Math.max(...pastes.map((n) => n[2]))} characters into "${short(key)}"` + (pastes.length > 1 ? ` (${pastes.length} large pastes)` : ''));
    const appeared = big.filter((n) => n[1] !== 'p' && n[2] >= 25);
    if (appeared.length) flags.push(`${Math.max(...appeared.map((n) => n[2]))} characters appeared at once in "${short(key)}" without typing or pasting. Dictation, autocomplete, an extension or another program can do this.`);
    const pauses = f.hist[5] + f.hist[6];
    if (f.typed >= 300 && f.del < f.typed * 0.03 && pauses <= 1) flags.push(`Typed straight through with almost no corrections or pauses in "${short(key)}"`);
    if (f.typed >= 400 && f.ms > 0) {
      const wpm = Math.round(f.typed / 5 / (f.ms / 60000));
      if (wpm >= 60) flags.push(`Typed at about ${wpm} words a minute in "${short(key)}"`);
    }
    const added = f.ops.reduce((sum, op) => sum + op[3].length, 0) + f.notable.reduce((sum, n) => sum + n[2], 0);
    const finalLength = String(finals[key] || '').trim().length;
    if (finalLength >= 100 && added < finalLength * 0.5 && !raw.truncated) flags.push(`Most of "${short(key)}" has no recorded writing in this tab`);
    f.ops.forEach((op) => { if (/^[tpbx]$/.test(op[4])) events.push([op[0], op[3].length]); });
  });
  Object.keys(labels).forEach((key) => {
    if (!fields[key] && String(finals[key] || '').trim().length >= 100 && !raw.truncated) flags.push(`"${short(key)}" has no recorded writing in this tab`);
  });
  away.filter((a) => a[1] >= 20).forEach((a) => {
    const back = a[0] + a[1];
    const burst = events.filter((e) => e[0] >= back && e[0] <= back + 90).reduce((sum, e) => sum + e[1], 0);
    if (burst >= 200) flags.push(`Left the page for ${a[1]} seconds, then added ${burst} characters within 90 seconds`);
  });
  if (marks.some((m) => m[1] === 'paste-on')) flags.push('Allow full paste was turned on');
  const blocked = marks.filter((m) => m[1] === 'paste-blocked').length;
  if (blocked) flags.push(`Tried a long paste that was blocked${blocked > 1 ? ` (${blocked} times)` : ''}`);
  if (raw.truncated) flags.push('Timeline was long, so only counts and large events were kept');

  const data = {
    v: 1, hub, submissionId, startedAt: String(raw.startedAt || '').slice(0, 40), sentAt: String(raw.sentAt || '').slice(0, 40),
    truncated: Boolean(raw.truncated), labels: Object.fromEntries(Object.keys(fields).map((key) => [key, short(key)])), fields, away, marks,
  };
  let text = JSON.stringify(data);
  if (text.length > TI_TIMELINE_MAX_CHARS) {
    Object.keys(fields).forEach((key) => { fields[key].ops = []; });
    data.truncated = true;
    text = JSON.stringify(data);
    flags.push('Replay was too large to store, so only the summary was kept');
  }
  return {
    minutes: Math.round(ms / 6000) / 10,
    typed,
    pasted,
    largest,
    away: away.filter((a) => a[1] >= 10).length,
    flags: flags.slice(0, 12).join('\n') || 'None',
    data: text,
  };
}

/** Compare under the write lock; a delayed tab must never replace a newer revision.
 * Returning the exact current answer copy makes a lost-response retry idempotent.
 * Legacy clients remain compatible; reload all open hubs when activating v9.
 */
// Run only after the v2 website client is live. No sheet/schema changes.
function activateWorkProtection() {
  PropertiesService.getScriptProperties().setProperty('REQUIRE_CHECKED_WRITES', 'true');
  console.log('Checked writes required. Older open pages must copy their answers and reload.');
}

const TI_DRAFT_MEMO = {};

function currentDraft_(book, identity, hub) {
  const key = JSON.stringify([identity.email, hub]);
  if (!Object.prototype.hasOwnProperty.call(TI_DRAFT_MEMO, key)) TI_DRAFT_MEMO[key] = lookupDraft_(book, identity, hub);
  return TI_DRAFT_MEMO[key];
}

function lookupDraft_(book, identity, hub) {
  return identity.test
    ? newestMatch_(book.getSheetByName(TI_SHEETS.LOAD_TEST_PROGRESS), 4, 5, 12, identity.email, hub)
    : findDraft_(identity.email, hub);
}

function nextWriteTime_(book, identity, hub) {
  const current = currentDraft_(book, identity, hub);
  return new Date(Math.max(Date.now(), current && Date.parse(current.savedAt) + 1 || 0));
}

function guardedDraft_(book, identity, hub, request, answers) {
  if (request.writeProtocol !== 1) {
    if (PropertiesService.getScriptProperties().getProperty('REQUIRE_CHECKED_WRITES') === 'true') throw refuse_('reload_required', 'This page uses an older save system. Download or copy your answers, then reload the page before saving.');
    return null;
  }
  const current = currentDraft_(book, identity, hub);
  if (current && payloadSignature_(current.answers) === payloadSignature_(answers) && (!request.classPeriod || request.classPeriod === current.classPeriod)
    && (request.position === undefined || JSON.stringify(current.position || null) === JSON.stringify(cleanPosition_(request.position, answers)))) return current;
  const revision = current && (current.revision || current.savedAt) || '';
  if (typeof request.baseRevision !== 'string' || (request.baseRevision !== revision && !sameWriter_(current, request))) {
    throw refuse_('conflict', 'Another account version exists. Download a backup, then choose Load My Work before saving or turning in.');
  }
  return null;
}

/** Which page tab wrote a record, and from which account version it started. */
function writerOf_(request) {
  const tab = String(request.tab || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 64);
  const device = String(request.device || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 64);
  return tab && device ? { writerTab: tab, writerDevice: device, writerBase: String(request.baseRevision || '') } : {};
}

/**
 * Under load a save can land after the page stopped waiting for the answer. That
 * tab then still holds the version it started from. If the newest account copy was
 * written by this same tab from that same starting version, nothing newer came from
 * anywhere else, so the tab may continue instead of being treated as a conflict.
 */
function sameWriter_(current, request) {
  const writer = writerOf_(request);
  return Boolean(current && writer.writerTab && current.writerTab === writer.writerTab
    && current.writerDevice === writer.writerDevice && current.writerBase === writer.writerBase);
}

function turnInRow_(sheet, row, deferFlush) {
  // Teacher-visible text must remain text even when an answer begins with =.
  sheet.appendRow(literalCells_(row));
  if (!deferFlush) SpreadsheetApp.flush();
}

function resultFor_(identity, classPeriod, turnedInAt, answered, total, classroomUrl, submissionId, revision, answers) {
  return {
    ok: true,
    submissionId: submissionId || '',
    identityKey: sign_('identity:' + identity.email),
    revision: revision || turnedInAt.toISOString(),
    answerSignature: payloadSignature_(answers || []),
    firstName: firstName_(identity.name),
    classPeriod,
    turnedInAt: turnedInAt.toISOString(),
    answered,
    total,
    token: makeToken_(identity.email, identity.test),
    classes: identity.classes,
    classroomUrl: classroomUrl || '',
  };
}

/** Private configuration only; no student token can create or change these links. */
function classroomLink_(hub, classPeriod) {
  if (!classPeriod) return '';
  const cache = CacheService.getScriptCache();
  let links;
  try { links = JSON.parse(cache.get('classroom-links:v1') || 'null'); } catch (error) { links = null; }
  if (!links) {
    links = {};
    const sheet = workbook_().getSheetByName(TI_SHEETS.CLASSROOM_LINKS);
    const last = sheet ? sheet.getLastRow() : 0;
    if (last > 1) sheet.getRange(2, 1, Math.min(last - 1, 2000), 3).getValues().forEach((row) => {
      const key = JSON.stringify([String(row[0] || '').trim(), String(row[1] || '').trim()]);
      const url = String(row[2] || '').trim();
      if (!url) return;
      const valid = /^https:\/\/classroom\.google\.com\/(?:u\/\d+\/)?c\/[A-Za-z0-9_-]+\/a\/[A-Za-z0-9_-]+(?:\/details)?\/?(?:\?authuser=\d+)?$/.test(url);
      // Duplicate mappings are ambiguous even if one of the URLs is invalid.
      links[key] = Object.prototype.hasOwnProperty.call(links, key) ? '' : valid ? url : '';
    });
    try { cache.put('classroom-links:v1', JSON.stringify(links), 60); } catch (error) { /* optional configuration still works */ }
  }
  return links[JSON.stringify([classPeriod, hub])] || '';
}

/** Refreshes derived review membership only; the source Hall Pass roster is read-only. */
function refreshTeacherReview() {
  const book = workbook_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Saving is busy. Try the review refresh again.');
  try { refreshReviewRoster_(book); SpreadsheetApp.flush(); }
  finally { lock.releaseLock(); }
}

function refreshReviewRoster_(book) {
  const rows = [];
  const seen = {};
  const roster = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('ROSTER_SPREADSHEET_ID')).getSheetByName('Roster');
  if (roster && roster.getLastRow() > 1) roster.getRange(2, 1, roster.getLastRow() - 1, 5).getValues().forEach((entry) => {
    const email = String(entry[0] || '').trim().toLowerCase();
    const name = String(entry[1] || '').trim();
    const classPeriod = String(entry[2] || '').trim();
    const key = JSON.stringify([email, classPeriod]);
    if (!email || !name || !classPeriod || !isTruthyCell_(entry[4], true) || seen[key]) return;
    seen[key] = true;
    rows.push([name, email, classPeriod]);
  });
  rows.sort((a, b) => a[2].localeCompare(b[2]) || a[0].localeCompare(b[0]));
  const sheet = ensureSheet_(book, TI_SHEETS.REVIEW_ROSTER, TI_HEADERS.REVIEW_ROSTER);
  const count = Math.max(rows.length, sheet.getLastRow() - 1);
  if (count) sheet.getRange(2, 1, count, 3).setValues(literalCells_(Array.from({ length: count }, (_, i) => rows[i] || ['', '', ''])));
  return rows.length;
}

/* --------------------------------------------------------------- identity -- */

function identify_(request) {
  const props = PropertiesService.getScriptProperties();
  const testKey = props.getProperty('LOAD_TEST_KEY');
  const pin = String(request.pin || '').trim();

  if (testKey && request.test && String(request.test) === testKey) {
    if (!/^9\d{5}$/.test(pin)) throw refuse_('bad_pin', 'Load test PINs start with 9.', 'pin_lookup', 'test_pin_format');
    const n = pin.slice(-3);
    return {
      email: `load-test-${n}@example.invalid`,
      name: `Load Test ${n}`,
      classes: ['Load Test'],
      test: true,
    };
  }

  const device = String(request.device || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 64) || 'unknown';
  assertAttemptsAllowed_(device);
  if (!/^\d{5,6}$/.test(pin)) throw refuse_('bad_pin', 'Enter your five or six digit hall pass PIN.', 'pin_lookup', 'pin_format');

  // Lunch numbers lose a leading zero in some school exports (020772 vs 20772).
  // Accept either spelling of the same number before calling it a wrong PIN.
  // A PIN correction or deactivation must apply on the next sign-in, even
  // while another request has warmed the ten-minute roster cache.
  const byHash = rosterByHash_(false);
  const zeroTwin = /^0\d{5}$/.test(pin) ? pin.slice(1) : /^\d{5}$/.test(pin) ? `0${pin}` : '';
  const match = byHash[hashPin_(pin)] || (zeroTwin ? byHash[hashPin_(zeroTwin)] : null);
  if (!match) {
    recordFailedAttempt_(device);
    throw refuse_('bad_pin', 'That PIN did not match. Try again or ask your teacher.', 'pin_lookup', 'pin_no_match');
  }
  if (match.emails.length !== 1) throw refuse_('bad_pin', 'That PIN needs to be fixed. Ask your teacher.', 'pin_lookup', 'pin_ambiguous');
  return { email: match.emails[0], name: match.name, classes: match.classes, test: false };
}

// A verified, unexpired account session also survives a page refresh. Never
// store the PIN just to let the same student finish without typing it again.
function turnInIdentity_(request) {
  if (request.pin || !request.accountToken) return identify_(request);
  const session = readToken_(request.accountToken);
  if (session.test) return { email: session.email, name: 'Load Test ' + session.email.split('@')[0], classes: ['Load Test'], test: true };
  const identity = identityByEmail_(session.email);
  if (!identity) throw refuse_('signed_out', 'Enter your PIN again before turning in.');
  return identity;
}

function openTurnInRoster_() {
  const id = PropertiesService.getScriptProperties().getProperty('ROSTER_SPREADSHEET_ID');
  if (!id) throw refuse_('not_ready', 'Turn In is not set up yet. Use the copy button for now.', 'roster', 'roster_setting_missing');
  try {
    return SpreadsheetApp.openById(id);
  } catch (error) {
    throw refuse_('not_ready', 'The class roster is unavailable. Ask your teacher before signing in.', 'roster', 'roster_unreadable');
  }
}

function rosterByHash_(useCache = true) {
  // Authentication, membership and receipt generation share one roster for
  // this request. A new request still consults the configured credential source.
  if (useCache && TI_REQUEST && TI_REQUEST.roster) return TI_REQUEST.roster;
  const started = Date.now();
  try {
    const roster = readRosterByHash_(useCache);
    // Reuse this fresh read for this request's membership and token checks.
    if (TI_REQUEST) TI_REQUEST.roster = roster;
    return roster;
  } finally {
    if (TI_REQUEST) TI_REQUEST.rosterMs += Date.now() - started;
  }
}

function readRosterByHash_(useCache) {
  const cache = CacheService.getScriptCache();
  const book = openTurnInRoster_();
  const directoryPins = schoolDirectoryPinsForTurnIn_(book);
  const cacheable = directoryPins === null;
  const cached = useCache && cacheable ? cache.get('roster:v1') : null;
  if (cached) { try { return JSON.parse(cached); } catch (error) { cache.remove('roster:v1'); } }

  let rows;
  try {
    const sheet = book.getSheetByName('Roster');
    if (!sheet) throw refuse_('not_ready', 'Turn In is not set up yet. Use the copy button for now.', 'roster', 'roster_sheet_missing');
    const lastRow = sheet.getLastRow();
    rows = lastRow >= 2 ? sheet.getRange(2, 1, lastRow - 1, 5).getValues() : [];
  } catch (error) {
    if (error && error.studentMessage) throw error;
    throw refuse_('not_ready', 'The class roster is unavailable. Ask your teacher before signing in.', 'roster', 'roster_unreadable');
  }

  const map = {};
  rows.forEach((row) => {
    const email = String(row[0] || '').trim().toLowerCase();
    const name = String(row[1] || '').trim();
    const classPeriod = String(row[2] || '').trim();
    const pinHash = directoryPins === null ? String(row[3] || '').trim() : directoryPins[email] ? hashPin_(directoryPins[email]) : '';
    const active = isTruthyCell_(row[4], true);
    if (!email || !name || !pinHash || !active) return;
    const entry = map[pinHash] || (map[pinHash] = { name, emails: [], classes: [] });
    if (entry.emails.indexOf(email) === -1) entry.emails.push(email);
    if (classPeriod && entry.classes.indexOf(classPeriod) === -1) entry.classes.push(classPeriod);
  });
  try {
    // A fresh PIN check must also replace the cache used by the next save,
    // or that new session would be compared with the previous credential.
    if (cacheable) {
      if (!useCache) cache.remove('roster:v1');
      cache.put('roster:v1', JSON.stringify(map), TI_ROSTER_CACHE_SECONDS);
    }
  } catch (error) {
    // A very large roster can exceed the cache value limit. Reading the sheet each time still works.
  }
  return map;
}

/** Directory lookups are server-only and never grant classroom membership. */
function schoolDirectoryPinsForTurnIn_(book) {
  const roster = book || openTurnInRoster_();
  let pointer;
  try {
    const settings = roster.getSheetByName('Settings');
    if (!settings || settings.getLastRow() < 2) return null;
    pointer = settings.getRange(2, 1, settings.getLastRow() - 1, 2).getValues().find((row) => row[0] === 'SCHOOL_DIRECTORY_SOURCE_ID');
  } catch (error) {
    throw refuse_('not_ready', 'Turn In could not read the sign-in settings. Ask your teacher.', 'roster', 'roster_settings_unreadable');
  }
  if (!pointer || !pointer[1]) return null;
  try {
    const sheet = SpreadsheetApp.openById(String(pointer[1])).getSheetByName('School Directory');
    if (!sheet || sheet.getLastRow() < 1 || sheet.getLastRow() > 5001) throw directoryFailure_('directory_schema');
    const header = sheet.getRange(1, 1, 1, 4).getValues()[0];
    if (header.join('|') !== 'School Student ID|Student Name|School Email|Status') throw directoryFailure_('directory_schema');
    const pins = {}, ids = new Set(), emails = new Set();
    const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues() : [];
    rows.filter((row) => row.some((cell) => cell !== '')).forEach((row) => {
      const email = String(row[2] || '').trim().toLowerCase(), status = String(row[3] || '').toUpperCase();
      if (typeof row[0] !== 'string' || !/^\d{5,6}$/.test(row[0]) || ids.has(row[0]) || (email && emails.has(email)) || !['AVAILABLE','DISABLED'].includes(status)) throw directoryFailure_('directory_rows');
      ids.add(row[0]); if (email) emails.add(email);
      if (email && status === 'AVAILABLE') pins[email] = row[0];
    });
    return pins;
  } catch (error) {
    if (error && error.studentMessage) throw error;
    throw directoryFailure_('directory_unreadable');
  }
}

function directoryFailure_(reason) {
  return refuse_('not_ready', 'The school directory is unavailable. Ask your teacher before signing in.', 'directory', reason);
}

/** Mirrors hashPin_ in the Hall Pass project. Both must share the same PIN_SALT. */
function hashPin_(pin) {
  const salt = PropertiesService.getScriptProperties().getProperty('PIN_SALT');
  if (!salt) throw refuse_('not_ready', 'Turn In is not set up yet. Use the copy button for now.', 'pin_lookup', 'pin_salt_missing');
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, `${salt}:${pin}`, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(bytes);
}

function isTruthyCell_(value, blankMeans) {
  if (value === true) return true;
  if (value === false) return false;
  const text = String(value == null ? '' : value).trim().toLowerCase();
  if (text === '') return blankMeans;
  if (['false', 'no', 'n', 'inactive', 'unchecked', '0'].indexOf(text) !== -1) return false;
  if (['true', 'yes', 'y', 'active', 'unlimited', '1'].indexOf(text) !== -1) return true;
  return blankMeans;
}

function pickClass_(classes, course) {
  if (classes.length === 1) return classes[0];
  const words = TI_COURSE_WORDS[String(course || '').toLowerCase()];
  if (!words) return '';
  const matches = classes.filter((name) => {
    const lower = ` ${name.toLowerCase()} `;
    return words.some((word) => lower.indexOf(word.length <= 3 ? ` ${word} ` : word) !== -1);
  });
  return matches.length === 1 ? matches[0] : '';
}

function chooseClass_(classes, requested, course) {
  const wanted = String(requested || '').trim();
  if (wanted && classes.indexOf(wanted) !== -1) return wanted;
  return pickClass_(classes, course);
}

function firstName_(name) {
  const text = String(name || '').trim();
  if (text.indexOf(',') !== -1) return text.split(',')[1].trim().split(/\s+/)[0] || text;
  return text.split(/\s+/)[0] || text;
}

function identityByEmail_(email) {
  const entries = Object.values(rosterByHash_()).filter((entry) => entry.emails.length === 1 && entry.emails[0] === email);
  if (!entries.length) return null;
  const classes = [];
  entries.forEach((entry) => entry.classes.forEach((name) => { if (classes.indexOf(name) === -1) classes.push(name); }));
  return { email, name: entries[0].name, classes };
}

// Ignore empty hidden fields and labels; compare the actual answers by stable key.
function payloadSignature_(answers) {
  const text = JSON.stringify(answers.map((entry) => [entry.k, entry.q, entry.a]).sort((a, b) => a[0].localeCompare(b[0])));
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));
}

function answerSignature_(answers) {
  const text = JSON.stringify(answers.filter((entry) => entry.a.trim()).map((entry) => [entry.k, entry.a]).sort((a, b) => a[0].localeCompare(b[0])));
  // Keep completion metadata bounded even for answers near the Sheets cell limit.
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));
}

/** Old triggers may fire during an in-place upgrade. Never label drafts finished. */
function autoTurnIn() { return 0; }

function progressKey_(email, hub, classPeriod) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify([email, hub, classPeriod])));
}

// Called under the script lock. Normal saves read one current row, not draft history.
function progressRow_(sheet, key, recordOut) {
  const cache = CacheService.getScriptCache();
  const row = Number(cache.get('progress-row:' + key));
  if (row >= 2 && row <= sheet.getLastRow()) {
    const cells = sheet.getRange(row, 11, 1, 2).getValues()[0];
    if (String(cells[0]) === key) {
      if (recordOut) recordOut.json = cells[1];
      return row;
    }
  }
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const keys = sheet.getRange(2, 11, last - 1, 1).getValues();
  const index = keys.findIndex((entry) => String(entry[0]) === key);
  return index < 0 ? 0 : index + 2;
}

function literalCells_(row) {
  return row.map((value) => typeof value === 'string' && /^\s*=/.test(value) ? "'" + value : value);
}

function updateProgress_(book, identity, record, finished) {
  if (!identity || !record.classPeriod) return null;
  const sheet = book.getSheetByName(identity.test ? TI_SHEETS.LOAD_TEST_PROGRESS : TI_SHEETS.PROGRESS);
  const key = progressKey_(identity.email, record.hub, record.classPeriod);
  const cachedRecord = {};
  let row = progressRow_(sheet, key, cachedRecord);
  let prior = null;
  if (row) {
    try { prior = JSON.parse(cachedRecord.json || sheet.getRange(row, 12).getValue()); } catch (error) { /* rebuild this row */ }
  }
  const signature = answerSignature_(record.answers);
  // Blank first drafts need no teacher row. Clearing existing work must update it.
  if (!row && !record.answers.some((entry) => entry.a.trim())) return null;
  let data = { ...record };
  if (prior && Date.parse(prior.savedAt) > Date.parse(record.savedAt)) data = { ...prior };
  data.finishedAt = prior && prior.finishedAt || '';
  data.finishedSignature = prior && prior.finishedSignature || '';
  data.finishedPayloadSignature = prior && (prior.finishedPayloadSignature || (prior.turnedIn ? payloadSignature_(prior.answers) : '')) || '';
  if (finished && (!data.finishedAt || Date.parse(record.savedAt) >= Date.parse(data.finishedAt))) {
    data.finishedAt = record.finishedAt || record.savedAt;
    data.finishedSignature = signature;
    data.finishedPayloadSignature = payloadSignature_(record.answers);
  }
  data.turnedIn = Boolean(data.finishedAt && data.finishedPayloadSignature && payloadSignature_(data.answers) === data.finishedPayloadSignature);
  const cells = literalCells_([new Date(data.savedAt), data.classPeriod, identity.name, identity.email,
    data.hub, data.title || data.hub, `${data.answers.filter((entry) => entry.a.trim()).length} of ${data.answers.length}`,
    data.answers.reduce((sum, entry) => sum + countWords_(entry.a), 0), readableAnswers_(data.answers),
    data.page || '', key, JSON.stringify(data), data.turnedIn ? 'Finished' : 'In progress',
    data.finishedAt ? new Date(data.finishedAt) : '']);
  if (row) sheet.getRange(row, 1, 1, cells.length).setValues([cells]);
  else { sheet.appendRow(cells); row = sheet.getLastRow(); }
  optionalCachePut_('progress-row:' + key, String(row), TI_DRAFT_CACHE_SECONDS);
  return data;
}

// One-time additive migration. Existing Turn Ins and Drafts are preserved.
function migrateProgress_(book) {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('PROGRESS_V7_MIGRATED')) return;
  const events = [];
  const drafts = book.getSheetByName(TI_SHEETS.DRAFTS);
  if (drafts.getLastRow() >= 2) drafts.getRange(2, 1, drafts.getLastRow() - 1, 4).getValues().forEach((row) => {
    try {
      const data = JSON.parse(row[3]);
      if (data.classPeriod && Array.isArray(data.answers)) events.push({ email: String(row[1]).toLowerCase(), data, finished: false });
    } catch (error) { /* preserve corrupt source, omit from current view */ }
  });
  const submissions = book.getSheetByName(TI_SHEETS.TURN_INS);
  if (submissions.getLastRow() >= 2) submissions.getRange(2, 1, submissions.getLastRow() - 1, 13).getValues().forEach((row) => {
    try {
      const data = JSON.parse(row[11]);
      if (!Array.isArray(data.answers)) return;
      events.push({ email: String(row[3]).toLowerCase(),
        data: { ...data, classPeriod: String(row[1]), title: String(row[5]), page: String(row[9]) }, finished: row[12] === 'Pressed' });
    } catch (error) { /* original submission remains untouched */ }
  });
  // Collapse history to latest progress and latest student-declared finish per key.
  const current = {};
  events.forEach((event) => {
    const key = progressKey_(event.email, event.data.hub, event.data.classPeriod);
    const item = current[key] || (current[key] = {});
    if (!item.latest || Date.parse(event.data.savedAt) >= Date.parse(item.latest.data.savedAt)) item.latest = event;
    if (event.finished && (!item.finish || Date.parse(event.data.savedAt) >= Date.parse(item.finish.data.savedAt))) item.finish = event;
  });
  Object.values(current).forEach((item) => {
    const identity = identityByEmail_(item.latest.email);
    if (!identity || identity.classes.indexOf(item.latest.data.classPeriod) < 0) return;
    if (item.finish) updateProgress_(book, identity, item.finish.data, true);
    updateProgress_(book, identity, item.latest.data, false);
    CacheService.getScriptCache().remove(draftCacheKey_(identity.email, item.latest.data.hub));
  });
  SpreadsheetApp.flush();
  props.setProperty('PROGRESS_V7_MIGRATED', '1');
}

/* ----------------------------------------------------------------- tokens -- */

function turnInCredentialVersion_(email) {
  const hashes = Object.entries(rosterByHash_()).filter(([, entry]) => entry.emails.length === 1 && entry.emails[0] === email).map(([hash]) => hash).sort();
  return hashes.length ? sign_(hashes.join('|')) : '';
}

function makeToken_(email, test) {
  const body = Utilities.base64EncodeWebSafe(JSON.stringify({ e: email, t: test ? 1 : 0, c: test ? '' : turnInCredentialVersion_(email), x: Math.floor(Date.now() / 1000) + TI_TOKEN_SECONDS }));
  return `${body}.${sign_(body)}`;
}

function readToken_(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || sign_(parts[0]) !== parts[1]) throw refuse_('signed_out', 'Enter your PIN again to keep saving.');
  let data;
  try {
    data = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString());
  } catch (error) {
    throw refuse_('signed_out', 'Enter your PIN again to keep saving.');
  }
  if (!data || !data.e || Number(data.x) < Date.now() / 1000) throw refuse_('signed_out', 'Enter your PIN again to keep saving.');
  if (data.t !== 1 && (data.c || schoolDirectoryPinsForTurnIn_() !== null) && data.c !== turnInCredentialVersion_(data.e)) throw refuse_('signed_out', 'Your school PIN changed. Enter it again to keep saving.');
  return { email: data.e, test: data.t === 1 };
}

function sign_(text) {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty('TOKEN_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('TOKEN_SECRET', secret);
  }
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, secret));
}

/* --------------------------------------------------------------- throttle -- */

function attemptBucket_() {
  return Math.floor(Date.now() / (TI_FAIL_WINDOW_SECONDS * 1000));
}

function assertAttemptsAllowed_(device) {
  const cache = CacheService.getScriptCache();
  const bucket = attemptBucket_();
  const all = cache.getAll([`fail:all:${bucket}`, `fail:${device}:${bucket}`]);
  if (Number(all[`fail:${device}:${bucket}`] || 0) >= TI_FAILS_PER_DEVICE) {
    throw refuse_('slow_down', 'Too many wrong PINs on this Chromebook. Wait a few minutes or ask your teacher.', 'throttle', 'device_throttled');
  }
  if (Number(all[`fail:all:${bucket}`] || 0) >= TI_FAILS_GLOBAL) {
    throw refuse_('slow_down', 'Turn In is paused for a few minutes. Use the copy button for now.', 'throttle', 'service_throttled');
  }
}

function recordFailedAttempt_(device) {
  const cache = CacheService.getScriptCache();
  const bucket = attemptBucket_();
  [`fail:all:${bucket}`, `fail:${device}:${bucket}`].forEach((key) => {
    cache.put(key, String(Number(cache.get(key) || 0) + 1), TI_FAIL_WINDOW_SECONDS);
  });
}

/* ----------------------------------------------------------------- drafts -- */

function draftCacheKey_(email, hub) {
  return `draft:${hub}:${Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, email))}`;
}

function findDraft_(email, hub) {
  const started = Date.now();
  try { return readDraft_(email, hub); }
  finally { if (TI_REQUEST) TI_REQUEST.draftMs += Date.now() - started; }
}

function readDraft_(email, hub) {
  const cached = CacheService.getScriptCache().get(draftCacheKey_(email, hub));
  if (cached) {
    try {
      const data = JSON.parse(cached);
      if (data && data.hub === hub && Array.isArray(data.answers) && Number.isFinite(Date.parse(data.savedAt))) return data;
    } catch (error) { /* fall back to durable records */ }
    CacheService.getScriptCache().remove(draftCacheKey_(email, hub));
  }

  const book = workbook_();
  const candidates = [
    newestMatch_(book.getSheetByName(TI_SHEETS.PROGRESS), 4, 5, 12, email, hub),
    newestMatch_(book.getSheetByName(TI_SHEETS.DRAFTS), 2, 3, 4, email, hub),
    newestMatch_(book.getSheetByName(TI_SHEETS.TURN_INS), 4, 5, 12, email, hub),
  ].filter(Boolean);
  if (!candidates.length) return null;
  candidates.sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
  return candidates[0];
}

function newestMatch_(sheet, emailCol, hubCol, dataCol, email, hub) {
  if (!sheet) return null;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const progress = sheet.getName() === TI_SHEETS.PROGRESS || sheet.getName() === TI_SHEETS.LOAD_TEST_PROGRESS;
  // Saved answers are large. Read the narrow key columns, then only the data cells that match.
  const left = Math.min(emailCol, hubCol);
  const keys = sheet.getRange(2, left, lastRow - 1, Math.abs(hubCol - emailCol) + 1).getValues();
  let latest = null;
  for (let i = keys.length - 1; i >= 0; i -= 1) {
    if (String(keys[i][emailCol - left]).toLowerCase() !== email || String(keys[i][hubCol - left]) !== hub) continue;
    try {
      const data = JSON.parse(sheet.getRange(i + 2, dataCol).getValue());
      if (!data || !Array.isArray(data.answers) || !Number.isFinite(Date.parse(data.savedAt)) || data.stale) continue;
      if (!progress) return data;
      if (!latest || Date.parse(data.savedAt) > Date.parse(latest.savedAt)) latest = data;
    } catch (error) { /* continue to the previous readable durable record */ }
  }
  return latest;
}

/** These caches speed up durable sheet reads; they are never the evidence. */
function optionalCachePut_(key, value, seconds) {
  try { CacheService.getScriptCache().put(key, value, seconds); }
  catch (error) { console.error('Optional work cache unavailable; durable sheet records remain authoritative.'); }
}

/* ---------------------------------------------------------------- answers -- */

function cleanHub_(value) {
  const hub = String(value || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(hub)) throw refuse_('bad_request', 'That request could not be read.');
  return hub;
}

function cleanAnswers_(value) {
  if (!Array.isArray(value)) throw refuse_('bad_request', 'That request could not be read.');
  if (value.length > TI_MAX_FIELDS) throw refuse_('too_big', 'This page has too many answer boxes to send. Use the copy button.');
  const answers = value.map((entry) => ({
    k: String(entry && entry.k || ''),
    q: String(entry && entry.q || ''),
    a: String(entry && entry.a || ''),
  }));
  if (answers.some((entry) => !entry.k || entry.k.length > 120 || entry.q.length > TI_MAX_QUESTION_CHARS || entry.a.length > TI_MAX_ANSWER_CHARS)) {
    throw refuse_('too_big', 'One answer or question is too long to send completely. Use the copy button.');
  }
  if (new Set(answers.map((entry) => entry.k)).size !== answers.length) throw refuse_('bad_request', 'Two answer boxes have the same name. Ask your teacher to check this page.');
  if (JSON.stringify(answers).length > TI_MAX_PAYLOAD_CHARS) throw refuse_('too_big', 'Your answers are too long to send in one piece. Use the copy button.');
  return answers;
}

// Small, bounded cursor metadata only. It is never an answer or a grade.
function cleanPosition_(value, answers) {
  if (!value || typeof value.key !== 'string') return null;
  const answer = answers.find((entry) => entry.k === value.key && !entry.k.startsWith('r:'));
  if (!answer || !Number.isInteger(value.start) || !Number.isInteger(value.end) || value.start < 0 || value.end < value.start) return null;
  return { key: answer.k, start: Math.min(value.start, answer.a.length), end: Math.min(value.end, answer.a.length),
    direction: ['forward', 'backward', 'none'].includes(value.direction) ? value.direction : 'none',
    scrollTop: Number.isFinite(value.scrollTop) ? Math.max(0, Math.min(Math.round(value.scrollTop), 100000)) : 0 };
}

/*
 * Reading map: seconds each headed part of the page was on screen in the
 * student's tab, how far down the page they got, and total active seconds.
 * Interest: the student's 1 to 5 answer to "How interesting was this lesson?"
 * Both are optional and never block a save or a Turn In.
 */
function cleanReading_(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Array.isArray(value.parts)) return null;
  const secs = (n) => (Number.isFinite(Number(n)) ? Math.max(0, Math.min(Math.round(Number(n)), 36000)) : 0);
  const parts = value.parts.slice(0, 60)
    .filter((p) => Array.isArray(p) && p.length === 2 && typeof p[0] === 'string')
    .map((p) => [p[0].replace(/\s+/g, ' ').trim().slice(0, 60), secs(p[1])])
    .filter((p) => p[0]);
  const maxScroll = Number.isFinite(Number(value.maxScroll)) ? Math.max(0, Math.min(Math.round(Number(value.maxScroll)), 100)) : 0;
  return { v: 1, parts, maxScroll, activeSec: secs(value.activeSec) };
}

function cleanInterest_(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : 0;
}

function readableAnswers_(answers) {
  return answers.map((entry, index) => `${index + 1}. ${entry.q || entry.k}\n${entry.a.trim() || '(blank)'}`).join('\n\n');
}

function countWords_(text) {
  const words = String(text || '').trim().match(/\S+/g);
  return words ? words.length : 0;
}

/* ------------------------------------------------------- project teams ---- */

/*
 * Project teams let two students share one project page. Each student still
 * saves only to their own account, so the Progress view shows exactly who wrote
 * what. A team row records the pair, the class, the join code and the choice
 * (for the Medal of Honor project, the veteran). One team per class may hold a
 * choice. Students can only leave a team before a partner joins. After that the
 * teacher changes the row in the Project Teams tab.
 */


/* All project answer keys and their legitimate authors. Never trust a client-supplied role. */
const TI_MOH_HUB = 'ush9-medal-of-honor-project';
const TI_MOH_OWNERS = Object.freeze({
  "id:moh-a-fact-born": "a",
  "id:moh-a-fact-before": "a",
  "id:moh-a-fact-join": "a",
  "id:moh-b-fact-unit": "b",
  "id:moh-b-fact-day": "b",
  "id:moh-b-fact-end": "b",
  "id:moh-a-word-1": "a",
  "id:moh-a-mean-1": "a",
  "id:moh-a-word-2": "a",
  "id:moh-a-mean-2": "a",
  "id:moh-a-word-3": "a",
  "id:moh-a-mean-3": "a",
  "id:moh-b-word-1": "b",
  "id:moh-b-mean-1": "b",
  "id:moh-b-word-2": "b",
  "id:moh-b-mean-2": "b",
  "id:moh-b-word-3": "b",
  "id:moh-b-mean-3": "b",
  "id:moh-a-before-1": "a",
  "id:moh-a-before-2": "a",
  "id:moh-a-before-3": "a",
  "id:moh-b-day-1": "b",
  "id:moh-b-day-2": "b",
  "id:moh-b-day-3": "b",
  "id:moh-a-cite-1": "a",
  "id:moh-a-cite-2": "a",
  "id:moh-a-cite-3": "a",
  "id:moh-b-after-1": "b",
  "id:moh-b-after-2": "b",
  "id:moh-b-after-3": "b",
  "id:moh-a-why-1": "a",
  "id:moh-a-why-2": "a",
  "id:moh-b-why-1": "b",
  "id:moh-b-why-2": "b",
  "id:moh-a-poster-head": "a",
  "id:moh-a-poster-scene": "a",
  "id:moh-a-poster-fact-1": "a",
  "id:moh-a-poster-fact-2": "a",
  "id:moh-a-poster-fact-3": "a",
  "id:moh-a-poster-fact-4": "a",
  "id:moh-a-poster-quote": "a",
  "id:moh-a-poster-layout": "a",
  "id:moh-a-poster-status": "a",
  "id:moh-b-screen-title": "b",
  "id:moh-b-screen-caption": "b",
  "id:moh-b-screen-quote": "b",
  "id:moh-b-screen-data": "b"
});
const TI_MOH_VETERANS = Object.freeze(["freddie-stowers","henry-johnson","william-shemin","alvin-york","nelson-holderman","frank-luke","eddie-rickenbacker","samuel-woodfill","david-barkley","harold-furlong","william-donovan","jake-allex","louis-cukela","matej-kocak","ernest-janson","weedon-osborne","edouard-izac","harold-roberts","sidney-manning","fred-stockham","george-robb"]);

const TI_TEAM_CODE_CHARS = 'ACDEFGHJKMNPQRTUVWXY34679';
const TI_TEAM_COLS = { updated: 0, hub: 1, classPeriod: 2, id: 3, code: 4, mode: 5, choice: 6, aName: 7, aEmail: 8, bName: 9, bEmail: 10, status: 11, history: 12 };

function team_(request) {
  const hub = cleanHub_(request.hub);
  const session = readToken_(request.token);
  if (session.test) throw refuse_('bad_request', 'Load test accounts cannot make teams.');
  const identity = identityByEmail_(session.email);
  if (!identity) throw refuse_('signed_out', 'Enter your PIN again.');
  const classPeriod = chooseClass_(identity.classes, request.classPeriod, request.course);
  const op = String(request.op || 'status');
  if (!['status', 'create', 'join', 'choose', 'cancel'].includes(op)) throw refuse_('bad_request', 'That request could not be read.');
  const book = workbook_();
  if (op === 'status') {
    const teams = readTeams_(book, hub);
    const mine = teams.find((t) => teamHas_(t, identity.email));
    return { ok: true, team: mine ? teamView_(mine, identity.email, true) : null, taken: takenChoices_(teams, classPeriod, mine) };
  }
  const lock = LockService.getScriptLock();
  if (!tryStudentWriteLock_(lock, TI_DRAFT_LOCK_MS)) throw refuse_('busy', 'Lots of students are working right now. Press the button again.');
  try {
    const sheet = teamsSheet_(book);
    const teams = readTeams_(book, hub);
    let mine = teams.find((t) => teamHas_(t, identity.email));
    const now = new Date();
    if (op === 'create') {
      if (mine) return { ok: true, team: teamView_(mine, identity.email, false), taken: takenChoices_(teams, classPeriod, mine) };
      const mode = request.mode === 'pair' ? 'pair' : request.mode === 'solo' ? 'solo' : '';
      if (!mode) throw refuse_('bad_request', 'Choose alone or with a partner.');
      const choice = cleanChoice_(request.choice);
      if (hub === TI_MOH_HUB && TI_MOH_VETERANS.indexOf(choice) < 0) throw refuse_('bad_choice', 'Pick a veteran from the project gallery.');
      assertChoiceFree_(teams, classPeriod, choice, null);
      let code = '';
      if (mode === 'pair') {
        const used = new Set(teams.map((t) => t.code));
        do { code = Array.from({ length: 4 }, () => TI_TEAM_CODE_CHARS[Math.floor(Math.random() * TI_TEAM_CODE_CHARS.length)]).join(''); } while (used.has(code));
      }
      const team = { updated: now, hub, classPeriod, id: 'T-' + Utilities.getUuid().slice(0, 8).toUpperCase(), code, mode, choice,
        aName: identity.name, aEmail: identity.email, bName: '', bEmail: '', status: 'Active',
        history: `${stamp_(now)} ${firstName_(identity.name)} started ${mode === 'pair' ? 'a team' : 'working alone'} with ${choice}` };
      sheet.appendRow(literalCells_(teamCells_(team)));
      team.row = sheet.getLastRow();
      SpreadsheetApp.flush();
      return { ok: true, team: teamView_(team, identity.email, false), taken: takenChoices_(teams.concat([team]), classPeriod, team) };
    }
    if (op === 'join') {
      if (mine) throw refuse_('already', 'You are already on a team for this project.');
      const code = String(request.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const team = teams.find((t) => t.code && t.code === code);
      if (!team) throw refuse_('bad_code', 'That team code did not match. Check the four letters with your partner.');
      if (team.mode !== 'pair' || team.bEmail) throw refuse_('team_full', 'That team already has two people. Ask your teacher.');
      if (identity.classes.indexOf(team.classPeriod) === -1) throw refuse_('other_class', 'That code belongs to a team in a different class.');
      team.bName = identity.name; team.bEmail = identity.email; team.updated = now;
      team.history += ` | ${stamp_(now)} ${firstName_(identity.name)} joined`;
      writeTeam_(sheet, team);
      return { ok: true, team: teamView_(team, identity.email, false), taken: takenChoices_(teams, team.classPeriod, team) };
    }
    if (!mine) throw refuse_('no_team', 'Start or join a team first.');
    if (op === 'choose') {
      const choice = cleanChoice_(request.choice);
      if (hub === TI_MOH_HUB && TI_MOH_VETERANS.indexOf(choice) < 0) throw refuse_('bad_choice', 'Pick a veteran from the project gallery.');
      if (choice !== mine.choice) {
        assertChoiceFree_(teams, mine.classPeriod, choice, mine);
        mine.history += ` | ${stamp_(now)} ${firstName_(identity.name)} switched from ${mine.choice} to ${choice}`;
        mine.choice = choice; mine.updated = now;
        writeTeam_(sheet, mine);
      }
      return { ok: true, team: teamView_(mine, identity.email, false), taken: takenChoices_(teams, mine.classPeriod, mine) };
    }
    // cancel: only before a partner joins. A full team is changed by the teacher.
    if (mine.bEmail) throw refuse_('locked', 'Your team is set. Ask your teacher if your team needs to change.');
    mine.status = 'Closed'; mine.updated = now;
    mine.history += ` | ${stamp_(now)} ${firstName_(identity.name)} started over`;
    writeTeam_(sheet, mine);
    return { ok: true, team: null, taken: takenChoices_(teams.filter((t) => t !== mine), classPeriod, null) };
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

function teamsSheet_(book) {
  return book.getSheetByName(TI_SHEETS.TEAMS) || ensureSheet_(book, TI_SHEETS.TEAMS, TI_HEADERS.TEAMS);
}

function readTeams_(book, hub) {
  const sheet = book.getSheetByName(TI_SHEETS.TEAMS);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const width = TI_HEADERS.TEAMS.length;
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, width).getValues().map((cells, i) => {
    const t = { row: i + 2 };
    Object.keys(TI_TEAM_COLS).forEach((name) => { t[name] = name === 'updated' ? cells[TI_TEAM_COLS[name]] : String(cells[TI_TEAM_COLS[name]] || '').trim(); });
    t.aEmail = t.aEmail.toLowerCase(); t.bEmail = t.bEmail.toLowerCase(); t.code = t.code.toUpperCase(); t.mode = t.mode.toLowerCase();
    return t;
  }).filter((t) => t.hub === hub && t.status.toLowerCase() !== 'closed' && (t.aEmail || t.bEmail));
}

function teamHas_(team, email) {
  return team.aEmail === email || team.bEmail === email;
}

function teamCells_(t) {
  return [t.updated, t.hub, t.classPeriod, t.id, t.code, t.mode, t.choice, t.aName, t.aEmail, t.bName, t.bEmail, t.status, t.history];
}

function writeTeam_(sheet, team) {
  sheet.getRange(team.row, 1, 1, TI_HEADERS.TEAMS.length).setValues([literalCells_(teamCells_(team))]);
}


/**
 * Server-side boundary for the shared Medal of Honor report. Client-side
 * readOnly controls are just a convenience; these checks also reject an
 * altered network request from a student trying to write a partner's answers.
 * Blank fields are allowed because the shared form includes both partners'
 * inputs and because students can begin before the other person joins.
 */
/**
 * Keeps only the boxes this student owns in the Medal of Honor project.
 * A box the student does not own is dropped, never a reason to refuse the save.
 * Refusing locked a student out for a week (Nov 2026): text typed into a box before
 * teaming up stayed in a hidden partner box and every save after that was refused.
 * Dropping keeps the partner boundary (nothing foreign is stored) and the save goes through.
 */
function ownedMedalAnswers_(hub, email, requestedClass, course, answers) {
  if (hub !== TI_MOH_HUB || !answers.some((entry) => entry.a.trim())) return answers;
  const identity = identityByEmail_(email);
  if (!identity) throw refuse_('signed_out', 'Sign in again before saving your project.');
  const classPeriod = chooseClass_(identity.classes, requestedClass, course);
  const mine = readTeams_(workbook_(), hub).find((team) => teamHas_(team, email));
  if (!mine || mine.classPeriod !== classPeriod) throw refuse_('no_team', 'Open your project team first, then save your writing.');
  const role = mine.mode === 'solo' ? 'solo' : mine.aEmail === email ? 'a' : 'b';
  const dropped = [];
  // Same boxes in the same order, with any text in a box the student does not own blanked out.
  const kept = answers.map((entry) => {
    const owner = TI_MOH_OWNERS[entry.k];
    const owned = Boolean(owner) && (role === 'solo' ? !(owner === 'b' && /^id:moh-b-why-/.test(entry.k)) : owner === role);
    if (owned || !entry.a.trim()) return entry;
    dropped.push(String(entry.k).slice(0, 80));
    return Object.assign({}, entry, { a: '' });
  });
  if (dropped.length) console.log(JSON.stringify({ event: 'turn_in_moh_dropped_unowned', version: TI_VERSION, role, dropped }));
  return kept;
}

function cleanChoice_(value) {
  const choice = String(value || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(choice)) throw refuse_('bad_request', 'Pick a veteran first.');
  return choice;
}

function assertChoiceFree_(teams, classPeriod, choice, self) {
  if (teams.some((t) => t !== self && t.classPeriod === classPeriod && t.choice === choice)) {
    throw refuse_('taken', 'Another team in your class already picked this veteran. Pick a different one.');
  }
}

function takenChoices_(teams, classPeriod, mine) {
  return teams.filter((t) => t !== mine && t.classPeriod === classPeriod && t.choice).map((t) => t.choice);
}

function shortName_(name) {
  const text = String(name || '').trim();
  const first = firstName_(text);
  const last = text.indexOf(',') !== -1 ? text.split(',')[0].trim() : text.split(/\s+/).slice(1).join(' ');
  return last ? `${first} ${last.charAt(0).toUpperCase()}.` : first;
}

function stamp_(date) {
  return Utilities.formatDate(date, 'America/Detroit', 'MMM d h:mm a');
}

function teamView_(team, email, withPartner) {
  const role = team.mode === 'solo' ? 'solo' : team.aEmail === email ? 'A' : 'B';
  const members = [{ role: team.mode === 'solo' ? 'solo' : 'A', name: shortName_(team.aName), me: team.aEmail === email }];
  if (team.bEmail) members.push({ role: 'B', name: shortName_(team.bName), me: team.bEmail === email });
  const view = { id: team.id, mode: team.mode, code: team.mode === 'pair' && !team.bEmail ? team.code : '', choice: team.choice,
    classPeriod: team.classPeriod, role, members, partner: null };
  const partnerEmail = role === 'A' ? team.bEmail : role === 'B' ? team.aEmail : '';
  if (withPartner && partnerEmail) {
    const draft = findDraft_(partnerEmail, team.hub);
    view.partner = { name: shortName_(role === 'A' ? team.bName : team.aName), savedAt: draft && draft.savedAt || '',
      answers: draft ? draft.answers.filter((entry) => TI_MOH_OWNERS[entry.k] === (role === 'A' ? 'b' : 'a')).map((entry) => ({ k: entry.k, a: entry.a })) : [] };
  }
  return view;
}

/* ------------------------------------------------------- teacher reads ---- */

/*
 * The teacher page needs every team's work at once to print papers and show
 * the art gallery. It is protected by a long random key that only appears in
 * the private Turn In workbook. The first request with no key on file creates
 * one there and tells the teacher where to find it.
 */
function teacher_(request) {
  const props = PropertiesService.getScriptProperties();
  const device = String(request.device || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 64) || 'unknown';
  let key = props.getProperty('TEACHER_KEY');
  const book = workbook_();
  if (!key) {
    key = Array.from({ length: 4 }, () => Utilities.getUuid().replace(/-/g, '').slice(0, 5)).join('-');
    props.setProperty('TEACHER_KEY', key);
    const sheet = book.getSheetByName(TI_SHEETS.TEACHER_KEY) || book.insertSheet(TI_SHEETS.TEACHER_KEY);
    sheet.getRange(1, 1, 2, 1).setValues([['Paste this key into the teacher project page once on your own computer. Never share it with students.'], [key]]);
    SpreadsheetApp.flush();
    throw refuse_('key_created', 'A teacher key was just made. Open your Turn In workbook, go to the Teacher Key tab, and paste the key here.');
  }
  assertAttemptsAllowed_(device);
  if (String(request.key || '').trim() !== key) {
    recordFailedAttempt_(device);
    throw refuse_('bad_key', 'That teacher key did not match. Copy it again from the Teacher Key tab.');
  }
  const hub = cleanHub_(request.hub);
  const teams = readTeams_(book, hub);
  const work = {};
  const progress = book.getSheetByName(TI_SHEETS.PROGRESS);
  if (progress && progress.getLastRow() >= 2) {
    progress.getRange(2, 1, progress.getLastRow() - 1, 13).getValues().forEach((cells) => {
      if (String(cells[4]) !== hub) return;
      let data;
      try { data = JSON.parse(cells[11]); } catch (error) { return; }
      if (!data || !Array.isArray(data.answers)) return;
      const email = String(cells[3]).toLowerCase();
      if (work[email] && Date.parse(work[email].savedAt) >= Date.parse(data.savedAt)) return;
      work[email] = { name: String(cells[2]), classPeriod: String(cells[1]), savedAt: data.savedAt, finishedAt: data.finishedAt || '', status: String(cells[12] || ''),
        answers: data.answers.filter((entry) => /^id:moh-/.test(entry.k)).map((entry) => ({ k: entry.k, a: entry.a })) };
    });
  }
  const member = (name, email) => email ? { name, short: shortName_(name), work: work[email] || null } : null;
  const listed = new Set();
  const out = teams.map((t) => {
    listed.add(t.aEmail); listed.add(t.bEmail);
    return { id: t.id, classPeriod: t.classPeriod, mode: t.mode, choice: t.choice, code: t.bEmail ? '' : t.code, history: t.history,
      a: member(t.aName, t.aEmail), b: member(t.bName, t.bEmail) };
  });
  const loose = Object.keys(work).filter((email) => !listed.has(email)).map((email) => ({ name: work[email].name, classPeriod: work[email].classPeriod, savedAt: work[email].savedAt }));
  return { ok: true, hub, teams: out, noTeam: loose, at: new Date().toISOString() };
}

/* ---------------------------------------------------------------- helpers -- */

function workbook_() {
  const id = PropertiesService.getScriptProperties().getProperty('TURNIN_SPREADSHEET_ID');
  if (!id) throw refuse_('not_ready', 'Turn In is not set up yet. Use the copy button for now.', 'account_load', 'assignment_workbook_setting_missing');
  return SpreadsheetApp.openById(id);
}

function refuse_(code, studentMessage, stage, reason) {
  const error = new Error(studentMessage);
  error.code = code;
  error.studentMessage = studentMessage;
  error.stage = stage;
  error.reason = reason;
  return error;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------- teacher setup ---- */

/**
 * Run once from the editor after filling in the two Script Properties
 * ROSTER_SPREADSHEET_ID and PIN_SALT. Creates the private Turn In workbook,
 * checks the roster, creates the Progress view, and installs nightly draft cleanup.
 */
function setup() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Turn In is busy. Run setup again.');
  try {
    return setup_();
  } finally {
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
}

function setup_() {
  const props = PropertiesService.getScriptProperties();
  const rosterId = props.getProperty('ROSTER_SPREADSHEET_ID');
  const salt = props.getProperty('PIN_SALT');
  if (!rosterId) throw new Error('Add the Script Property ROSTER_SPREADSHEET_ID first. See SETUP.md step 3.');
  if (!salt) throw new Error('Add the Script Property PIN_SALT first. See SETUP.md step 3.');

  CacheService.getScriptCache().remove('roster:v1');
  const students = Object.keys(rosterByHash_()).length;
  if (!students) throw new Error('The roster was readable but no active students with PINs were found.');

  let id = props.getProperty('TURNIN_SPREADSHEET_ID');
  let book = id ? SpreadsheetApp.openById(id) : null;
  if (!book) {
    book = SpreadsheetApp.create('the desk · Turn Ins');
    props.setProperty('TURNIN_SPREADSHEET_ID', book.getId());
  }
  ensureSheet_(book, TI_SHEETS.TURN_INS, TI_HEADERS.TURN_INS);
  ensureSheet_(book, TI_SHEETS.DRAFTS, TI_HEADERS.DRAFTS);
  ensureSheet_(book, TI_SHEETS.PROGRESS, TI_HEADERS.PROGRESS);
  ensureSheet_(book, TI_SHEETS.LOAD_TEST_PROGRESS, TI_HEADERS.PROGRESS);
  migrateProgress_(book);
  ensureSheet_(book, TI_SHEETS.LOAD_TEST, TI_HEADERS.LOAD_TEST);
  ensureSheet_(book, TI_SHEETS.CLASSROOM_LINKS, TI_HEADERS.CLASSROOM_LINKS);
  ensureSheet_(book, TI_SHEETS.TIMELINE, TI_HEADERS.TIMELINE);
  refreshReviewRoster_(book);
  const blank = book.getSheetByName('Sheet1');
  if (blank && book.getSheets().length > 1 && blank.getLastRow() === 0) book.deleteSheet(blank);

  ScriptApp.getProjectTriggers()
    .filter((trigger) => ['pruneDrafts', 'autoTurnIn'].indexOf(trigger.getHandlerFunction()) !== -1)
    .forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  ScriptApp.newTrigger('pruneDrafts').timeBased().everyDays(1).atHour(2).create();
  if (!ScriptApp.getProjectTriggers().some((trigger) => trigger.getHandlerFunction() === 'refreshTeacherReview')) {
    ScriptApp.newTrigger('refreshTeacherReview').timeBased().everyDays(1).atHour(3).create();
  }

  console.log(`Ready. ${students} students with PINs. Turn ins go to ${book.getUrl()}`);
  return book.getUrl();
}

function ensureSheet_(book, name, headers) {
  let sheet = book.getSheetByName(name);
  if (!sheet) sheet = book.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  // Upgrade the existing header without replacing student rows.
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  if (headers.indexOf('Answers') >= 0) {
    sheet.setColumnWidth(headers.indexOf('Answers') + 1, 480);
  }
  if (headers.indexOf('Data') >= 0) {
    sheet.hideColumns(headers.indexOf('Data') + 1);
  }
  return sheet;
}

/** Nightly: drop autosaved drafts older than TI_DRAFT_KEEP_DAYS. Turn ins are never deleted. */
function pruneDrafts() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    const sheet = workbook_().getSheetByName(TI_SHEETS.DRAFTS);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return;
    const cutoff = Date.now() - TI_DRAFT_KEEP_DAYS * 24 * 60 * 60 * 1000;
    const stamps = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    let oldRows = 0;
    while (oldRows < stamps.length) {
      const stamp = stamps[oldRows][0];
      const time = stamp instanceof Date ? stamp.getTime() : new Date(stamp).getTime();
      if (!(time < cutoff)) break;
      oldRows += 1;
    }
    if (oldRows) sheet.deleteRows(2, oldRows);
  } finally {
    lock.releaseLock();
  }
}

/** Optional: turn the synthetic load test on or off. See SETUP.md step 7. */
function startLoadTest() {
  const key = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  PropertiesService.getScriptProperties().setProperty('LOAD_TEST_KEY', key);
  console.log(`Load test key: ${key}  (run stopLoadTest when you are done)`);
  return key;
}

function stopLoadTest() {
  PropertiesService.getScriptProperties().deleteProperty('LOAD_TEST_KEY');
  console.log('Load test turned off.');
}

/** Editor-only release proof. Writes invented work only to the two Load Test tabs. */
function verifyProgressRelease() {
  const book = workbook_();
  const hub = 'progress-proof-' + Date.now().toString(36);
  const samples = [];
  for (let i = 1; i <= 35; i += 1) {
    const identity = { email: `progress-proof-${i}@example.invalid`, name: `Progress Proof ${i}`, classes: ['Load Test'], test: true };
    const record = { hub, classPeriod: 'Load Test', title: 'Synthetic progress proof', page: '/load-test',
      savedAt: new Date().toISOString(), answers: [{ k: 'q1', q: 'Synthetic question', a: 'First draft' }] };
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(TI_DRAFT_LOCK_MS)) throw new Error('Release proof busy. Run it again later.');
    const start = Date.now();
    try {
      updateProgress_(book, identity, record, false);
      record.savedAt = new Date().toISOString();
      record.answers[0].a = 'Finished snapshot';
      turnInRow_(book.getSheetByName(TI_SHEETS.LOAD_TEST), [new Date(record.savedAt), 'Load Test', identity.name,
        identity.email, hub, record.title, '1 of 1', 2, readableAnswers_(record.answers), record.page,
        `proof-${hub}-${i}`, JSON.stringify({ ...record, turnedIn: true }), 'Pressed']);
      updateProgress_(book, identity, record, true);
      record.savedAt = new Date().toISOString();
      record.answers[0].a = 'Edited after finishing';
      updateProgress_(book, identity, record, false);
      SpreadsheetApp.flush();
      const row = progressRow_(book.getSheetByName(TI_SHEETS.LOAD_TEST_PROGRESS), progressKey_(identity.email, hub, 'Load Test'));
      const cells = book.getSheetByName(TI_SHEETS.LOAD_TEST_PROGRESS).getRange(row, 1, 1, 14).getValues()[0];
      if (cells[12] !== 'In progress' || !cells[13] || !String(cells[8]).includes('Edited after finishing')) throw new Error('Progress proof failed.');
      samples.push(Date.now() - start);
    } finally { lock.releaseLock(); }
  }
  const sheet = book.getSheetByName(TI_SHEETS.LOAD_TEST_PROGRESS);
  const rows = sheet.getRange(2, 5, sheet.getLastRow() - 1, 1).getValues().filter((row) => row[0] === hub).length;
  if (rows !== 35) throw new Error('Progress proof found duplicate or missing rows.');
  console.log(`PASS ${TI_VERSION}: 35 current progress rows, 35 finished test snapshots preserved, later edits stay In progress.`);
  console.log(`Sequential live write proof: slowest draft / finish / edit cycle ${Math.max.apply(null, samples)} ms. Concurrent classroom testing is separate.`);
  console.log(`Automatic finishing triggers: ${ScriptApp.getProjectTriggers().filter((trigger) => trigger.getHandlerFunction() === 'autoTurnIn').length}. Test mode enabled: ${Boolean(PropertiesService.getScriptProperties().getProperty('LOAD_TEST_KEY'))}.`);
}
