/**
 * GrantDesk Classroom — hall pass + daily check-in.
 *
 * Design rules that the rest of this file follows:
 *  1. Student page loads must be cheap. Workbook repair happens on setup and
 *     when the schema version changes, never on every request.
 *  2. Every sheet read inside one execution is memoized. Every write clears the
 *     memo so a later read in the same execution sees fresh values.
 *  3. Capacity-sensitive pass changes run inside a short script lock. Daily
 *     check-ins first enter a durable, idempotent inbox so a whole class can
 *     submit together without waiting on the workbook.
 *  4. Student screens receive only their own data.
 */

const GD_SCHEMA_VERSION = '2026-09-21-backend-b';
const GD_TEACHER_CONTRACT = '2026-09-22-all-teacher-rpcs';
const GD_ROSTER_SYNC_CONTRACT = '2026-09-22-roster-sync-v1';
const GD_ROSTER_SYNC_WRITE_CONTRACT = '2026-09-22-roster-write-v1';
const GD_ROSTER_SYNC_CONFIRMATION = 'APPLY SAFE ROSTER CHANGES';
const GD_ROSTER_SYNC_MAX_WRITES = 200;
const GD_ROSTER_SYNC_REQUEST_PREFIX = 'roster-sync-request:';
const GD_ROSTER_SYNC_REQUEST_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const GD_ROSTER_SYNC_REQUEST_MAX_RECORDS = 100;
const GD_ROSTER_SYNC_PROPERTY_VALUE_MAX_BYTES = 9 * 1024;
const GD_ROSTER_SYNC_PROPERTY_VALUE_TARGET_BYTES = 8 * 1024;
const GD_ROSTER_SYNC_REQUEST_MAX_TOTAL_BYTES = 300 * 1024;
const GD_MIN_COUNTABLE_PASS_SECONDS = 3;
const GD_ACTION_PROOF_SECONDS = 180;
const GD_STUDENT_LOCK_WAIT_MS = 5000;
const GD_BUSY_LOCK_MESSAGE = 'The classroom system is handling other students right now. Press the button once more.';
const GD_LOCK_CONTENTION_PROPERTY = 'LOCK_CONTENTION_SUMMARY_V2';
const GD_ROLLOVER_PROPERTY = 'LAST_ROLLOVER';
const GD_CHECKIN_TAIL_ROWS = 600;
const GD_PASS_TAIL_ROWS = 300;
const GD_PENDING_CHECKIN_PREFIX = 'pending-checkin:';
const GD_CHECKIN_INBOX_STALE_MS = 120000;
const GD_CHECKIN_FLUSH_TRIGGER_PROPERTY = 'CHECKIN_FLUSH_TRIGGER_INSTALLED';
const GD_CHECKIN_FLUSH_TRIGGER_ID_PROPERTY = 'CHECKIN_FLUSH_TRIGGER_ID';
const GD_CLEANUP_TRIGGER_ID_PROPERTY = 'DAILY_CLEANUP_TRIGGER_ID';
const GD_BACKGROUND_TRIGGER_AUDIT_PROPERTY = 'BACKGROUND_TRIGGER_AUDIT_AT';
const GD_BACKGROUND_TRIGGER_AUDIT_MS = 60 * 60 * 1000;
const GD_CHECKIN_SUMMARY_PREFIX = 'checkin-summary:';
// Streak rules version. Changing it rebuilds every student's summary from the
// untouched Daily Check-ins log, which is how lost streaks are restored.
const GD_STREAK_RULES_VERSION = 'streak-v2-2026-12-10';
const GD_STREAK_SHIELD_EVERY = 5;
const GD_STREAK_SHIELD_MAX = 2;
const GD_CHECKLING_PREFIX = 'checkling-v1:';
const GD_CHECKLING_STAGES = [
  {label:'Hatchling', min:0, scale:0.82, habitat:'meadow', home:'Morning meadow', keepsake:'First hello', symbol:'✦'},
  {label:'Sprout', min:3, scale:0.92, habitat:'grove', home:'Mossy grove', keepsake:'Lucky leaf', symbol:'❧'},
  {label:'Buddy', min:7, scale:1, habitat:'cove', home:'Tidepool cove', keepsake:'Pocket pearl', symbol:'◈'},
  {label:'Ace', min:14, scale:1.08, habitat:'sky', home:'Cloud island', keepsake:'Sky feather', symbol:'⌁'},
  {label:'Legend', min:30, scale:1.16, habitat:'cosmos', home:'Little cosmos', keepsake:'Your own star', symbol:'★'},
];
const GD_LATE_REVIEW_PREFIX = 'late-review:';
const GD_CHECKIN_INDEX_SCHEMA_PROPERTY = 'CHECKIN_INDEX_SCHEMA';
const GD_CHECKIN_FLUSH_ERROR_PROPERTY = 'CHECKIN_FLUSH_LAST_ERROR';
const GD_CHECKIN_MIN_ROWS = 5000;
const GD_CHECKIN_ROW_GROWTH = 2000;
const GD_INFERRED_PASS_ACTION_STABILITY_SECONDS = 8;

const GD_STUDENT_ACTIONS = {
  CHECKIN: 'CHECKIN',
  PASS_REQUEST: 'PASS_REQUEST',
  RETURN: 'RETURN',
};

const GD_SHEETS = {
  INSTRUCTIONS: 'Instructions',
  ROSTER: 'Roster',
  LOG: 'Pass Log',
  AUDIT: 'Pass Audit',
  CHECKINS: 'Daily Check-ins',
  QUEUE: 'Pass Queue',
  SETTINGS: 'Settings',
  PINS: 'PIN Cards',
  UNMATCHED: 'Unmatched Sign-ins',
  CALENDAR: 'School Calendar',
  BELLS: 'Bell Schedule',
  TEACHER_AUDIT: 'Teacher Actions',
};

const GD_HEADERS = {
  ROSTER: ['Student Email', 'Student Name', 'Class / Period', 'PIN Hash', 'Active', 'Unlimited Passes', 'Pass Access'],
  LOG: [
    'Pass ID', 'Student Email', 'Student Name', 'Class / Period', 'Destination',
    'Out Time', 'Return Time', 'Minutes Out', 'Method', 'Status', 'Ended By', 'Note',
    'Countability', 'Countability Reason', 'Classified At',
    'Authorization Method', 'Authorized At', 'Request ID',
    'Voided At', 'Voided By', 'Void Reason',
  ],
  AUDIT: [
    'Pass ID', 'Student Email', 'Student Name', 'Class / Period', 'Destination',
    'Out Time', 'Return Time', 'Minutes Out', 'Method', 'Status', 'Ended By', 'Note',
    'Countability', 'Countability Reason', 'Classified At',
    'Authorization Method', 'Authorized At', 'Request ID',
    'Voided At', 'Voided By', 'Void Reason', 'Archived At',
  ],
  CHECKINS: ['Check-in ID', 'Date', 'Check-in Time', 'Student Email', 'Student Name', 'Class / Period', 'Method', 'Point', 'Status', 'Note'],
  QUEUE: [
    'Queue ID', 'Student Email', 'Student Name', 'Class / Period', 'Joined At',
    'Status', 'Resolved At', 'Resolution', 'Request ID',
    'Authorization Method', 'Authorized At', 'Identity Method',
  ],
  SETTINGS: ['Key', 'Value', 'What it controls'],
  PINS: ['Student Email', 'Student Name', 'Class / Period', 'PIN', 'Generated At', 'Email Status', 'Emailed At', 'Email Detail'],
  UNMATCHED: ['Signed-in Address', 'First Seen', 'Last Seen', 'Times Seen', 'Likely Match', 'Status', 'Note'],
  CALENDAR: ['Date', 'School Day', 'Label', 'Source', 'Source Revision', 'Schedule Key'],
  BELLS: ['Schedule Key', 'Period', 'Start Time', 'End Time', 'Source', 'Source Revision'],
  TEACHER_AUDIT: ['Action ID', 'At', 'Actor', 'Student Email', 'Student Name', 'Class / Period', 'Action', 'Restrictions Bypassed', 'Reason', 'Reference ID'],
};

// Initial seed only. Runtime timing comes from the editable Bell Schedule sheet.
// Period 4 uses this teacher's B Lunch; REDUCED P5 precedes P4.
const GD_BELL_SEED = {
  NORMAL: [['07:30', '08:25'], ['08:30', '09:25'], ['10:05', '11:00'], ['11:05', '12:00'], ['12:35', '13:30'], ['13:35', '14:30']],
  REDUCED: [['07:30', '08:08'], ['08:13', '08:51'], ['08:56', '09:34'], ['10:22', '11:00'], ['09:39', '10:17'], ['11:35', '12:10']],
  HALF: [['07:30', '08:01'], ['08:06', '08:33'], ['08:38', '09:05'], ['09:10', '09:37'], ['09:42', '10:09'], ['10:14', '10:41']],
};

/**
 * Verified against the official Drive PDF "26|27 - Student Calendar"
 * (file 1Gd3ZENe41b1AWRLdbpQ2kdsZj0mEsgoz, revised 08/14/26).
 * Listed reduced/half days are deliberately true school days. The workbook
 * sheet remains editable for official amendments such as a later closure.
 */
const GD_OFFICIAL_CALENDAR_2026_27 = [
  ['2026-08-25', true, 'Students report — full day K-12'],
  ['2026-09-02', true, 'Reduced day'],
  ['2026-09-04', false, 'No school K-12'],
  ['2026-09-07', false, 'Labor Day — no school K-12'],
  ['2026-09-16', true, 'Reduced day'],
  ['2026-09-30', true, 'Reduced day'],
  ['2026-10-14', true, 'Reduced day K-12'],
  ['2026-10-30', true, 'End of first marking period — reduced day K-12'],
  ['2026-11-03', false, 'No school K-12'],
  ['2026-11-04', true, 'Reduced day'],
  ['2026-11-18', true, 'Reduced day'],
  ['2026-11-25', false, 'No school K-12'],
  ['2026-11-26', false, 'Thanksgiving recess'],
  ['2026-11-27', false, 'Thanksgiving recess'],
  ['2026-12-09', true, 'Reduced day'],
  ['2026-12-21', false, 'Holiday break'],
  ['2026-12-22', false, 'Holiday break'],
  ['2026-12-23', false, 'Holiday break'],
  ['2026-12-24', false, 'Holiday break'],
  ['2026-12-25', false, 'Holiday break'],
  ['2026-12-28', false, 'Holiday break'],
  ['2026-12-29', false, 'Holiday break'],
  ['2026-12-30', false, 'Holiday break'],
  ['2026-12-31', false, 'Holiday break'],
  ['2027-01-01', false, 'Holiday break'],
  ['2027-01-04', true, 'Classes resume'],
  ['2027-01-13', true, 'Reduced day'],
  ['2027-01-15', true, 'End of semester — half day K-12'],
  ['2027-01-18', false, 'No school K-12'],
  ['2027-01-27', true, 'Reduced day'],
  ['2027-02-15', false, 'No school K-12'],
  ['2027-02-17', true, 'Reduced day'],
  ['2027-03-03', true, 'Reduced day'],
  ['2027-03-17', true, 'Reduced day'],
  ['2027-03-19', true, 'End of third marking period — reduced day K-12'],
  ['2027-03-26', false, 'Spring break'],
  ['2027-03-29', false, 'Spring break'],
  ['2027-03-30', false, 'Spring break'],
  ['2027-03-31', false, 'Spring break'],
  ['2027-04-01', false, 'Spring break'],
  ['2027-04-02', false, 'Spring break'],
  ['2027-04-05', true, 'Classes resume'],
  ['2027-04-07', true, 'Reduced day'],
  ['2027-04-21', true, 'Reduced day'],
  ['2027-05-05', true, 'Reduced day'],
  ['2027-05-19', true, 'Reduced day'],
  ['2027-05-28', false, 'No school K-12'],
  ['2027-05-31', false, 'Memorial Day — no school K-12'],
  ['2027-06-08', true, 'Last day for students — half day K-12'],
];

const GD_DEFAULT_SETTINGS = [
  ['TEACHER_EMAILS', 'gauch@mtmorrisschools.org', 'Comma-separated staff allowed to open teacher mode'],
  ['SCHOOL_DOMAIN', 'mtmorrisschools.org', 'Only signed-in accounts from this Google Workspace domain may load the app'],
  ['MAX_ACTIVE_PASSES', '1', 'How many students may be out at once'],
  ['STUDENT_PASS_LIMIT', '0', 'Passes allowed per student until the teacher starts a new marking period; 0 means unlimited'],
  ['STUDENT_PASS_RESET_AT', '', 'Timestamp of the teacher-controlled marking-period reset'],
  ['DAILY_PASS_LIMIT', '0', 'Passes allowed per student each school day; 0 means unlimited'],
  ['PASS_COOLDOWN_MINUTES', '5', 'Minutes a student must wait after returning before starting or joining another pass'],
  ['PASS_PROTECT_FIRST_MINUTES', '10', 'Student requests open this many minutes after the selected class starts'],
  ['PASS_PROTECT_LAST_MINUTES', '10', 'Student requests close this many minutes before the selected class ends'],
  ['CHECKIN_WINDOW_MINUTES', '5', 'Minutes after class starts that count as on-time; later student check-ins are still recorded for teacher point review'],
  ['QUEUE_MAX_WAIT_MINUTES', '20', 'A waiting-line entry older than this is dropped so it never carries into the next hour'],
  ['LATE_AFTER_MINUTES', '10', 'When an active pass is highlighted for the teacher'],
  ['STALE_PASS_MINUTES', '20', 'When an active pass gets a stronger teacher follow-up warning'],
  ['RETENTION_DAYS', '180', 'Completed passes older than this move from the hot Pass Log into permanent Pass Audit'],
  ['DESTINATION', 'Restroom', 'Student-facing destination label'],
  ['APP_TITLE', 'Hall Pass', 'Name shown at the top of the pass app'],
  ['PIXEL_CAMP_OPEN', 'TRUE', 'Teacher-controlled school Pixel Camp access; attendance and passes stay available'],
  ['CHECKIN_POINT_VALUE', '1', 'Extra-credit points recorded for one daily check-in'],
  ['STUDENT_EMAIL_DOMAIN', 'students.mtmorrisschools.org', 'Only roster addresses at this domain receive PIN emails'],
  ['PIN_EMAIL_SUBJECT', 'Your private GrantDesk PIN', 'Subject line for student PIN emails'],
  ['CHECKIN_URL', 'https://grant-desk.com/check-in/', 'Daily Check-in link included in PIN emails'],
  ['PASS_URL', 'https://grant-desk.com/pass/', 'Hall Pass link included in PIN emails'],
  ['SCHOOL_YEAR_START', '2026-08-25', 'First student day from the official 2026-27 district calendar'],
  ['SCHOOL_YEAR_END', '2027-06-08', 'Last student day from the official 2026-27 district calendar'],
];

const GD_HOME_DISTRICT_DOMAIN = 'mtmorrisschools.org';

/**
 * The account that owns this copy of Hall Pass: the deploying teacher for the
 * web app, the editor running a menu item in the spreadsheet.
 */
function workbookOwnerEmail_() {
  try {
    return normalizeEmail_(Session.getEffectiveUser().getEmail());
  } catch (error) {
    return '';
  }
}

/**
 * Mt. Morris copies keep the verified district calendar and E.A. Johnson bell
 * seed. Any other school starts blank and enters its own bells at setup, so a
 * pass is never timed against someone else's schedule.
 */
function isHomeDistrictOwner_() {
  const owner = workbookOwnerEmail_();
  return !owner || owner.split('@').pop() === GD_HOME_DISTRICT_DOMAIN;
}

/** Default Settings rows for this copy. Only ever used to fill missing rows. */
function defaultSettingsRows_() {
  const owner = workbookOwnerEmail_();
  // grant-desk.com links and the desk PIN subject belong to Mr. Auch's copy
  // only; another Mt. Morris teacher's students must be sent to their own pass.
  const homeTeacher = hallPassSiteBranded_()
    ? {}
    : { PIN_EMAIL_SUBJECT: 'Your private Hall Pass PIN', CHECKIN_URL: '', PASS_URL: '' };
  const overrides = isHomeDistrictOwner_()
    ? (owner ? { TEACHER_EMAILS: owner, ...homeTeacher } : {})
    : {
      TEACHER_EMAILS: owner,
      SCHOOL_DOMAIN: owner.split('@').pop(),
      STUDENT_EMAIL_DOMAIN: '',
      PIN_EMAIL_SUBJECT: 'Your private Hall Pass PIN',
      CHECKIN_URL: '',
      PASS_URL: '',
      SCHOOL_YEAR_START: '',
      SCHOOL_YEAR_END: '',
    };
  return GD_DEFAULT_SETTINGS.map(([key, value, description]) => [
    key,
    Object.prototype.hasOwnProperty.call(overrides, key) ? overrides[key] : value,
    description,
  ]);
}

/** Only Mr. Auch's own copy wears the desk branding; every other copy is plain Hall Pass. */
const GD_BRANDED_OWNER = 'gauch@mtmorrisschools.org';

function hallPassSiteBranded_() {
  const owner = workbookOwnerEmail_();
  return !owner || owner === GD_BRANDED_OWNER;
}

const GD_WEB_APP_URL_PROPERTY = 'WEB_APP_URL';

/** This deployment's own student link, for PIN emails in copies with no site. */
function webAppUrl_(mode) {
  try {
    // The link the teacher confirmed at setup wins: Google can report a
    // test (/dev) address here that students are not allowed to open.
    const url = PropertiesService.getScriptProperties().getProperty(GD_WEB_APP_URL_PROPERTY) || ScriptApp.getService().getUrl();
    if (!url) return '';
    return mode ? `${url}${url.includes('?') ? '&' : '?'}mode=${mode}` : url;
  } catch (error) {
    return '';
  }
}

/** Session token lifetime for PIN sign-in, in seconds. One class period plus slack. */
const GD_PIN_SESSION_SECONDS = 3600;

/** Per-execution read cache. Apps Script gives each request a fresh global scope. */
let GD_MEMO = {};
let GD_SPREADSHEET = null;

function gdClearMemo_() {
  GD_MEMO = {};
}

function gdMemo_(key, producer) {
  if (!Object.prototype.hasOwnProperty.call(GD_MEMO, key)) GD_MEMO[key] = producer();
  return GD_MEMO[key];
}

function gdForget_(key) {
  delete GD_MEMO[key];
  // Indexes derived from the raw roster rows must never outlive them.
  if (key === 'roster') GD_ROSTER_DERIVED_MEMOS.forEach((derived) => { delete GD_MEMO[derived]; });
  if (key === 'passlog') delete GD_MEMO['passlog-recent'];
}

const GD_ROSTER_DERIVED_MEMOS = ['roster-rows', 'pass-access', 'credential-versions'];

/**
 * One roster read per request for the student hot path. Code that must see
 * its own roster write (roster sync, teacher edits) keeps calling
 * readRosterRows_() directly, and every roster write forgets 'roster'.
 */
function readRosterRowsCached_() {
  return gdMemo_('roster-rows', readRosterRows_);
}

/* ----------------------------------------------- shared class sessions ---- */

function periodNumberFromClass_(classPeriod) {
  const match = /^Period\s+([1-8])(?:\b|\s|$)/i.exec(String(classPeriod || '').trim());
  return match ? Number(match[1]) : null;
}

/** Return the period physically meeting in this room right now. */
function currentScheduledPeriod_(nowValue) {
  const now = toDateOrNull_(nowValue) || new Date();
  const day = getSchoolDaySchedule_(now);
  if (!day.schoolDay || !day.scheduleKey) return null;
  const profile = getBellScheduleIndex_()[day.scheduleKey];
  if (!profile || !profile.valid) return null;
  const localTime = Utilities.formatDate(
    now,
    Session.getScriptTimeZone() || 'America/Detroit',
    'HH:mm'
  );
  const minute = bellMinutes_(localTime);
  if (minute === null) return null;
  const current = Object.values(profile.periods)
    .find((entry) => minute >= entry.start && minute < entry.end);
  return current ? current.period : null;
}

/**
 * An unresolved pass remains an active/auditable fact until it is returned or
 * rolled over. Capacity is a different question: once that student's class is
 * no longer the class physically meeting here, the forgotten return must not
 * consume a later period's bathroom slot.
 */
function passBlocksCurrentCapacity_(pass, nowValue) {
  if (!pass || pass.status !== 'OUT') return false;
  const currentPeriod = currentScheduledPeriod_(nowValue);
  if (!currentPeriod) return false;
  return periodNumberFromClass_(pass.classPeriod) === currentPeriod;
}

function bellMinutes_(value) {
  const text = value instanceof Date
    ? Utilities.formatDate(value, Session.getScriptTimeZone() || 'America/Detroit', 'HH:mm')
    : String(value == null ? '' : value).trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function getBellScheduleIndex_() {
  return gdMemo_('bell-schedules', () => {
    const profiles = {};
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.BELLS);
    if (!sheet || sheet.getLastRow() < 2) return profiles;
    sheet.getRange(2, 1, sheet.getLastRow() - 1, GD_HEADERS.BELLS.length).getValues().forEach((row) => {
      const key = String(row[0] || '').trim().toUpperCase();
      if (!key) return;
      const profile = profiles[key] || (profiles[key] = { periods: {}, valid: true });
      const period = /^[1-8]$/.test(String(row[1]).trim()) ? Number(row[1]) : null;
      const start = bellMinutes_(row[2]);
      const end = bellMinutes_(row[3]);
      if (!period || start === null || end === null || start >= end || profile.periods[period]) {
        profile.valid = false;
        return;
      }
      profile.periods[period] = { period, start, end };
    });
    Object.values(profiles).forEach((profile) => {
      const ordered = Object.values(profile.periods).sort((a, b) => a.start - b.start);
      if (ordered.some((entry, index) => index && entry.start < ordered[index - 1].end)) profile.valid = false;
    });
    return profiles;
  });
}

function getSchoolDaySchedule_(nowValue) {
  const now = toDateOrNull_(nowValue) || new Date();
  const dateKey = dateKey_(now);
  const calendar = getSchoolCalendarIndex_();
  const schoolDay = isSchoolDayKey_(dateKey, calendar);
  const scheduleKey = schoolDay
    ? (Object.prototype.hasOwnProperty.call(calendar.schedules, dateKey) ? calendar.schedules[dateKey] : 'NORMAL')
    : '';
  return { dateKey, schoolDay, scheduleKey };
}

function getClassSession_(student, nowValue) {
  const now = toDateOrNull_(nowValue) || new Date();
  const day = getSchoolDaySchedule_(now);
  const selectedPeriod = periodNumberFromClass_(student && student.classPeriod);
  const result = {...day,selectedPeriod,currentPeriod:null,classStart:'',classEnd:'',checkInAllowed:false,checkInLate:false,
    checkInCutoff:'',checkInWindowMinutes:0,passRequestAllowed:false,blockReason:'',checkInMessage:'',passMessage:''};
  if(!day.schoolDay){ result.blockReason='NO_SCHOOL'; result.checkInMessage=result.passMessage='There is no student session today. Ask your teacher if you need help.'; return result; }
  const profile=getBellScheduleIndex_()[day.scheduleKey]; const period=profile&&profile.valid&&profile.periods[selectedPeriod]; const settings=getSettings_();
  const timingKeys=['PASS_PROTECT_FIRST_MINUTES','PASS_PROTECT_LAST_MINUTES','CHECKIN_WINDOW_MINUTES'];
  const values=timingKeys.map((key)=>String(settings[key]==null?'':settings[key]).trim()); const timing=values.map(Number);
  if(!period||values.some((value)=>value==='')||timing.some((value)=>!Number.isFinite(value)||value<0)||timing[2]<=0){
    result.blockReason='SCHEDULE_UNKNOWN'; result.checkInMessage=result.passMessage='The class schedule needs a teacher update. Ask your teacher.'; return result;
  }
  const clock=Utilities.formatDate(now,Session.getScriptTimeZone()||'America/Detroit','HH:mm:ss').split(':').map(Number);
  const seconds=clock[0]*3600+clock[1]*60+clock[2]+now.getMilliseconds()/1000; const dayOrigin=now.getTime()-seconds*1000;
  const classStart=dayOrigin+period.start*60000; const classEnd=dayOrigin+period.end*60000; const checkInCutoff=classStart+timing[2]*60000;
  const current=Object.values(profile.periods).find((entry)=>seconds>=entry.start*60&&seconds<entry.end*60);
  result.currentPeriod=current?current.period:null; result.classStart=new Date(classStart).toISOString(); result.classEnd=new Date(classEnd).toISOString();
  result.checkInCutoff=new Date(checkInCutoff).toISOString(); result.checkInWindowMinutes=timing[2];
  result.checkInAllowed=now.getTime()>=classStart&&now.getTime()<classEnd;
  result.checkInLate=result.checkInAllowed&&now.getTime()>=checkInCutoff;
  result.passRequestAllowed=now.getTime()>=classStart+timing[0]*60000&&now.getTime()<classEnd-timing[1]*60000;
  result.blockReason=now.getTime()<classStart?'CLASS_NOT_STARTED':now.getTime()>=classEnd?'CLASS_ENDED':'PROTECTED_WINDOW';
  result.checkInMessage=now.getTime()<classStart?'Check-in opens when your selected class begins.':
    now.getTime()>=classEnd?'This class has ended. Ask your teacher if today’s attendance needs to be corrected.':
    result.checkInLate?`The ${timing[2]}-minute on-time window has ended. You can still sign in while class is meeting; it will be recorded as late for your teacher to review.`:'';
  result.passMessage=result.passRequestAllowed?'':`New bathroom requests are closed outside your selected class or outside its configured pass window (${timing[0]} minute${timing[0]===1?'':'s'} after class starts through ${timing[1]} minute${timing[1]===1?'':'s'} before class ends). Ask your teacher if you need to leave.`;
  return result;
}

function studentActionEligibility_(student, action, nowValue) {
  if (action === GD_STUDENT_ACTIONS.RETURN) return { allowed: true, blockReason: '', message: '' };
  const session = getClassSession_(student, nowValue);
  if (action === GD_STUDENT_ACTIONS.CHECKIN) {
    return {
      allowed: session.checkInAllowed,
      late: Boolean(session.checkInLate),
      cutoff: session.checkInCutoff,
      windowMinutes: session.checkInWindowMinutes,
      blockReason: session.checkInAllowed ? '' : session.blockReason,
      message: session.checkInMessage,
    };
  }
  if (getStudentPassAccess_(student.email) === 'ESCORT_ONLY') return { allowed: false, blockReason: 'TEACHER_REQUIRED', message: 'Ask your teacher before leaving the room.' };
  return { allowed: session.passRequestAllowed, blockReason: session.passRequestAllowed ? '' : session.blockReason, message: session.passMessage };
}

function assertStudentActionEligible_(student, action) {
  const eligibility = studentActionEligibility_(student, action);
  if (!eligibility.allowed) throw new Error(eligibility.message);
  return eligibility;
}

function getStudentPassAccess_(emailValue) {
  const index = gdMemo_('pass-access', () => {
    const modes = {};
    readRosterRowsCached_().forEach((student) => {
      const raw = String(student.passAccess || '').trim().toUpperCase();
      const mode = raw || (student.unlimited ? 'UNLIMITED' : 'STANDARD');
      const safeMode = ['STANDARD', 'UNLIMITED', 'ESCORT_ONLY'].includes(mode) ? mode : 'ESCORT_ONLY';
      const rank = { STANDARD: 0, UNLIMITED: 1, ESCORT_ONLY: 2 };
      if (!modes[student.email] || rank[safeMode] > rank[modes[student.email]]) modes[student.email] = safeMode;
    });
    return modes;
  });
  return index[normalizeEmail_(emailValue)] || 'STANDARD';
}

function assertTeacherClient_(contract) {
  if (contract !== GD_TEACHER_CONTRACT) throw new Error('Refresh this teacher page before continuing. The class pass rules have changed.');
}

function auditTeacherAction_(teacher, student, action, restrictions, reason, referenceId) {
  const cleanReason = String(reason || '').trim().slice(0, 300);
  assertPlainSheetText_(cleanReason, 'Private action reason');
  getSpreadsheet_().getSheetByName(GD_SHEETS.TEACHER_AUDIT).appendRow([
    Utilities.getUuid(), new Date(), teacher, student.email, student.name, student.classPeriod,
    action, (restrictions || []).join(', '), cleanReason, referenceId || '',
  ]);
}

function latestTeacherActionForReference_(referenceId) {
  const reference = String(referenceId || '').trim();
  if (!reference) return '';
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.TEACHER_AUDIT);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return '';
  const rows = sheet.getRange(2, 7, lastRow - 1, 4).getValues();
  for (let index = rows.length - 1; index >= 0; index -= 1) {
    if (String(rows[index][3] || '').trim() !== reference) continue;
    return String(rows[index][0] || '').trim();
  }
  return '';
}

function ensureTeacherActionMatchesState_(teacher, student, action, restrictions, reason, referenceId) {
  if (latestTeacherActionForReference_(referenceId) === String(action || '').trim()) return false;
  auditTeacherAction_(teacher, student, action, restrictions, reason, referenceId);
  return true;
}

function migrateSessionPolicy_() {
  const spreadsheet = getSpreadsheet_();
  const bells = spreadsheet.getSheetByName(GD_SHEETS.BELLS);
  const existing = new Set(bells.getLastRow() > 1 ? bells.getRange(2, 1, bells.getLastRow() - 1, 1).getValues().map((row) => String(row[0]).trim().toUpperCase()) : []);
  const seed = [];
  if (isHomeDistrictOwner_()) Object.entries(GD_BELL_SEED).forEach(([key, periods]) => periods.forEach(([start, end], index) => {
    if (!existing.has(key)) seed.push([key, index + 1, start, end, 'EAJ 2026-27 Bell Schedule; Period 4 B Lunch', 'Verified 2026-09-05']);
  }));
  if (seed.length) {
    bells.getRange(bells.getLastRow() + 1, 3, seed.length, 2).setNumberFormat('@');
    bells.getRange(bells.getLastRow() + 1, 1, seed.length, GD_HEADERS.BELLS.length).setValues(seed);
  }
  const calendar = spreadsheet.getSheetByName(GD_SHEETS.CALENDAR);
  if (calendar.getLastRow() > 1) calendar.getRange(2, 1, calendar.getLastRow() - 1, GD_HEADERS.CALENDAR.length).getValues().forEach((row, index) => {
    if (!isTruthyCell_(row[1], false) || String(row[5] || '').trim()) return;
    const key = normalizeDateKey_(row[0]);
    const official = GD_OFFICIAL_CALENDAR_2026_27.find((entry) => entry[0] === key);
    const label = String(row[2] || '');
    const sameOfficialLabel = official && label === official[2];
    const schedule = sameOfficialLabel ? (/half day/i.test(label) ? 'HALF' : /reduced/i.test(label) ? 'REDUCED' : 'NORMAL') : 'UNCONFIGURED';
    if (schedule) calendar.getRange(index + 2, 6).setValue(schedule);
  });
  gdClearMemo_();
  const roster = spreadsheet.getSheetByName(GD_SHEETS.ROSTER);
  readRosterRows_().forEach((student) => {
    const mode = getStudentPassAccess_(student.email);
    if (student.passAccess !== mode) roster.getRange(student.row, 7).setValue(mode);
  });
  gdClearMemo_();
}

/* ---------------------------------------------------------------- menu ---- */

function onOpen() {
  const menu = SpreadsheetApp.getUi().createMenu('Hall Pass');
  // The classroom template carries a guided first-run setup (Setup.gs).
  if (typeof hallPassStartSetup === 'function') {
    menu.addItem('▶ Start setup / show my links', 'hallPassStartSetup').addSeparator();
  }
  menu
    .addItem('1. Set up / repair workbook', 'setupProject')
    .addItem('2. Generate missing student PINs', 'generateMissingPins')
    .addItem('Preview PIN email distribution', 'previewPinEmailDistribution')
    .addItem('Email unsent PINs…', 'emailStudentPinsFromSheet')
    .addSeparator()
    .addItem('Open today’s check-in log', 'openTodayCheckIns')
    .addItem('Archive old operational rows now', 'purgeOldPasses')
    .addToUi();
  if (typeof hallPassShowStartHere_ === 'function') {
    try {
      hallPassShowStartHere_();
    } catch (error) {
      // A welcome note is never worth an error on open.
    }
  }
}

function setupProject(options) {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('Open this script from the Hall Pass spreadsheet.');
  const authSettings = defaultSettingsRows_().reduce((settings, row) => {
    settings[row[0]] = row[1];
    return settings;
  }, {});
  const settingsSheet = active.getSheetByName(GD_SHEETS.SETTINGS);
  if (settingsSheet && settingsSheet.getLastRow() > 1) {
    settingsSheet.getRange(2, 1, settingsSheet.getLastRow() - 1, 2).getValues().forEach((row) => {
      const key = String(row[0] || '').trim();
      if (key) authSettings[key] = String(row[1] == null ? '' : row[1]).trim();
    });
  }
  assertTeacher_(getActiveEmail_(), authSettings);

  const result = withLock_(() => {
    const properties = PropertiesService.getScriptProperties();
    const previousSpreadsheetId = properties.getProperty('SPREADSHEET_ID');
    try {
      properties.setProperty('SPREADSHEET_ID', active.getId());
      ensureSalt_();
      setupWorkbook_();
      installCleanupTrigger_();
      installCheckInFlushTrigger_();
      properties.setProperty('WORKBOOK_SCHEMA', GD_SCHEMA_VERSION);
      return { ok: true, schemaVersion: GD_SCHEMA_VERSION };
    } catch (error) {
      if (previousSpreadsheetId) properties.setProperty('SPREADSHEET_ID', previousSpreadsheetId);
      else properties.deleteProperty('SPREADSHEET_ID');
      throw error;
    }
  }, 30000, 'workbook setup');
  if (options && options.quiet === true) return result;

  try {
    const ui = SpreadsheetApp.getUi();
    ui.alert(
      'Hall Pass is ready',
      'Paste students into the Roster tab, then use Hall Pass → Generate missing student PINs.',
      ui.ButtonSet.OK
    );
  } catch (error) {
    // Editor/API executions do not have a spreadsheet UI. The migration is
    // already complete at this point, so leave a truthful success signal
    // instead of making the controlled release run appear to have failed.
    console.log(`Hall Pass is ready · workbook schema ${GD_SCHEMA_VERSION}`);
  }
  return result;
}

/* ------------------------------------------------------------ web entry ---- */

function doGet(e) {
  const requestedMode = String((e && e.parameter && e.parameter.mode) || 'student').toLowerCase();
  if (requestedMode === 'checklings' || requestedMode === 'checklings-admin') return checklingsWeb_(e, requestedMode === 'checklings-admin');
  ensureWorkbookReady_();
  if (requestedMode === 'setup-link' && typeof setupVerifyPublishedApp_ === 'function') {
    return setupVerifyPublishedApp_();
  }
  if (requestedMode === 'releasecheck') {
    assertTeacher_(getActiveEmail_(), getSettings_());
    return HtmlService.createHtmlOutputFromFile('ReleaseCheck').setTitle('GrantDesk private release check');
  }
  const mode = ['student', 'kiosk', 'teacher', 'checkin'].includes(requestedMode) ? requestedMode : 'student';
  const template = HtmlService.createTemplateFromFile('Index');
  template.appMode = mode;
  const branded = hallPassSiteBranded_();
  template.siteBrand = branded ? 'desk' : '';
  return template.evaluate()
    .setTitle(mode === 'checkin'
      ? (branded ? 'GrantDesk Daily Check-in' : 'Daily Check-in')
      : (branded ? 'GrantDesk Hall Pass' : 'Hall Pass'))
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getBootstrap(mode, clientContract) {
  ensureWorkbookReady_();
  const settings = getSettings_();
  const activeEmail = getActiveEmail_();
  assertSchoolAccount_(activeEmail, settings);

  if (mode === 'teacher') {
    assertTeacher_(activeEmail, settings);
    assertTeacherClient_(clientContract);
    ensureBackgroundTriggers_(true);
    purgeIfDue_();
    return getTeacherState_({ includePinStatus: true });
  }

  if (mode === 'kiosk') {
    return {
      ok: true,
      mode: 'kiosk',
      appTitle: settings.APP_TITLE,
      destination: settings.DESTINATION,
      lateAfterMinutes: numberSetting_(settings, 'LATE_AFTER_MINUTES', 10),
      serverNow: new Date().toISOString(),
    };
  }

  const purpose = mode === 'checkin' ? 'checkin' : 'pass';
  if (!activeEmail) return unrecognizedState_(settings, purpose, 'Enter your 5- or 6-digit PIN to continue.');

  const students = getStudentsByEmail_(activeEmail);
  if (!students.length) {
    recordUnmatchedSignIn_(activeEmail, purpose);
    return unrecognizedState_(
      settings,
      purpose,
      'Your school account is signed in, but it is not on this class roster. Try your PIN or ask your teacher.'
    );
  }
  const current = students.length > 1 ? membershipMeetingNow_(students) : students[0];
  if (!current) return createClassSelectionState_(students, 'google', purpose);
  return getStudentPinPromptState_(current, '', 'google', purpose);
}

function unrecognizedState_(settings, purpose, message) {
  return {
    ok: true,
    mode: purpose === 'checkin' ? 'checkin' : 'student',
    recognized: false,
    appTitle: purpose === 'checkin' ? 'Daily Check-in' : settings.APP_TITLE,
    destination: settings.DESTINATION,
    message,
    serverNow: new Date().toISOString(),
  };
}

/* -------------------------------- optional expanded Checklings bridge ---- */
// Disabled unless a privately provisioned configuration explicitly enables it.
// Keys are independent random 32-byte base64url strings, used as UTF-8 HMAC
// keys on BOTH sides (not decoded). No workbook IDs, names or PINs leave here.
const CHECKLINGS_ALLOWED_ORIGINS = ['https://checklings.grant-desk.com'];
function checklingsConfig_() {
  let c;
  try { c = JSON.parse(PropertiesService.getScriptProperties().getProperty('CHECKLINGS_BRIDGE_CONFIG') || '{}'); } catch (error) { c = {}; }
  if (CHECKLINGS_ALLOWED_ORIGINS.indexOf(c.gameOrigin) === -1) throw new Error('Expanded Checklings is not available yet. Your classroom tools still work.');
  const opaque = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v);
  const keys = [c.assertionKey, c.flowKey, c.schoolKey, c.identityKey];
  if (c.enabled !== true || !opaque(c.issuer) || !opaque(c.audience) || !opaque(c.tenantId) ||
      keys.some((key) => typeof key !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(key)) || new Set(keys).size !== 4 ||
      !Array.isArray(c.classPeriods) || !c.classPeriods.length || c.classPeriods.length > 20 ||
      c.classPeriods.some((p) => typeof p !== 'string' || !p.trim() || p !== p.trim() || p.length > 80) || new Set(c.classPeriods).size !== c.classPeriods.length) {
    throw new Error('Expanded Checklings is not available yet. Your classroom tools still work.');
  }
  return c;
}

function checklingsMac_(key, domain, body) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(domain + '\n' + body, key, Utilities.Charset.UTF_8)).replace(/=+$/g, '');
}
function checklingsSign_(key, domain, payload) {
  const body = encodeTokenPart_(JSON.stringify(payload));
  return body + '.' + checklingsMac_(key, domain, body);
}
function checklingsRead_(key, domain, token) {
  if (typeof token !== 'string' || token.length > 4096) throw new Error('Start again from Checklings.');
  const parts = token.split('.');
  if (parts.length !== 2 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]{43}$/.test(parts[1]) ||
      !secureEquals_(parts[1], checklingsMac_(key, domain, parts[0]))) throw new Error('Start again from Checklings.');
  try { return JSON.parse(decodeTokenPart_(parts[0])); } catch (error) { throw new Error('Start again from Checklings.'); }
}
function checklingsTicket_(c, ticket) {
  const p = checklingsRead_(c.flowKey, 'checklings:launch:v1', ticket), now = Math.floor(Date.now() / 1000);
  const fields = ['v', 'iss', 'aud', 'flowId', 'challenge', 'state', 'iat', 'exp'];
  if (!p || Object.keys(p).length !== fields.length || !fields.every((k) => Object.prototype.hasOwnProperty.call(p, k)) ||
      p.v !== 1 || p.iss !== c.audience || p.aud !== c.issuer ||
      [p.flowId, p.challenge, p.state].some((v) => typeof v !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(v)) ||
      !Number.isSafeInteger(p.iat) || !Number.isSafeInteger(p.exp) || p.iat > now || p.exp <= now || p.exp <= p.iat || p.exp - p.iat > 60) {
    throw new Error('This sign-in expired. Start again from Checklings.');
  }
  return p;
}
function checklingsId_(c, kind, value) { return checklingsMac_(c.identityKey, 'checklings:identity:v1', kind + '\n' + c.tenantId + '\n' + value); }
function checklingsPolicyKey_(c, period) { return 'ck-bridge-class:' + checklingsId_(c, 'class', period); }
function checklingsPolicy_(c, period) {
  if (!c.classPeriods.includes(period)) throw new Error('That class is not enabled for Checklings.');
  const raw = PropertiesService.getScriptProperties().getProperty(checklingsPolicyKey_(c, period));
  if (!raw) return { enabled: false, revision: 0 };
  let p; try { p = JSON.parse(raw); } catch (error) { throw new Error('Ask your teacher to check Checklings access.'); }
  if (typeof p.enabled !== 'boolean' || !Number.isSafeInteger(p.revision) || p.revision < 0) throw new Error('Ask your teacher to check Checklings access.');
  return p;
}
function checklingsAccount_() { assertSchoolAccount_(getActiveEmail_(), getSettings_()); }

/** Fresh PIN verification for this game only: no Hall Pass token/action proof. */
function identifyChecklingsGame(pin, attemptNonce, ticket) {
  const c = checklingsConfig_(), flow = checklingsTicket_(c, ticket);
  ensureWorkbookReady_(); checklingsAccount_();
  const students = verifyStudentPin_(pin, getActiveEmail_(), attemptNonce);
  const eligible = students.filter((s) => c.classPeriods.includes(s.classPeriod) && checklingsPolicy_(c, s.classPeriod).enabled);
  if (!eligible.length) throw new Error('Your teacher has not opened Checklings for your class.');
  const now = Math.floor(Date.now() / 1000), exp = Math.min(flow.exp, now + 60);
  const handle = Utilities.getUuid() + Utilities.getUuid();
  // The handle is the only value returned. Identity stays in this user's cache.
  CacheService.getUserCache().put(handle, JSON.stringify({
    email: students[0].email, account: getActiveEmail_(), credentialVersion: credentialVersionForEmail_(students[0].email),
    ticketHash: checklingsMac_(c.flowKey, 'checklings:ticket-hash:v1', ticket), iat: now, exp: exp,
  }), 60);
  return {
    selection: handle,
    classes: eligible.map((s) => ({ id: checklingsId_(c, 'class', s.classPeriod), label: s.classPeriod })),
  };
}

/** Create a complete current class snapshot under the existing short lock.
 * Network calls always happen AFTER release. Nothing hooks attendance/pass code.
 */
function checklingsSnapshot_(c, period, enabled) {
  return withLock_(() => {
    const properties = PropertiesService.getScriptProperties(), policy = checklingsPolicy_(c, period);
    if (enabled !== undefined) policy.enabled = enabled;
    if (policy.revision >= Number.MAX_SAFE_INTEGER) throw new Error('Ask your teacher to check Checklings access.');
    // Closing access must work even if the roster is oversized or malformed.
    // A disabled empty snapshot revokes all existing game memberships without
    // reading roster identities or depending on current PIN health.
    let members = [];
    if (policy.enabled) {
      const students = getRoster_().filter((s) => s.classPeriod === period);
      if (students.length > 35) throw new Error('This pilot supports up to 35 active students per class.');
      members = students.map((s) => {
        const version = credentialVersionForEmail_(s.email);
        return { memberId: checklingsId_(c, 'member', s.key), credentialVersion: checklingsMac_(c.identityKey, 'checklings:credential:v1', s.key + '\n' + (version || 'unavailable')), active: Boolean(version) };
      });
    }
    policy.revision += 1;
    properties.setProperty(checklingsPolicyKey_(c, period), JSON.stringify(policy));
    const iat = Math.floor(Date.now() / 1000);
    return { v: 1, iss: c.issuer, aud: c.audience, tenantId: c.tenantId, classId: checklingsId_(c, 'class', period),
      revision: policy.revision, enabled: policy.enabled, members, iat, exp: iat + 120 };
  }, 1000);
}
function checklingsPost_(c, path, body) {
  try {
    const response = UrlFetchApp.fetch(c.gameOrigin + path, { method: 'post', contentType: 'application/json',
      payload: JSON.stringify(body), followRedirects: false, muteHttpExceptions: true, validateHttpsCertificates: true });
    if (response.getResponseCode() !== 200) throw new Error('Unavailable');
    const raw = response.getContentText();
    if (raw.length > 8192) throw new Error('Unavailable');
    return JSON.parse(raw);
  } catch (error) { throw new Error('Checklings could not confirm access. Try again from the game.'); }
}
function checklingsSendSnapshot_(c, snapshot) {
  return checklingsPost_(c, '/bridge/school', { snapshot: checklingsSign_(c.schoolKey, 'checklings:school:v1', snapshot) });
}
function checklingsTakeSelection_(selection) {
  const cache = CacheService.getUserCache();
  const usable = typeof selection === 'string' && selection.length > 0 && selection.length <= 250;
  let raw = null;
  try { if (usable) raw = cache.get(selection); } catch (error) { raw = null; }
  try { if (usable) cache.remove(selection); } catch (error) { /* first read consumes the handle */ }
  let selected = null;
  try { if (typeof raw === 'string' && raw) selected = JSON.parse(raw); } catch (error) { selected = null; }
  if (!selected || typeof selected !== 'object' || Array.isArray(selected)) throw new Error('Enter your PIN again from Checklings.');
  return selected;
}
function completeChecklingsGame(selection, classId, ticket) {
  const c = checklingsConfig_(), flow = checklingsTicket_(c, ticket);
  ensureWorkbookReady_(); checklingsAccount_();
  const selected = checklingsTakeSelection_(selection), now = Math.floor(Date.now() / 1000);
  if (selected.account !== getActiveEmail_() || selected.exp <= now || selected.iat > now || selected.exp - selected.iat > 60 ||
      !secureEquals_(selected.ticketHash, checklingsMac_(c.flowKey, 'checklings:ticket-hash:v1', ticket))) throw new Error('Enter your PIN again from Checklings.');
  assertCredentialVersion_(selected.email, selected.credentialVersion);
  const student = getStudentsByEmail_(selected.email).find((s) => checklingsId_(c, 'class', s.classPeriod) === classId);
  if (!student || !c.classPeriods.includes(student.classPeriod) || !checklingsPolicy_(c, student.classPeriod).enabled) throw new Error('Choose one of your own enabled classes.');
  const snapshot = checklingsSnapshot_(c, student.classPeriod), approval = checklingsSendSnapshot_(c, snapshot);
  const memberId = checklingsId_(c, 'member', student.key), epoch = approval && approval.authEpochs && approval.authEpochs[memberId];
  if (approval.ok !== true || !Number.isInteger(epoch) || epoch < 0) throw new Error('Checklings could not confirm your class access.');
  // Recheck identity/policy after network work; no stale caller facts are issued.
  gdClearMemo_(); checklingsTicket_(c, ticket); assertCredentialVersion_(student.email, selected.credentialVersion);
  if (!getStudentByKey_(student.key) || !checklingsPolicy_(c, student.classPeriod).enabled) throw new Error('Your class access changed. Start again from Checklings.');
  const iat = Math.floor(Date.now() / 1000), exp = Math.min(iat + 30, flow.exp);
  const assertion = checklingsSign_(c.assertionKey, 'checklings:bridge:v1', {
    v: 1, iss: c.issuer, aud: c.audience, tenantId: c.tenantId, memberId, classId, authEpoch: epoch,
    flowId: flow.flowId, challenge: flow.challenge,
    jti: checklingsMac_(c.assertionKey, 'checklings:jti:v1', Utilities.getUuid() + Utilities.getUuid()), iat, exp,
  });
  const result = checklingsPost_(c, '/bridge/assertion', { assertion });
  if (!result || typeof result.code !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(result.code)) throw new Error('Start again from Checklings.');
  return { callbackUrl: c.gameOrigin + '/auth/callback#flowId=' + encodeURIComponent(flow.flowId) + '&state=' + encodeURIComponent(flow.state) + '&code=' + encodeURIComponent(result.code), expiresMs: exp * 1000 };
}

function getChecklingsAccess() {
  assertTeacher_(getActiveEmail_(), getSettings_());
  const c = checklingsConfig_();
  return c.classPeriods.map((period) => ({ period, enabled: checklingsPolicy_(c, period).enabled }));
}
function syncChecklingsAccess(period, enabled) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  const c = checklingsConfig_();
  if (enabled !== null && typeof enabled !== 'boolean') throw new Error('Choose open, pause, or refresh.');
  const snapshot = checklingsSnapshot_(c, period, enabled === null ? undefined : enabled);
  try {
    const result = checklingsSendSnapshot_(c, snapshot);
    if (result.ok !== true) throw new Error('Unconfirmed');
    return { enabled: snapshot.enabled, confirmed: true };
  } catch (error) {
    return { enabled: snapshot.enabled, confirmed: false, message: 'Saved here. The game has not confirmed it. Existing access expires within two minutes; retry refresh.' };
  }
}

function checklingsPage_(ticket, admin) {
  const safeTicket = JSON.stringify(ticket).replace(/</g, '\\u003c');
  return '<!doctype html><html><head><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Checklings access</title>' +
    '<style>body{font:18px system-ui,sans-serif;max-width:620px;margin:40px auto;padding:20px;color:#16212b;background:#f5f7fa}button,input,select,a{font:inherit;padding:12px;margin:8px 0}input,select{max-width:100%;box-sizing:border-box}button,a{cursor:pointer}label{display:block}p{line-height:1.5}.row{border-top:1px solid #aab4bc;padding:12px 0}button{min-height:44px}a{display:inline-block} [hidden]{display:none!important}</style></head><body>' +
    '<h1>Checklings</h1><p id="message" role="status" aria-live="polite"></p><main id="panel"></main><button id="done" type="button">Done / clear this screen</button>' +
    '<script>(function(){"use strict";const ticket=' + safeTicket + ',admin=' + JSON.stringify(admin) + ';let generation=0,selection="",idle,expiry;' +
    'const panel=document.getElementById("panel"),message=document.getElementById("message");' +
    'const call=(name,...args)=>new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(()=>reject(new Error("Access could not be confirmed. Start again from Checklings.")))[name](...args));' +
    'function clear(){generation++;selection="";panel.replaceChildren();message.textContent="Screen cleared. Start again from Checklings.";clearTimeout(idle);clearTimeout(expiry);}' +
    'document.getElementById("done").onclick=clear;document.addEventListener("visibilitychange",()=>{if(document.hidden)clear();});window.addEventListener("pagehide",clear);' +
    'function active(){clearTimeout(idle);idle=setTimeout(clear,120000);}document.addEventListener("pointerdown",active);document.addEventListener("keydown",active);active();' +
    'async function boot(){const g=generation;try{if(admin){const rows=await call("getChecklingsAccess");if(g!==generation)return;message.textContent="Open or pause a class. Refresh renews verified access for up to two minutes. Student login also refreshes its class.";' +
    'for(const row of rows){const div=document.createElement("div");div.className="row";const title=document.createElement("p");title.textContent=row.period+" — "+(row.enabled?"open":"paused");div.append(title);' +
    'for(const [label,value] of [["Open",true],["Pause",false],["Refresh",null]]){const b=document.createElement("button");b.textContent=label;b.onclick=async()=>{b.disabled=true;try{const r=await call("syncChecklingsAccess",row.period,value);if(g!==generation)return;title.textContent=row.period+" — "+(r.enabled?"open":"paused");message.textContent=r.confirmed?"Game confirmed the current class access.":r.message;}catch(e){if(g===generation)message.textContent=e.message;}finally{if(g===generation)b.disabled=false;}};div.append(b);}panel.append(div);}return;}' +
    'message.textContent="Enter your classroom PIN, then choose your class. This does not record attendance or start a Hall Pass.";' +
    'const form=document.createElement("form");form.innerHTML=\'<label for="pin">Six-digit PIN</label><input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="6" pattern="[0-9]{6}" required><button type="submit">Continue</button>\';panel.append(form);' +
    'form.onsubmit=async e=>{e.preventDefault();const input=form.querySelector("input"),button=form.querySelector("button");let pin=input.value;input.value="";button.disabled=true;try{const r=await call("identifyChecklingsGame",pin,crypto.randomUUID(),ticket);pin="";if(g!==generation)return;selection=r.selection;panel.replaceChildren();' +
    'const label=document.createElement("label");label.textContent="Choose your class";const select=document.createElement("select");label.append(select);for(const c of r.classes){const option=document.createElement("option");option.value=c.id;option.textContent=c.label;select.append(option);}const confirm=document.createElement("button");confirm.textContent="Confirm class";panel.append(label,confirm);' +
    'confirm.onclick=async()=>{confirm.disabled=true;try{const r=await call("completeChecklingsGame",selection,select.value,ticket);if(g!==generation)return;selection="";panel.replaceChildren();const a=document.createElement("a");a.id="open-game";a.href=r.callbackUrl;a.target="_top";a.rel="noreferrer noopener";a.textContent="Open Checklings";panel.append(a);message.textContent="Ready. Open Checklings to finish signing in.";expiry=setTimeout(clear,Math.max(0,r.expiresMs-Date.now()));}catch(e){if(g===generation){clear();message.textContent=e.message;}}};' +
    '}catch(e){if(g===generation){message.textContent=e.message;button.disabled=false;}}finally{pin="";}};' +
    '}catch(e){if(g===generation)message.textContent=e.message;}}boot();})();</script></body></html>';
}
function checklingsWeb_(e, admin) {
  try {
    const c = checklingsConfig_();
    if (admin) assertTeacher_(getActiveEmail_(), getSettings_());
    else checklingsTicket_(c, e && e.parameter && e.parameter.ticket);
    return HtmlService.createHtmlOutput(checklingsPage_(admin ? '' : e.parameter.ticket, admin)).setTitle('Checklings access');
  } catch (error) {
    return HtmlService.createHtmlOutput('<!doctype html><meta name="referrer" content="no-referrer"><h1>Checklings is unavailable</h1><p>Start again from the game, or ask your teacher. Your classroom tools still work.</p>').setTitle('Checklings access');
  }
}

/* -------------------------------------------------------- identification ---- */

function identifyWithPin(pin, attemptNonce) {
  return identifyPin_(pin, 'pass', attemptNonce);
}

function identifyCheckInWithPin(pin, attemptNonce) {
  return identifyPin_(pin, 'checkin', attemptNonce);
}

/** A verified companion visit issues no attendance/pass action proof. */
function identifyChecklingWithPin(pin, attemptNonce) {
  ensureWorkbookReady_();
  const activeEmail = getActiveEmail_();
  assertSchoolAccount_(activeEmail, getSettings_());
  const students = verifyStudentPin_(pin, activeEmail, attemptNonce);
  const chosen = students.length > 1 ? membershipMeetingNow_(students) : students[0];
  const token = putPinSession_(Utilities.getUuid().replace(/-/g, ''), students[0].email,
    chosen ? chosen.key : '', 'pin', true);
  return chosen ? getCheckInState_(chosen, token, 'pin')
    : buildClassSelectionState_(students, token, 'pin', 'checkling');
}

function identifyPin_(pin, purpose, attemptNonce) {
  ensureWorkbookReady_();
  const settings = getSettings_();
  const activeEmail = getActiveEmail_();
  assertSchoolAccount_(activeEmail, settings);
  const students = verifyStudentPin_(pin, activeEmail, attemptNonce);
  const email = students[0].email;
  const action = purpose === 'checkin'
    ? GD_STUDENT_ACTIONS.CHECKIN
    : stabilizeInferredPassAction_(email, attemptNonce, inferPassAction_(email));

  const chosen = students.length > 1
    ? (action === GD_STUDENT_ACTIONS.RETURN ? studentForReturn_(students, email) : membershipMeetingNow_(students))
    : students[0];
  if (!chosen) {
    const token = putPinSession_(Utilities.getUuid().replace(/-/g, ''), email, '', 'pin', true);
    const actionProof = putStudentActionProof_(email, '', action, 'pin');
    return buildClassSelectionState_(students, token, 'pin', purpose, actionProof, action);
  }
  assertStudentActionEligible_(chosen, action);
  const token = putPinSession_(Utilities.getUuid().replace(/-/g, ''), email, chosen.key, 'pin', true);
  const actionProof = putStudentActionProof_(email, chosen.key, action, 'pin');
  const next = purpose === 'checkin'
    ? getCheckInState_(chosen, token, 'pin')
    : getStudentState_(chosen, token, 'pin');
  return attachStudentAction_(next, actionProof, action);
}

/**
 * The class a multi-class student is sitting in right now, proven only when
 * the bell schedule names a current period and exactly one of the student's
 * active memberships meets in it. Anything else returns null, and the
 * student chooses their class exactly as before.
 */
function membershipMeetingNow_(students) {
  let period = null;
  try {
    period = currentScheduledPeriod_();
  } catch (error) {
    return null;
  }
  if (!period) return null;
  const matches = (students || []).filter((student) => periodNumberFromClass_(student.classPeriod) === period);
  return matches.length === 1 ? matches[0] : null;
}

/**
 * One round trip for the common case. The PIN is verified and a one-use
 * proof issued exactly as before; when the class is known, that proof is
 * consumed in this same request instead of in a second browser call.
 *
 * entry: 'authorize' (fresh PIN on an identified screen), 'identify-pass'
 * or 'identify-checkin' (first PIN on a blank screen).
 */
function authorizeAndActStudent(entry, pin, requestedAction, studentKey, attemptNonce) {
  let authorized;
  if (entry === 'identify-pass') authorized = identifyWithPin(pin, attemptNonce);
  else if (entry === 'identify-checkin') authorized = identifyCheckInWithPin(pin, attemptNonce);
  else if (entry === 'authorize') authorized = authorizeStudentAction(pin, requestedAction, studentKey, attemptNonce);
  else throw new Error('Refresh this page before trying that student action.');
  return completeStudentPinAction_(authorized);
}

function completeStudentPinAction_(authorized) {
  if (!authorized || authorized.requiresClassSelection || !authorized.actionProof || !authorized.student) return authorized;
  const action = authorized.authorizedAction;
  const proof = authorized.actionProof;
  const key = authorized.student.key;
  const token = authorized.pinToken || '';
  let completed = null;
  try {
    if (action === GD_STUDENT_ACTIONS.PASS_REQUEST) completed = requestBathroomPass(proof, key, token);
    else if (action === GD_STUDENT_ACTIONS.RETURN) completed = returnPass(proof, key, token);
    else if (action === GD_STUDENT_ACTIONS.CHECKIN) completed = submitDailyCheckIn(proof, key, token);
    else return authorized;
  } catch (error) {
    // A busy lock refuses before the proof is consumed. Hand the unused proof
    // back so the browser's existing retry loop finishes the same request.
    if (String(error && error.message ? error.message : error) !== GD_BUSY_LOCK_MESSAGE) throw error;
    authorized.actionDeferred = true;
    return authorized;
  }
  completed.completedAction = action;
  return completed;
}

/**
 * Fresh PIN entry for an already identified personal-device screen. The
 * returned proof is short-lived, server-tracked, action-bound and single-use;
 * the protected mutation consumes it while holding the shared script lock.
 */
function authorizeStudentAction(pin, requestedAction, studentKey, attemptNonce) {
  ensureWorkbookReady_();
  const settings = getSettings_();
  const activeEmail = getActiveEmail_();
  assertSchoolAccount_(activeEmail, settings);
  const students = verifyStudentPin_(pin, activeEmail, attemptNonce);
  const email = students[0].email;
  // AUTO_PASS is the client's "decide for me" sentinel, not a stored action, so
  // it must be resolved to a real GD_STUDENT_ACTIONS value BEFORE validation.
  // Normalizing first throws on every student pass request and return.
  const requested = String(requestedAction || '').trim().toUpperCase();
  const action = requested === 'AUTO_PASS'
    ? stabilizeInferredPassAction_(email, attemptNonce, inferPassAction_(email))
    : normalizeStudentAction_(requestedAction);

  const selected = studentKey ? getStudentByKey_(studentKey) : null;
  if (selected && selected.email !== email) {
    throw new Error('That PIN belongs to a different student. Switch students before continuing.');
  }
  if (studentKey && !selected) throw new Error('That class selection is no longer active.');

  const meetingNow = !selected && students.length > 1 && action !== GD_STUDENT_ACTIONS.RETURN
    ? membershipMeetingNow_(students)
    : null;
  if (!selected && !meetingNow && students.length > 1 && action !== GD_STUDENT_ACTIONS.RETURN) {
    const token = putPinSession_(Utilities.getUuid().replace(/-/g, ''), email, '', 'pin', true);
    const actionProof = putStudentActionProof_(email, '', action, 'pin');
    return buildClassSelectionState_(
      students,
      token,
      'pin',
      action === GD_STUDENT_ACTIONS.CHECKIN ? 'checkin' : 'pass',
      actionProof,
      action
    );
  }

  const student = selected || meetingNow
    || (action === GD_STUDENT_ACTIONS.RETURN ? studentForReturn_(students, email) : null)
    || students[0];
  assertStudentActionEligible_(student, action);
  const identityMethod = activeEmail && normalizeEmail_(activeEmail) === email ? 'google' : 'pin';
  const token = putPinSession_(Utilities.getUuid().replace(/-/g, ''), email, student.key, identityMethod, true);
  const actionProof = putStudentActionProof_(email, student.key, action, identityMethod);
  const next = action === GD_STUDENT_ACTIONS.CHECKIN
    ? getCheckInState_(student, token, identityMethod)
    : getStudentState_(student, token, identityMethod);
  return attachStudentAction_(next, actionProof, action);
}

function verifyStudentPin_(pin, activeEmail, attemptNonce) {
  if (schoolDirectorySourceId_()) readSchoolDirectory_(schoolDirectorySourceId_());
  assertPinAttemptAllowed_(activeEmail, attemptNonce);
  reserveServerPinAttempt_(activeEmail);
  const cleaned = String(pin || '').trim();
  if (!/^\d{5,6}$/.test(cleaned)) {
    recordFailedPinAttempt_(activeEmail, attemptNonce);
    throw new Error('Enter your 5- or 6-digit PIN.');
  }
  let matchedHash = hashPin_(cleaned);
  let students = getStudentsByPinHash_(matchedHash);
  // Lunch numbers lose a leading zero in some school exports (020772 vs 20772).
  // Accept either spelling of the same number before calling it a wrong PIN.
  const zeroTwin = leadingZeroTwin_(cleaned);
  if (!students.length && zeroTwin) {
    matchedHash = hashPin_(zeroTwin);
    students = getStudentsByPinHash_(matchedHash);
  }
  if (!students.length) {
    recordFailedPinAttempt_(activeEmail, attemptNonce);
    throw new Error('That PIN did not match an active student. Try again or ask your teacher.');
  }
  const emails = [...new Set(students.map((student) => student.email))];
  if (emails.length !== 1) throw new Error('That PIN is not unique. Ask your teacher to repair the PIN list.');
  const activeMemberships = getStudentsByEmail_(emails[0]);
  const activeHashes = new Set(activeMemberships.map((student) => student.pinHash).filter(Boolean));
  if (activeMemberships.some((student) => !student.pinHash)
    || activeHashes.size !== 1 || !activeHashes.has(matchedHash)) {
    throw new Error('That student\'s active PIN records do not agree. Ask your teacher to repair the PIN list.');
  }
  clearPinAttempts_(activeEmail, attemptNonce);
  clearServerPinAttempt_(activeEmail);
  return students;
}

/** A client cannot reset this budget by rotating its browser-supplied nonce. */
function serverPinAttemptKey_(email) {
  let temporaryKey = '';
  try { temporaryKey = Session.getTemporaryActiveUserKey() || ''; } catch (error) { /* supported fallback below */ }
  const identity = email ? normalizeEmail_(email) : temporaryKey || 'unidentified-school-kiosk';
  return 'pin-budget:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256, identity, Utilities.Charset.UTF_8)).slice(0, 32);
}

function withPinBudgetLock_(action) {
  const lock = LockService.getUserLock();
  lock.waitLock(GD_STUDENT_LOCK_WAIT_MS);
  try { return action(); } finally { lock.releaseLock(); }
}

function reserveServerPinAttempt_(email) {
  withPinBudgetLock_(() => {
    const properties = PropertiesService.getScriptProperties(), key = serverPinAttemptKey_(email);
    let budget;
    try { budget = JSON.parse(properties.getProperty(key) || 'null'); } catch (error) { budget = null; }
    const now = Date.now();
    if (!budget || now - budget.start >= 900000) budget = { start: now, count: 0 };
    if (budget.count >= (email ? 10 : 60)) throw new Error('Too many incorrect PIN attempts. Wait fifteen minutes or ask your teacher.');
    budget.count += 1;
    properties.setProperty(key, JSON.stringify(budget));
  });
}

function clearServerPinAttempt_(email) {
  withPinBudgetLock_(() => PropertiesService.getScriptProperties().deleteProperty(serverPinAttemptKey_(email)));
}

function normalizeStudentAction_(value) {
  const action = String(value || '').trim().toUpperCase();
  if (!Object.values(GD_STUDENT_ACTIONS).includes(action)) {
    throw new Error('Refresh this page before trying that student action.');
  }
  return action;
}

function inferPassAction_(email) {
  const normalized = normalizeEmail_(email);
  const todayKey = dateKey_(new Date());
  return readRecentPassLog_(passLogRecentCutoff_()).some((pass) => (
    pass.studentEmail === normalized && pass.status === 'OUT' && safeDateKey_(pass.outDate) === todayKey
  )) ? GD_STUDENT_ACTIONS.RETURN : GD_STUDENT_ACTIONS.PASS_REQUEST;
}


/**
 * Keep a generic PIN submission bound to the action it first inferred for a
 * few seconds. This is defense in depth for rapid duplicate submits: if the
 * first request starts a pass, a near-simultaneous duplicate cannot observe
 * that new OUT row and reinterpret itself as a RETURN. Explicit PASS_REQUEST
 * and RETURN buttons bypass this helper and remain immediate.
 */
function stabilizeInferredPassAction_(email, attemptNonce, inferredAction) {
  const action = normalizeStudentAction_(inferredAction);
  const nonce = String(attemptNonce || '').trim();
  if (!nonce) return action;
  try {
    const cache = CacheService.getScriptCache();
    const key = `pass-intent:${nonce.slice(0, 80)}`;
    const cached = cache.get(key);
    if (cached) {
      const prior = JSON.parse(cached);
      if (
        normalizeEmail_(prior.email) === normalizeEmail_(email) &&
        [GD_STUDENT_ACTIONS.PASS_REQUEST, GD_STUDENT_ACTIONS.RETURN].includes(prior.action)
      ) return prior.action;
    }
    cache.put(
      key,
      JSON.stringify({ email: normalizeEmail_(email), action }),
      GD_INFERRED_PASS_ACTION_STABILITY_SECONDS
    );
  } catch (error) {
    // Browser-side non-reentrancy remains authoritative if cache is unavailable.
  }
  return action;
}

function studentForReturn_(students, email) {
  const active = readRecentPassLog_(passLogRecentCutoff_())
    .filter((pass) => pass.studentEmail === normalizeEmail_(email) && pass.status === 'OUT')
    .sort((a, b) => (b.outDate ? b.outDate.getTime() : 0) - (a.outDate ? a.outDate.getTime() : 0))[0];
  if (!active) return null;
  return students.find((student) => student.key === active.studentKey) || null;
}

function attachStudentAction_(state, actionProof, action) {
  state.actionProof = actionProof;
  state.authorizedAction = action;
  return state;
}

function credentialVersionForEmail_(emailValue) {
  const email = normalizeEmail_(emailValue);
  if (!email) return '';
  const versions = gdMemo_('credential-versions', () => {
    const byEmail = {};
    // Active memberships only. An inactive historical hash must not invalidate
    // a signed session whose current classes still share one PIN.
    getRoster_().forEach((student) => {
      if (!student.email || !student.pinHash) return;
      if (!byEmail[student.email]) byEmail[student.email] = new Set();
      byEmail[student.email].add(student.pinHash);
    });
    const resolved = {};
    Object.entries(byEmail).forEach(([studentEmail, hashes]) => {
      if (hashes.size !== 1) return;
      const [pinHash] = [...hashes];
      const entry = directoryEntryForEmail_(studentEmail);
      const generation = entry && entry.generation ? entry.generation : '';
      // The per-room salt stays in this HMAC. Credential Generation is shared
      // material, not a second secret, so a bump invalidates every connected room.
      const material = generation ? `credential:${pinHash}:gen:${generation}` : `credential:${pinHash}`;
      const bytes = Utilities.computeHmacSha256Signature(
        material,
        ensureSalt_(),
        Utilities.Charset.UTF_8
      );
      resolved[studentEmail] = Utilities.base64EncodeWebSafe(bytes).replace(/=+$/g, '').slice(0, 24);
    });
    return resolved;
  });
  return versions[email] || '';
}

function assertCredentialVersion_(emailValue, tokenVersion) {
  const current = credentialVersionForEmail_(emailValue);
  const supplied = String(tokenVersion || '');
  if (!current || !supplied || !secureEquals_(current, supplied)) {
    throw new Error('Student credentials changed. Enter the current PIN again.');
  }
}

function putPinSession_(token, email, key, method, pinVerified) {
  const issuedAt = Date.now();
  const normalizedEmail = normalizeEmail_(email);
  const body = encodeTokenPart_(JSON.stringify({
    v: 2,
    nonce: String(token || '').slice(0, 80),
    email: normalizedEmail,
    key: key || '',
    method: method === 'google' ? 'google' : 'pin',
    pinVerified: Boolean(pinVerified),
    credentialVersion: credentialVersionForEmail_(normalizedEmail),
    iat: issuedAt,
    exp: issuedAt + GD_PIN_SESSION_SECONDS * 1000,
  }));
  return `${body}.${signTokenPart_(body)}`;
}

function readPinSession_(pinToken) {
  const token = String(pinToken || '').trim();
  const parts = token.split('.');
  if (parts.length === 2 && parts[0] && parts[1]) {
    try {
      if (!secureEquals_(signTokenPart_(parts[0]), parts[1])) throw new Error('Bad signature');
      const session = JSON.parse(decodeTokenPart_(parts[0]));
      if (Number(session.v) !== 2) throw new Error('Legacy credential');
      if (!session.exp || Number(session.exp) < Date.now()) throw new Error('Expired token');
      const email = normalizeEmail_(session.email);
      assertCredentialVersion_(email, session.credentialVersion);
      return {
        email,
        key: String(session.key || ''),
        method: session.method === 'google' ? 'google' : 'pin',
        pinVerified: Boolean(session.pinVerified),
      };
    } catch (error) {
      throw new Error('That PIN session expired or the student PIN changed. Enter the current PIN again.');
    }
  }

  throw new Error('That PIN session expired. Enter your current PIN again.');
}

function encodeTokenPart_(value) {
  return Utilities.base64EncodeWebSafe(Utilities.newBlob(String(value), 'text/plain').getBytes()).replace(/=+$/g, '');
}

function decodeTokenPart_(value) {
  return Utilities.newBlob(Utilities.base64DecodeWebSafe(String(value))).getDataAsString('UTF-8');
}

function signTokenPart_(value) {
  const bytes = Utilities.computeHmacSha256Signature(
    String(value),
    ensureSalt_(),
    Utilities.Charset.UTF_8
  );
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/g, '');
}

/** Compare signatures without returning as soon as the first byte differs. */
function secureEquals_(left, right) {
  const a = String(left || '');
  const b = String(right || '');
  const length = Math.max(a.length, b.length);
  let difference = a.length ^ b.length;
  for (let index = 0; index < length; index += 1) {
    difference |= (a.charCodeAt(index) || 0) ^ (b.charCodeAt(index) || 0);
  }
  return difference === 0;
}

function createClassSelectionState_(students, method, purpose) {
  const token = putPinSession_(Utilities.getUuid().replace(/-/g, ''), students[0].email, '', method, false);
  return buildClassSelectionState_(students, token, method, purpose);
}

function buildClassSelectionState_(students, token, method, purpose, actionProof, authorizedAction) {
  const settings = getSettings_();
  const checkInView = purpose === 'checkin' || purpose === 'checkling';
  const state = {
    ok: true,
    mode: checkInView ? 'checkin' : 'student',
    recognized: true,
    requiresClassSelection: true,
    appTitle: checkInView ? 'Daily Check-in' : settings.APP_TITLE,
    purpose,
    method,
    pinToken: token,
    studentName: students[0].name,
    serverNow: new Date().toISOString(),
    classes: students
      .map((student) => ({ key: student.key, classPeriod: student.classPeriod }))
      .sort((a, b) => a.classPeriod.localeCompare(b.classPeriod)),
  };
  if (actionProof && authorizedAction) attachStudentAction_(state, actionProof, authorizedAction);
  return state;
}

function selectStudentClass(pinToken, studentKey, purpose, actionProof) {
  const session = readPinSession_(pinToken);
  const student = getStudentByKey_(studentKey);
  if (!student || student.email !== normalizeEmail_(session.email)) {
    throw new Error('Choose one of your own active classes.');
  }
  const method = session.method === 'google' ? 'google' : 'pin';
  let actionSession = null;
  if (actionProof) {
    actionSession = readStudentActionProof_(actionProof);
    if (actionSession.email !== student.email) throw new Error('That PIN proof belongs to a different student.');
    purpose = actionSession.action === GD_STUDENT_ACTIONS.CHECKIN ? 'checkin' : 'pass';
    if (actionSession.key && actionSession.key !== student.key) throw new Error('That PIN proof was issued for a different class.');
    assertStudentActionEligible_(student, actionSession.action);
    if (!actionSession.key) {
      actionProof = withLock_(() => {
        const resolved = consumeStudentActionProof_(actionProof, actionSession.action, student.key);
        assertStudentActionEligible_(resolved.student, actionSession.action);
        return putStudentActionProof_(student.email, student.key, actionSession.action, method);
      }, GD_STUDENT_LOCK_WAIT_MS, 'class selection');
    }
  }
  const nextToken = putPinSession_(pinToken, student.email, student.key, method, session.pinVerified);
  if (purpose === 'checkling') {
    if (!session.pinVerified || method !== 'pin') throw new Error('Enter your PIN to visit your Checkling.');
    return getCheckInState_(student, nextToken, method);
  }
  const next = actionSession
    ? (purpose === 'checkin'
      ? getCheckInState_(student, nextToken, method)
      : getStudentState_(student, nextToken, method))
    : getStudentPinPromptState_(student, nextToken, method, purpose);
  return actionSession ? attachStudentAction_(next, actionProof, actionSession.action) : next;
}

function putStudentActionProof_(email, key, action, identityMethod) {
  const issuedAt = Date.now();
  const nonce = Utilities.getUuid().replace(/-/g, '');
  const normalizedEmail = normalizeEmail_(email);
  const body = encodeTokenPart_(JSON.stringify({
    v: 3,
    nonce,
    email: normalizedEmail,
    key: String(key || ''),
    action: normalizeStudentAction_(action),
    identityMethod: identityMethod === 'google' ? 'google' : 'pin',
    credentialVersion: credentialVersionForEmail_(normalizedEmail),
    iat: issuedAt,
    exp: issuedAt + GD_ACTION_PROOF_SECONDS * 1000,
  }));
  PropertiesService.getScriptProperties().setProperty(`student-action:${nonce}`, String(issuedAt + GD_ACTION_PROOF_SECONDS * 1000));
  return `${body}.${signTokenPart_(body)}`;
}

function readStudentActionProof_(actionProof) {
  const token = String(actionProof || '').trim();
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error('Enter your PIN again for that action.');
  }
  try {
    if (!secureEquals_(signTokenPart_(parts[0]), parts[1])) throw new Error('Bad signature');
    const proof = JSON.parse(decodeTokenPart_(parts[0]));
    if (Number(proof.v) !== 3 || !proof.nonce) throw new Error('Legacy proof');
    if (!proof.exp || Number(proof.exp) < Date.now()) throw new Error('Expired proof');
    const email = normalizeEmail_(proof.email);
    assertCredentialVersion_(email, proof.credentialVersion);
    return {
      nonce: String(proof.nonce),
      email,
      key: String(proof.key || ''),
      action: normalizeStudentAction_(proof.action),
      identityMethod: proof.identityMethod === 'google' ? 'google' : 'pin',
      issuedAt: new Date(Number(proof.iat || 0)),
      expiresAt: new Date(Number(proof.exp || 0)),
    };
  } catch (error) {
    throw new Error('That one-time PIN proof expired or the student PIN changed. Enter the current PIN again.');
  }
}

/**
 * Validate the server-side half of a one-use proof without consuming it yet.
 * Check-in uses this two-phase form so the durable inbox write happens before
 * the proof is deleted. A process interruption can therefore be retried without
 * either losing the arrival or creating a duplicate.
 */
function validateStoredStudentActionProof_(actionProof, expectedAction, studentKey) {
  const proof = readStudentActionProof_(actionProof);
  const action = normalizeStudentAction_(expectedAction);
  if (proof.action !== action) throw new Error('That PIN was entered for a different action. Enter it again.');
  const propertyKey = `student-action:${proof.nonce}`;
  const properties = PropertiesService.getScriptProperties();
  const storedExpiry = Number(properties.getProperty(propertyKey) || 0);
  if (!storedExpiry || storedExpiry < Date.now()) {
    properties.deleteProperty(propertyKey);
    throw new Error('That one-time PIN proof was already used or expired. Enter your PIN again.');
  }

  const student = getStudentByKey_(studentKey || proof.key);
  if (!student || student.email !== proof.email) {
    throw new Error('That PIN proof does not match the selected student.');
  }
  if (proof.key && student.key !== proof.key) throw new Error('That PIN proof was issued for a different class.');
  return {
    student,
    method: proof.identityMethod,
    authorizationMethod: 'PIN',
    authorizedAt: proof.issuedAt,
    requestId: proof.nonce,
    proofPropertyKey: propertyKey,
  };
}

/** Pass and return callers hold the shared lock before consuming a proof. */
function consumeStudentActionProof_(actionProof, expectedAction, studentKey) {
  const resolved = validateStoredStudentActionProof_(actionProof, expectedAction, studentKey);
  PropertiesService.getScriptProperties().deleteProperty(resolved.proofPropertyKey);
  delete resolved.proofPropertyKey;
  return resolved;
}

/** Minimal recognized state before a fresh transaction PIN is supplied. */
function getStudentPinPromptState_(student, pinToken, method, purpose) {
  const settings = getSettings_();
  return {
    ok: true,
    mode: purpose === 'checkin' ? 'checkin' : 'student',
    recognized: true,
    pinRequired: true,
    appTitle: purpose === 'checkin' ? 'Daily Check-in' : settings.APP_TITLE,
    destination: settings.DESTINATION,
    student: { key: student.key, name: student.name, classPeriod: student.classPeriod },
    pinToken: pinToken || '',
    method,
    purpose,
    serverNow: new Date().toISOString(),
  };
}

function resolveStudent_(pinToken, requireFreshPinIdentity) {
  if (pinToken) {
    const session = readPinSession_(pinToken);
    if (requireFreshPinIdentity && !session.pinVerified) {
      throw new Error('Enter your PIN to unlock student details on this page.');
    }
    if (!session.key) throw new Error('Choose your class before continuing.');
    const student = getStudentByKey_(session.key);
    if (!student) throw new Error('That student is no longer active on the roster.');
    if (student.email !== normalizeEmail_(session.email)) throw new Error('That class selection is no longer valid.');
    return { student, method: session.method === 'google' ? 'google' : 'pin' };
  }
  if (requireFreshPinIdentity) throw new Error('Enter your PIN to continue.');
  const settings = getSettings_();
  const email = getActiveEmail_();
  assertSchoolAccount_(email, settings);
  if (!email) throw new Error('Enter your 5- or 6-digit PIN to continue.');
  const students = getStudentsByEmail_(email);
  if (students.length !== 1) {
    throw new Error(students.length > 1
      ? 'Use the 5- or 6-digit PIN for this class.'
      : 'Your school account is not on the active roster. Use your PIN or ask your teacher.');
  }
  return { student: students[0], method: 'google' };
}

function identityTokenForStudent_(pinToken, student) {
  if (!pinToken) return '';
  try {
    const session = readPinSession_(pinToken);
    if (!session.pinVerified || !session.key) return '';
    if (normalizeEmail_(session.email) !== student.email || session.key !== student.key) return '';
    return pinToken;
  } catch (error) {
    return '';
  }
}

/* ------------------------------------------------------------- check-in ---- */

function checkInStatusIsRecorded_(statusValue) {
  return ['CHECKED_IN', 'LATE_PENDING', 'LATE_APPROVED', 'LATE_NO_POINT'].includes(String(statusValue || '').trim().toUpperCase());
}

function checkInStatusIsLate_(statusValue) {
  return String(statusValue || '').trim().toUpperCase().startsWith('LATE_');
}

function checkInStatusCountsForStreak_(statusValue) {
  const status = String(statusValue || '').trim().toUpperCase();
  return status === 'CHECKED_IN' || status === 'LATE_APPROVED';
}

function refreshCheckInState(pinToken) {
  const resolved = resolveStudent_(pinToken, true);
  return getCheckInState_(resolved.student, pinToken || '', resolved.method);
}

/**
 * A browser timeout may hide a successful response. Check-in is idempotent, so
 * the same still-valid signed proof may read back its own already-staged event
 * even after the server-side one-use marker has been consumed.
 */
function validateCheckInSubmissionProof_(actionProof, studentKey) {
  try {
    return validateStoredStudentActionProof_(actionProof, GD_STUDENT_ACTIONS.CHECKIN, studentKey);
  } catch (originalError) {
    const proof = readStudentActionProof_(actionProof);
    if (proof.action !== GD_STUDENT_ACTIONS.CHECKIN) throw originalError;
    const student = getStudentByKey_(studentKey || proof.key);
    if (!student || student.email !== proof.email || (proof.key && proof.key !== student.key)) throw originalError;
    const todayKey = dateKey_(new Date());
    const logicalId = logicalCheckInId_(todayKey, student.key);
    const recorded = readCheckInsIncludingPending_().find((entry) => (
      entry.studentKey === student.key &&
      entry.dateKey === todayKey &&
      (entry.checkInId === proof.nonce || entry.checkInId === logicalId)
    ));
    if (!recorded) throw originalError;
    return {
      student,
      method: proof.identityMethod,
      authorizationMethod: 'PIN',
      authorizedAt: proof.issuedAt,
      requestId: recorded.checkInId,
      alreadyRecorded: recorded,
    };
  }
}

function submitDailyCheckIn(actionProof, studentKey, identityToken) {
  const resolved = validateCheckInSubmissionProof_(actionProof, studentKey);
  const eligibility = assertStudentActionEligible_(resolved.student, GD_STUDENT_ACTIONS.CHECKIN);
  const recorded = resolved.alreadyRecorded || stageCheckIn_(
      resolved.student,
      resolved.method,
      'Fresh PIN verified for this check-in',
      Boolean(eligibility.late),
      resolved.requestId
    );
  if (!resolved.alreadyRecorded) {
    PropertiesService.getScriptProperties().deleteProperty(resolved.proofPropertyKey);
  }
  tryFlushPendingCheckIns_();
  const token = identityTokenForStudent_(identityToken, resolved.student);
  const state = getCheckInState_(resolved.student, token, resolved.method);
  const canonical = state.checkIn || (recorded ? clientCheckIn_(recorded) : null);
  state.actionOutcome = {
    id: canonical && canonical.checkInId ? canonical.checkInId : resolved.requestId,
    kind: canonical && checkInStatusIsLate_(canonical.status) ? 'LATE_CHECK_IN_RECORDED' : 'CHECKED_IN',
  };
  return state;
}

function getCheckInState_(student,pinToken,method) {
  const settings=getSettings_(); const todayKey=dateKey_(new Date()); const todayCheckIns=readCheckInsForDateIncludingPending_(todayKey);
  const checkIn=todayCheckIns.find((entry)=>entry.studentKey===student.key&&checkInStatusIsRecorded_(entry.status));
  const absence=todayCheckIns.find((entry)=>entry.studentKey===student.key&&entry.status==='ABSENT');
  const sessionEligibility=studentActionEligibility_(student,GD_STUDENT_ACTIONS.CHECKIN);
  const summaryMap=readCheckInSummaryMap_();
  // A check-in still waiting in the durable inbox already counts on screen.
  const summary=checkIn?summaryWithStreakEntry_(summaryMap.get(student.key),checkIn):(summaryMap.get(student.key)||emptyCheckInSummary_(student.key));
  const streak=streakFromCheckInSummary_(summary,todayKey,null,classMeetingDaysFromSummaries_(summaryMap,todayCheckIns));
  return {ok:true,mode:'checkin',recognized:true,appTitle:'Daily Check-in',student:{key:student.key,name:student.name,classPeriod:student.classPeriod},
    pinToken:pinToken||'',method,dateKey:todayKey,pointValue:numberSetting_(settings,'CHECKIN_POINT_VALUE',1),checkedIn:Boolean(checkIn),
    lateCheckIn:Boolean(checkIn&&checkInStatusIsLate_(checkIn.status)),lateReviewStatus:checkIn&&checkInStatusIsLate_(checkIn.status)?checkIn.status:'',
    attendanceLocked:Boolean(absence&&!checkIn&&!sessionEligibility.late),priorAbsence:Boolean(absence&&!checkIn),sessionEligibility,
    checkIn:checkIn?clientCheckIn_(checkIn):null,streak,
    checkling:getChecklingState_(student,summary,checkIn,todayKey,streak),serverNow:new Date().toISOString()};
}

/** Optional companion preferences only. Attendance remains the sole authority
 * for points, dates and streaks; the pet never writes an attendance event.
 * No new workbook columns or migration, no browser-local student profile.
 */
function getChecklingState_(student, summary, checkIn, todayKey, officialStreak) {
  try {
    const raw = PropertiesService.getScriptProperties().getProperty(GD_CHECKLING_PREFIX + student.key);
    let saved = null;
    try { saved = raw ? JSON.parse(raw) : null; } catch (error) { /* allow the student to choose again */ }
    const species = ['mochi', 'bolt', 'zee', 'ember'];
    const streak = officialStreak || streakFromCheckInSummary_(summary, todayKey);
    const best = Math.max(0, Number(streak.best) || 0);
    const stages = GD_CHECKLING_STAGES;
    const stage = stages.filter((entry) => best >= entry.min).pop();
    const next = stages.find((entry) => entry.min > best);
    const home = stages.find((entry) => saved && entry.habitat === saved.habitat && best >= entry.min) || stages[0];
    const pet = saved && saved.v === 1 && species.includes(saved.species) && typeof saved.name === 'string'
      ? {species:saved.species, name:saved.name.slice(0,18), habitat:home.habitat} : null;
    return {available:true, pet, stage:stage.label, scale:stage.scale, bestStreak:best,
      nextMilestone:next ? next.min : null, visitedToday:Boolean(checkIn),
      countedToday:Boolean(streak.checkedInToday), protectedDay:Boolean(streak.nonSchoolDayProtected),
      journey:stages.map((entry) => ({label:entry.label, min:entry.min, habitat:entry.habitat,
        home:entry.home, keepsake:entry.keepsake, symbol:entry.symbol, unlocked:best >= entry.min}))};
  } catch (error) {
    // A damaged preference or a property outage must never hide a recorded check-in.
    return {available:false};
  }
}

function saveCheckling(pinToken, species, petName, habitat) {
  return withLock_(() => saveChecklingUnlocked_(pinToken,species,petName,habitat),1000,'checkling-save');
}

function saveChecklingUnlocked_(pinToken, species, petName, habitat) {
  const resolved = resolveStudent_(pinToken, true);
  if (!['mochi', 'bolt', 'zee', 'ember'].includes(species)) throw new Error('Choose one of the four Checklings.');
  if (typeof petName !== 'string') throw new Error('Give your Checkling a name.');
  const name = petName.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
  if (!name) throw new Error('Give your Checkling a name.');
  const current = getCheckInState_(resolved.student, pinToken || '', resolved.method);
  if (!current.checkling.available) throw new Error('Your friend cannot save right now. Your check-in is unaffected.');
  const chosenHome = habitat === undefined ? (current.checkling.pet && current.checkling.pet.habitat) || 'meadow' : habitat;
  const home = current.checkling.journey.find((entry) => entry.habitat === chosenHome);
  if (!home) throw new Error('Choose one of the five Checkling habitats.');
  if (!home.unlocked) throw new Error('That habitat opens at its official school-day streak milestone.');
  const campFounder = pixelCampRow_(resolved.student.key,false);
  if (campFounder.values && campFounder.values[2] !== species) throw new Error('Keep your original camp companion. Choose party friends inside Pixel Camp.');
  PropertiesService.getScriptProperties().setProperty(GD_CHECKLING_PREFIX + resolved.student.key,
    JSON.stringify({v:1, species, name, habitat:home.habitat}));
  return getCheckInState_(resolved.student, pinToken || '', resolved.method);
}

/* Checkaverse bus tickets. Riding the bus prints a short signed ticket the game server checks with the
 * same key. The ticket names no student: an anonymous player ID, the class hour, today's check-in, how many
 * official check-ins the student has, and the Checkling they hatched. No name, PIN or email leaves Check-In.
 * Read only: a ticket never writes attendance and never takes the shared lock except to store the key once.
 */
const GD_CHECKAVERSE_KEY_PROPERTY = 'CHECKAVERSE_TICKET_KEY';
const GD_CHECKAVERSE_TICKET_MS = 2 * 60 * 60 * 1000;
const GD_CHECKAVERSE_URL = 'https://game.grant-desk.com/';
const GD_CHECKAVERSE_KEY_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

/** The key arrives once through the private Settings tab, moves into script properties, and leaves the sheet. */
function checkaverseTicketKey_() {
  const properties = PropertiesService.getScriptProperties();
  const pasted = String(getSettings_().CHECKAVERSE_TICKET_KEY || '').trim();
  if (GD_CHECKAVERSE_KEY_PATTERN.test(pasted)) {
    withLock_(() => {
      gdForget_('settings');
      const again = String(getSettings_().CHECKAVERSE_TICKET_KEY || '').trim();
      if (!GD_CHECKAVERSE_KEY_PATTERN.test(again)) return;
      properties.setProperty(GD_CHECKAVERSE_KEY_PROPERTY, again);
      setSettingValue_('CHECKAVERSE_TICKET_KEY', 'Stored privately');
      SpreadsheetApp.flush();
    }, 5000, 'checkaverse-key');
  }
  const key = String(properties.getProperty(GD_CHECKAVERSE_KEY_PROPERTY) || '');
  if (!GD_CHECKAVERSE_KEY_PATTERN.test(key)) throw new Error('The bus to the Checkaverse is not running yet. Your teacher needs to connect it.');
  return key;
}

/** The same student in the same class always gets the same anonymous ID, and nothing in it leads back to them. */
function checkaversePlayerId_(studentKey) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('checkaverse-player:' + studentKey, ensureSalt_(), Utilities.Charset.UTF_8))
    .replace(/=+$/g, '').slice(0, 22);
}

function getCheckaverseTicket(pinToken) {
  const resolved = resolveStudent_(pinToken, true);
  const student = resolved.student;
  const state = getCheckInState_(student, pinToken || '', resolved.method);
  if (!state.checkling.available) throw new Error('Your Checkling could not load. Try again in a moment.');
  const pet = state.checkling.pet;
  if (!pet) throw new Error('Hatch your Checkling first. Then the bus can take you both.');
  const key = checkaverseTicketKey_();
  const days = {};
  readCheckInsIncludingPending_().forEach((entry) => {
    if (entry.studentKey === student.key && checkInStatusIsRecorded_(entry.status)) days[entry.dateKey] = true;
  });
  const now = Date.now();
  const payload = {
    v: 1, p: checkaversePlayerId_(student.key), h: String(student.classPeriod || '').slice(0, 40), d: state.dateKey,
    c: Boolean(state.checkedIn), n: Object.keys(days).length,
    s: Number(state.streak && state.streak.current) || 0, b: Number(state.streak && state.streak.best) || 0,
    k: {s: pet.species, n: pet.name}, iat: now, exp: now + GD_CHECKAVERSE_TICKET_MS,
    j: Utilities.getUuid().replace(/-/g, '').slice(0, 16),
  };
  const body = encodeTokenPart_(JSON.stringify(payload));
  const signature = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, key, Utilities.Charset.UTF_8)).replace(/=+$/g, '');
  const ticket = body + '.' + signature;
  return {ok: true, url: GD_CHECKAVERSE_URL + '#t=' + ticket, expiresAt: new Date(payload.exp).toISOString()};
}

/* Pixel Camp: private, membership-scoped game saves. No attendance writes. */
const GD_CAMP_HEADERS = ['Membership Key','Revision','Founder','Camp JSON','Previous Camp JSON','Mutation ID','Updated At'];
function pixelCampRow_(studentKey, create) {
  const book = getSpreadsheet_();
  let sheet = book.getSheetByName('Checkling Camps');
  if (!sheet && create) {
    sheet = book.insertSheet('Checkling Camps');
    sheet.getRange(1,1,1,GD_CAMP_HEADERS.length).setValues([GD_CAMP_HEADERS]);
    sheet.setFrozenRows(1);
  }
  if (!sheet) return {sheet:null,row:0,values:null};
  const headers = sheet.getRange(1,1,1,GD_CAMP_HEADERS.length).getValues()[0];
  if (headers.some((value,index) => value !== GD_CAMP_HEADERS[index])) throw new Error('Camp storage needs teacher review. Your saved camp has not been replaced.');
  const keys = sheet.getLastRow() > 1 ? sheet.getRange(2,1,sheet.getLastRow()-1,1).getValues() : [];
  const matches = keys.map((values,index) => ({key:values[0],row:index+2})).filter(entry => entry.key === studentKey);
  if (matches.length > 1) throw new Error('Camp storage needs teacher review. Your saved camp has not been replaced.');
  return {sheet,row:matches.length ? matches[0].row : 0,values:matches.length ? sheet.getRange(matches[0].row,1,1,GD_CAMP_HEADERS.length).getValues()[0] : null};
}
function pixelCampSnapshot_(student, token, found) {
  const official = getCheckInState_(student,token,'pin');
  if (!official.checkling.available) throw new Error('Your companion could not load. Try again before opening camp.');
  const pet = official.checkling.pet;
  if (!pet) throw new Error('Hatch your Checkling on the Check-In screen before opening camp.');
  const raw = found.values ? JSON.parse(found.values[3]) : null;
  const camp = raw ? sanitizePixelCamp_(raw) : initialPixelCamp_();
  const founder = found.values ? found.values[2] : pet ? pet.species : camp.selected;
  if (!['mochi','bolt','zee','ember'].includes(founder)) throw new Error('Camp founder needs teacher review.');
  if (pet && pet.species !== founder) throw new Error('Your companion and camp need teacher review. Neither has been replaced.');
  if (pet) camp.pets[founder].nickname = pet.name;
  if (!found.values) camp.selected = founder;
  return {revision:found.values ? Number(found.values[1]) : 0,camp,founder,formats:[1,2,3],access:pixelCampAccess_(),
    school:{companion:official.checkling,streak:official.streak,checkedIn:official.checkedIn}};
}
function pixelCampAccess_() {
  // Missing in older workbooks means open. Any explicit FALSE pauses this workbook only.
  return {open: String(getSettings_().PIXEL_CAMP_OPEN || '').toUpperCase() !== 'FALSE'};
}
function assertPixelCampOpen_() {
  if (!pixelCampAccess_().open) throw new Error('Your teacher has paused Pixel Camp. Save a file of any unconfirmed progress, then return to Check-In.');
}
function getPixelCampAccess(pinToken) {
  resolveStudent_(pinToken,true);
  return pixelCampAccess_();
}
function teacherSetPixelCampOpen(open, clientContract) {
  const teacher = getActiveEmail_();
  assertTeacher_(teacher,getSettings_()); assertTeacherClient_(clientContract);
  if (typeof open !== 'boolean') throw new Error('Choose pause or resume for Pixel Camp.');
  return withLock_(() => {
    gdForget_('settings');
    assertTeacher_(getActiveEmail_(),getSettings_()); assertTeacherClient_(clientContract);
    const before = pixelCampAccess_();
    if (before.open === open) return before;
    try {
      setSettingValue_('PIXEL_CAMP_OPEN',open ? 'TRUE' : 'FALSE');
      auditTeacherAction_(teacher,{email:'',name:'Pixel Camp',classPeriod:'All classes'},'PIXEL_CAMP_ACCESS_CHANGED',[],open ? 'School camp resumed' : 'School camp paused','');
      SpreadsheetApp.flush();
    } catch (error) {
      setSettingValue_('PIXEL_CAMP_OPEN',before.open ? 'TRUE' : 'FALSE');
      SpreadsheetApp.flush();
      throw new Error('Camp access could not be confirmed. The previous setting was restored. Refresh before trying again.');
    }
    return pixelCampAccess_();
  },1000,'pixel-camp-access');
}
function getPixelCamp(pinToken) {
  const resolved = resolveStudent_(pinToken,true);
  assertPixelCampOpen_();
  return pixelCampSnapshot_(resolved.student,pinToken,pixelCampRow_(resolved.student.key,false));
}
function savePixelCamp(pinToken, expectedRevision, mutationId, rawCamp) {
  // Bound input before taking the shared lock. All identity decisions repeat inside it.
  const camp = sanitizePixelCamp_(rawCamp);
  if (!Number.isInteger(expectedRevision) || expectedRevision < 0 || !/^[a-f0-9]{32}$/.test(mutationId || '')) throw new Error('Refresh camp before saving.');
  resolveStudent_(pinToken,true);
  return withLock_(() => {
    const resolved = resolveStudent_(pinToken,true);
    const found = pixelCampRow_(resolved.student.key,false);
    if (found.values && found.values[5] === mutationId) return pixelCampSnapshot_(resolved.student,pinToken,found);
    // A committed retry above must still be acknowledged after the teacher pauses.
    gdForget_('settings');
    assertPixelCampOpen_();
    const revision = found.values ? Number(found.values[1]) : 0;
    if (revision !== expectedRevision) throw new Error('This camp changed on another screen. Save your file, then reopen camp to load the latest school save.');
    const snapshot = pixelCampSnapshot_(resolved.student,pinToken,found);
    const founder = snapshot.founder;
    const previousPet = snapshot.school.companion.pet;
    // Keep the existing Checkling's exact name and earned habitat authoritative.
    // The game names its other party members; the original is edited in Check-In.
    if (previousPet) camp.pets[founder].nickname = previousPet.name;
    const target = found.sheet ? found : pixelCampRow_(resolved.student.key,true);
    const row = target.row || target.sheet.getLastRow()+1;
    if (row > target.sheet.getMaxRows()) target.sheet.insertRowsAfter(target.sheet.getMaxRows(),Math.max(100,row-target.sheet.getMaxRows()));
    const values = [resolved.student.key,revision+1,founder,JSON.stringify(camp),found.values ? found.values[3] : '',mutationId,new Date().toISOString()];
    target.sheet.getRange(row,1,1,GD_CAMP_HEADERS.length).setValues([values]);
    SpreadsheetApp.flush();
    return {revision:revision+1,camp,founder,access:pixelCampAccess_(),school:snapshot.school};
  },1000,'pixel-camp-save');
}
function initialPixelCamp_() {
  const pets = {};
  ['mochi','bolt','zee','ember'].forEach(id => { pets[id] = {nickname:'',food:70,energy:80,clean:75,joy:65,bond:0,discoveries:[],memories:[],care:[],battles:0}; });
  return {format:'checklings-first-trail',version:1,selected:'mochi',stop:0,weather:'sun',quiet:false,decor:[],equipped:'',pets,revision:0};
}
/* Pixel Camp 5 uses version 2; Pixel Camp 6 adds bounded journeys and workshop fields in version 3.
   Preserve the submitted version. The current website gates newer controls on advertised formats. */
const GD_CAMP_CURIOS = ['acorn','pinecone','fern','mushroom','nest','clover','holeystone','frog','gear','quill','key','dragonfly','snailshell','firefly','geode','starbottle'];
function sanitizePixelCamp_(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || JSON.stringify(raw).length > 40000 || raw.format !== 'checklings-first-trail' || (raw.version !== 1 && raw.version !== 2 && raw.version !== 3)) throw new Error('Choose a valid Pixel Camp save.');
  const v2 = raw.version >= 2;
  const s = initialPixelCamp_(), ids = ['mochi','bolt','zee','ember'];
  s.version = raw.version;
  const clean = (value,max) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g,'').slice(0,max) : '';
  const num = (v,def,min,max) => Number.isFinite(v) ? Math.max(min,Math.min(max,Math.round(v))) : def;
  s.selected = ids.includes(raw.selected) ? raw.selected : 'mochi';
  s.stop = num(raw.stop,0,0,2); s.weather = ['sun','rain','dusk'].includes(raw.weather) ? raw.weather : 'sun';
  s.quiet = raw.quiet === true; s.revision = num(raw.revision,0,0,1000000);
  ids.forEach(id => {
    const p = raw.pets && raw.pets[id], q = s.pets[id];
    if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('The camp save is missing a founder.');
    q.nickname = clean(p.nickname,24);
    ['food','energy','clean','joy','bond'].forEach(key => { q[key] = num(p[key],q[key],0,100); });
    q.battles = num(p.battles,0,0,v2 ? 3 : 1);
    q.discoveries = Array.isArray(p.discoveries) ? [...new Set(p.discoveries.filter(x => Number.isInteger(x) && x >= 0 && x < 3))] : [];
    q.care = Array.isArray(p.care) ? [...new Set(p.care.filter(x => ['feed','play','rest','clean','observe'].includes(x)))] : [];
    q.memories = Array.isArray(p.memories) ? p.memories.filter(x => x && typeof x.id === 'string' && typeof x.text === 'string').slice(-24).map(x => ({id:clean(x.id,60),text:clean(x.text,200)})) : [];
  });
  const stamps = ids.reduce((n,id) => n+s.pets[id].discoveries.length+s.pets[id].battles,0);
  const costs = v2 ? {planter:3,lantern:6,pennants:9,shelf:12,campfire:16,chimes:20} : {planter:3,lantern:6,pennants:9};
  s.decor = Array.isArray(raw.decor) ? [...new Set(raw.decor.filter(id => Object.prototype.hasOwnProperty.call(costs,id) && stamps >= costs[id]))] : [];
  s.equipped = s.decor.includes(raw.equipped) ? raw.equipped : '';
  if (v2) {
    const day = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    s.curios = Array.isArray(raw.curios) ? [...new Set(raw.curios.filter(id => GD_CAMP_CURIOS.includes(id)))] : [];
    const f = raw.forage && typeof raw.forage === 'object' && !Array.isArray(raw.forage) ? raw.forage : {};
    s.forage = {day:day(f.day) ? f.day : '',taken:day(f.day) && Array.isArray(f.taken) ? [...new Set(f.taken.filter(x => Number.isInteger(x) && x >= 0 && x < 3))] : []};
  }
  if (raw.version === 3) {
    s.journeys = {}; s.materials = {};
    ids.forEach(id => { s.journeys[id] = num(raw.journeys && raw.journeys[id],0,0,3); });
    ['wood','stone','fiber'].forEach(id => { s.materials[id] = num(raw.materials && raw.materials[id],0,0,99); });
    const recipes = {seedbox:'',toolkit:'',starchart:'',hearth:'',gardenbench:'mochi',waterclock:'bolt',observatory:'zee',teatable:'ember'};
    s.crafted = Array.isArray(raw.crafted) ? [...new Set(raw.crafted.filter(id => Object.prototype.hasOwnProperty.call(recipes,id) && (!recipes[id] || s.journeys[recipes[id]] === 3)))] : [];
    s.equippedCraft = s.crafted.includes(raw.equippedCraft) ? raw.equippedCraft : '';
  }
  return s;
}

function checkInLogicalKey_(checkIn) {
  return `${String(checkIn && checkIn.dateKey || '')}::${String(checkIn && checkIn.studentKey || '')}`;
}

function logicalCheckInId_(dateKey, studentKey) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    `checkin:${String(dateKey || '')}:${String(studentKey || '')}`,
    Utilities.Charset.UTF_8
  );
  return `CI-${String(dateKey || '').replace(/-/g, '')}-${Utilities.base64EncodeWebSafe(bytes).replace(/=+$/g, '').slice(0, 22)}`;
}

function pendingCheckInPropertyKey_(dateKey, studentKey) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    `${String(dateKey || '')}:${String(studentKey || '')}`,
    Utilities.Charset.UTF_8
  );
  return `${GD_PENDING_CHECKIN_PREFIX}${Utilities.base64EncodeWebSafe(bytes).replace(/=+$/g, '').slice(0, 43)}`;
}

function pendingCheckInFromProperty_(propertyKey, rawValue) {
  try {
    const value = JSON.parse(String(rawValue || ''));
    const checkInTime = toDateOrNull_(value.checkInTime);
    const entry = {
      row: 0,
      checkInId: String(value.checkInId || ''),
      dateKey: normalizeDateKey_(value.dateKey),
      checkInTime,
      studentEmail: normalizeEmail_(value.studentEmail),
      studentName: String(value.studentName || ''),
      classPeriod: String(value.classPeriod || ''),
      studentKey: rosterKey_(value.studentEmail, value.classPeriod),
      method: String(value.method || ''),
      point: Number(value.point || 0),
      status: String(value.status || ''),
      note: String(value.note || ''),
      pendingPropertyKey: String(propertyKey || ''),
    };
    if (Number(value.v) !== 1 || !entry.checkInId || !entry.dateKey || !entry.checkInTime ||
        !entry.studentEmail || !entry.classPeriod || !checkInStatusIsRecorded_(entry.status)) return null;
    if (pendingCheckInPropertyKey_(entry.dateKey, entry.studentKey) !== entry.pendingPropertyKey) return null;
    return entry;
  } catch (error) {
    return null;
  }
}

function readPendingCheckIns_() {
  return gdMemo_('pending-checkins', () => {
    const properties = PropertiesService.getScriptProperties().getProperties();
    return Object.entries(properties)
      .filter(([key]) => key.startsWith(GD_PENDING_CHECKIN_PREFIX))
      .map(([key, value]) => pendingCheckInFromProperty_(key, value))
      .filter(Boolean);
  });
}

function readCheckInsIncludingPending_() {
  const combined = readCheckIns_().slice();
  const recorded = new Set(
    combined.filter((entry) => checkInStatusIsRecorded_(entry.status)).map(checkInLogicalKey_)
  );
  readPendingCheckIns_()
    .slice()
    .sort((a, b) => a.checkInTime - b.checkInTime)
    .forEach((entry) => {
      const key = checkInLogicalKey_(entry);
      if (recorded.has(key)) return;
      combined.push(entry);
      recorded.add(key);
    });
  return combined;
}

/**
 * Save one student's arrival under a student/date-specific property key. Each
 * device writes a different property, so the class no longer queues behind one
 * spreadsheet append. A repeat submission for the same class and date returns
 * the first durable event instead of creating another one.
 */
function stageCheckIn_(student, method, note, lateOverride, requestId) {
  const now = new Date();
  const todayKey = dateKey_(now);
  const persistedToday = readCheckInsForDate_(todayKey).filter((entry) => entry.studentKey === student.key);
  const persisted = persistedToday.find((entry) => checkInStatusIsRecorded_(entry.status));
  if (persisted) return persisted;

  const staged = readPendingCheckIns_().find((entry) => (
    entry.dateKey === todayKey && entry.studentKey === student.key
  ));
  if (staged) return staged;

  const late = Boolean(lateOverride);
  const absence = persistedToday.find((entry) => entry.status === 'ABSENT');
  if (absence && !late) {
    throw new Error('Your attendance needs a teacher update today. Ask your teacher to mark you here.');
  }

  const settings = getSettings_();
  const session = getClassSession_(student, now);
  const point = late ? 0 : numberSetting_(settings, 'CHECKIN_POINT_VALUE', 1);
  const status = late ? 'LATE_PENDING' : 'CHECKED_IN';
  const lateDetail = late
    ? `Late sign-in after the ${session.checkInWindowMinutes}-minute on-time window; teacher point review pending`
    : '';
  const entry = {
    row: 0,
    checkInId: logicalCheckInId_(todayKey, student.key),
    dateKey: todayKey,
    checkInTime: now,
    studentEmail: student.email,
    studentName: student.name,
    classPeriod: student.classPeriod,
    studentKey: student.key,
    method,
    point,
    status,
    note: [String(note || '').trim(), lateDetail].filter(Boolean).join(' · ').slice(0, 300),
  };
  const propertyKey = pendingCheckInPropertyKey_(todayKey, student.key);
  const properties = PropertiesService.getScriptProperties();
  const concurrent = pendingCheckInFromProperty_(propertyKey, properties.getProperty(propertyKey));
  if (concurrent) return concurrent;
  properties.setProperty(propertyKey, JSON.stringify({
    v: 1,
    checkInId: entry.checkInId,
    dateKey: entry.dateKey,
    checkInTime: entry.checkInTime.toISOString(),
    studentEmail: entry.studentEmail,
    studentName: entry.studentName,
    classPeriod: entry.classPeriod,
    method: entry.method,
    point: entry.point,
    status: entry.status,
    note: entry.note,
  }));
  entry.pendingPropertyKey = propertyKey;
  gdForget_('pending-checkins');
  updateCheckInOperationalIndex_(entry);
  return entry;
}

function checkInEntryRow_(entry) {
  return [
    entry.checkInId,
    entry.dateKey,
    entry.checkInTime,
    entry.studentEmail,
    entry.studentName,
    entry.classPeriod,
    entry.method,
    entry.point,
    entry.status,
    entry.note,
  ];
}

/** Must be called while the shared script lock is held. */
function clearConflictingAbsenceForCheckIn_(checkIn, existingEntries) {
  if (!checkIn || !checkIn.studentKey || !checkIn.dateKey) return false;
  const absence = (existingEntries || []).find((entry) => (
    entry.status === 'ABSENT'
    && entry.dateKey === checkIn.dateKey
    && entry.studentKey === checkIn.studentKey
  ));
  if (!absence) return false;
  clearAbsentEntry_(
    absence,
    checkInStatusIsLate_(checkIn.status)
      ? 'Cleared when late student check-in was recorded'
      : 'Cleared when student check-in was recorded'
  );
  absence.status = 'CLEARED';
  return true;
}

function flushPendingCheckInsLocked_() {
  const pending=readPendingCheckIns_().slice().sort((a,b)=>a.dateKey.localeCompare(b.dateKey)||a.checkInTime-b.checkInTime);
  if(!pending.length){ PropertiesService.getScriptProperties().deleteProperty(GD_CHECKIN_FLUSH_ERROR_PROPERTY); return {written:0,deduplicated:0}; }

  const existing=[];
  [...new Set(pending.map((entry)=>entry.dateKey))].forEach((dateKey)=>existing.push(...readCheckInsForDate_(dateKey)));
  const existingByLogicalKey=new Map(
    existing
      .filter((entry)=>checkInStatusIsRecorded_(entry.status))
      .map((entry)=>[checkInLogicalKey_(entry),entry])
  );
  const recorded=new Set(existingByLogicalKey.keys());
  const toWrite=[];
  const deduplicatedCanonical=[];

  pending.forEach((entry)=>{
    const key=checkInLogicalKey_(entry);
    if(recorded.has(key)){
      const canonical=existingByLogicalKey.get(key);
      if(canonical) deduplicatedCanonical.push(canonical);
      return;
    }
    toWrite.push(entry);
    recorded.add(key);
  });

  if(toWrite.length){
    const sheet=getSpreadsheet_().getSheetByName(GD_SHEETS.CHECKINS); const startRow=sheet.getLastRow()+1;
    ensureRowCapacity_(sheet,startRow+toWrite.length-1);
    sheet.getRange(startRow,1,toWrite.length,GD_HEADERS.CHECKINS.length).setValues(toWrite.map(checkInEntryRow_));
    SpreadsheetApp.flush();
    toWrite.forEach((entry) => {
      clearConflictingAbsenceForCheckIn_(entry, existing);
      updateCheckInOperationalIndex_(entry);
    });
  }

  // A prior attempt can commit the authoritative Sheet row and then fail while
  // updating the secondary streak/late-review index. Do not discard the
  // durable inbox entry until the canonical persisted row has repaired that
  // secondary index too.
  deduplicatedCanonical.forEach((entry) => {
    clearConflictingAbsenceForCheckIn_(entry, existing);
    updateCheckInOperationalIndex_(entry);
  });

  const properties=PropertiesService.getScriptProperties();
  pending.forEach((entry)=>properties.deleteProperty(entry.pendingPropertyKey));
  properties.deleteProperty(GD_CHECKIN_FLUSH_ERROR_PROPERTY);
  gdForget_('pending-checkins');
  gdForget_('checkins');
  return {written:toWrite.length,deduplicated:pending.length-toWrite.length};
}

/** Try once without waiting. A busy pass transaction leaves the inbox intact. */
function tryFlushPendingCheckIns_() {
  // Teacher/student refreshes should not touch the shared transaction lock
  // unless the durable Check-In inbox actually contains work.
  if (!readPendingCheckIns_().length) return { written: 0, deduplicated: 0, idle: true };
  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(1)) return { written: 0, deferred: true };
  } catch (error) {
    return { written: 0, deferred: true };
  }
  try {
    gdClearMemo_();
    return flushPendingCheckInsLocked_();
  } catch (error) {
    return { written: 0, deferred: true };
  } finally {
    gdClearMemo_();
    lock.releaseLock();
  }
}

function getPendingCheckInSummary_(){
  const pending=readPendingCheckIns_(); const oldest=pending.map((entry)=>entry.checkInTime).filter(Boolean).sort((a,b)=>a-b)[0]||null;
  let lastError=null; try{lastError=JSON.parse(PropertiesService.getScriptProperties().getProperty(GD_CHECKIN_FLUSH_ERROR_PROPERTY)||'null');}catch(error){lastError=null;}
  return {pendingCount:pending.length,oldestAt:isoOrEmpty_(oldest),
    delayed:Boolean(oldest&&Date.now()-oldest.getTime()>=GD_CHECKIN_INBOX_STALE_MS),lastError};
}

function recordCheckIn_(student,method,note,lateOverride){
  const todayKey=dateKey_(new Date());
  const todayEntries=readCheckInsForDate_(todayKey).filter((entry)=>entry.studentKey===student.key);
  const existing=todayEntries.find((entry)=>checkInStatusIsRecorded_(entry.status));
  const absence=todayEntries.find((entry)=>entry.status==='ABSENT');
  if(existing)return existing;
  const settings=getSettings_(); const session=method==='teacher'?null:getClassSession_(student); const late=method!=='teacher'&&Boolean(lateOverride);
  if(absence&&method!=='teacher'&&!late) throw new Error('Your attendance needs a teacher update today. Ask your teacher to mark you here.');
  if(absence&&method==='teacher') clearAbsentEntry_(absence,`Cleared when ${method} check-in was recorded`);
  const point=late?0:numberSetting_(settings,'CHECKIN_POINT_VALUE',1); const status=late?'LATE_PENDING':'CHECKED_IN';
  const lateDetail=late?`Late sign-in after the ${session.checkInWindowMinutes}-minute on-time window; teacher point review pending`:'';
  const row=[Utilities.getUuid(),todayKey,new Date(),student.email,student.name,student.classPeriod,method,point,status,
    [String(note||'').trim(),lateDetail].filter(Boolean).join(' · ').slice(0,300)];
  const sheet=getSpreadsheet_().getSheetByName(GD_SHEETS.CHECKINS); ensureRowCapacity_(sheet,sheet.getLastRow()+1); sheet.appendRow(row); gdForget_('checkins');
  const entry={checkInId:row[0],dateKey:row[1],checkInTime:row[2],studentEmail:row[3],studentName:row[4],classPeriod:row[5],
    studentKey:rosterKey_(row[3],row[5]),method:row[6],point:row[7],status:row[8],note:row[9]};
  updateCheckInOperationalIndex_(entry); return entry;
}

function recordAbsence_(student,teacher){
  const todayKey=dateKey_(new Date()); const todayEntries=readCheckInsForDate_(todayKey).filter((entry)=>entry.studentKey===student.key);
  if(todayEntries.some((entry)=>checkInStatusIsRecorded_(entry.status))) throw new Error(`${student.name} already has a check-in recorded today.`);
  const existing=todayEntries.find((entry)=>entry.status==='ABSENT'); if(existing)return existing;
  const row=[Utilities.getUuid(),todayKey,new Date(),student.email,student.name,student.classPeriod,'teacher',0,'ABSENT',
    `Marked absent by ${teacher}`.slice(0,300)];
  const sheet=getSpreadsheet_().getSheetByName(GD_SHEETS.CHECKINS); ensureRowCapacity_(sheet,sheet.getLastRow()+1); sheet.appendRow(row); gdForget_('checkins');
  const entry={checkInId:row[0],dateKey:row[1],checkInTime:row[2],studentEmail:row[3],studentName:row[4],classPeriod:row[5],
    studentKey:rosterKey_(row[3],row[5]),method:row[6],point:row[7],status:row[8],note:row[9]};
  updateCheckInOperationalIndex_(entry); return entry;
}

function clearAbsentEntry_(entry, detail) {
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.CHECKINS);
  const existingNote = String(entry.note || '').trim();
  const nextNote = [existingNote, String(detail || '').trim()].filter(Boolean).join(' · ').slice(0, 300);
  sheet.getRange(entry.row, 9, 1, 2).setValues([['CLEARED', nextNote]]);
  gdForget_('checkins');
}

/* ----------------------------------------------------------- hall pass ---- */

function refreshStudentState(pinToken) {
  const resolved = resolveStudent_(pinToken, true);
  expireClassQueuesIfNeeded_();
  return getStudentState_(resolved.student, pinToken || '', resolved.method);
}

function joinPassQueue() {
  throw new Error('This page is out of date. Reload it, then enter your PIN once to request the bathroom.');
}

function leavePassQueue(pinToken) {
  const resolved = resolveStudent_(pinToken, true);
  withLock_(() => {
    closeWaitingQueueForEmail_(resolved.student.email, 'CANCELLED', 'Student left the line');
    settleWaitingQueue_();
  });
  return getStudentState_(resolved.student, pinToken || '', resolved.method);
}

function startPass() {
  throw new Error('This page is out of date. Reload it, then enter your PIN once to request the bathroom.');
}

function requestBathroomPass(actionProof, studentKey, identityToken) {
  let resolved = null;
  let outcome = null;
  withLock_(() => {
    resolved = consumeStudentActionProof_(actionProof, GD_STUDENT_ACTIONS.PASS_REQUEST, studentKey);
    assertStudentActionEligible_(resolved.student, GD_STUDENT_ACTIONS.PASS_REQUEST);
    expirePreviousDayPassesIfDue_();
    outcome = createBathroomRequest_(resolved);
  }, GD_STUDENT_LOCK_WAIT_MS, 'bathroom request');
  const token = identityTokenForStudent_(identityToken, resolved.student);
  return getStudentState_(resolved.student, token, resolved.method, {
    includeEvidence: outcome.kind === 'STARTED' || outcome.kind === 'BLOCKED',
    actionOutcome: { ...outcome, id: resolved.requestId },
  });
}

function returnPass(actionProof, studentKey, identityToken) {
  let resolved = null;
  let closeResult = null;
  withLock_(() => {
    resolved = consumeStudentActionProof_(actionProof, GD_STUDENT_ACTIONS.RETURN, studentKey);
    expirePreviousDayPassesIfDue_();
    closeResult = closePassForStudent_(
      resolved.student.email,
      resolved.student.email,
      'Fresh PIN verified for this return'
    );
    if (!closeResult) throw new Error('No current active pass was found for this student.');
    settleWaitingQueue_();
  }, GD_STUDENT_LOCK_WAIT_MS, 'pass return');
  const token = identityTokenForStudent_(identityToken, resolved.student);
  return getStudentState_(resolved.student, token, resolved.method, {
    includeEvidence: true,
    actionOutcome: {
      id: resolved.requestId,
      kind: closeResult.countable ? 'RETURNED_COUNTABLE' : 'RETURNED_NON_COUNTABLE',
      message: closeResult.countable
        ? 'Your return was recorded.'
        : `This trip lasted under ${GD_MIN_COUNTABLE_PASS_SECONDS.toFixed(1)} seconds, so it remains in the audit but does not use a pass.`,
    },
  });
}

function createBathroomRequest_(authorization) {
  const student = authorization.student;
  assertStudentActionEligible_(student, GD_STUDENT_ACTIONS.PASS_REQUEST);
  settleWaitingQueue_();
  let snapshot = getPassSnapshot_();
  reapExpiredQueue_(snapshot.expiredQueue);
  if (snapshot.expiredQueue.length) snapshot = getPassSnapshot_();
  if (snapshot.active.some((pass) => pass.studentEmail === student.email)) {
    return { kind: 'ALREADY_ACTIVE', message: 'This student already has an active pass.' };
  }
  const existingQueue = snapshot.queue.find((entry) => entry.studentEmail === student.email);
  if (existingQueue) {
    return { kind: 'QUEUED', queueId: existingQueue.queueId, message: 'The existing bathroom request is still in line.' };
  }

  const allowance = getStudentPassAllowance_(student, snapshot.settings, snapshot.log);
  if (allowance.blocked) {
    return { kind: 'BLOCKED', message: allowanceMessage_(allowance), blockedReason: allowance.blockedReason };
  }

  if (snapshot.openSlots > 0 && snapshot.queue.length === 0) {
    assertStudentActionEligible_(student, GD_STUDENT_ACTIONS.PASS_REQUEST);
    const passId = appendPassForStudent_(student, snapshot.settings, authorization);
    return { kind: 'STARTED', passId, message: 'Bathroom pass started.' };
  }

  const queueId = Utilities.getUuid();
  assertStudentActionEligible_(student, GD_STUDENT_ACTIONS.PASS_REQUEST);
  getSpreadsheet_().getSheetByName(GD_SHEETS.QUEUE).appendRow([
    queueId,
    student.email,
    student.name,
    student.classPeriod,
    new Date(),
    'WAITING',
    '',
    '',
    authorization.requestId,
    authorization.authorizationMethod,
    authorization.authorizedAt,
    authorization.method,
  ]);
  gdForget_('queue');
  return { kind: 'QUEUED', queueId, message: 'Bathroom request verified and placed in line automatically.' };
}

function appendPassForStudent_(student, settings, authorization) {
  const passId = Utilities.getUuid();
  getSpreadsheet_().getSheetByName(GD_SHEETS.LOG).appendRow([
    passId,
    student.email,
    student.name,
    student.classPeriod,
    settings.DESTINATION,
    new Date(),
    '',
    '',
    authorization.method,
    'OUT',
    '',
    '',
    'PROVISIONAL',
    'Active pass; final duration is not known yet',
    new Date(),
    authorization.authorizationMethod,
    authorization.authorizedAt,
    authorization.requestId,
    '',
    '',
    '',
  ]);
  gdForget_('passlog');
  return passId;
}

/** Promote already PIN-verified requests without asking for a second PIN. */
function settleWaitingQueue_() {
  const promoted = [];
  for (let guard = 0; guard < 200; guard += 1) {
    let snapshot = getPassSnapshot_();
    if (snapshot.expiredQueue.length) {
      reapExpiredQueue_(snapshot.expiredQueue);
      continue;
    }
    if (!snapshot.openSlots || !snapshot.queue.length) break;
    const entry = snapshot.queue[0];
    const student = getStudentByKey_(entry.studentKey);
    if (!student || student.email !== entry.studentEmail) {
      closeQueueRow_(entry.row, 'INELIGIBLE', 'Roster membership is no longer active');
      continue;
    }
    if (snapshot.active.some((pass) => pass.studentEmail === student.email)) {
      closeQueueRow_(entry.row, 'STARTED', 'An active pass already exists for this student');
      continue;
    }
    const eligibility = studentActionEligibility_(student, GD_STUDENT_ACTIONS.PASS_REQUEST);
    if (!eligibility.allowed) {
      closeQueueRow_(entry.row, eligibility.blockReason === 'CLASS_ENDED' ? 'CLASS_ENDED' : 'INELIGIBLE', eligibility.blockReason || 'Teacher review required');
      continue;
    }
    const allowance = getStudentPassAllowance_(student, snapshot.settings, snapshot.log);
    if (allowance.blocked) {
      closeQueueRow_(entry.row, 'INELIGIBLE', `No longer eligible: ${allowance.blockedReason || 'pass policy changed'}`);
      continue;
    }
    assertStudentActionEligible_(student, GD_STUDENT_ACTIONS.PASS_REQUEST);
    const passId = appendPassForStudent_(student, snapshot.settings, {
      method: entry.identityMethod || 'pin',
      authorizationMethod: entry.authorizationMethod || 'PIN',
      authorizedAt: entry.authorizedAt || entry.joinedAt,
      requestId: entry.requestId || entry.queueId,
    });
    closeQueueRow_(entry.row, 'STARTED', 'Verified bathroom request advanced automatically');
    promoted.push(passId);
  }
  return promoted;
}

function getStudentState_(student, pinToken, method, options) {
  const detail = options || {};
  const snapshot = getPassSnapshot_();
  const settings = snapshot.settings;
  const ownPass = snapshot.active.find((pass) => pass.studentEmail === student.email) || null;
  const queue = snapshot.queue;
  const queueIndex = queue.findIndex((entry) => entry.studentEmail === student.email);
  const allowance = getStudentPassAllowance_(student, settings, snapshot.log);
  const eligibility = studentActionEligibility_(student, GD_STUDENT_ACTIONS.PASS_REQUEST);
  const openSlots = snapshot.openSlots;
  const passAvailable = Boolean(ownPass) || (eligibility.allowed && !allowance.blocked && (
    queueIndex >= 0 ? queueIndex < openSlots : queue.length === 0 && openSlots > 0
  ));
  const state = {
    ok: true,
    mode: 'student',
    recognized: true,
    appTitle: settings.APP_TITLE,
    destination: settings.DESTINATION,
    student: { key: student.key, name: student.name, classPeriod: student.classPeriod },
    pinToken: pinToken || '',
    method,
    ownPass: ownPass ? studentPassView_(ownPass) : null,
    passAvailable,
    queuePosition: queueIndex >= 0 ? queueIndex + 1 : 0,
    queueLength: queue.length,
    queuedAt: queueIndex >= 0 ? isoOrEmpty_(queue[queueIndex].joinedAt) : '',
    canJoinQueue: !ownPass && queueIndex < 0 && !allowance.blocked && eligibility.allowed,
    sessionEligibility: eligibility,
    passAllowance: studentAllowanceView_(allowance, Boolean(detail.includeEvidence)),
    lateAfterMinutes: numberSetting_(settings, 'LATE_AFTER_MINUTES', 10),
    serverNow: new Date().toISOString(),
  };
  if (detail.actionOutcome) state.actionOutcome = detail.actionOutcome;
  return state;
}

function getPassSnapshot_(options) {
  const settings = getSettings_();
  const log = options && options.fullLog ? readPassLog_() : readRecentPassLog_(passLogRecentCutoff_(settings));
  const todayKey = dateKey_(new Date());
  // A missed return from a prior school day must never consume today's only
  // pass slot. Daily cleanup converts these rows to ROLLED_OVER for the audit
  // trail, while this date guard keeps the room usable even if the trigger is
  // delayed or fails before the first student arrives.
  const active = log.filter((pass) => (
    pass.status === 'OUT' && safeDateKey_(pass.outDate) === todayKey
  ));
  const currentPeriod = currentScheduledPeriod_();
  const capacityActive = active.filter((pass) => passBlocksCurrentCapacity_(pass));
  const maxActive = Math.max(1, Math.round(numberSetting_(settings, 'MAX_ACTIVE_PASSES', 1)));
  const openSlots = Math.max(0, maxActive - capacityActive.length);
  const queueState = readWaitingQueue_(settings, openSlots);
  return {
    settings,
    log,
    active,
    capacityActive,
    currentPeriod,
    maxActive,
    openSlots,
    queue: queueState.live,
    expiredQueue: queueState.expired,
  };
}

/** Waiting line, oldest verified bathroom request first. */
function readWaitingQueue_(settings, openSlots) {
  const maxWaitMs = Math.max(1, numberSetting_(settings, 'QUEUE_MAX_WAIT_MINUTES', 20)) * 60000;
  const now = Date.now();
  const entries = readPassQueue_()
    .filter((entry) => entry.status === 'WAITING')
    .sort((a, b) => a.joinedAt - b.joinedAt || a.row - b.row);

  const live = [];
  const expired = [];
  entries.forEach((entry) => {
    const student = getStudentByKey_(entry.studentKey);
    const session = getClassSession_(student || { classPeriod: entry.classPeriod });
    if (safeDateKey_(entry.joinedAt) !== dateKey_(new Date()) || (session.classEnd && now >= new Date(session.classEnd).getTime())) {
      expired.push({ row: entry.row, status: 'CLASS_ENDED', resolution: 'Selected class session ended' });
      return;
    }
    if (!student || !session.schoolDay || !session.classEnd) {
      expired.push({ row: entry.row, status: 'INELIGIBLE', resolution: 'Class schedule or membership needs teacher review' });
      return;
    }
    if (now - entry.joinedAt.getTime() > maxWaitMs) {
      expired.push({ row: entry.row, resolution: 'Waited past the maximum line time' });
      return;
    }
    entry.isTurn = live.length < Math.max(0, Number(openSlots || 0));
    live.push(entry);
  });
  return { live, expired };
}

function reapExpiredQueue_(expired) {
  if (!expired || !expired.length) return;
  expired.forEach((item) => closeQueueRow_(item.row, item.status || 'EXPIRED', item.resolution));
}

/** Polls only take a write lock when there are expired rows to persist. */
function expireClassQueuesIfNeeded_() {
  if (!getPassSnapshot_().expiredQueue.length) return;
  withLock_(() => reapExpiredQueue_(getPassSnapshot_().expiredQueue));
}

function studentPassView_(pass) {
  return { passId: pass.passId, studentName: pass.studentName, classPeriod: pass.classPeriod,
    outTime: isoOrEmpty_(pass.outDate), returnTime: isoOrEmpty_(pass.returnDate),
    destination: pass.destination, status: pass.status, minutesOut: pass.minutesOut };
}

function closePassForStudent_(studentEmail, endedBy, note) {
  const email = normalizeEmail_(studentEmail);
  const todayKey = dateKey_(new Date());
  const pass = readRecentPassLog_(passLogRecentCutoff_())
    .filter((item) => (
      item.status === 'OUT' && item.studentEmail === email && safeDateKey_(item.outDate) === todayKey
    ))
    .sort((a, b) => (b.outDate ? b.outDate.getTime() : 0) - (a.outDate ? a.outDate.getTime() : 0))[0];
  if (!pass) return null;
  return closePassRow_(pass.row, endedBy, note);
}

function closePassById_(passId, endedBy, note) {
  const pass = readPassLog_().find((item) => item.status === 'OUT' && item.passId === passId);
  if (!pass) throw new Error('That pass is no longer active.');
  return closePassRow_(pass.row, endedBy, note);
}

function closePassRow_(row, endedBy, note) {
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.LOG);
  const outTime = sheet.getRange(row, 6).getValue();
  const returned = new Date();
  const durationMs = outTime instanceof Date && !isNaN(outTime)
    ? Math.max(0, returned.getTime() - outTime.getTime())
    : null;
  const minutes = durationMs == null ? '' : Math.round((durationMs / 60000) * 10) / 10;
  const classification = classifyPassDuration_(durationMs);
  sheet.getRange(row, 7, 1, 2).setValues([[returned, minutes]]);
  sheet.getRange(row, 10, 1, 3).setValues([['RETURNED', endedBy, String(note || '').slice(0, 300)]]);
  sheet.getRange(row, 13, 1, 3).setValues([[classification.countability, classification.reason, returned]]);
  gdForget_('passlog');
  return {
    row,
    countable: classification.countable,
    countability: classification.countability,
    durationSeconds: durationMs == null ? null : durationMs / 1000,
  };
}

function classifyPassDuration_(durationMs) {
  if (durationMs == null || !Number.isFinite(Number(durationMs))) {
    return {
      countable: false,
      countability: 'NON_COUNTABLE',
      reason: 'Could not verify a valid sign-out timestamp',
    };
  }
  const countable = Number(durationMs) >= GD_MIN_COUNTABLE_PASS_SECONDS * 1000;
  return {
    countable,
    countability: countable ? 'COUNTABLE' : 'NON_COUNTABLE',
    reason: countable
      ? `Completed at or above the ${GD_MIN_COUNTABLE_PASS_SECONDS.toFixed(1)}-second minimum`
      : `Completed under the ${GD_MIN_COUNTABLE_PASS_SECONDS.toFixed(1)}-second minimum`,
  };
}

function closeWaitingQueueForEmail_(studentEmail, status, resolution) {
  readPassQueue_()
    .filter((entry) => entry.status === 'WAITING' && entry.studentEmail === normalizeEmail_(studentEmail))
    .forEach((entry) => closeQueueRow_(entry.row, status, resolution));
}

function closeQueueRow_(row, status, resolution) {
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.QUEUE);
  const queueId = String(sheet.getRange(row, 1).getValue() || '');
  sheet.getRange(row, 6, 1, 3).setValues([[
    status,
    new Date(),
    String(resolution || '').slice(0, 300),
  ]]);
  clearQueueTurn_(queueId);
  gdForget_('queue');
}

function queueTurnKey_(queueId) {
  return `qturn:${String(queueId || '').slice(0, 80)}`;
}

function getQueueTurnStarted_(queueId) {
  if (!queueId) return 0;
  const value = Number(PropertiesService.getScriptProperties().getProperty(queueTurnKey_(queueId)) || 0);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function setQueueTurnStarted_(queueId, timestamp) {
  if (!queueId) return;
  PropertiesService.getScriptProperties().setProperty(queueTurnKey_(queueId), String(timestamp));
}

function clearQueueTurn_(queueId) {
  if (!queueId) return;
  PropertiesService.getScriptProperties().deleteProperty(queueTurnKey_(queueId));
}

/* ------------------------------------------------------- pass allowance ---- */

function getStudentPassPolicy_(settings) {
  return {
    limit: Math.max(0, Math.round(numberSetting_(settings, 'STUDENT_PASS_LIMIT', 0))),
    dailyLimit: Math.max(0, Math.round(numberSetting_(settings, 'DAILY_PASS_LIMIT', 0))),
    cooldownMinutes: Math.max(0, Math.round(numberSetting_(settings, 'PASS_COOLDOWN_MINUTES', 5))),
    resetAt: parseSettingDate_(settings.STUDENT_PASS_RESET_AT).toISOString(),
  };
}

function getStudentPassAllowance_(student, settings, log, nowValue) {
  if (!student || typeof student !== 'object' || !student.email || !student.key || !student.classPeriod) throw new Error('Pass allowance requires a class membership. Refresh this teacher page.');
  const email = normalizeEmail_(student.email);
  const policy = getStudentPassPolicy_(settings);
  const now = toDateOrNull_(nowValue) || new Date();
  const todayKey = dateKey_(now);
  const resetAt = new Date(policy.resetAt);
  const accessMode = getStudentPassAccess_(email);
  const unlimited = accessMode === 'UNLIMITED';
  const studentPasses = log.filter((pass) => pass.studentEmail === email);
  const passes = studentPasses.filter((pass) => passValidity_(pass).countable);
  const periodPasses = passes.filter((pass) => pass.studentKey === student.key && pass.outDate.getTime() > resetAt.getTime());
  const todayPasses = passes.filter((pass) => safeDateKey_(pass.outDate) === todayKey);
  const used = periodPasses.length;
  const todayUsed = todayPasses.length;
  const lastReturned = passes
    .filter((pass) => pass.status === 'RETURNED' && pass.returnDate && !isNaN(pass.returnDate))
    .sort((a, b) => b.returnDate - a.returnDate)[0] || null;
  const nextAllowedAt = lastReturned && policy.cooldownMinutes
    ? new Date(lastReturned.returnDate.getTime() + policy.cooldownMinutes * 60000)
    : null;
  const cooldownRemainingSeconds = nextAllowedAt
    ? Math.max(0, Math.ceil((nextAllowedAt.getTime() - now.getTime()) / 1000))
    : 0;
  const capped = Boolean(policy.limit) && !unlimited;
  const dailyCapped = Boolean(policy.dailyLimit) && !unlimited;
  const cooldownEnabled = Boolean(policy.cooldownMinutes) && !unlimited;
  const limitReached = capped && used >= policy.limit;
  const dailyLimitReached = dailyCapped && todayUsed >= policy.dailyLimit;
  const cooldownActive = cooldownEnabled && cooldownRemainingSeconds > 0;
  const escortOnly = accessMode === 'ESCORT_ONLY';
  const blockedReason = escortOnly ? 'TEACHER_REQUIRED' : limitReached
    ? 'MARKING_PERIOD_LIMIT'
    : dailyLimitReached
      ? 'DAILY_LIMIT'
      : cooldownActive
        ? 'COOLDOWN'
        : '';
  return {
    limit: policy.limit,
    dailyLimit: policy.dailyLimit,
    cooldownMinutes: policy.cooldownMinutes,
    resetAt: policy.resetAt,
    unlimited,
    accessMode,
    classPeriod: student.classPeriod,
    studentKey: student.key,
    used,
    todayUsed,
    remaining: capped ? Math.max(0, policy.limit - used) : null,
    dailyRemaining: dailyCapped ? Math.max(0, policy.dailyLimit - todayUsed) : null,
    limitReached,
    dailyLimitReached,
    cooldownActive,
    cooldownRemainingSeconds,
    nextAllowedAt: nextAllowedAt ? nextAllowedAt.toISOString() : '',
    blockedReason,
    blocked: escortOnly || limitReached || dailyLimitReached || cooldownActive,
    periodPasses,
    todayPasses,
    blockedPasses: limitReached ? periodPasses : dailyLimitReached ? todayPasses : [],
  };
}

/**
 * One validity decision feeds every policy window. Blank classification on a
 * completed legacy row remains countable, preserving historical decisions when
 * the 3.0-second rule is introduced. Unknown/corrupt states fail safe.
 */
function passValidity_(pass) {
  if (!pass || !pass.outDate || isNaN(pass.outDate)) {
    return { countable: false, code: 'INVALID_OUT_TIME', reason: 'Missing or invalid sign-out time' };
  }
  if (pass.voidedAt && !isNaN(pass.voidedAt)) {
    return { countable: false, code: 'TEACHER_VOID', reason: pass.voidReason || 'Teacher correction' };
  }
  const status = String(pass.status || '').trim().toUpperCase();
  const classification = String(pass.countability || '').trim().toUpperCase();
  if (classification === 'NON_COUNTABLE') {
    return { countable: false, code: 'NON_COUNTABLE', reason: pass.countabilityReason || 'Non-countable completed pass' };
  }
  if (status === 'OUT') {
    if (classification && classification !== 'PROVISIONAL') {
      return { countable: false, code: 'UNKNOWN_ACTIVE_CLASSIFICATION', reason: 'Active pass classification requires teacher review' };
    }
    return { countable: true, code: 'PROVISIONAL', reason: 'Active pass counts provisionally' };
  }
  if (!['RETURNED', 'ROLLED_OVER'].includes(status)) {
    return { countable: false, code: 'UNKNOWN_STATUS', reason: 'Unknown pass status requires teacher review' };
  }
  if (classification && classification !== 'COUNTABLE') {
    return { countable: false, code: 'UNKNOWN_CLASSIFICATION', reason: 'Unknown countability requires teacher review' };
  }
  if (!pass.returnDate || isNaN(pass.returnDate)) {
    return { countable: false, code: 'INVALID_RETURN_TIME', reason: 'Missing or invalid return time' };
  }
  return {
    countable: true,
    code: classification === 'COUNTABLE' ? 'COUNTABLE' : 'LEGACY_COUNTABLE',
    reason: pass.countabilityReason || 'Completed before explicit countability fields were introduced',
  };
}

function studentPassEvidence_(passes) {
  return (passes || [])
    .slice()
    .sort((a, b) => a.outDate - b.outDate)
    .map((pass) => ({
      passId: pass.passId,
      outTime: isoOrEmpty_(pass.outDate),
      returnTime: isoOrEmpty_(pass.returnDate),
      schoolTime: formatSchoolDateTime_(pass.outDate),
      status: pass.status === 'OUT' ? 'OUT' : 'COMPLETED',
      durationSeconds: pass.outDate && pass.returnDate
        ? Math.max(0, Math.round((pass.returnDate.getTime() - pass.outDate.getTime()) / 100) / 10)
        : null,
    }));
}

function formatSchoolDateTime_(value) {
  const date = toDateOrNull_(value);
  if (!date) return '';
  return Utilities.formatDate(date, Session.getScriptTimeZone() || 'America/Detroit', 'MMM d, yyyy h:mm a');
}

/**
 * What a student may see about their own allowance. The unlimited exemption is
 * a teacher setting: an exempt student's payload has to look exactly like a
 * student in a class with no limit set, so nothing in the response names the
 * exemption or lets the browser work it out.
 */
function studentAllowanceView_(allowance, includeEvidence) {
  const capped = Boolean(allowance.limit) && !allowance.unlimited;
  const dailyCapped = Boolean(allowance.dailyLimit) && !allowance.unlimited;
  const cooldownEnabled = Boolean(allowance.cooldownMinutes) && !allowance.unlimited;
  const view = {
    capped,
    limit: capped ? allowance.limit : 0,
    used: capped ? allowance.used : 0,
    remaining: capped ? allowance.remaining : null,
    limitReached: Boolean(allowance.limitReached),
    dailyCapped,
    dailyLimit: dailyCapped ? allowance.dailyLimit : 0,
    todayUsed: dailyCapped ? allowance.todayUsed : 0,
    dailyRemaining: dailyCapped ? allowance.dailyRemaining : null,
    dailyLimitReached: Boolean(allowance.dailyLimitReached),
    cooldownMinutes: cooldownEnabled ? allowance.cooldownMinutes : 0,
    cooldownActive: Boolean(allowance.cooldownActive),
    cooldownRemainingSeconds: cooldownEnabled ? allowance.cooldownRemainingSeconds : 0,
    nextAllowedAt: cooldownEnabled ? allowance.nextAllowedAt : '',
    blocked: Boolean(allowance.blocked),
    blockedReason: allowance.blockedReason || '',
  };
  if (includeEvidence && !allowance.unlimited) {
    view.periodEvidence = studentPassEvidence_(allowance.periodPasses);
    view.todayEvidence = studentPassEvidence_(allowance.todayPasses);
    view.blockedEvidence = studentPassEvidence_(allowance.blockedPasses);
  }
  return view;
}

function allowanceMessage_(allowance) {
  if (allowance.blockedReason === 'TEACHER_REQUIRED') return 'Ask your teacher before leaving the room.';
  if (allowance.limitReached) {
    return `You have used all ${allowance.limit} passes for ${allowance.classPeriod} this marking period. Ask your teacher if you need to leave the room.`;
  }
  if (allowance.dailyLimitReached) {
    return `You have used today’s ${allowance.dailyLimit}-pass limit. Ask your teacher if you need to leave the room.`;
  }
  const minutes = Math.max(1, Math.ceil(Number(allowance.cooldownRemainingSeconds || 0) / 60));
  return `Wait ${minutes} more minute${minutes === 1 ? '' : 's'} after your last return before taking another pass. Ask your teacher if you need to leave sooner.`;
}

function getStudentPassUsage_(roster, settings, log, verifiedEmails) {
  const verified = verifiedEmails || new Set();
  return roster
    .map((student) => {
      const allowance = getStudentPassAllowance_(student, settings, log);
      return {
        email: student.email, name: student.name, studentKey: student.key,
        classPeriod: student.classPeriod, classes: [student.classPeriod],
        accessMode: allowance.accessMode,
        googleVerified: verified.has(student.email),
        limit: allowance.limit,
        dailyLimit: allowance.dailyLimit,
        cooldownMinutes: allowance.cooldownMinutes,
        resetAt: allowance.resetAt,
        unlimited: allowance.unlimited,
        used: allowance.used,
        todayUsed: allowance.todayUsed,
        remaining: allowance.remaining,
        dailyRemaining: allowance.dailyRemaining,
        limitReached: allowance.limitReached,
        dailyLimitReached: allowance.dailyLimitReached,
        cooldownActive: allowance.cooldownActive,
        cooldownRemainingSeconds: allowance.cooldownRemainingSeconds,
        nextAllowedAt: allowance.nextAllowedAt,
        blockedReason: allowance.blockedReason,
        blocked: allowance.blocked,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function getUnlimitedPassEmails_() {
  return gdMemo_('unlimited', () => {
    const emails = new Set();
    getRoster_().forEach((student) => {
      if (student.unlimited) emails.add(student.email);
    });
    return emails;
  });
}

/* ----------------------------------------------- unmatched sign-ins ---- */

/**
 * The roster addresses were generated from a naming rule, not exported from
 * the district, so some of them are wrong: a hyphen dropped from a surname is
 * enough to lock a student out of both the Google path and their PIN email.
 * When a real school account reaches the app and the roster does not know it,
 * write the address down so the roster can be corrected from evidence.
 */
function recordUnmatchedSignIn_(email, note) {
  const address = normalizeEmail_(email);
  if (!address) return;
  const cache = CacheService.getScriptCache();
  const key = `unmatched:${address}`;
  if (cache.get(key)) return;
  try {
    withLock_(() => {
      if (cache.get(key)) return;
      const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.UNMATCHED);
      if (!sheet) return;
      const now = new Date();
      const existing = readUnmatched_().find((entry) => entry.email === address);
      if (existing) {
        sheet.getRange(existing.row, 3, 1, 2).setValues([[now, existing.timesSeen + 1]]);
        if (['CLEARED', 'APPLIED'].includes(existing.status)) {
          const priorNote = String(existing.note || '').trim();
          const reopenedNote = [priorNote, 'Reopened after another unmatched sign-in'].filter(Boolean).join(' · ').slice(0, 300);
          sheet.getRange(existing.row, 6, 1, 2).setValues([['NEW', reopenedNote]]);
        }
      } else {
        const suggestion = suggestRosterMatch_(address);
        sheet.appendRow([
          address, now, now, 1,
          suggestion ? `${suggestion.name} <${suggestion.email}>` : '',
          'NEW',
          String(note || ''),
        ]);
      }
      gdForget_('unmatched');
      cache.put(key, '1', 600);
    }, 10000);
  } catch (error) {
    // Never let bookkeeping stop a student from reaching the PIN screen.
  }
}

function readUnmatched_() {
  return gdMemo_('unmatched', () => {
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.UNMATCHED);
    if (!sheet) return [];
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    return sheet.getRange(2, 1, lastRow - 1, GD_HEADERS.UNMATCHED.length).getValues().map((row, index) => ({
      row: index + 2,
      email: normalizeEmail_(row[0]),
      firstSeen: toDateOrNull_(row[1]),
      lastSeen: toDateOrNull_(row[2]),
      timesSeen: Number(row[3] || 0),
      likelyMatch: String(row[4] || ''),
      status: String(row[5] || '').trim().toUpperCase(),
      note: String(row[6] || ''),
    })).filter((entry) => entry.email);
  });
}

/** Punctuation is exactly what the generated addresses got wrong, so ignore it. */
function normalizeLocalPart_(email) {
  return normalizeEmail_(email).split('@')[0].replace(/[^a-z0-9]/g, '');
}

function suggestRosterMatch_(email) {
  const target = normalizeLocalPart_(email);
  if (!target) return null;
  const byEmail = new Map();
  getRoster_().forEach((student) => {
    if (!byEmail.has(student.email)) byEmail.set(student.email, student);
  });
  const matches = [...byEmail.values()].filter((student) => normalizeLocalPart_(student.email) === target);
  if (matches.length !== 1) return null;
  return { key: matches[0].key, name: matches[0].name, email: matches[0].email };
}

/**
 * Correcting a roster address by hand silently breaks the student: their PIN
 * card, check-in history and pass history are all keyed to the old address.
 * This moves every one of them together.
 */
function teacherApplyUnmatchedEmail(rosterEmail, realEmail, clientContract) {
  const settings = getSettings_();
  assertTeacher_(getActiveEmail_(), settings);
  assertTeacherClient_(clientContract);
  const oldEmail = normalizeEmail_(rosterEmail);
  const newEmail = normalizeEmail_(realEmail);
  if (!oldEmail || !newEmail || oldEmail === newEmail) throw new Error('Choose a different address.');
  assertPlainSheetText_(realEmail, 'Student email');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    throw new Error('Enter the student’s full school email address.');
  }
  const studentDomain = String(settings.STUDENT_EMAIL_DOMAIN || '').toLowerCase();
  if (studentDomain && newEmail.split('@').pop() !== studentDomain) {
    throw new Error(`That address is not on ${studentDomain}.`);
  }

  let result = null;
  withLock_(() => {
    assertPinEmailBatchIdle_();
    const roster = readRosterRows_();
    const rows = roster.filter((student) => student.email === oldEmail);
    if (!rows.length) throw new Error('That student is no longer on the roster.');
    if (roster.some((student) => student.email === newEmail)) {
      throw new Error('That address already belongs to another student on the roster.');
    }
    result = moveStudentIdentity_(oldEmail, newEmail, {
      deliveryDetail: 'Address corrected; the preserved PIN has not yet been delivered to this address',
      unmatchedNote: `Replaced ${oldEmail}`,
    });
  });
  const state = getTeacherState_({ includePinStatus: true });
  state.noticeMessage = `${newEmail} now belongs to that student. ${result.rosterRows} roster row${result.rosterRows === 1 ? '' : 's'} updated; the preserved PIN and ${result.historyRows} history row${result.historyRows === 1 ? '' : 's'} moved with it. PIN delivery to the corrected address is not yet marked sent.`;
  return state;
}

/**
 * Move every retained reference to one student identity without altering any
 * credential, timestamp, status, class membership, or pass fact. PIN delivery
 * is deliberately reset because a prior SENT marker only proves delivery to
 * the old address.
 */
function moveStudentIdentity_(oldEmailValue, newEmailValue, options) {
  flushPendingCheckInsLocked_();
  const oldEmail = normalizeEmail_(oldEmailValue);
  const newEmail = normalizeEmail_(newEmailValue);
  const detail = String((options && options.deliveryDetail) || 'Address reconciled; PIN delivery to this address is not confirmed').slice(0, 250);
  const spreadsheet = getSpreadsheet_();
  const result = {
    rosterRows: 0,
    pinRows: 0,
    checkInRows: 0,
    passRows: 0,
    queueRows: 0,
    auditRows: 0,
    historyRows: 0,
  };

  result.rosterRows = replaceEmailColumn_(GD_SHEETS.ROSTER, 1, oldEmail, newEmail);
  const pinSheet = spreadsheet.getSheetByName(GD_SHEETS.PINS);
  if (pinSheet && pinSheet.getLastRow() > 1) {
    const emails = pinSheet.getRange(2, 1, pinSheet.getLastRow() - 1, 1).getValues();
    emails.forEach((row, index) => {
      if (normalizeEmail_(row[0]) !== oldEmail) return;
      const sheetRow = index + 2;
      pinSheet.getRange(sheetRow, 1).setValue(newEmail);
      pinSheet.getRange(sheetRow, 6, 1, 3).setValues([['NEEDS_RESEND', '', detail]]);
      result.pinRows += 1;
    });
  }
  result.checkInRows = replaceEmailColumn_(GD_SHEETS.CHECKINS, 4, oldEmail, newEmail);
  result.passRows = replaceEmailColumn_(GD_SHEETS.LOG, 2, oldEmail, newEmail);
  result.queueRows = replaceEmailColumn_(GD_SHEETS.QUEUE, 2, oldEmail, newEmail);
  result.auditRows = replaceEmailColumn_(GD_SHEETS.AUDIT, 2, oldEmail, newEmail);
  result.historyRows = result.checkInRows + result.passRows + result.queueRows + result.auditRows;

  const logged = readUnmatched_().find((entry) => entry.email === newEmail);
  if (logged) {
    spreadsheet.getSheetByName(GD_SHEETS.UNMATCHED).getRange(logged.row, 6, 1, 2)
      .setValues([['APPLIED', String((options && options.unmatchedNote) || 'Matched to retained student identity').slice(0, 300)]]);
  }
  gdClearMemo_();
  rebuildCheckInOperationalIndex_();
  return result;
}

function replaceEmailColumn_(sheetName, column, oldEmail, newEmail) {
  const sheet = getSpreadsheet_().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return 0;
  let changed = 0;
  sheet.getRange(2, column, sheet.getLastRow() - 1, 1).getValues().forEach((row, index) => {
    if (normalizeEmail_(row[0]) !== oldEmail) return;
    sheet.getRange(index + 2, column).setValue(newEmail);
    changed += 1;
  });
  return changed;
}

/**
 * Discover only high-confidence stale-address repairs. A printable PIN is the
 * credential evidence: its salted hash must identify exactly one active roster
 * email, preferring the same class membership. Names are never used as keys.
 */
function discoverIdentityReconciliations_() {
  const activeRoster = readRosterRows_().filter((student) => student.active && student.pinHash);
  const activeEmails = new Set(activeRoster.map((student) => student.email));
  const cardsByOldEmail = new Map();
  readPinCards_().forEach((card) => {
    if (!/^\d{5,6}$/.test(card.pin) || activeEmails.has(card.studentEmail)) return;
    if (!cardsByOldEmail.has(card.studentEmail)) cardsByOldEmail.set(card.studentEmail, []);
    cardsByOldEmail.get(card.studentEmail).push(card);
  });

  const repairs = [];
  cardsByOldEmail.forEach((cards, oldEmail) => {
    const candidateEmails = new Set();
    let ambiguous = false;
    cards.forEach((card) => {
      const pinHash = hashPin_(card.pin);
      const hashMatches = activeRoster.filter((student) => student.pinHash === pinHash);
      const sameClass = hashMatches.filter((student) => (
        student.classPeriod.toLowerCase() === card.classPeriod.toLowerCase()
      ));
      const matches = sameClass.length ? sameClass : hashMatches;
      const emails = [...new Set(matches.map((student) => student.email))];
      if (emails.length > 1) ambiguous = true;
      if (emails.length === 1) candidateEmails.add(emails[0]);
    });
    if (!ambiguous && candidateEmails.size === 1) {
      const newEmail = [...candidateEmails][0];
      if (newEmail && newEmail !== oldEmail) repairs.push({ oldEmail, newEmail, pinRows: cards.length });
    }
  });
  return repairs.sort((a, b) => a.oldEmail.localeCompare(b.oldEmail));
}

/** Idempotent setup-time repair for the known September identity drift. */
function reconcileKnownIdentityDrift_() {
  const repairs = discoverIdentityReconciliations_();
  if (repairs.length) assertPinEmailBatchIdle_();
  const summary = {
    schema: GD_SCHEMA_VERSION,
    reconciledStudents: 0,
    rosterRows: 0,
    pinRows: 0,
    checkInRows: 0,
    passRows: 0,
    queueRows: 0,
    auditRows: 0,
    completedAt: new Date().toISOString(),
  };
  repairs.forEach((repair) => {
    const moved = moveStudentIdentity_(repair.oldEmail, repair.newEmail, {
      deliveryDetail: 'Address reconciled from credential evidence; preserved PIN delivery to this address is not confirmed',
      unmatchedNote: 'Applied by the credential-backed September identity reconciliation',
    });
    summary.reconciledStudents += 1;
    ['rosterRows', 'pinRows', 'checkInRows', 'passRows', 'queueRows', 'auditRows']
      .forEach((key) => { summary[key] += moved[key]; });
  });
  const properties = PropertiesService.getScriptProperties();
  properties.setProperty('IDENTITY_RECONCILIATION_LAST_CHECK', JSON.stringify(summary));
  let previous = null;
  try {
    previous = JSON.parse(properties.getProperty('IDENTITY_RECONCILIATION_LAST') || 'null');
  } catch (error) {
    previous = null;
  }
  const previousRepairIsMeaningful = previous
    && previous.schema === GD_SCHEMA_VERSION
    && Number(previous.reconciledStudents || 0) > 0;
  if (summary.reconciledStudents > 0 || !previousRepairIsMeaningful) {
    properties.setProperty('IDENTITY_RECONCILIATION_LAST', JSON.stringify(summary));
  }
  return summary;
}

function teacherDismissUnmatched(email, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  const address = normalizeEmail_(email);
  withLock_(() => {
    const entry = readUnmatched_().find((item) => item.email === address);
    if (!entry) return;
    getSpreadsheet_().getSheetByName(GD_SHEETS.UNMATCHED).getRange(entry.row, 6).setValue('IGNORED');
    gdForget_('unmatched');
  });
  return getTeacherState_({ includePinStatus: false });
}

function teacherClearUnmatchedSignIns(confirmText, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  if (String(confirmText || '') !== 'CLEAR SIGN-IN PROBLEMS') {
    throw new Error('No sign-in problems were cleared. Confirm the action from the teacher dashboard.');
  }
  let cleared = 0;
  withLock_(() => {
    const entries = readUnmatched_().filter((entry) => !['APPLIED', 'IGNORED', 'CLEARED'].includes(entry.status));
    if (!entries.length) return;
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.UNMATCHED);
    entries.forEach((entry) => {
      sheet.getRange(entry.row, 6, 1, 2).setValues([['CLEARED', 'Cleared from teacher dashboard']]);
      CacheService.getScriptCache().remove(`unmatched:${entry.email}`);
      cleared += 1;
    });
    gdForget_('unmatched');
  });
  const state = getTeacherState_({ includePinStatus: false });
  state.noticeMessage = cleared
    ? `Cleared ${cleared} sign-in problem${cleared === 1 ? '' : 's'} from the dashboard.`
    : 'No sign-in problems needed clearing.';
  return state;
}

/* --------------------------------------------------------------- teacher ---- */

/**
 * Read-only roster bridge for the installed GoClassroom agent.
 *
 * This intentionally returns only active class membership identity fields.
 * It never returns PIN material, pass/check-in history, access overrides, or
 * any workbook row number. It also avoids setup/repair and background trigger
 * work so a roster comparison cannot mutate operational state.
 */
function rosterSyncRevision_(rosterValue) {
  const rows = (Array.isArray(rosterValue) ? rosterValue : getRoster_()).map((student) => ([
    normalizeEmail_(student.email || student.studentEmail),
    String(student.name || student.studentName || '').trim().replace(/\s+/g, ' '),
    String(student.classPeriod || '').trim(),
  ])).filter((row) => row[0] && row[1] && row[2])
    .sort((a, b) => a[0].localeCompare(b[0]) || a[2].localeCompare(b[2]) || a[1].localeCompare(b[1]));
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify(rows),
    Utilities.Charset.UTF_8
  );
  return Utilities.base64EncodeWebSafe(digest).replace(/=+$/g, '').slice(0, 43);
}

function rosterSyncRequestKey_(requestId) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(requestId || ''),
    Utilities.Charset.UTF_8
  );
  return GD_ROSTER_SYNC_REQUEST_PREFIX + Utilities.base64EncodeWebSafe(digest).replace(/=+$/g, '').slice(0, 43);
}

function rosterSyncPayloadDigest_(value) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify(value),
    Utilities.Charset.UTF_8
  );
  return Utilities.base64EncodeWebSafe(digest).replace(/=+$/g, '').slice(0, 43);
}

function cleanRosterSyncName_(value, label) {
  const text = String(value || '').trim().replace(/\s+/g, ' ');
  if (!text) throw new Error(`${label} is required.`);
  if (text.length > 120) throw new Error(`${label} is too long.`);
  assertPlainSheetText_(text, label);
  return text;
}

function normalizeRosterSyncWriteRequest_(request, settings) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) {
    throw new Error('The GoClassroom roster change request is invalid. Compare rosters again.');
  }
  if (String(request.confirmation || '') !== GD_ROSTER_SYNC_CONFIRMATION) {
    throw new Error('No roster changes were applied. Confirm the safe roster changes in GoClassroom first.');
  }
  const requestId = String(request.requestId || '').trim();
  if (!/^[A-Za-z0-9._:-]{8,120}$/.test(requestId)) {
    throw new Error('The GoClassroom roster request ID is invalid. Compare rosters again.');
  }
  const baseRevision = String(request.baseRevision || '').trim();
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(baseRevision)) {
    throw new Error('The GoClassroom roster comparison is missing its roster revision. Compare rosters again.');
  }
  if ((Array.isArray(request.deactivate) && request.deactivate.length) ||
      (Array.isArray(request.remove) && request.remove.length) ||
      (Array.isArray(request.delete) && request.delete.length)) {
    throw new Error('GoClassroom roster sync does not remove students automatically. Review removals separately.');
  }

  const addRows = Array.isArray(request.add) ? request.add : [];
  const updateRows = Array.isArray(request.updateName) ? request.updateName : [];
  if (addRows.length + updateRows.length > GD_ROSTER_SYNC_MAX_WRITES) {
    throw new Error(`GoClassroom requested too many roster changes at once. Limit one approved batch to ${GD_ROSTER_SYNC_MAX_WRITES} changes.`);
  }

  const add = [];
  const updateName = [];
  const addKeys = new Set();
  const updateKeys = new Set();
  const desiredNameByEmail = new Map();

  addRows.forEach((raw) => {
    const input = normalizeRosterInput_(raw && raw.studentName, raw && raw.studentEmail, raw && raw.classPeriod, settings);
    if (addKeys.has(input.key)) throw new Error(`The GoClassroom roster request contains duplicate additions for ${input.email} / ${input.classPeriod}.`);
    addKeys.add(input.key);
    const priorDesired = desiredNameByEmail.get(input.email);
    if (priorDesired && priorDesired !== input.name) throw new Error(`GoClassroom reported conflicting names for ${input.email}. Compare rosters again.`);
    desiredNameByEmail.set(input.email, input.name);
    add.push(input);
  });

  updateRows.forEach((raw) => {
    const input = normalizeRosterInput_(raw && (raw.studentName || raw.afterName), raw && raw.studentEmail, raw && raw.classPeriod, settings);
    const beforeName = cleanRosterSyncName_(raw && (raw.beforeName || (raw.before && raw.before.studentName)), 'Previous student name');
    if (updateKeys.has(input.key)) throw new Error(`The GoClassroom roster request contains duplicate name updates for ${input.email} / ${input.classPeriod}.`);
    updateKeys.add(input.key);
    const priorDesired = desiredNameByEmail.get(input.email);
    if (priorDesired && priorDesired !== input.name) throw new Error(`GoClassroom reported conflicting names for ${input.email}. Compare rosters again.`);
    desiredNameByEmail.set(input.email, input.name);
    updateName.push({ ...input, beforeName });
  });

  return { requestId, baseRevision, add, updateName };
}

function readRosterSyncRequestState_(normalizedRequest) {
  const properties = PropertiesService.getScriptProperties();
  const key = rosterSyncRequestKey_(normalizedRequest.requestId);
  const raw = properties.getProperty(key);
  if (!raw) return null;
  let stored;
  try { stored = JSON.parse(raw); } catch (error) { stored = null; }
  const digest = rosterSyncPayloadDigest_(normalizedRequest);
  if (!stored || stored.payloadDigest !== digest) {
    throw new Error('That GoClassroom roster request ID was already used for different data. Compare rosters again.');
  }
  return stored;
}

function rosterSyncRequestReplay_(normalizedRequest) {
  const stored = readRosterSyncRequestState_(normalizedRequest);
  if (!stored) return null;
  if (stored.status === 'DONE' && stored.result) return stored.result;
  if (stored.status === 'PENDING' && stored.plan) return null;
  throw new Error('That GoClassroom roster request could not be recovered safely. Compare rosters again.');
}

function utf8ByteLength_(value) {
  const text = String(value || '');
  let bytes = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xD800 && code <= 0xDBFF && i + 1 < text.length) {
      const low = text.charCodeAt(i + 1);
      if (low >= 0xDC00 && low <= 0xDFFF) {
        bytes += 4;
        i += 1;
      } else bytes += 3;
    } else bytes += 3;
  }
  return bytes;
}

function rosterSyncPendingRecord_(normalizedRequest, plan, at) {
  return {
    v: 3,
    status: 'PENDING',
    at: at || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    payloadDigest: rosterSyncPayloadDigest_(normalizedRequest),
    plan,
  };
}

function rosterSyncNoEffectsRejection_(normalizedRequest, code, message) {
  return {
    ok: false,
    schemaVersion: 1,
    status: 'REJECTED_NO_ROSTER_EFFECTS',
    requestId: String(normalizedRequest && normalizedRequest.requestId || ''),
    writeContract: GD_ROSTER_SYNC_WRITE_CONTRACT,
    code: String(code || 'ROSTER_PRECONDITION_FAILED'),
    message: String(message || 'The roster changed before anything was applied. Compare rosters again.'),
  };
}

function normalizeRosterSyncRecoveryDecision_(value) {
  if (!value) return null;
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The GoClassroom roster recovery decision is invalid. Stop and review this pending batch.');
  }
  if (String(value.confirmation || '') !== 'REAPPLY REVIEWED PREWRITE CHANGES') {
    throw new Error('The GoClassroom roster recovery decision is missing explicit teacher confirmation. Nothing uncertain was written.');
  }
  const token = String(value.token || '').trim();
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(token)) {
    throw new Error('The GoClassroom roster recovery review token is invalid. Review the pending batch again.');
  }
  return { confirmation: 'REAPPLY REVIEWED PREWRITE CHANGES', token };
}

function rosterSyncPrewriteRecoveryReview_(normalizedRequest, plan, rows, pendingAt) {
  const allRows = Array.isArray(rows) ? rows : readRosterRows_();
  const byKey = new Map(allRows.map((student) => [student.key, student]));
  const addActionByKey = new Map((plan.addActions || []).map((entry) => [String(entry.key || ''), entry]));
  const nameActionByKey = new Map((plan.nameActions || []).map((entry) => [String(entry.key || ''), entry]));
  const items = [];
  const started = [...(plan.addActions || []), ...(plan.nameActions || [])]
    .some((entry) => entry.stage === 'STARTED');
  if (started) {
    const since = new Date(pendingAt).getTime();
    if (!Number.isFinite(since)) throw new Error('The saved roster recovery time is invalid. Stop and review this transaction.');
    const emails = new Set([...normalizedRequest.add, ...normalizedRequest.updateName].map((entry) => entry.email));
    const audit = getSpreadsheet_().getSheetByName(GD_SHEETS.TEACHER_AUDIT);
    if (audit.getLastRow() > 1) {
      const actions = audit.getRange(2, 1, audit.getLastRow() - 1, GD_HEADERS.TEACHER_AUDIT.length).getValues();
      if (actions.some((row) => {
        if (!emails.has(normalizeEmail_(row[3])) || !String(row[6] || '').startsWith('ROSTER_MEMBERSHIP_')) return false;
        const at = new Date(row[1]).getTime();
        return !Number.isFinite(at) || at >= since;
      })) {
        throw new Error('A teacher changed this student\'s roster after the approved batch started. Recovery stopped to preserve the newer teacher decision.');
      }
    }
  }

  for (const input of normalizedRequest.updateName) {
    const progress = nameActionByKey.get(input.key);
    if (!progress || progress.stage !== 'STARTED') continue;
    const current = byKey.get(input.key) || null;
    if (current && current.active && current.name === input.name) continue;
    if (current && current.active && current.name === input.beforeName) {
      items.push({ kind: 'name', key: input.key, state: 'BEFORE_NAME' });
      continue;
    }
    throw new Error(`GoClassroom cannot prove whether the earlier name update for ${input.email} completed before a later edit. Recovery stopped to preserve the newer teacher decision.`);
  }

  for (const input of normalizedRequest.add) {
    const progress = addActionByKey.get(input.key);
    if (!progress || progress.stage !== 'STARTED') continue;
    const current = byKey.get(input.key) || null;
    if (current && current.active && current.name === input.name) continue;
    if (progress.action === 'added' && !current) {
      items.push({ kind: 'membership', key: input.key, action: 'added', state: 'ABSENT' });
      continue;
    }
    if (progress.action === 'reactivated' && current && !current.active && current.name === progress.beforeName) {
      items.push({ kind: 'membership', key: input.key, action: 'reactivated', state: 'INACTIVE_BEFORE' });
      continue;
    }
    throw new Error(`GoClassroom cannot prove whether the earlier membership change for ${input.email} completed before a later edit. Recovery stopped to preserve the newer teacher decision.`);
  }

  if (!items.length) return null;
  const counts = {
    additions: items.filter((item) => item.kind === 'membership' && item.action === 'added').length,
    reactivations: items.filter((item) => item.kind === 'membership' && item.action === 'reactivated').length,
    nameUpdates: items.filter((item) => item.kind === 'name').length,
  };
  return {
    token: rosterSyncPayloadDigest_({ requestId: normalizedRequest.requestId, items }),
    items,
    counts,
  };
}

function rosterSyncRecoveryReviewResult_(normalizedRequest, review) {
  return {
    ok: false,
    schemaVersion: 1,
    status: 'RECOVERY_REVIEW_REQUIRED',
    requestId: String(normalizedRequest.requestId || ''),
    writeContract: GD_ROSTER_SYNC_WRITE_CONTRACT,
    recoveryToken: String(review && review.token || ''),
    reviewCounts: { ...(review && review.counts || {}) },
    message: 'The earlier roster attempt stopped at an uncertain write boundary. Review the exact pending changes before authorizing them again.',
  };
}

function pruneRosterSyncRequests_(reserveSlots) {
  const properties = PropertiesService.getScriptProperties();
  const all = properties.getProperties();
  const now = Date.now();
  const unresolved = [];
  const completed = [];
  Object.entries(all).forEach(([key, raw]) => {
    if (!key.startsWith(GD_ROSTER_SYNC_REQUEST_PREFIX)) return;
    let parsed = null;
    try { parsed = JSON.parse(String(raw || '')); } catch (error) { parsed = null; }
    const bytes = utf8ByteLength_(key) + utf8ByteLength_(raw);
    if (!parsed || parsed.status === 'PENDING') {
      unresolved.push({ key, bytes });
      return;
    }
    const at = toDateOrNull_(parsed.at);
    if (parsed.status !== 'DONE' || !at) {
      unresolved.push({ key, bytes });
      return;
    }
    if (now - at.getTime() > GD_ROSTER_SYNC_REQUEST_TTL_MS) {
      properties.deleteProperty(key);
      return;
    }
    completed.push({ key, at: at.getTime(), bytes });
  });

  const keepCount = Math.max(0, GD_ROSTER_SYNC_REQUEST_MAX_RECORDS - Math.max(0, Number(reserveSlots || 0)) - unresolved.length);
  completed.sort((a, b) => b.at - a.at);
  completed.slice(keepCount).forEach((entry) => properties.deleteProperty(entry.key));

  const refreshed = properties.getProperties();
  let totalBytes = Object.entries(refreshed)
    .filter(([key]) => key.startsWith(GD_ROSTER_SYNC_REQUEST_PREFIX))
    .reduce((sum, [key, raw]) => sum + utf8ByteLength_(key) + utf8ByteLength_(raw), 0);
  const removable = completed.slice(0, keepCount).sort((a, b) => a.at - b.at);
  for (const entry of removable) {
    if (totalBytes <= GD_ROSTER_SYNC_REQUEST_MAX_TOTAL_BYTES) break;
    if (properties.getProperty(entry.key) === null) continue;
    properties.deleteProperty(entry.key);
    totalBytes -= entry.bytes;
  }
}

function rosterSyncPendingStorageIssue_(normalizedRequest, plan) {
  const properties = PropertiesService.getScriptProperties();
  const key = rosterSyncRequestKey_(normalizedRequest.requestId);
  const record = rosterSyncPendingRecord_(normalizedRequest, plan);
  const raw = JSON.stringify(record);
  const valueBytes = utf8ByteLength_(raw);
  if (valueBytes > GD_ROSTER_SYNC_PROPERTY_VALUE_TARGET_BYTES || valueBytes > GD_ROSTER_SYNC_PROPERTY_VALUE_MAX_BYTES) {
    return 'This approved roster batch is too large to store safely as one recoverable transaction. Apply a smaller batch.';
  }
  const all = properties.getProperties();
  const current = properties.getProperty(key);
  const total = Object.entries(all)
    .filter(([propertyKey]) => propertyKey.startsWith(GD_ROSTER_SYNC_REQUEST_PREFIX))
    .reduce((sum, [propertyKey, value]) => sum + utf8ByteLength_(propertyKey) + utf8ByteLength_(value), 0);
  const nextTotal = total - (current === null ? 0 : utf8ByteLength_(key) + utf8ByteLength_(current))
    + utf8ByteLength_(key) + valueBytes;
  if (nextTotal > GD_ROSTER_SYNC_REQUEST_MAX_TOTAL_BYTES) {
    return 'GoClassroom recovery storage is full because unresolved or recent roster transactions must be preserved. Resolve those transactions before starting another batch.';
  }
  return '';
}

function beginRosterSyncRequest_(normalizedRequest, plan) {
  pruneRosterSyncRequests_(1);
  const issue = rosterSyncPendingStorageIssue_(normalizedRequest, plan);
  if (issue) throw new Error(issue);
  const record = rosterSyncPendingRecord_(normalizedRequest, plan);
  PropertiesService.getScriptProperties().setProperty(
    rosterSyncRequestKey_(normalizedRequest.requestId),
    JSON.stringify(record)
  );
  return record;
}

function updateRosterSyncPendingPlan_(normalizedRequest, plan) {
  const properties = PropertiesService.getScriptProperties();
  const key = rosterSyncRequestKey_(normalizedRequest.requestId);
  const stored = readRosterSyncRequestState_(normalizedRequest);
  if (!stored || stored.status !== 'PENDING') {
    throw new Error('The saved GoClassroom recovery transaction is missing. Stop and review this batch before retrying.');
  }
  const record = {
    ...stored,
    v: 3,
    status: 'PENDING',
    updatedAt: new Date().toISOString(),
    plan,
  };
  const raw = JSON.stringify(record);
  if (utf8ByteLength_(raw) > GD_ROSTER_SYNC_PROPERTY_VALUE_TARGET_BYTES) {
    throw new Error('The saved GoClassroom recovery transaction exceeded its safe storage limit. Stop and review this batch before retrying.');
  }
  properties.setProperty(key, raw);
  return record;
}

function rememberRosterSyncRequest_(normalizedRequest, result) {
  pruneRosterSyncRequests_(1);
  const record = {
    v: 3,
    status: 'DONE',
    at: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    payloadDigest: rosterSyncPayloadDigest_(normalizedRequest),
    result,
  };
  const raw = JSON.stringify(record);
  if (utf8ByteLength_(raw) > GD_ROSTER_SYNC_PROPERTY_VALUE_TARGET_BYTES) {
    throw new Error('The completed GoClassroom roster receipt could not be stored safely.');
  }
  PropertiesService.getScriptProperties().setProperty(
    rosterSyncRequestKey_(normalizedRequest.requestId),
    raw
  );
}

function rosterSyncAuditExists_(requestId, action, student) {
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.TEACHER_AUDIT);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  const rows = sheet.getRange(2, 1, lastRow - 1, GD_HEADERS.TEACHER_AUDIT.length).getValues();
  const email = normalizeEmail_(student && student.email);
  const classPeriod = String(student && student.classPeriod || '').trim();
  return rows.some((row) => (
    String(row[6] || '') === String(action || '') &&
    normalizeEmail_(row[3]) === email &&
    String(row[5] || '').trim() === classPeriod &&
    String(row[9] || '') === String(requestId || '')
  ));
}

function auditRosterSyncActionOnce_(teacher, student, action, reason, requestId) {
  if (rosterSyncAuditExists_(requestId, action, student)) return;
  auditTeacherAction_(teacher, student, action, [], reason, requestId);
}

function getRosterSyncSnapshot(bridgeContract) {
  const settings = getSettings_();
  assertTeacher_(getActiveEmail_(), settings);
  if (bridgeContract !== GD_ROSTER_SYNC_CONTRACT) {
    throw new Error('Update GoClassroom before reading this roster. The roster sync contract has changed.');
  }
  const activeRoster = getRoster_();
  const pinCards = readPinCards_();
  const pinCardByKey = new Map(pinCards.map((card) => [card.studentKey, card]));
  const roster = activeRoster.map((student) => {
    const card = pinCardByKey.get(student.key) || null;
    const credentialReady = Boolean(
      student.pinHash && card && /^\d{5,6}$/.test(card.pin) && hashPin_(card.pin) === student.pinHash
    );
    return {
      studentEmail: student.email,
      studentName: student.name,
      classPeriod: student.classPeriod,
      active: true,
      credentialReady,
    };
  });
  return {
    ok: true,
    schemaVersion: 1,
    bridgeContract: GD_ROSTER_SYNC_CONTRACT,
    writeContract: GD_ROSTER_SYNC_WRITE_CONTRACT,
    revision: rosterSyncRevision_(activeRoster),
    serverNow: new Date().toISOString(),
    roster,
  };
}

function applyRosterSyncChanges(request, writeContract, recoveryDecision) {
  const settings = getSettings_();
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, settings);
  if (writeContract !== GD_ROSTER_SYNC_WRITE_CONTRACT) {
    throw new Error('Update GoClassroom before applying roster changes. The roster write contract has changed.');
  }

  const normalized = normalizeRosterSyncWriteRequest_(request, settings);
  const recovery = normalizeRosterSyncRecoveryDecision_(recoveryDecision);
  const replay = rosterSyncRequestReplay_(normalized);
  if (replay) return replay;

  let result = null;
  withLock_(() => {
    const replayInsideLock = rosterSyncRequestReplay_(normalized);
    if (replayInsideLock) {
      result = replayInsideLock;
      return;
    }

    flushPendingCheckInsLocked_();
    assertPinEmailBatchIdle_();

    let requestState = readRosterSyncRequestState_(normalized);
    let plan = requestState && requestState.status === 'PENDING' ? requestState.plan : null;

    if (!plan) {
      const allRows = readRosterRows_();
      const activeRows = allRows.filter((student) => student.active);
      const currentRevision = rosterSyncRevision_(activeRows);
      if (currentRevision !== normalized.baseRevision) {
        result = rosterSyncNoEffectsRejection_(
          normalized,
          'STALE_ROSTER_REVISION',
          'The roster changed after GoClassroom compared it. Compare rosters again before applying anything.'
        );
        return;
      }

      const byKey = new Map(allRows.map((student) => [student.key, student]));
      let preconditionMessage = '';
      for (const input of normalized.add) {
        const current = byKey.get(input.key);
        if (current && current.active) {
          preconditionMessage = `${input.name} is already active in ${input.classPeriod}. Compare rosters again.`;
          break;
        }
      }
      if (!preconditionMessage) {
        for (const input of normalized.updateName) {
          const current = byKey.get(input.key);
          if (!current || !current.active) {
            preconditionMessage = `The ${input.classPeriod} membership for ${input.email} changed after comparison. Compare rosters again.`;
            break;
          }
          if (current.name !== input.beforeName) {
            preconditionMessage = `The name for ${input.email} changed after comparison. Compare rosters again.`;
            break;
          }
        }
      }
      if (preconditionMessage) {
        result = rosterSyncNoEffectsRejection_(normalized, 'ROSTER_PRECONDITION_CHANGED', preconditionMessage);
        return;
      }

      const pinCards = readPinCards_();
      plan = {
        v: 2,
        addActions: normalized.add.map((input) => {
          const current = byKey.get(input.key);
          return {
            key: input.key,
            action: current ? 'reactivated' : 'added',
            beforeName: current ? current.name : '',
            stage: 'PLANNED',
          };
        }),
        nameActions: normalized.updateName.map((input) => ({ key: input.key, stage: 'PLANNED' })),
        missingPinEmails: [...new Set(normalized.add.map((input) => input.email))]
          .filter((email) => !pinCards.some((card) => card.studentEmail === email && /^\d{5,6}$/.test(card.pin))),
        missingPinCardKeys: normalized.add.map((input) => input.key)
          .filter((key) => !pinCards.some((card) => card.studentKey === key)),
      };
      pruneRosterSyncRequests_(1);
      const storageIssue = rosterSyncPendingStorageIssue_(normalized, plan);
      if (storageIssue) {
        result = rosterSyncNoEffectsRejection_(normalized, 'ROSTER_BATCH_TOO_LARGE', storageIssue);
        return;
      }
      requestState = beginRosterSyncRequest_(normalized, plan);
    }

    if (!plan || Number(plan.v || 0) !== 2) {
      throw new Error('The saved GoClassroom roster recovery plan predates the current safety model. Stop and review this transaction before retrying.');
    }

    const addActionByKey = new Map((plan.addActions || []).map((entry) => [String(entry.key || ''), entry]));
    const nameActionByKey = new Map((plan.nameActions || []).map((entry) => [String(entry.key || ''), entry]));
    const recoveryReview = rosterSyncPrewriteRecoveryReview_(normalized, plan, readRosterRows_(), requestState.at);
    const recoveryApproved = Boolean(recoveryReview && recovery && recovery.token === recoveryReview.token);
    if (recoveryReview && !recoveryApproved) {
      result = rosterSyncRecoveryReviewResult_(normalized, recoveryReview);
      return;
    }
    const recoveryApprovedKeys = new Set(recoveryApproved
      ? recoveryReview.items.map((item) => `${item.kind}:${item.key}`)
      : []);
    const rosterSheet = getSpreadsheet_().getSheetByName(GD_SHEETS.ROSTER);
    const pinSheet = getSpreadsheet_().getSheetByName(GD_SHEETS.PINS);

    for (const input of normalized.updateName) {
      const progress = nameActionByKey.get(input.key);
      if (!progress || !['PLANNED', 'STARTED', 'DONE'].includes(String(progress.stage || ''))) {
        throw new Error('The saved GoClassroom name-recovery plan is invalid. Stop and review this transaction.');
      }
      let current = readRosterRows_().find((student) => student.key === input.key) || null;

      if (progress.stage === 'DONE') {
        if (!current || !current.active || current.name !== input.name) {
          throw new Error(`The ${input.classPeriod} membership for ${input.email} changed after this approved batch was applied. Recovery stopped to preserve the newer teacher decision.`);
        }
        continue;
      }

      let writeName = false;
      if (progress.stage === 'STARTED') {
        if (current && current.active && current.name === input.name) {
          // The earlier write is already provable; continue recovery without rewriting it.
        } else if (recoveryApprovedKeys.has(`name:${input.key}`) && current && current.active && current.name === input.beforeName) {
          writeName = true;
        } else {
          throw new Error(`GoClassroom cannot prove whether the earlier name update for ${input.email} completed before a later edit. Recovery stopped to preserve the newer teacher decision.`);
        }
      } else {
        if (!current || !current.active || current.name !== input.beforeName) {
          throw new Error(`The name or membership for ${input.email} changed before this approved correction could start. Recovery stopped for teacher review.`);
        }
        progress.stage = 'STARTED';
        updateRosterSyncPendingPlan_(normalized, plan);
        writeName = true;
      }
      if (writeName) {
        rosterSheet.getRange(current.row, 2).setValue(input.name);
        gdForget_('roster');
        current = readRosterRows_().find((student) => student.key === input.key) || null;
        if (!current || !current.active || current.name !== input.name) {
          throw new Error(`GoClassroom could not verify the approved name update for ${input.email} after writing it.`);
        }
      }

      const card = readPinCards_().find((entry) => entry.studentKey === input.key) || null;
      if (card && card.studentName !== input.name) {
        pinSheet.getRange(card.row, 2).setValue(input.name);
        gdForget_('pincards');
      }
      progress.stage = 'DONE';
      updateRosterSyncPendingPlan_(normalized, plan);
    }

    for (const input of normalized.add) {
      const progress = addActionByKey.get(input.key);
      if (!progress || !['added', 'reactivated'].includes(String(progress.action || '')) ||
          !['PLANNED', 'STARTED', 'DONE'].includes(String(progress.stage || ''))) {
        throw new Error('The saved GoClassroom membership-recovery plan is invalid. Stop and review this transaction.');
      }

      let refreshedRows = readRosterRows_();
      let sameStudentRows = refreshedRows.filter((student) => student.email === input.email);
      let sameMembership = sameStudentRows.find((student) => student.key === input.key) || null;

      if (progress.stage === 'DONE') {
        if (!sameMembership || !sameMembership.active || sameMembership.name !== input.name) {
          throw new Error(`The ${input.classPeriod} membership for ${input.email} changed after this approved batch was applied. Recovery stopped to preserve the newer teacher decision.`);
        }
        continue;
      }

      let writeMembership = false;
      if (progress.stage === 'STARTED') {
        if (sameMembership && sameMembership.active && sameMembership.name === input.name) {
          // The earlier write is already provable; continue recovery without rewriting it.
        } else if (recoveryApprovedKeys.has(`membership:${input.key}`)) {
          const exactPrewriteState = progress.action === 'added'
            ? !sameMembership
            : Boolean(sameMembership && !sameMembership.active && sameMembership.name === progress.beforeName);
          if (!exactPrewriteState) {
            throw new Error(`GoClassroom cannot prove whether the earlier membership change for ${input.email} completed before a later edit. Recovery stopped to preserve the newer teacher decision.`);
          }
          writeMembership = true;
        } else {
          throw new Error(`GoClassroom cannot prove whether the earlier membership change for ${input.email} completed before a later edit. Recovery stopped to preserve the newer teacher decision.`);
        }
      } else {
        if (progress.action === 'added') {
          if (sameMembership) {
            throw new Error(`The ${input.classPeriod} membership for ${input.email} appeared before the approved addition could start. Recovery stopped for teacher review.`);
          }
        } else {
          if (!sameMembership || sameMembership.active || sameMembership.name !== progress.beforeName) {
            throw new Error(`The retained ${input.classPeriod} membership for ${input.email} changed before reactivation could start. Recovery stopped for teacher review.`);
          }
        }

        progress.stage = 'STARTED';
        updateRosterSyncPendingPlan_(normalized, plan);
        writeMembership = true;
      }

      if (writeMembership) {
        const accessMode = getStudentPassAccess_(input.email);
        const unlimited = accessMode === 'UNLIMITED';
        const existingPinHash = (sameStudentRows.find((student) => student.pinHash) || {}).pinHash || '';
        let rosterRow;
        if (sameMembership) {
          rosterRow = sameMembership.row;
          rosterSheet.getRange(rosterRow, 1, 1, GD_HEADERS.ROSTER.length).setValues([[
            input.email, input.name, input.classPeriod, sameMembership.pinHash || existingPinHash,
            true, unlimited, accessMode,
          ]]);
        } else {
          rosterSheet.appendRow([
            input.email, input.name, input.classPeriod, existingPinHash,
            true, unlimited, accessMode,
          ]);
          rosterRow = rosterSheet.getLastRow();
        }
        rosterSheet.getRange(rosterRow, 6).insertCheckboxes().setValue(unlimited);
        gdForget_('roster');
        gdForget_('unlimited');

        refreshedRows = readRosterRows_();
        sameStudentRows = refreshedRows.filter((student) => student.email === input.email);
        sameMembership = sameStudentRows.find((student) => student.key === input.key) || null;
        if (!sameMembership || !sameMembership.active || sameMembership.name !== input.name) {
          throw new Error(`GoClassroom could not verify the approved membership change for ${input.email} after writing it.`);
        }
      }

      const accessMode = getStudentPassAccess_(input.email);
      const unlimited = accessMode === 'UNLIMITED';
      rosterSheet.getRange(sameMembership.row, 6).insertCheckboxes().setValue(unlimited);
      gdForget_('roster');
      gdForget_('unlimited');
      progress.stage = 'DONE';
      updateRosterSyncPendingPlan_(normalized, plan);
    }

    ensureOnePinPerStudent_({
      createMissing: true,
      studentEmails: [...new Set(normalized.add.map((input) => input.email))],
    });

    // Reactivation may intentionally correct a retained membership name. A PIN
    // card can predate that correction, so repair and then re-read the card
    // before this approved batch is allowed to complete.
    for (const input of normalized.add) {
      const progress = addActionByKey.get(input.key);
      if (!progress || progress.action !== 'reactivated') continue;
      let card = readPinCards_().find((entry) => entry.studentKey === input.key) || null;
      if (!card) {
        throw new Error(`GoClassroom could not verify the PIN card for the reactivated membership for ${input.email}. Recovery remains pending; retry this same batch.`);
      }
      if (card.studentName !== input.name) {
        pinSheet.getRange(card.row, 2).setValue(input.name);
        gdForget_('pincards');
        card = readPinCards_().find((entry) => entry.studentKey === input.key) || null;
      }
      if (!card || card.studentName !== input.name) {
        throw new Error(`GoClassroom could not verify the corrected PIN-card name for the reactivated membership for ${input.email}. Recovery remains pending; retry this same batch.`);
      }
    }

    const finalRosterRows = readRosterRows_();
    const finalCards = readPinCards_();
    const verifiedCredentialMemberships = normalized.add.filter((input) => {
      const membership = finalRosterRows.find((student) => student.key === input.key && student.active) || null;
      const card = finalCards.find((entry) => entry.studentKey === input.key && /^\d{5,6}$/.test(entry.pin)) || null;
      return Boolean(membership && membership.name === input.name && card && card.studentName === input.name &&
        membership.pinHash && membership.pinHash === hashPin_(card.pin));
    }).length;
    if (verifiedCredentialMemberships !== normalized.add.length) {
      throw new Error('GoClassroom could not verify usable PIN credentials for every approved membership. Recovery remains pending; retry this same batch.');
    }

    const affectedKeys = new Set([
      ...normalized.add.map((input) => input.key),
      ...normalized.updateName.map((input) => input.key),
    ]);
    affectedKeys.forEach((studentKey) => rebuildCheckInSummaryForStudent_(studentKey));

    normalized.add.forEach((input) => {
      const progress = addActionByKey.get(input.key);
      const auditAction = progress && progress.action === 'reactivated'
        ? 'GOCLASSROOM_ROSTER_MEMBERSHIP_REACTIVATED'
        : 'GOCLASSROOM_ROSTER_MEMBERSHIP_ADDED';
      auditRosterSyncActionOnce_(teacher, {
        email: input.email, name: input.name, classPeriod: input.classPeriod,
      }, auditAction, 'Approved in GoClassroom roster sync', normalized.requestId);
    });
    normalized.updateName.forEach((input) => auditRosterSyncActionOnce_(teacher, {
      email: input.email, name: input.name, classPeriod: input.classPeriod,
    }, 'GOCLASSROOM_ROSTER_NAME_UPDATED', 'Approved GoClassroom name correction', normalized.requestId));

    const addedCount = (plan.addActions || []).filter((entry) => entry.action === 'added').length;
    const reactivatedCount = (plan.addActions || []).filter((entry) => entry.action === 'reactivated').length;
    const createdPins = (plan.missingPinEmails || []).filter((email) => (
      finalCards.some((card) => card.studentEmail === email && /^\d{5,6}$/.test(card.pin))
    )).length;
    const createdPinCards = (plan.missingPinCardKeys || []).filter((key) => (
      finalCards.some((card) => card.studentKey === key && /^\d{5,6}$/.test(card.pin))
    )).length;

    const newRevision = rosterSyncRevision_(getRoster_());
    result = {
      ok: true,
      schemaVersion: 1,
      requestId: normalized.requestId,
      appliedAt: new Date().toISOString(),
      writeContract: GD_ROSTER_SYNC_WRITE_CONTRACT,
      previousRevision: normalized.baseRevision,
      revision: newRevision,
      counts: {
        added: addedCount,
        reactivated: reactivatedCount,
        nameRowsUpdated: normalized.updateName.length,
        requestedNameUpdates: normalized.updateName.length,
        createdPins,
        createdPinCards,
        verifiedCredentialMemberships,
      },
    };
    rememberRosterSyncRequest_(normalized, result);
  }, 30000, 'GoClassroom roster sync');

  return result;
}

/* ------------------------------------------------------ classroom setup ---- */

const GD_MAX_PERIOD = 8;
const GD_SETUP_SOURCE = 'Teacher setup';

function clockFromMinutes_(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

const GD_REDUCED_LABEL = 'Reduced day';

/** Periods 1–8 of one bell profile, blank where the profile has no bell. */
function bellProfileRows_(key) {
  const profile = (getBellScheduleIndex_()[key] || { periods: {} }).periods;
  const rows = [];
  for (let period = 1; period <= GD_MAX_PERIOD; period += 1) {
    const entry = profile[period];
    rows.push({
      period,
      start: entry ? clockFromMinutes_(entry.start) : '',
      end: entry ? clockFromMinutes_(entry.end) : '',
    });
  }
  return rows;
}

/** What a teacher needs to see to finish or adjust their classroom setup. */
function classroomSetupView_(settings) {
  const normal = (getBellScheduleIndex_().NORMAL || { periods: {} }).periods;
  const periods = bellProfileRows_('NORMAL');
  const calendar = getSchoolCalendarIndex_();
  return {
    periods,
    reducedPeriods: bellProfileRows_('REDUCED'),
    reducedDates: Object.keys(calendar.schedules || {})
      .filter((key) => calendar.schedules[key] === 'REDUCED' && calendar.overrides[key] !== false)
      .sort(),
    bellsReady: Object.keys(normal).length > 0,
    studentEmailDomain: String(settings.STUDENT_EMAIL_DOMAIN || ''),
    yearStart: String(settings.SCHOOL_YEAR_START || ''),
    yearEnd: String(settings.SCHOOL_YEAR_END || ''),
    noSchoolDates: Object.keys(calendar.overrides || {}).filter((key) => calendar.overrides[key] === false).sort(),
    studentCount: new Set(getRoster_().map((student) => student.email)).size,
    membershipCount: getRoster_().length,
    studentLink: webAppUrl_(''),
    kioskLink: webAppUrl_('kiosk'),
  };
}

function teacherGetClassroomSetup(clientContract) {
  const settings = getSettings_();
  assertTeacher_(getActiveEmail_(), settings);
  assertTeacherClient_(clientContract);
  return classroomSetupView_(settings);
}

/** Checked bell times for one profile. `label` prefixes messages, e.g. "Reduced day, ". */
function normalizeBellPeriods_(list, label) {
  const periods = [];
  (Array.isArray(list) ? list : []).forEach((row) => {
    const period = Number(row && row.period);
    const startText = String(row && row.start || '').trim();
    const endText = String(row && row.end || '').trim();
    if (!startText && !endText) return;
    if (!Number.isInteger(period) || period < 1 || period > GD_MAX_PERIOD) throw new Error('Only Periods 1 through 8 can be scheduled.');
    const start = bellMinutes_(startText);
    const end = bellMinutes_(endText);
    if (start === null || end === null) throw new Error(`${label}Period ${period}: enter both a start and an end time.`);
    if (start >= end) throw new Error(`${label}Period ${period}: the end time must be after the start time.`);
    periods.push({ period, start, end });
  });
  const ordered = periods.slice().sort((a, b) => a.start - b.start);
  ordered.forEach((entry, index) => {
    if (index && entry.start < ordered[index - 1].end) {
      throw new Error(`${label}Period ${ordered[index - 1].period} and Period ${entry.period} overlap. Check those times.`);
    }
  });
  return periods;
}

/** A list of YYYY-MM-DD dates from an array or a pasted block of text. */
function normalizeSetupDates_(value, what) {
  const dates = [...new Set((Array.isArray(value) ? value : String(value || '').split(/[\s,]+/))
    .map((entry) => String(entry || '').trim())
    .filter(Boolean))];
  const bad = dates.find((entry) => !/^\d{4}-\d{2}-\d{2}$/.test(entry));
  if (bad) throw new Error(`"${bad}" is not a date. Use the calendar picker for ${what}.`);
  if (dates.length > 200) throw new Error(`Enter at most 200 ${what}.`);
  return dates.sort();
}

function normalizeClassroomSetup_(setup) {
  if (!setup || typeof setup !== 'object') throw new Error('Nothing was saved. Fill in the setup form and try again.');
  const periods = normalizeBellPeriods_(setup.periods, '');
  if (!periods.length) throw new Error('Enter the start and end time for at least one class period.');
  // Reduced-day fields are optional: a caller that leaves them out changes nothing about reduced days.
  const reducedPeriods = Array.isArray(setup.reducedPeriods) ? normalizeBellPeriods_(setup.reducedPeriods, 'Reduced day, ') : null;
  const reducedDates = setup.reducedDates === undefined || setup.reducedDates === null
    ? null
    : normalizeSetupDates_(setup.reducedDates, 'reduced days');
  if (reducedDates && reducedDates.length && reducedPeriods && !reducedPeriods.length) {
    throw new Error('Enter the reduced-day bell times, or remove the reduced-day dates.');
  }

  const studentEmailDomain = String(setup.studentEmailDomain || '').trim().toLowerCase().replace(/^@/, '');
  if (studentEmailDomain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(studentEmailDomain)) {
    throw new Error('The student email ending should look like students.yourschool.org.');
  }
  const dateOk = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);
  const yearStart = String(setup.yearStart || '').trim();
  const yearEnd = String(setup.yearEnd || '').trim();
  if ((yearStart && !dateOk(yearStart)) || (yearEnd && !dateOk(yearEnd))) throw new Error('Enter the first and last day of school as dates.');
  if (yearStart && yearEnd && yearStart > yearEnd) throw new Error('The first day of school must come before the last day.');
  const noSchoolDates = normalizeSetupDates_(setup.noSchoolDates, 'no-school days');
  const both = reducedDates ? reducedDates.find((key) => noSchoolDates.includes(key)) : null;
  if (both) throw new Error(`${both} is listed as both a no-school day and a reduced day. Keep it in one list.`);
  return { periods, reducedPeriods, reducedDates, studentEmailDomain, yearStart, yearEnd, noSchoolDates };
}

/**
 * Save the teacher's regular bell times, school-year dates, student email
 * ending, and no-school days. Only the NORMAL bell profile and calendar rows
 * this screen created are replaced; reduced/half-day profiles and official
 * calendar rows are left exactly as they were.
 */
function teacherSaveClassroomSetup(setup, clientContract) {
  const teacher = getActiveEmail_();
  const settings = getSettings_();
  assertTeacher_(teacher, settings);
  assertTeacherClient_(clientContract);
  saveClassroomSetup_(teacher, normalizeClassroomSetup_(setup));
  const state = getTeacherState_({ includePinStatus: true });
  state.noticeMessage = 'Classroom setup saved. Your bell times are now in effect.';
  return state;
}

/** Writes an already-normalized classroom setup. Callers check the teacher first. */
function saveClassroomSetup_(teacher, clean) {
  withLock_(() => {
    const spreadsheet = getSpreadsheet_();
    const bells = spreadsheet.getSheetByName(GD_SHEETS.BELLS);
    if (bells.getLastRow() > 1) {
      const keys = bells.getRange(2, 1, bells.getLastRow() - 1, 1).getValues();
      for (let index = keys.length - 1; index >= 0; index -= 1) {
        if (String(keys[index][0] || '').trim().toUpperCase() === 'NORMAL') bells.deleteRow(index + 2);
      }
    }
    if (clean.reducedPeriods) {
      const keys = bells.getLastRow() > 1 ? bells.getRange(2, 1, bells.getLastRow() - 1, 1).getValues() : [];
      for (let index = keys.length - 1; index >= 0; index -= 1) {
        if (String(keys[index][0] || '').trim().toUpperCase() === 'REDUCED') bells.deleteRow(index + 2);
      }
    }
    const profileRows = (key, list) => list
      .slice()
      .sort((a, b) => a.period - b.period)
      .map((entry) => [key, entry.period, clockFromMinutes_(entry.start), clockFromMinutes_(entry.end), GD_SETUP_SOURCE, new Date().toISOString()]);
    const bellRows = profileRows('NORMAL', clean.periods).concat(clean.reducedPeriods ? profileRows('REDUCED', clean.reducedPeriods) : []);
    const firstRow = bells.getLastRow() + 1;
    bells.getRange(firstRow, 3, bellRows.length, 2).setNumberFormat('@');
    bells.getRange(firstRow, 1, bellRows.length, GD_HEADERS.BELLS.length).setValues(bellRows);
    gdForget_('bell-schedules');

    const calendar = spreadsheet.getSheetByName(GD_SHEETS.CALENDAR);
    const wanted = new Set(clean.noSchoolDates);
    const wantedReduced = new Set(clean.reducedDates || []);
    const present = new Set();
    const rows = calendar.getLastRow() > 1 ? calendar.getRange(2, 1, calendar.getLastRow() - 1, GD_HEADERS.CALENDAR.length).getValues() : [];
    // Nothing is written if a reduced day falls on a closure that this screen does not manage.
    rows.forEach((row) => {
      const key = normalizeDateKey_(row[0]);
      const teacherMade = String(row[3] || '') === GD_SETUP_SOURCE;
      if (wantedReduced.has(key) && !isTruthyCell_(row[1], false) && !(teacherMade && !wanted.has(key))) {
        throw new Error(`${key} is a no-school day on your school calendar, so it cannot be a reduced day.`);
      }
    });
    for (let index = rows.length - 1; index >= 0; index -= 1) {
      const row = rows[index];
      const key = normalizeDateKey_(row[0]);
      const teacherMade = String(row[3] || '') === GD_SETUP_SOURCE;
      const schoolDay = isTruthyCell_(row[1], false);
      const scheduleKey = String(row[5] || '').trim().toUpperCase();
      present.add(key);
      const staleNoSchool = teacherMade && !schoolDay && !wanted.has(key);
      const staleReduced = clean.reducedDates && teacherMade && schoolDay && scheduleKey === 'REDUCED' && !wantedReduced.has(key);
      if (staleNoSchool || staleReduced) {
        calendar.deleteRow(index + 2);
        present.delete(key);
        continue;
      }
      if (clean.reducedDates && schoolDay) {
        // Official calendar rows stay; only which bell schedule they use changes.
        if (wantedReduced.has(key) && scheduleKey !== 'REDUCED') calendar.getRange(index + 2, 6).setValue('REDUCED');
        if (!wantedReduced.has(key) && scheduleKey === 'REDUCED') calendar.getRange(index + 2, 6).setValue('NORMAL');
      }
    }
    const added = clean.noSchoolDates
      .filter((key) => !present.has(key))
      .map((key) => [key, false, 'No school', GD_SETUP_SOURCE, new Date().toISOString(), ''])
      .concat((clean.reducedDates || [])
        .filter((key) => !present.has(key))
        .map((key) => [key, true, GD_REDUCED_LABEL, GD_SETUP_SOURCE, new Date().toISOString(), 'REDUCED']));
    if (added.length) {
      const start = calendar.getLastRow() + 1;
      calendar.getRange(start, 1, added.length, 1).setNumberFormat('@');
      calendar.getRange(start, 1, added.length, GD_HEADERS.CALENDAR.length).setValues(added);
    }
    gdForget_('school-calendar');

    setSettingValue_('STUDENT_EMAIL_DOMAIN', clean.studentEmailDomain);
    setSettingValue_('SCHOOL_YEAR_START', clean.yearStart);
    setSettingValue_('SCHOOL_YEAR_END', clean.yearEnd);
    // Students on a different Google domain than their teacher would be
    // turned away by the school-account check; their PIN still guards them.
    const schoolDomain = String(getSettings_().SCHOOL_DOMAIN || '').toLowerCase();
    if (schoolDomain && clean.studentEmailDomain &&
        clean.studentEmailDomain !== schoolDomain && !clean.studentEmailDomain.endsWith(`.${schoolDomain}`)) {
      setSettingValue_('SCHOOL_DOMAIN', '');
    }
    auditTeacherAction_(teacher, { email: '', name: 'Classroom setup', classPeriod: 'All classes' }, 'CLASSROOM_SETUP_SAVED', [],
      `${clean.periods.length} periods; ${clean.noSchoolDates.length} no-school days; ${clean.reducedDates ? `${clean.reducedDates.length} reduced days; ` : ''}students @${clean.studentEmailDomain || 'any'}`, '');
  }, 30000, 'classroom setup');
}

/**
 * Turn pasted spreadsheet rows into roster additions for one class. Accepts
 * "First<TAB>Last<TAB>email", "Name<TAB>email", or comma-separated versions,
 * with or without a header row. Nothing is written if any row is unreadable.
 */
function parsePastedStudents_(text, classPeriod, settings) {
  const lines = String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Paste at least one student: a name and a school email on each line.');
  if (lines.length > GD_ROSTER_SYNC_MAX_WRITES) throw new Error(`Paste at most ${GD_ROSTER_SYNC_MAX_WRITES} students at a time.`);
  const rows = [];
  const problems = [];
  lines.forEach((line, index) => {
    const cells = (line.includes('\t') ? line.split('\t') : line.split(','))
      .map((cell) => cell.trim().replace(/^"|"$/g, '').trim())
      .filter(Boolean);
    const emailIndex = cells.findIndex((cell) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cell));
    if (emailIndex < 0) {
      if (index === 0 && /mail/i.test(line)) return; // header row
      problems.push(`line ${index + 1}: no email address`);
      return;
    }
    const names = cells.filter((_, cellIndex) => cellIndex !== emailIndex && !/@/.test(cells[cellIndex]));
    let name = '';
    if (names.length === 1) name = names[0];
    else if (names.length >= 2) name = `${names[1]}, ${names[0]}`;
    if (!name) {
      problems.push(`line ${index + 1}: no student name`);
      return;
    }
    try {
      rows.push(normalizeRosterInput_(name, cells[emailIndex], classPeriod, settings));
    } catch (error) {
      problems.push(`line ${index + 1}: ${error.message}`);
    }
  });
  if (problems.length) {
    throw new Error(`Nothing was added. Fix ${problems.length === 1 ? 'this line' : 'these lines'} and paste again — ${problems.slice(0, 5).join('; ')}${problems.length > 5 ? '; …' : ''}`);
  }
  if (!rows.length) throw new Error('Paste at least one student: a name and a school email on each line.');
  return rows;
}

/**
 * Bulk add from a paste box. Uses the same revision-checked, idempotent,
 * PIN-verifying batch writer as GoClassroom roster sync, so pasted students
 * get exactly the same safety as synced ones. Already-active memberships are
 * skipped, never duplicated.
 */
function teacherPasteStudents(text, classPeriod, clientContract) {
  const teacher = getActiveEmail_();
  const settings = getSettings_();
  assertTeacher_(teacher, settings);
  assertTeacherClient_(clientContract);
  const rows = parsePastedStudents_(text, classPeriod, settings);
  const snapshot = getRosterSyncSnapshot(GD_ROSTER_SYNC_CONTRACT);
  const activeKeys = new Set(getRoster_().map((student) => student.key));
  const seen = new Set();
  const add = rows.filter((row) => {
    if (activeKeys.has(row.key) || seen.has(row.key)) return false;
    seen.add(row.key);
    return true;
  }).map((row) => ({ studentName: row.name, studentEmail: row.email, classPeriod: row.classPeriod }));
  const skipped = rows.length - add.length;
  let result = { ok: true, counts: { added: 0, reactivated: 0, createdPins: 0 } };
  if (add.length) {
    result = applyRosterSyncChanges({
      confirmation: GD_ROSTER_SYNC_CONFIRMATION,
      requestId: `paste-${Utilities.getUuid().replace(/-/g, '')}`,
      baseRevision: snapshot.revision,
      add,
      updateName: [],
    }, GD_ROSTER_SYNC_WRITE_CONTRACT, null);
    if (!result || result.ok !== true) {
      throw new Error((result && result.message) || 'Nothing was added. Refresh the page and paste again.');
    }
  }
  gdClearMemo_();
  const state = getTeacherState_({ includePinStatus: true });
  const counts = result.counts || {};
  const joined = Number(counts.added || 0) + Number(counts.reactivated || 0);
  state.noticeMessage = `${joined} student${joined === 1 ? '' : 's'} added to ${rows[0].classPeriod}`
    + (skipped ? `; ${skipped} already on the roster` : '')
    + (Number(counts.createdPins || 0) ? `; ${counts.createdPins} new PIN${Number(counts.createdPins) === 1 ? '' : 's'} created` : '')
    + '. New PINs are on the PIN Cards tab and in PIN delivery.';
  return state;
}

function refreshTeacherState(clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  expireClassQueuesIfNeeded_();
  return getTeacherState_({ includePinStatus: false });
}

function teacherSetPassLimits(maxActivePasses, studentPassLimit, clientContract) {
  const settings = getSettings_();
  return teacherSetPassRules(
    maxActivePasses,
    studentPassLimit,
    numberSetting_(settings, 'DAILY_PASS_LIMIT', 0),
    numberSetting_(settings, 'PASS_COOLDOWN_MINUTES', 5),
    numberSetting_(settings, 'LATE_AFTER_MINUTES', 10),
    numberSetting_(settings, 'STALE_PASS_MINUTES', 20),
    clientContract
  );
}

function teacherSetPassRules(maxActivePasses,studentPassLimit,dailyPassLimit,cooldownMinutes,lateMinutes,staleMinutes, clientContract){
  const teacher=getActiveEmail_(); const before=getSettings_(); assertTeacher_(teacher,before);
  assertTeacherClient_(clientContract);
  const maxActive=Number(maxActivePasses),perStudentLimit=Number(studentPassLimit),perDayLimit=Number(dailyPassLimit),
    cooldown=Number(cooldownMinutes),late=Number(lateMinutes),stale=Number(staleMinutes);
  if(!Number.isInteger(maxActive)||maxActive<1||maxActive>10) throw new Error('Concurrent passes must be a whole number from 1 through 10.');
  if(!Number.isInteger(perStudentLimit)||perStudentLimit<0||perStudentLimit>500) throw new Error('The per-student marking-period limit must be a whole number from 0 through 500. Use 0 for unlimited.');
  if(!Number.isInteger(perDayLimit)||perDayLimit<0||perDayLimit>25) throw new Error('The daily pass limit must be a whole number from 0 through 25. Use 0 for unlimited.');
  if(!Number.isInteger(cooldown)||cooldown<0||cooldown>180) throw new Error('The return cooldown must be a whole number from 0 through 180 minutes.');
  if(!Number.isInteger(late)||late<1||late>120) throw new Error('The late-pass warning must be a whole number from 1 through 120 minutes.');
  if(!Number.isInteger(stale)||stale<late||stale>240) throw new Error('The forgotten-pass warning must be a whole number at least as large as the late warning and no more than 240 minutes.');
  withLock_(()=>{
    setSettingValue_('MAX_ACTIVE_PASSES',String(maxActive)); setSettingValue_('STUDENT_PASS_LIMIT',String(perStudentLimit));
    setSettingValue_('DAILY_PASS_LIMIT',String(perDayLimit)); setSettingValue_('PASS_COOLDOWN_MINUTES',String(cooldown));
    setSettingValue_('LATE_AFTER_MINUTES',String(late)); setSettingValue_('STALE_PASS_MINUTES',String(stale)); settleWaitingQueue_();
    const detail=[`capacity ${before.MAX_ACTIVE_PASSES||''}->${maxActive}`,`class limit ${before.STUDENT_PASS_LIMIT||''}->${perStudentLimit}`,
      `daily limit ${before.DAILY_PASS_LIMIT||''}->${perDayLimit}`,`cooldown ${before.PASS_COOLDOWN_MINUTES||''}->${cooldown}`,
      `late ${before.LATE_AFTER_MINUTES||''}->${late}`,`stale ${before.STALE_PASS_MINUTES||''}->${stale}`].join('; ');
    auditTeacherAction_(teacher,{email:'',name:'Classroom policy',classPeriod:'All classes'},'PASS_RULES_CHANGED',[],detail,'');
  });
  return getTeacherState_({includePinStatus:false});
}

function teacherSetCheckInWindow(checkInWindowMinutes,clientContract){
  const teacher=getActiveEmail_(); const before=getSettings_(); assertTeacher_(teacher,before); assertTeacherClient_(clientContract);
  const minutes=Number(checkInWindowMinutes);
  if(!Number.isInteger(minutes)||minutes<1||minutes>240) throw new Error('The on-time check-in window must be a whole number from 1 through 240 minutes.');
  withLock_(()=>{
    setSettingValue_('CHECKIN_WINDOW_MINUTES',String(minutes));
    auditTeacherAction_(teacher,{email:'',name:'Classroom policy',classPeriod:'All classes'},'CHECKIN_WINDOW_CHANGED',[],
      `${before.CHECKIN_WINDOW_MINUTES||''} -> ${minutes} minutes`,'');
  });
  const state=getTeacherState_({includePinStatus:false});
  state.noticeMessage=`On-time check-ins now run for ${minutes} minute${minutes===1?'':'s'} after each class begins. Later student sign-ins are accepted only until that class ends.`;
  return state;
}

function teacherResetStudentPassCounters(confirmText, clientContract){
  const teacher=getActiveEmail_(),settings=getSettings_(); assertTeacher_(teacher,settings);
  assertTeacherClient_(clientContract);
  if(String(confirmText||'')!=='RESET ALL STUDENTS') throw new Error('No counters were reset. Confirm the marking-period reset from the teacher dashboard.');
  const resetAt=new Date().toISOString();
  withLock_(()=>{
    setSettingValue_('STUDENT_PASS_RESET_AT',resetAt);
    auditTeacherAction_(teacher,{email:'',name:'Classroom policy',classPeriod:'All classes'},'PASS_MARKING_PERIOD_RESET',[],
      `Previous reset ${settings.STUDENT_PASS_RESET_AT||'none'}; new reset ${resetAt}`,'');
  });
  return getTeacherState_({includePinStatus:false});
}

function teacherSetStudentUnlimited(studentEmail, unlimited, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  throw new Error('Refresh the teacher dashboard to change pass access.');
}

function teacherSetStudentPassAccess(studentEmail, accessMode, reason, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  const email = normalizeEmail_(studentEmail);
  const mode = String(accessMode || '').toUpperCase();
  const cleanReason = String(reason || '').trim().slice(0, 300);
  if (!email || !['STANDARD', 'UNLIMITED', 'ESCORT_ONLY'].includes(mode)) throw new Error('Choose a student and valid pass access.');
  if (!cleanReason) throw new Error('Enter a short private reason for this access change.');
  assertPlainSheetText_(cleanReason, 'Access reason');
  withLock_(() => {
    const rows = readRosterRows_().filter((student) => student.email === email);
    if (!rows.some((student) => student.active)) throw new Error('That student is not active on the roster.');
    const previous = getStudentPassAccess_(email);
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.ROSTER);
    rows.forEach((student) => sheet.getRange(student.row, 6, 1, 2).setValues([[mode === 'UNLIMITED', mode]]));
    gdClearMemo_();
    rows.forEach((student) => auditTeacherAction_(getActiveEmail_(), student, 'PASS_ACCESS_CHANGED', [previous + ' -> ' + mode], cleanReason, ''));
    if (mode === 'ESCORT_ONLY') closeWaitingQueueForEmail_(email, 'INELIGIBLE', 'Ask your teacher.');
  });
  return getTeacherState_({ includePinStatus: false });
}

function teacherAddStudentClass(studentName, studentEmail, classPeriod, clientContract) {
  const settings = getSettings_();
  assertTeacher_(getActiveEmail_(), settings);
  assertTeacherClient_(clientContract);
  const input = normalizeRosterInput_(studentName, studentEmail, classPeriod, settings);
  let result = null;

  withLock_(() => {
    flushPendingCheckInsLocked_();
    assertPinEmailBatchIdle_();
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.ROSTER);
    const allRows = readRosterRows_();
    const sameStudentRows = allRows.filter((student) => student.email === input.email);
    const sameMembership = sameStudentRows.find((student) => student.key === input.key) || null;
    if (sameMembership && sameMembership.active) {
      throw new Error(`${input.name} is already active in ${input.classPeriod}.`);
    }

    const accessMode = getStudentPassAccess_(input.email);
    const unlimited = accessMode === 'UNLIMITED';
    const existingPinHash = (sameStudentRows.find((student) => student.pinHash) || {}).pinHash || '';

    // One school email represents one student. Keep their display name aligned
    // across every class membership when the teacher corrects or adds it here.
    sameStudentRows.forEach((student) => {
      if (student.name !== input.name) sheet.getRange(student.row, 2).setValue(input.name);
    });

    let rosterRow;
    let action;
    if (sameMembership) {
      rosterRow = sameMembership.row;
      action = 'reactivated';
      sheet.getRange(rosterRow, 1, 1, GD_HEADERS.ROSTER.length).setValues([[
        input.email,
        input.name,
        input.classPeriod,
        sameMembership.pinHash || existingPinHash,
        true,
        unlimited,
        accessMode,
      ]]);
    } else {
      action = 'added';
      sheet.appendRow([
        input.email,
        input.name,
        input.classPeriod,
        existingPinHash,
        true,
        unlimited,
        accessMode,
      ]);
      rosterRow = sheet.getLastRow();
    }
    sheet.getRange(rosterRow, 6).insertCheckboxes().setValue(unlimited);
    gdForget_('roster');
    gdForget_('unlimited');

    const pinRepair = ensureOnePinPerStudent_({ createMissing: true });
    rebuildCheckInSummaryForStudent_(input.key);
    auditTeacherAction_(getActiveEmail_(), { email: input.email, name: input.name, classPeriod: input.classPeriod },
      sameMembership ? 'ROSTER_MEMBERSHIP_REACTIVATED' : 'ROSTER_MEMBERSHIP_ADDED', [], '', input.key);
    result = {
      action,
      name: input.name,
      classPeriod: input.classPeriod,
      createdPin: pinRepair.createdPins > 0,
    };
  });

  const state = getTeacherState_({ includePinStatus: true });
  state.rosterResult = result;
  return state;
}

function teacherRemoveStudentClass(studentKey, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  const key = String(studentKey || '');
  if (!key) throw new Error('Choose a class membership to remove.');
  let result = null;

  withLock_(() => {
    flushPendingCheckInsLocked_();
    assertPinEmailBatchIdle_();
    const student = getRoster_().find((entry) => entry.key === key) || null;
    if (!student) throw new Error('That student is no longer active in this class.');

    const todayKey = dateKey_(new Date());
    const activePass = readPassLog_().find((pass) => (
      pass.status === 'OUT' && pass.studentKey === key && safeDateKey_(pass.outDate) === todayKey
    ));
    if (activePass) {
      throw new Error(`Mark ${student.name} returned before removing them from ${student.classPeriod}.`);
    }
    const waiting = readPassQueue_().find((entry) => entry.status === 'WAITING' && entry.studentKey === key);
    if (waiting) {
      throw new Error(`Remove ${student.name} from the waiting line before removing them from ${student.classPeriod}.`);
    }

    getSpreadsheet_().getSheetByName(GD_SHEETS.ROSTER).getRange(student.row, 5).setValue(false);
    auditTeacherAction_(getActiveEmail_(), student, 'ROSTER_MEMBERSHIP_REMOVED', [], '', student.key);
    PropertiesService.getScriptProperties().deleteProperty(checkInSummaryPropertyKey_(student.key));
    gdForget_('roster');
    gdForget_('unlimited');
    result = { action: 'removed', name: student.name, classPeriod: student.classPeriod };
  });

  const state = getTeacherState_({ includePinStatus: true });
  state.rosterResult = result;
  return state;
}

function normalizeRosterInput_(studentName, studentEmail, classPeriod, settings) {
  const cleanText = (value, label, maxLength) => {
    const text = String(value || '').trim().replace(/\s+/g, ' ');
    if (!text) throw new Error(`${label} is required.`);
    if (text.length > maxLength) throw new Error(`${label} is too long.`);
    assertPlainSheetText_(text, label);
    return text;
  };
  const name = cleanText(studentName, 'Student name', 120);
  const emailText = String(studentEmail || '').trim();
  assertPlainSheetText_(emailText, 'Student email');
  const email = normalizeEmail_(emailText);
  const className = cleanText(classPeriod, 'Class / period', 120);
  if (!periodNumberFromClass_(className)) {
    throw new Error('Class / period must begin with Period 1 through Period 8 so GrantDesk can apply the bell schedule.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter the student’s full school email address.');
  }
  const studentDomain = String((settings && settings.STUDENT_EMAIL_DOMAIN) || '').trim().toLowerCase();
  if (studentDomain && email.split('@').pop() !== studentDomain) {
    throw new Error(`Student email must end in @${studentDomain}.`);
  }
  return { name, email, classPeriod: className, key: rosterKey_(email, className) };
}

function assertPlainSheetText_(value, label) {
  if (/^[=+\-@]/.test(String(value || '').trim())) {
    throw new Error(`${label} cannot begin with =, +, -, or @.`);
  }
}

function teacherRemoveFromQueue(queueId, clientContract) {
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, getSettings_());
  assertTeacherClient_(clientContract);
  withLock_(() => {
    const entry = readPassQueue_().find((item) => (
      item.status === 'WAITING' && item.queueId === String(queueId || '')
    ));
    if (entry) closeQueueRow_(entry.row, 'REMOVED', `Removed by ${teacher}`);
    settleWaitingQueue_();
  });
  return getTeacherState_({ includePinStatus: false });
}

function teacherStartPass(studentKey, reason, clientContract) {
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, getSettings_());
  assertTeacherClient_(clientContract);
  const cleanReason = String(reason || '').trim().slice(0, 300);
  assertPlainSheetText_(cleanReason, 'Override reason');

  let overrideReason = '';
  withLock_(() => {
    const student = getStudentByKey_(studentKey);
    if (!student) throw new Error('That student is not active on the roster.');
    const snapshot = getPassSnapshot_();
    reapExpiredQueue_(snapshot.expiredQueue);
    const existingPass = snapshot.active.find((pass) => pass.studentEmail === student.email);
    if (existingPass) {
      // A prior teacher start can commit the pass and then fail during audit
      // or queue cleanup. Replay repairs those effects instead of a second pass.
      if (existingPass.method === 'teacher' && normalizeEmail_(existingPass.endedBy) === normalizeEmail_(teacher)) {
        const prefix = 'Started by teacher override:';
        const persistedRestrictions = String(existingPass.note || '').startsWith(prefix)
          ? String(existingPass.note || '').slice(prefix.length).trim().split(',').map((item) => item.trim()).filter(Boolean)
          : [];
        const auditAction = persistedRestrictions.includes('ESCORT_ONLY') ? 'ESCORTED_PASS_STARTED' : 'PASS_STARTED';
        overrideReason = persistedRestrictions.join(', ');
        ensureTeacherActionMatchesState_(
          teacher, student, auditAction, persistedRestrictions, cleanReason, existingPass.passId
        );
      }
      closeWaitingQueueForEmail_(student.email, 'STARTED', 'An active pass already exists for this student');
      settleWaitingQueue_();
      return;
    }
    if (!snapshot.openSlots) {
      throw new Error('Every pass slot is in use. End an active pass or raise the limit first.');
    }
    const allowance = getStudentPassAllowance_(student, snapshot.settings, snapshot.log);
    const session = getClassSession_(student);
    const restrictions = [];
    if (!session.passRequestAllowed) restrictions.push(session.blockReason);
    if (allowance.accessMode === 'ESCORT_ONLY') restrictions.push('ESCORT_ONLY');
    if (allowance.limitReached) restrictions.push('marking-period limit');
    if (allowance.dailyLimitReached) restrictions.push('daily limit');
    if (allowance.cooldownActive) restrictions.push('return cooldown');
    overrideReason = restrictions.join(', ');
    if (restrictions.length && !cleanReason) throw new Error('Enter a short private reason for this teacher override.');
    const passId = Utilities.getUuid();
    getSpreadsheet_().getSheetByName(GD_SHEETS.LOG).appendRow([
      passId, student.email, student.name, student.classPeriod, snapshot.settings.DESTINATION,
      new Date(), '', '', 'teacher', 'OUT', teacher,
      overrideReason ? `Started by teacher override: ${overrideReason}` : 'Started by teacher',
      'PROVISIONAL', 'Active pass; final duration is not known yet', new Date(),
      'TEACHER', new Date(), Utilities.getUuid(), '', '', '',
    ]);
    gdForget_('passlog');
    ensureTeacherActionMatchesState_(
      teacher,
      student,
      allowance.accessMode === 'ESCORT_ONLY' ? 'ESCORTED_PASS_STARTED' : 'PASS_STARTED',
      restrictions,
      cleanReason,
      passId
    );
    closeWaitingQueueForEmail_(student.email, 'STARTED', 'Pass started by teacher');
    settleWaitingQueue_();
  });
  const state = getTeacherState_({ includePinStatus: false });
  if (overrideReason) state.noticeMessage = `Teacher override recorded: ${overrideReason}.`;
  return state;
}

function teacherEndPass(passId, note, clientContract) {
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, getSettings_());
  assertTeacherClient_(clientContract);
  const cleanNote = String(note || '').trim().slice(0, 300);
  assertPlainSheetText_(cleanNote, 'Return note');
  withLock_(() => {
    let pass = readPassLog_().find((entry) => entry.passId === String(passId || ''));
    if (!pass) throw new Error('That pass is no longer available. Refresh the teacher dashboard.');
    if (pass.status === 'OUT') {
      closePassById_(pass.passId, teacher, cleanNote);
      pass = readPassLog_().find((entry) => entry.passId === String(passId || '')) || pass;
    } else if (!(pass.status === 'RETURNED' && normalizeEmail_(pass.endedBy) === normalizeEmail_(teacher))) {
      throw new Error('That pass is no longer active. Refresh the teacher dashboard.');
    }
    const student = { email: pass.studentEmail, name: pass.studentName, classPeriod: pass.classPeriod };
    ensureTeacherActionMatchesState_(
      teacher, student, 'PASS_RETURNED', [], String(pass.note || cleanNote), pass.passId
    );
    settleWaitingQueue_();
  });
  return getTeacherState_({ includePinStatus: false });
}

function teacherGetCountablePasses(studentEmail, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  throw new Error('Refresh the teacher dashboard and choose a class membership to review its pass count.');
}

function teacherGetMembershipPasses(studentKey, clientContract) {
  const teacher = getActiveEmail_();
  const settings = getSettings_();
  assertTeacher_(teacher, settings);
  assertTeacherClient_(clientContract);
  const student = readRosterRows_().find((entry) => entry.key === String(studentKey || ''));
  if (!student) throw new Error('That class membership is not in the retained roster history.');
  const allowance = getStudentPassAllowance_(student, settings, readPassLog_());
  return {
    ok: true,
    studentEmail: student.email,
    studentName: student.name,
    studentKey: student.key,
    classPeriod: student.classPeriod,
    used: allowance.used,
    limit: allowance.limit,
    passes: allowance.periodPasses
      .slice()
      .sort((a, b) => b.outDate - a.outDate)
      .map((pass) => ({
        passId: pass.passId,
        classPeriod: pass.classPeriod,
        outTime: isoOrEmpty_(pass.outDate),
        returnTime: isoOrEmpty_(pass.returnDate),
        schoolTime: formatSchoolDateTime_(pass.outDate),
        minutesOut: pass.minutesOut,
        status: pass.status,
        method: pass.method,
        authorizationMethod: pass.authorizationMethod || 'LEGACY',
        countability: passValidity_(pass).code,
      })),
  };
}

function teacherVoidPass(passId, reason, clientContract) {
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, getSettings_());
  assertTeacherClient_(clientContract);
  const cleanReason = String(reason || '').trim().replace(/\s+/g, ' ');
  if (!cleanReason) throw new Error('Enter a short reason for this correction.');
  if (cleanReason.length > 300) throw new Error('Keep the correction reason to 300 characters or fewer.');
  assertPlainSheetText_(cleanReason, 'Correction reason');
  let outcome = 'unchanged';
  withLock_(() => {
    const pass = readPassLog_().find((entry) => entry.passId === String(passId || ''));
    if (!pass) throw new Error('That pass is no longer in the current correction window.');
    if (pass.status === 'OUT') throw new Error('End the active pass before correcting its history.');
    if (pass.voidedAt) {
      outcome = 'already voided';
      return;
    }
    const now = new Date();
    getSpreadsheet_().getSheetByName(GD_SHEETS.LOG).getRange(pass.row, 19, 1, 3)
      .setValues([[now, teacher, cleanReason]]);
    gdForget_('passlog');
    outcome = 'voided';
  });
  const state = getTeacherState_({ includePinStatus: false });
  state.noticeMessage = outcome === 'voided'
    ? 'The pass was corrected. Its original facts remain preserved for the permanent audit, and it no longer affects allowance or cooldown.'
    : 'That pass was already corrected; the original correction record was preserved.';
  return state;
}

function teacherCheckInStudent(studentKey, reason, clientContract) {
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, getSettings_());
  assertTeacherClient_(clientContract);
  const cleanReason = String(reason || '').trim().slice(0, 300);
  assertPlainSheetText_(cleanReason, 'Attendance reason');
  withLock_(() => {
    flushPendingCheckInsLocked_();
    const student = getStudentByKey_(studentKey);
    if (!student) throw new Error('That student is not active on the roster.');
    const eligibility = studentActionEligibility_(student, GD_STUDENT_ACTIONS.CHECKIN);
    const restrictions = [];
    if (!eligibility.allowed) restrictions.push(eligibility.blockReason);
    if (eligibility.late) restrictions.push('LATE_CHECKIN_WINDOW');
    if (restrictions.length && !cleanReason) throw new Error('Enter a short private reason for recording attendance outside the on-time check-in window.');
    const entry = recordCheckIn_(student, 'teacher', `Recorded by ${teacher}`);
    // A student who already checked in must not gain a teacher-originated audit.
    if (String(entry.method || '').toLowerCase() === 'teacher') {
      ensureTeacherActionMatchesState_(
        teacher, student, 'CHECKIN_RECORDED', restrictions, cleanReason, entry.checkInId
      );
    }
  });
  return getTeacherState_({ includePinStatus: false });
}

function teacherReviewLateCheckIn(checkInId, decision, clientContract) {
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, getSettings_());
  assertTeacherClient_(clientContract);
  const id = String(checkInId || '').trim();
  const choice = String(decision || '').trim().toUpperCase();
  if (!['AWARD_POINT', 'KEEP_NO_POINT'].includes(choice)) {
    throw new Error('Choose whether to award the late check-in point or keep it at zero.');
  }
  let studentName = 'Student';
  let outcome = '';
  withLock_(() => {
    flushPendingCheckInsLocked_();
    const entry = readCheckIns_().find((item) => item.checkInId === id);
    if (!entry || !checkInStatusIsLate_(entry.status)) {
      throw new Error('That late sign-in is no longer available for review. Refresh the teacher dashboard.');
    }
    const award = choice === 'AWARD_POINT';
    const point = award ? numberSetting_(getSettings_(), 'CHECKIN_POINT_VALUE', 1) : 0;
    const status = award ? 'LATE_APPROVED' : 'LATE_NO_POINT';
    const auditAction = award ? 'LATE_CHECKIN_POINT_AWARDED' : 'LATE_CHECKIN_NO_POINT';
    const student = getStudentByKey_(entry.studentKey) || {
      email: entry.studentEmail,
      name: entry.studentName,
      classPeriod: entry.classPeriod,
    };
    studentName = student.name;
    outcome = award ? `Awarded ${point} point${point === 1 ? '' : 's'}` : 'Kept at 0 points';

    // A retry after the attendance row committed but the audit append failed
    // repairs the missing decision evidence and then returns.
    if (String(entry.status || '').toUpperCase() === status && Number(entry.point || 0) === point) {
      ensureTeacherActionMatchesState_(
        teacher, student, auditAction, ['LATE_CHECKIN'], '', entry.checkInId
      );
      return;
    }

    const detail = award
      ? `Late check-in point awarded by ${teacher}`
      : `Late check-in kept at zero points by ${teacher}`;
    const baseNote = String(entry.note || '')
      .split(' · ')
      .filter((part) => !/^Late check-in (point awarded|kept at zero points) by /.test(part))
      .join(' · ')
      .trim();
    const note = [baseNote, detail].filter(Boolean).join(' · ').slice(0, 300);
    getSpreadsheet_().getSheetByName(GD_SHEETS.CHECKINS)
      .getRange(entry.row, 8, 1, 3)
      .setValues([[point, status, note]]);
    gdForget_('checkins');
    entry.point = point;
    entry.status = status;
    entry.note = note;
    updateCheckInOperationalIndex_(entry);
    ensureTeacherActionMatchesState_(
      teacher, student, auditAction, ['LATE_CHECKIN'], '', entry.checkInId
    );
  });
  const state = getTeacherState_({ includePinStatus: false });
  state.noticeMessage = `${studentName}: ${outcome}. The original late sign-in time remains in the private log.`;
  return state;
}

function teacherMarkStudentAbsent(studentKey, clientContract) {
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, getSettings_());
  assertTeacherClient_(clientContract);
  const student = getStudentByKey_(studentKey);
  if (!student) throw new Error('That student is not active on the roster.');
  withLock_(() => {
    flushPendingCheckInsLocked_();
    const entry = recordAbsence_(student, teacher);
    ensureTeacherActionMatchesState_(
      teacher, student, 'ABSENCE_MARKED', [], '', entry.checkInId
    );
  });
  const state = getTeacherState_({ includePinStatus: false });
  state.noticeMessage = `${student.name} was marked absent for ${student.classPeriod}.`;
  return state;
}

function teacherClearStudentAbsent(studentKey, clientContract) {
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, getSettings_());
  assertTeacherClient_(clientContract);
  const student = getStudentByKey_(studentKey);
  if (!student) throw new Error('That student is not active on the roster.');
  let cleared = false;
  withLock_(() => {
    flushPendingCheckInsLocked_();
    const todayKey = dateKey_(new Date());
    const absence = readCheckIns_()
      .filter((entry) => (
        entry.dateKey === todayKey &&
        entry.studentKey === student.key &&
        ['ABSENT', 'CLEARED'].includes(String(entry.status || '').toUpperCase())
      ))
      .sort((a, b) => (b.checkInTime ? b.checkInTime.getTime() : 0) - (a.checkInTime ? a.checkInTime.getTime() : 0))[0];
    if (!absence) return;
    if (String(absence.status || '').toUpperCase() === 'ABSENT') {
      clearAbsentEntry_(absence, `Cleared by ${teacher}`);
    }
    ensureTeacherActionMatchesState_(
      teacher, student, 'ABSENCE_CLEARED', [], '', absence.checkInId
    );
    cleared = true;
  });
  const state = getTeacherState_({ includePinStatus: false });
  state.noticeMessage = cleared
    ? `${student.name} is no longer marked absent. They are back in the not-checked-in list.`
    : `${student.name} was not marked absent.`;
  return state;
}

function getTeacherState_(options) {
  // The dashboard is already polling. Let an idle lock turn the durable inbox
  // into one workbook batch, while a live hall-pass transaction simply defers.
  ensureBackgroundTriggers_(false);
  tryFlushPendingCheckIns_();
  const includePinStatus = Boolean(options && options.includePinStatus);
  const settings = getSettings_();
  const rosterRows = getRoster_();
  const roster = rosterRows.map((student) => ({
    key: student.key,
    email: student.email,
    name: student.name,
    classPeriod: student.classPeriod,
    unlimited: getStudentPassAccess_(student.email) === 'UNLIMITED',
    accessMode: getStudentPassAccess_(student.email),
  }));
  const snapshot = getPassSnapshot_({ fullLog: true });
  const log = snapshot.log;
  const todayKey = dateKey_(new Date());
  const todayEntries = readCheckInsForDateIncludingPending_(todayKey);
  const summaryMap = readCheckInSummaryMap_();
  const classDaysToday = classMeetingDaysFromSummaries_(summaryMap, todayEntries);
  const googleVerified = new Set([...summaryMap.values()].filter((summary) => summary.googleVerified).map((summary) => summary.studentEmail));
  const checkInsToday = todayEntries.filter((checkIn) => checkInStatusIsRecorded_(checkIn.status)).sort((a, b) => a.checkInTime - b.checkInTime);
  const lateCheckInsToday = checkInsToday.filter((checkIn) => checkInStatusIsLate_(checkIn.status));
  const pendingLateCheckIns = readPendingLateReviews_();
  const checkedKeys = new Set(checkInsToday.map((checkIn) => checkIn.studentKey));
  const absencesToday = todayEntries.filter((entry) => entry.status === 'ABSENT' && !checkedKeys.has(entry.studentKey)).sort((a, b) => a.studentName.localeCompare(b.studentName));
  const absentKeys = new Set(absencesToday.map((entry) => entry.studentKey));
  const classNames = [...new Set(roster.map((student) => student.classPeriod || 'class'))]
    .sort((a, b) => a.localeCompare(b));
  const checkInSummary = classNames.map((classPeriod) => {
    const classRoster = roster.filter((student) => (student.classPeriod || 'class') === classPeriod);
    return {
      classPeriod,
      checkedIn: classRoster.filter((student) => checkedKeys.has(student.key)).length,
      absent: classRoster.filter((student) => absentKeys.has(student.key)).length,
      roster: classRoster.length,
    };
  });
  const today = log
    .filter((pass) => safeDateKey_(pass.outDate) === todayKey)
    .slice(-100)
    .reverse()
    .map(clientPass_);
  const rolloverPassesToday = log
    .filter((pass) => pass.status === 'ROLLED_OVER' && safeDateKey_(pass.returnDate) === todayKey)
    .sort((a, b) => b.returnDate - a.returnDate)
    .map(clientPass_);

  const studentPassUsage = getStudentPassUsage_(roster, settings, log, googleVerified);
  const state = {
    ok: true,
    mode: 'teacher',
    clientContract: GD_TEACHER_CONTRACT,
    pixelCampAccess: pixelCampAccess_(),
    appTitle: settings.APP_TITLE,
    lateAfterMinutes: numberSetting_(settings, 'LATE_AFTER_MINUTES', 10),
    stalePassMinutes: numberSetting_(settings, 'STALE_PASS_MINUTES', 20),
    checkInWindowMinutes: numberSetting_(settings, 'CHECKIN_WINDOW_MINUTES', 5),
    maxActivePasses: snapshot.maxActive,
    passPolicy: getStudentPassPolicy_(settings),
    studentPassUsage,
    classroomSetup: classroomSetupView_(settings),
    repeatPassesToday: studentPassUsage
      .filter((student, index, rows) => rows.findIndex((entry) => entry.email === student.email) === index)
      .filter((student) => student.todayUsed >= 2)
      .map((student) => ({ name: student.name, classes: student.classes, todayUsed: student.todayUsed })),
    unmatchedSignIns: readUnmatched_()
      .filter((entry) => !['APPLIED', 'IGNORED', 'CLEARED'].includes(entry.status))
      .sort((a, b) => (b.lastSeen ? b.lastSeen.getTime() : 0) - (a.lastSeen ? a.lastSeen.getTime() : 0))
      .slice(0, 25)
      .map((entry) => ({
        email: entry.email,
        lastSeen: isoOrEmpty_(entry.lastSeen),
        timesSeen: entry.timesSeen,
        suggestion: suggestRosterMatch_(entry.email),
      })),
    retentionDays: numberSetting_(settings, 'RETENTION_DAYS', 180),
    currentPeriod: snapshot.currentPeriod,
    capacityUsed: snapshot.capacityActive.length,
    active: snapshot.active.map((pass) => ({
      ...clientPass_(pass),
      blocksCurrentCapacity: snapshot.capacityActive.some((activePass) => activePass.passId === pass.passId),
    })),
    queue: snapshot.queue.map((entry, index) => clientQueue_(entry, index + 1)),
    today,
    rolloverPassesToday,
    roster,
    classNames,
    checkInsToday: checkInsToday.map((checkIn) => ({
      ...clientCheckIn_(checkIn),
      streak: streakFromCheckInSummary_(summaryWithStreakEntry_(summaryMap.get(checkIn.studentKey), checkIn), todayKey, null, classDaysToday),
    })),
    lateCheckInsToday: lateCheckInsToday.map((checkIn) => ({
      ...clientCheckIn_(checkIn),
      streak: streakFromCheckInSummary_(summaryWithStreakEntry_(summaryMap.get(checkIn.studentKey), checkIn), todayKey, null, classDaysToday),
    })),
    pendingLateCheckIns: pendingLateCheckIns.map(clientCheckIn_),
    absentToday: absencesToday.map(clientCheckIn_),
    checkInSummary,
    notCheckedIn: roster.filter((student) => !checkedKeys.has(student.key) && !absentKeys.has(student.key)),
    checkInInbox: getPendingCheckInSummary_(),
    lockContention: getLockContentionSummary_(),
    serverNow: new Date().toISOString(),
  };
  if (includePinStatus) state.pinEmailStatus = getPinEmailStatus_();
  return state;
}

function teacherPinEmailStatus(clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  return getPinEmailStatus_();
}

/* -------------------------------------------------------------- streaks ---- */

/**
 * One pass over attendance using the official district school-day calendar and
 * the same rule engine as the live index. With classAware, a date nobody in a
 * class checked in holds that class's streaks instead of breaking them.
 */
function buildStreakIndex_(checkIns, calendarValue, classAware) {
  const calendar = calendarValue || getSchoolCalendarIndex_();
  const byStudent = new Map();
  const classDays = new Map();
  checkIns.forEach((entry) => {
    if (!isSchoolDayKey_(entry.dateKey, calendar)) return;
    const code = streakDayCode_(entry.status);
    if (!code) return;
    if (!byStudent.has(entry.studentKey)) byStudent.set(entry.studentKey, new Map());
    mergeStreakDay_(byStudent.get(entry.studentKey), entry.dateKey, code);
    if (code === 'C' || code === 'H') {
      const classKey = streakClassKey_(entry.studentKey);
      if (!classDays.has(classKey)) classDays.set(classKey, new Set());
      classDays.get(classKey).add(entry.dateKey);
    }
  });
  return {
    streakFor(studentKey, todayKey) {
      const days = byStudent.get(studentKey) || new Map();
      return computeStreakFromDays_(days, classAware ? (classDays.get(streakClassKey_(studentKey)) || new Set()) : null, todayKey, calendar);
    },
  };
}

/** Counted dates only, strict: kept for callers that hold a plain Set of dates. */
function computeStreak_(daySet, todayKey, calendarValue) {
  const days = new Map();
  daySet.forEach((key) => days.set(key, 'C'));
  return computeStreakFromDays_(days, null, todayKey, calendarValue);
}

function isWeekdayKey_(key) {
  const date = dateFromKey_(key);
  if (isNaN(date)) return false;
  const day = date.getUTCDay();
  return day >= 1 && day <= 5;
}

function getSchoolCalendarIndex_() {
  return gdMemo_('school-calendar', () => {
    const settings = getSettings_();
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.CALENDAR);
    const overrides = {};
    const schedules = {};
    const seenRows = new Map();
    if (sheet && sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, GD_HEADERS.CALENDAR.length).getValues()
        .forEach((row, index) => {
          const key = normalizeDateKey_(row[0]);
          if (!key) return;
          const rowNumber = index + 2;
          if (seenRows.has(key)) {
            throw new Error(`School Calendar contains duplicate date ${key} on rows ${seenRows.get(key)} and ${rowNumber}. Keep one row for each date before continuing.`);
          }
          seenRows.set(key, rowNumber);
          overrides[key] = isTruthyCell_(row[1], false);
          schedules[key] = String(row[5] || '').trim().toUpperCase();
        });
    }
    return {
      startKey: String(settings.SCHOOL_YEAR_START || '').trim(),
      endKey: String(settings.SCHOOL_YEAR_END || '').trim(),
      overrides,
      schedules,
    };
  });
}

function isSchoolDayKey_(key, calendarValue) {
  const calendar = calendarValue || getSchoolCalendarIndex_();
  const normalized = String(key || '').trim();
  if (calendar.startKey && normalized < calendar.startKey) return false;
  if (calendar.endKey && normalized > calendar.endKey) return false;
  if (calendar.overrides && Object.prototype.hasOwnProperty.call(calendar.overrides, normalized)) {
    return Boolean(calendar.overrides[normalized]);
  }
  return isWeekdayKey_(normalized);
}

function previousWeekdayKey_(key) {
  return previousSchoolDayKey_(key, { startKey: '', endKey: '', overrides: {} });
}

function nextWeekdayKey_(key) {
  return nextSchoolDayKey_(key, { startKey: '', endKey: '', overrides: {} });
}

function previousSchoolDayKey_(key, calendarValue) {
  const calendar = calendarValue || getSchoolCalendarIndex_();
  let date = dateFromKey_(key);
  if (isNaN(date)) return '';
  for (let guard = 0; guard < 370; guard += 1) {
    date = new Date(date.getTime() - 86400000);
    const candidate = utcDateKey_(date);
    if (isSchoolDayKey_(candidate, calendar)) return candidate;
  }
  return '';
}

function nextSchoolDayKey_(key, calendarValue) {
  const calendar = calendarValue || getSchoolCalendarIndex_();
  let date = dateFromKey_(key);
  if (isNaN(date)) return '';
  for (let guard = 0; guard < 370; guard += 1) {
    date = new Date(date.getTime() + 86400000);
    const candidate = utcDateKey_(date);
    if (isSchoolDayKey_(candidate, calendar)) return candidate;
  }
  return '';
}

function dateFromKey_(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || '').trim());
  if (!match) return new Date(NaN);
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
}

function utcDateKey_(date) {
  return Utilities.formatDate(date, 'UTC', 'yyyy-MM-dd');
}

/* ------------------------------------------------------------ sheet I/O ---- */

function readRosterRows_() {
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.ROSTER);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const width = Math.min(GD_HEADERS.ROSTER.length, sheet.getMaxColumns());
  return sheet.getRange(2, 1, lastRow - 1, width).getValues()
    .map((row, index) => {
      const email = normalizeEmail_(row[0]);
      const classPeriod = String(row[2] || '').trim();
      return {
        row: index + 2,
        key: rosterKey_(email, classPeriod),
        email,
        name: String(row[1] || '').trim(),
        classPeriod,
        pinHash: schoolDirectoryPinHash_(email, String(row[3] || '').trim()),
        active: isTruthyCell_(row[4], true),
        unlimited: isTruthyCell_(row[5], false),
        passAccess: String(row[6] || '').trim().toUpperCase(),
      };
    })
    .filter((student) => student.email && student.name);
}

function getRoster_() {
  return gdMemo_('roster', () => {
    const active = readRosterRowsCached_().filter((student) => student.active);
    const seen = new Map();
    active.forEach((student) => {
      if (seen.has(student.key)) {
        throw new Error(`Roster contains duplicate active membership for ${student.email} / ${student.classPeriod} on rows ${seen.get(student.key)} and ${student.row}. Keep one active row for that class membership.`);
      }
      seen.set(student.key, student.row);
    });
    return active;
  });
}

function getStudentsByEmail_(email) {
  const normalized = normalizeEmail_(email);
  if (!normalized) return [];
  return getRoster_().filter((student) => student.email === normalized);
}

function getStudentByKey_(key) {
  return getRoster_().find((student) => student.key === String(key || '')) || null;
}

function getStudentsByPinHash_(pinHash) {
  return getRoster_().filter((student) => student.pinHash && student.pinHash === pinHash);
}

function passFromRow_(row, rowNumber) {
  return {
    row: rowNumber,
    passId: String(row[0] || ''),
    studentEmail: normalizeEmail_(row[1]),
    studentName: String(row[2] || ''),
    classPeriod: String(row[3] || ''),
    studentKey: rosterKey_(row[1], row[3]),
    destination: String(row[4] || ''),
    outDate: toDateOrNull_(row[5]),
    returnDate: toDateOrNull_(row[6]),
    minutesOut: row[7] === '' ? null : Number(row[7]),
    method: String(row[8] || ''),
    status: String(row[9] || ''),
    endedBy: String(row[10] || ''),
    note: String(row[11] || ''),
    countability: String(row[12] || '').trim().toUpperCase(),
    countabilityReason: String(row[13] || ''),
    classifiedAt: toDateOrNull_(row[14]),
    authorizationMethod: String(row[15] || ''),
    authorizedAt: toDateOrNull_(row[16]),
    requestId: String(row[17] || ''),
    voidedAt: toDateOrNull_(row[18]),
    voidedBy: String(row[19] || ''),
    voidReason: String(row[20] || ''),
  };
}

function readPassLog_() {
  return gdMemo_('passlog', () => {
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.LOG);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    return sheet.getRange(2, 1, lastRow - 1, GD_HEADERS.LOG.length).getValues()
      .map((row, index) => passFromRow_(row, index + 2))
      .filter((pass) => pass.passId);
  });
}

/**
 * The earliest moment a student decision can depend on: today's passes and
 * cooldown, plus the marking period when a per-class limit is on. Anything
 * older only matters to teacher history, which keeps reading the full log.
 */
function passLogRecentCutoff_(settings) {
  const policy = getStudentPassPolicy_(settings || getSettings_());
  let cutoff = Date.now() - 36 * 3600000 - policy.cooldownMinutes * 60000;
  if (policy.limit) {
    const resetAt = new Date(policy.resetAt).getTime();
    cutoff = Math.min(cutoff, Number.isFinite(resetAt) ? resetAt : 0);
  }
  return cutoff;
}

/**
 * Student taps read only the tail of Pass Log. Rows are appended in time
 * order, so the window widens until it holds a pass older than the cutoff,
 * which proves nothing the rules need is above it. Rows out of time order,
 * or a window that reaches the top without that proof, fall back to the full
 * read, so the answer is never narrower than the whole-sheet scan.
 */
function readRecentPassLog_(cutoffValue) {
  const cutoff = Number(cutoffValue);
  if (Object.prototype.hasOwnProperty.call(GD_MEMO, 'passlog')) return GD_MEMO.passlog;
  const cached = GD_MEMO['passlog-recent'];
  if (cached && cached.cutoff <= cutoff) return cached.rows;
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.LOG);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const totalRows = lastRow - 1;
  let windowRows = GD_PASS_TAIL_ROWS;
  while (Number.isFinite(cutoff) && windowRows < totalRows) {
    const startRow = lastRow - windowRows + 1;
    const scanned = sheet.getRange(startRow, 1, windowRows, GD_HEADERS.LOG.length).getValues()
      .map((row, index) => passFromRow_(row, startRow + index))
      .filter((pass) => pass.passId);
    let previous = 0;
    const outOfOrder = scanned.some((pass) => {
      if (!pass.outDate || isNaN(pass.outDate)) return false;
      const time = pass.outDate.getTime();
      const reversed = previous && time < previous;
      previous = time;
      return reversed;
    });
    if (outOfOrder) break;
    if (scanned.some((pass) => pass.outDate && !isNaN(pass.outDate) && pass.outDate.getTime() < cutoff)) {
      GD_MEMO['passlog-recent'] = { cutoff, rows: scanned };
      return scanned;
    }
    windowRows = Math.min(totalRows, windowRows * 4);
  }
  return readPassLog_();
}

function readPassQueue_() {
  return gdMemo_('queue', () => {
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.QUEUE);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    return sheet.getRange(2, 1, lastRow - 1, GD_HEADERS.QUEUE.length).getValues().map((row, index) => ({
      row: index + 2,
      queueId: String(row[0] || ''),
      studentEmail: normalizeEmail_(row[1]),
      studentName: String(row[2] || ''),
      classPeriod: String(row[3] || ''),
      studentKey: rosterKey_(row[1], row[3]),
      joinedAt: toDateOrNull_(row[4]),
      status: String(row[5] || ''),
      resolvedAt: toDateOrNull_(row[6]),
      resolution: String(row[7] || ''),
      requestId: String(row[8] || ''),
      authorizationMethod: String(row[9] || ''),
      authorizedAt: toDateOrNull_(row[10]),
      identityMethod: String(row[11] || ''),
    })).filter((entry) => entry.queueId && entry.joinedAt);
  });
}

function mapCheckInRow_(row, rowNumber) {
  return {
    row: rowNumber,
    checkInId: String(row[0] || ''),
    dateKey: normalizeDateKey_(row[1]),
    checkInTime: toDateOrNull_(row[2]),
    studentEmail: normalizeEmail_(row[3]),
    studentName: String(row[4] || ''),
    classPeriod: String(row[5] || ''),
    studentKey: rosterKey_(row[3], row[5]),
    method: String(row[6] || ''),
    point: Number(row[7] || 0),
    status: String(row[8] || ''),
    note: String(row[9] || ''),
  };
}

function ensureRowCapacity_(sheet, requiredLastRow) {
  const needed = Math.max(1, Number(requiredLastRow || 1));
  const current = sheet.getMaxRows();
  if (current >= needed) return current;
  const target = Math.max(needed, current + GD_CHECKIN_ROW_GROWTH, GD_CHECKIN_MIN_ROWS);
  sheet.insertRowsAfter(current, target - current);
  return target;
}

function checkInSummaryPropertyKey_(studentKey) { return GD_CHECKIN_SUMMARY_PREFIX + String(studentKey || ''); }

function lateReviewPropertyKey_(checkInId) { return GD_LATE_REVIEW_PREFIX + String(checkInId || ''); }

function emptyCheckInSummary_(studentKey) {
  return { v:2, studentKey:String(studentKey||''), studentEmail:'', studentName:'', classPeriod:'',
    current:0, best:0, lastCountedDate:'', googleVerified:false, days:'' };
}

function parseCheckInSummary_(studentKey, raw) {
  try {
    const parsed=JSON.parse(String(raw||''));
    if(!parsed || parsed.v!==2 || String(parsed.studentKey||'')!==String(studentKey||'')) return null;
    return {...emptyCheckInSummary_(studentKey),...parsed,current:Math.max(0,Number(parsed.current||0)),
      best:Math.max(0,Number(parsed.best||0)),googleVerified:Boolean(parsed.googleVerified),days:String(parsed.days||'')};
  } catch(error){ return null; }
}

/* ------------------------------------------------- streak day record ---- */
/*
 * Each summary keeps a compact record of the student's own attendance codes so
 * the streak can be recomputed from facts at read time instead of trusting a
 * stored counter. Format: "<first date>|<packed>", three calendar days per
 * character, two bits a day: 0 nothing, 1 teacher-marked absent, 2 late sign-in
 * without an awarded point, 3 counted check-in. About 100 characters covers a
 * whole school year, so the Script Properties store stays small.
 */
const GD_STREAK_PACK_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const GD_STREAK_CODE_VALUE = { A:1, H:2, C:3 };
const GD_STREAK_VALUE_CODE = ['', 'A', 'H', 'C'];

function streakDayCode_(statusValue) {
  const status = String(statusValue || '').trim().toUpperCase();
  if (status === 'CHECKED_IN' || status === 'LATE_APPROVED') return 'C';
  if (status === 'LATE_PENDING' || status === 'LATE_NO_POINT') return 'H';
  if (status === 'ABSENT') return 'A';
  return '';
}

function streakDayNumber_(key) {
  const date = dateFromKey_(key);
  return isNaN(date) ? NaN : Math.floor(date.getTime() / 86400000);
}

function streakKeyFromDayNumber_(dayNumber) {
  return utcDateKey_(new Date(dayNumber * 86400000 + 43200000));
}

function decodeStreakDays_(text) {
  const days = new Map();
  const parts = String(text || '').split('|');
  if (parts.length !== 2) return days;
  const base = streakDayNumber_(parts[0]);
  if (!Number.isFinite(base)) return days;
  for (let index = 0; index < parts[1].length; index += 1) {
    const value = GD_STREAK_PACK_ALPHABET.indexOf(parts[1].charAt(index));
    if (value <= 0) continue;
    for (let slot = 0; slot < 3; slot += 1) {
      const code = GD_STREAK_VALUE_CODE[(value >> (slot * 2)) & 3];
      if (code) days.set(streakKeyFromDayNumber_(base + index * 3 + slot), code);
    }
  }
  return days;
}

function encodeStreakDays_(days) {
  const entries = [...days.entries()]
    .filter(([key, code]) => GD_STREAK_CODE_VALUE[code] && Number.isFinite(streakDayNumber_(key)))
    .sort((a, b) => a[0].localeCompare(b[0]));
  if (!entries.length) return '';
  const base = streakDayNumber_(entries[0][0]);
  const values = [];
  entries.forEach(([key, code]) => {
    const offset = streakDayNumber_(key) - base;
    const cell = Math.floor(offset / 3);
    while (values.length <= cell) values.push(0);
    values[cell] |= GD_STREAK_CODE_VALUE[code] << ((offset % 3) * 2);
  });
  return `${entries[0][0]}|${values.map((value) => GD_STREAK_PACK_ALPHABET.charAt(value)).join('')}`;
}

/** Keep the strongest fact for a date: counted beats late-held beats absent. */
function mergeStreakDay_(days, dateKey, code) {
  if (!code || !dateKey) return days;
  const existing = days.get(dateKey) || '';
  if ((GD_STREAK_CODE_VALUE[code] || 0) > (GD_STREAK_CODE_VALUE[existing] || 0)) days.set(dateKey, code);
  return days;
}

/** A copy of a summary that also carries one more attendance fact (used for an inbox entry not yet written). */
function summaryWithStreakEntry_(summary, entry) {
  const base = summary || emptyCheckInSummary_(entry && entry.studentKey);
  const code = streakDayCode_(entry && entry.status);
  if (!code || !entry.dateKey) return base;
  const days = mergeStreakDay_(decodeStreakDays_(base.days), entry.dateKey, code);
  return {...base, days: encodeStreakDays_(days)};
}

function streakClassKey_(studentKey) {
  const text = String(studentKey || '');
  const at = text.indexOf('::');
  return at < 0 ? '' : text.slice(at + 2);
}

/**
 * The dates each class actually ran Daily Check-In, taken from every student's
 * record. A date nobody in a class signed in for (sub day, assembly, testing,
 * an unlisted closure) is not held against anyone in that class.
 */
function classMeetingDaysFromSummaries_(summaryMap, extraEntries) {
  const byClass = new Map();
  const add = (studentKey, dateKey, code) => {
    if (code !== 'C' && code !== 'H') return;
    const classKey = streakClassKey_(studentKey);
    if (!classKey) return;
    if (!byClass.has(classKey)) byClass.set(classKey, new Set());
    byClass.get(classKey).add(dateKey);
  };
  (summaryMap ? [...summaryMap.values()] : []).forEach((summary) => {
    decodeStreakDays_(summary.days).forEach((code, dateKey) => add(summary.studentKey, dateKey, code));
  });
  (extraEntries || []).forEach((entry) => add(entry.studentKey, entry.dateKey, streakDayCode_(entry.status)));
  return byClass;
}

/**
 * The one streak rule. Walk the student's school days in order:
 * - a counted check-in grows the streak, and every GD_STREAK_SHIELD_EVERY days
 *   earns a shield (up to GD_STREAK_SHIELD_MAX);
 * - a late sign-in still waiting for (or denied) a point, or a teacher-marked
 *   absence, holds the streak where it is;
 * - a school day the class never ran check-in holds it too;
 * - any other missed school day spends a shield, or ends the streak.
 * Today is never judged until it is over.
 */
function computeStreakFromDays_(days, classDays, todayKey, calendarValue) {
  const calendar = calendarValue || getSchoolCalendarIndex_();
  const todayIsSchoolDay = isSchoolDayKey_(todayKey, calendar);
  const todayCode = todayIsSchoolDay ? (days.get(todayKey) || '') : '';
  const result = {
    current: 0, best: 0, previous: 0, checkedInToday: todayCode === 'C', heldToday: todayCode === 'H',
    weekendProtected: !todayIsSchoolDay, nonSchoolDayProtected: !todayIsSchoolDay, atRiskToday: false,
    shields: 0, shieldMax: GD_STREAK_SHIELD_MAX, shieldEvery: GD_STREAK_SHIELD_EVERY, shieldsUsed: 0,
    protectedDays: 0, nextShieldIn: GD_STREAK_SHIELD_EVERY, trail: [], rules: GD_STREAK_RULES_VERSION,
  };
  const firstKey = [...days.keys()].filter((key) => key <= todayKey && isSchoolDayKey_(key, calendar)).sort()[0];
  if (!firstKey) return result;
  let run = 0, best = 0, shields = 0;
  const trail = [];
  for (let cursor = firstKey, guard = 0; cursor && cursor <= todayKey && guard < 800; guard += 1) {
    const code = days.get(cursor) || '';
    if (cursor === todayKey) {
      result.previous = run;
      if (code === 'C') { run += 1; if (run % GD_STREAK_SHIELD_EVERY === 0 && shields < GD_STREAK_SHIELD_MAX) shields += 1; trail.push({ d: cursor, s: 'C' }); }
      else if (code === 'H') trail.push({ d: cursor, s: 'H' });
      break;
    }
    if (code === 'C') {
      run += 1;
      if (run % GD_STREAK_SHIELD_EVERY === 0 && shields < GD_STREAK_SHIELD_MAX) shields += 1;
      trail.push({ d: cursor, s: 'C' });
    } else if (code === 'H' || code === 'A') {
      if (run > 0) result.protectedDays += 1;
      trail.push({ d: cursor, s: 'H' });
    } else if (classDays && !classDays.has(cursor)) {
      if (run > 0) result.protectedDays += 1;
      trail.push({ d: cursor, s: 'O' });
    } else if (run > 0 && shields > 0) {
      shields -= 1;
      result.shieldsUsed += 1;
      trail.push({ d: cursor, s: 'S' });
    } else {
      run = 0;
      shields = 0;
      trail.push({ d: cursor, s: 'X' });
    }
    best = Math.max(best, run);
    cursor = nextSchoolDayKey_(cursor, calendar);
  }
  best = Math.max(best, run);
  result.current = run;
  result.best = best;
  if (todayCode !== 'C') result.previous = run;
  result.shields = shields;
  result.nextShieldIn = shields >= GD_STREAK_SHIELD_MAX ? 0 : GD_STREAK_SHIELD_EVERY - (run % GD_STREAK_SHIELD_EVERY);
  result.atRiskToday = todayIsSchoolDay && todayCode !== 'C' && todayCode !== 'H' && run > 0;
  result.trail = trail.slice(-14);
  return result;
}

function writeCheckInSummary_(summary) {
  if(!summary || !summary.studentKey) return;
  PropertiesService.getScriptProperties().setProperty(checkInSummaryPropertyKey_(summary.studentKey),JSON.stringify(summary));
}

function checkInEntryForProperty_(entry) {
  return {v:1,checkInId:entry.checkInId,dateKey:entry.dateKey,checkInTime:isoOrEmpty_(entry.checkInTime),
    studentEmail:entry.studentEmail,studentName:entry.studentName,classPeriod:entry.classPeriod,
    studentKey:entry.studentKey,method:entry.method,point:Number(entry.point||0),status:entry.status};
}

function setLateReviewIndex_(entry) {
  const properties=PropertiesService.getScriptProperties();
  const key=lateReviewPropertyKey_(entry.checkInId);
  if(String(entry.status||'').toUpperCase()==='LATE_PENDING') properties.setProperty(key,JSON.stringify(checkInEntryForProperty_(entry)));
  else properties.deleteProperty(key);
}

function buildCheckInSummaryForEntries_(studentKey, entries, calendarValue) {
  const calendar=calendarValue||getSchoolCalendarIndex_();
  const summary=emptyCheckInSummary_(studentKey);
  const ordered=(entries||[]).filter((entry)=>entry&&entry.studentKey===studentKey).slice()
    .sort((a,b)=>String(a.dateKey||'').localeCompare(String(b.dateKey||''))||a.checkInTime-b.checkInTime);
  if(ordered.length){
    const latest=ordered[ordered.length-1];
    summary.studentEmail=latest.studentEmail||''; summary.studentName=latest.studentName||''; summary.classPeriod=latest.classPeriod||'';
    summary.googleVerified=ordered.some((entry)=>String(entry.method||'').toLowerCase()==='google');
  }
  const days=[...new Set(ordered.filter((entry)=>checkInStatusCountsForStreak_(entry.status)&&isSchoolDayKey_(entry.dateKey,calendar))
    .map((entry)=>entry.dateKey))].sort();
  const record=new Map();
  ordered.forEach((entry)=>{ if(isSchoolDayKey_(entry.dateKey,calendar)) mergeStreakDay_(record,entry.dateKey,streakDayCode_(entry.status)); });
  summary.days=encodeStreakDays_(record);
  let previous='',run=0;
  days.forEach((key)=>{ run=previous&&nextSchoolDayKey_(previous,calendar)===key?run+1:1; summary.best=Math.max(summary.best,run); previous=key; });
  if(days.length){
    summary.lastCountedDate=days[days.length-1];
    let cursor=summary.lastCountedDate,current=0; const daySet=new Set(days);
    while(daySet.has(cursor)){ current+=1; cursor=previousSchoolDayKey_(cursor,calendar); }
    summary.current=current; summary.best=Math.max(summary.best,current);
  }
  return summary;
}

function checkInOperationalIndexVersion_() {
  const calendar = getSchoolCalendarIndex_();
  const activeKeys = getRoster_().map((student) => student.key).sort();
  const calendarRows = Object.keys(calendar.overrides || {}).sort().map((key) => [
    key,
    Boolean(calendar.overrides[key]),
    String((calendar.schedules || {})[key] || ''),
  ]);
  const payload = JSON.stringify([
    GD_SCHEMA_VERSION,
    GD_STREAK_RULES_VERSION,
    String(calendar.startKey || ''),
    String(calendar.endKey || ''),
    activeKeys,
    calendarRows,
  ]);
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    payload,
    Utilities.Charset.UTF_8
  );
  return `${GD_SCHEMA_VERSION}:index:${Utilities.base64EncodeWebSafe(digest).replace(/=+$/g, '').slice(0, 24)}`;
}

function rebuildCheckInOperationalIndex_() {
  const properties=PropertiesService.getScriptProperties();
  const allProperties=properties.getProperties();
  Object.keys(allProperties).forEach((key)=>{
    if(key.startsWith(GD_CHECKIN_SUMMARY_PREFIX)||key.startsWith(GD_LATE_REVIEW_PREFIX)) properties.deleteProperty(key);
  });

  const activeKeys=new Set(getRoster_().map((student)=>student.key));
  const entries=readCheckInsIncludingPending_();
  const byStudent=new Map();
  entries.forEach((entry)=>{
    if(!entry.studentKey) return;
    if(String(entry.status||'').toUpperCase()==='LATE_PENDING') setLateReviewIndex_(entry);
    if(!activeKeys.has(entry.studentKey)) return;
    if(!byStudent.has(entry.studentKey)) byStudent.set(entry.studentKey,[]);
    byStudent.get(entry.studentKey).push(entry);
  });

  const calendar=getSchoolCalendarIndex_();
  byStudent.forEach((studentEntries,studentKey)=>writeCheckInSummary_(buildCheckInSummaryForEntries_(studentKey,studentEntries,calendar)));
  properties.setProperty(GD_CHECKIN_INDEX_SCHEMA_PROPERTY,checkInOperationalIndexVersion_());
  return {students:byStudent.size,entries:entries.length};
}

function ensureCheckInOperationalIndex_() {
  const properties=PropertiesService.getScriptProperties();
  if(properties.getProperty(GD_CHECKIN_INDEX_SCHEMA_PROPERTY)===checkInOperationalIndexVersion_()) return;
  rebuildCheckInOperationalIndex_();
}

function rebuildCheckInSummaryForStudent_(studentKey) {
  const key = String(studentKey || '');
  if (!key) return emptyCheckInSummary_('');
  const properties = PropertiesService.getScriptProperties();
  const propertyKey = checkInSummaryPropertyKey_(key);
  if (!getStudentByKey_(key)) {
    properties.deleteProperty(propertyKey);
    return emptyCheckInSummary_(key);
  }
  const historical = readCheckIns_().filter((item) => item.studentKey === key);
  const pending = readPendingCheckIns_().filter((item) => item.studentKey === key);
  const entries = historical.concat(pending);
  if (!entries.length) {
    properties.deleteProperty(propertyKey);
    return emptyCheckInSummary_(key);
  }
  const summary = buildCheckInSummaryForEntries_(key, entries);
  writeCheckInSummary_(summary);
  return summary;
}

function updateCheckInOperationalIndex_(entry) {
  if(!entry||!entry.studentKey) return;
  ensureCheckInOperationalIndex_();
  const properties=PropertiesService.getScriptProperties();
  const summary=parseCheckInSummary_(entry.studentKey,properties.getProperty(checkInSummaryPropertyKey_(entry.studentKey)))||emptyCheckInSummary_(entry.studentKey);
  summary.studentEmail=entry.studentEmail||summary.studentEmail; summary.studentName=entry.studentName||summary.studentName;
  summary.classPeriod=entry.classPeriod||summary.classPeriod;
  if(String(entry.method||'').toLowerCase()==='google') summary.googleVerified=true;
  if(streakDayCode_(entry.status)) summary.days=summaryWithStreakEntry_(summary,entry).days;
  const normalizedStatus = String(entry.status || '').toUpperCase();
  if (normalizedStatus === 'LATE_APPROVED' || normalizedStatus === 'LATE_NO_POINT') {
    rebuildCheckInSummaryForStudent_(entry.studentKey);
    setLateReviewIndex_(entry);
    return;
  }
  if(checkInStatusCountsForStreak_(entry.status)&&isSchoolDayKey_(entry.dateKey)){
    if(!summary.lastCountedDate||entry.dateKey>summary.lastCountedDate){
      const consecutive=summary.lastCountedDate&&nextSchoolDayKey_(summary.lastCountedDate)===entry.dateKey;
      summary.current=consecutive?summary.current+1:1; summary.lastCountedDate=entry.dateKey; summary.best=Math.max(summary.best,summary.current);
    } else if(entry.dateKey<summary.lastCountedDate){
      rebuildCheckInSummaryForStudent_(entry.studentKey);
      setLateReviewIndex_(entry); return;
    }
  }
  writeCheckInSummary_(summary); setLateReviewIndex_(entry);
}

function readCheckInSummaryMap_() {
  ensureCheckInOperationalIndex_();
  const map=new Map(); const properties=PropertiesService.getScriptProperties().getProperties();
  Object.entries(properties).forEach(([key,raw])=>{
    if(!key.startsWith(GD_CHECKIN_SUMMARY_PREFIX)) return;
    const studentKey=key.slice(GD_CHECKIN_SUMMARY_PREFIX.length); const parsed=parseCheckInSummary_(studentKey,raw);
    if(parsed) map.set(studentKey,parsed);
  }); return map;
}

/**
 * classDaysValue: the Map from classMeetingDaysFromSummaries_. When it is
 * missing, the class-did-not-meet hold is not applied (strict counting).
 */
function streakFromCheckInSummary_(summaryValue,todayKey,calendarValue,classDaysValue) {
  const calendar=calendarValue||getSchoolCalendarIndex_(); const summary=summaryValue||emptyCheckInSummary_('');
  if(summary.v===2||(typeof summary.days==='string'&&summary.days)){
    const classDays=classDaysValue instanceof Map?(classDaysValue.get(streakClassKey_(summary.studentKey))||new Set()):null;
    return computeStreakFromDays_(decodeStreakDays_(summary.days),classDays,todayKey,calendar);
  }
  const todayIsSchoolDay=isSchoolDayKey_(todayKey,calendar); const checkedInToday=Boolean(summary.lastCountedDate===todayKey);
  let current=Number(summary.current||0);
  if(todayIsSchoolDay&&!checkedInToday&&summary.lastCountedDate){
    const expected=previousSchoolDayKey_(todayKey,calendar); if(summary.lastCountedDate!==expected) current=0;
  }
  return {current,best:Math.max(Number(summary.best||0),current),checkedInToday,weekendProtected:!todayIsSchoolDay,
    nonSchoolDayProtected:!todayIsSchoolDay,atRiskToday:todayIsSchoolDay&&!checkedInToday&&current>0};
}

function readPendingLateReviews_() {
  ensureCheckInOperationalIndex_();
  const properties=PropertiesService.getScriptProperties().getProperties();
  return Object.entries(properties).filter(([key])=>key.startsWith(GD_LATE_REVIEW_PREFIX)).map(([,raw])=>{
    try { const value=JSON.parse(String(raw||'')); return {...value,checkInTime:toDateOrNull_(value.checkInTime),point:Number(value.point||0)}; }
    catch(error){ return null; }
  }).filter((entry)=>entry&&entry.checkInId&&entry.status==='LATE_PENDING').sort((a,b)=>a.checkInTime-b.checkInTime);
}

function readCheckInsForDateIncludingPending_(targetDateKey) {
  const dateKey=String(targetDateKey||'').trim(); const combined=readCheckInsForDate_(dateKey).slice();
  const recorded=new Set(combined.filter((entry)=>checkInStatusIsRecorded_(entry.status)).map(checkInLogicalKey_));
  readPendingCheckIns_().filter((entry)=>entry.dateKey===dateKey).sort((a,b)=>a.checkInTime-b.checkInTime).forEach((entry)=>{
    const key=checkInLogicalKey_(entry); if(recorded.has(key)) return; combined.push(entry); recorded.add(key);
  }); return combined;
}

function readCheckIns_() {
  return gdMemo_('checkins', () => {
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.CHECKINS);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    return sheet.getRange(2, 1, lastRow - 1, GD_HEADERS.CHECKINS.length).getValues()
      .map((row, index) => mapCheckInRow_(row, index + 2))
      .filter((checkIn) => checkIn.checkInId);
  });
}

/**
 * Read only the rows one school day needs. Daily Check-ins is append-only and is
 * never purged, so scanning the whole sheet inside the shared write lock made
 * every student's check-in hold that lock longer as the year grew. Rows arrive in
 * chronological order, so the day being written is always at the tail. The window
 * widens until it has actually passed an earlier day, and it falls back to the
 * full read whenever that proof is not available, so the answer is never narrower
 * than the whole-sheet scan it replaces.
 */
function readCheckInsForDate_(targetDateKey) {
  const dateKey = String(targetDateKey || '').trim();
  if (!dateKey) return [];
  if (Object.prototype.hasOwnProperty.call(GD_MEMO, 'checkins')) {
    return readCheckIns_().filter((entry) => entry.dateKey === dateKey);
  }
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.CHECKINS);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const totalRows = lastRow - 1;
  let windowRows = GD_CHECKIN_TAIL_ROWS;
  while (windowRows < totalRows) {
    const startRow = lastRow - windowRows + 1;
    const scanned = sheet.getRange(startRow, 1, windowRows, GD_HEADERS.CHECKINS.length).getValues()
      .map((row, index) => mapCheckInRow_(row, startRow + index))
      .filter((entry) => entry.checkInId);

    let previousDateKey = '';
    const outOfOrder = scanned.some((entry) => {
      const currentDateKey = String(entry.dateKey || '');
      if (!currentDateKey) return false;
      const reversed = Boolean(previousDateKey && currentDateKey < previousDateKey);
      previousDateKey = currentDateKey;
      return reversed;
    });
    if (outOfOrder) {
      return readCheckIns_().filter((entry) => entry.dateKey === dateKey);
    }

    if (scanned.some((entry) => entry.dateKey && entry.dateKey < dateKey)) {
      return scanned.filter((entry) => entry.dateKey === dateKey);
    }
    windowRows = Math.min(totalRows, windowRows * 4);
  }
  return readCheckIns_().filter((entry) => entry.dateKey === dateKey);
}

function readPinCards_() {
  return gdMemo_('pincards', () => {
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.PINS);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    return sheet.getRange(2, 1, lastRow - 1, GD_HEADERS.PINS.length).getValues().map((row, index) => ({
      row: index + 2,
      studentEmail: normalizeEmail_(row[0]),
      studentName: String(row[1] || ''),
      classPeriod: String(row[2] || ''),
      studentKey: rosterKey_(row[0], row[2]),
      pin: schoolDirectoryRecoveryPin_(normalizeEmail_(row[0]), String(row[3] || '').replace(/\D/g, '')),
      generatedAt: toDateOrNull_(row[4]),
      emailStatus: String(row[5] || '').trim().toUpperCase(),
      emailedAt: toDateOrNull_(row[6]),
      emailDetail: String(row[7] || ''),
    })).filter((card) => card.studentEmail && card.studentKey);
  });
}

/* ------------------------------------------------------ client payloads ---- */

function clientPass_(pass) {
  return {
    passId: pass.passId,
    studentName: pass.studentName,
    classPeriod: pass.classPeriod,
    studentKey: pass.studentKey,
    destination: pass.destination,
    outTime: isoOrEmpty_(pass.outDate),
    returnTime: isoOrEmpty_(pass.returnDate),
    minutesOut: pass.minutesOut,
    method: pass.method,
    status: pass.status,
    endedBy: pass.endedBy,
    note: pass.note,
    countability: pass.countability,
    countabilityReason: pass.countabilityReason,
    classifiedAt: isoOrEmpty_(pass.classifiedAt),
    authorizationMethod: pass.authorizationMethod,
    authorizedAt: isoOrEmpty_(pass.authorizedAt),
    requestId: pass.requestId,
    voidedAt: isoOrEmpty_(pass.voidedAt),
    voidedBy: pass.voidedBy,
    voidReason: pass.voidReason,
  };
}

function clientQueue_(entry, position) {
  return {
    queueId: entry.queueId,
    studentName: entry.studentName,
    classPeriod: entry.classPeriod,
    studentKey: entry.studentKey,
    joinedAt: isoOrEmpty_(entry.joinedAt),
    isTurn: Boolean(entry.isTurn),
    position,
  };
}

function clientCheckIn_(checkIn) {
  return {
    checkInId: checkIn.checkInId,
    dateKey: checkIn.dateKey,
    checkInTime: isoOrEmpty_(checkIn.checkInTime),
    studentName: checkIn.studentName,
    classPeriod: checkIn.classPeriod,
    studentKey: checkIn.studentKey,
    method: checkIn.method,
    point: checkIn.point,
    status: checkIn.status,
  };
}

/* ------------------------------------------------------------ PIN cards ---- */

function generateMissingPins() {
  // Menu action. Refuse a web-app caller and check who is asking before any
  // repair touches the workbook.
  if (!SpreadsheetApp.getActiveSpreadsheet()) {
    throw new Error('Run this from the GrantDesk Pass menu inside the spreadsheet.');
  }
  assertTeacher_(getActiveEmail_(), settingsForAuth_());
  const result = withLock_(() => {
    assertPinEmailBatchIdle_();
    setupWorkbook_();
    return ensureOnePinPerStudent_({ createMissing: true });
  }, 30000);
  SpreadsheetApp.getUi().alert(
    result.createdPins || result.normalizedMemberships
      ? 'Student PINs are ready'
      : 'No new PINs were needed',
    result.createdPins || result.normalizedMemberships
      ? `${result.createdPins} new student PIN${result.createdPins === 1 ? '' : 's'} created; ${result.normalizedMemberships} class membership${result.normalizedMemberships === 1 ? '' : 's'} synchronized. Every student now uses one PIN in all your classes.`
      : 'Every active student already has one PIN shared across all of their classes.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

function ensureOnePinPerStudent_(options) {
  assertPinEmailBatchIdle_();
  const createMissing = Boolean(options && options.createMissing);
  // A connected classroom never generates or repairs a second credential.
  // The authoritative directory is read on each request, including session checks.
  if (schoolDirectorySourceId_()) return synchronizeDirectoryPins_();
  const requestedEmails = Array.isArray(options && options.studentEmails)
    ? new Set(options.studentEmails.map((email) => normalizeEmail_(email)).filter(Boolean))
    : null;
  const rosterSheet = getSpreadsheet_().getSheetByName(GD_SHEETS.ROSTER);
  const pinSheet = getSpreadsheet_().getSheetByName(GD_SHEETS.PINS);
  const allRoster = getRoster_();
  const roster = requestedEmails === null
    ? allRoster
    : allRoster.filter((student) => requestedEmails.has(student.email));
  if (!roster.length) return { createdPins: 0, normalizedMemberships: 0, createdCards: 0 };

  const cards = readPinCards_();
  const cardsByEmail = new Map();
  const rosterByEmail = new Map();
  cards.forEach((card) => {
    if (!cardsByEmail.has(card.studentEmail)) cardsByEmail.set(card.studentEmail, []);
    cardsByEmail.get(card.studentEmail).push(card);
  });
  roster.forEach((student) => {
    if (!rosterByEmail.has(student.email)) rosterByEmail.set(student.email, []);
    rosterByEmail.get(student.email).push(student);
  });

  // Read the Active column once instead of probing each row separately.
  const lastRosterRow = rosterSheet.getLastRow();
  const activeColumn = lastRosterRow > 1
    ? rosterSheet.getRange(2, 5, lastRosterRow - 1, 1).getValues()
    : [];
  const activeWrites = [];

  const usedHashes = new Map();
  if (requestedEmails !== null) {
    allRoster.forEach((student) => {
      if (!requestedEmails.has(student.email) && student.pinHash && !usedHashes.has(student.pinHash)) {
        usedHashes.set(student.pinHash, student.email);
      }
    });
    cards.forEach((card) => {
      if (requestedEmails.has(card.studentEmail) || !/^\d{5,6}$/.test(card.pin)) return;
      const hash = hashPin_(card.pin);
      if (!usedHashes.has(hash)) usedHashes.set(hash, card.studentEmail);
    });
  }
  let createdPins = 0;
  let normalizedMemberships = 0;
  let createdCards = 0;

  [...rosterByEmail.entries()].sort(([a], [b]) => a.localeCompare(b)).forEach(([email, memberships]) => {
    const emailCards = (cardsByEmail.get(email) || []).filter((card) => /^\d{5,6}$/.test(card.pin));
    const existingHashes = [...new Set(memberships.map((student) => student.pinHash).filter(Boolean))];
    const sentCard = emailCards.find((card) => card.emailStatus === 'SENT');
    const hashMatchedCard = emailCards.find((card) => memberships.some((student) => student.pinHash === hashPin_(card.pin)));
    let canonicalPin = (sentCard || hashMatchedCard || emailCards[0] || {}).pin || '';
    let canonicalHash = canonicalPin ? hashPin_(canonicalPin) : '';
    if (canonicalHash && usedHashes.has(canonicalHash) && usedHashes.get(canonicalHash) !== email) {
      canonicalPin = '';
      canonicalHash = '';
    }
    if (!canonicalPin && existingHashes.length === 1 && !usedHashes.has(existingHashes[0]) && !createMissing) {
      usedHashes.set(existingHashes[0], email);
      memberships.forEach((student) => {
        if (student.pinHash !== existingHashes[0]) {
          rosterSheet.getRange(student.row, 4).setValue(existingHashes[0]);
          normalizedMemberships += 1;
        }
      });
      return;
    }
    if (!canonicalPin && createMissing) {
      do {
        canonicalPin = String(Math.floor(100000 + Math.random() * 900000));
        canonicalHash = hashPin_(canonicalPin);
      } while (usedHashes.has(canonicalHash));
      createdPins += 1;
    }
    if (!canonicalPin) return;
    usedHashes.set(canonicalHash, email);

    memberships.forEach((student) => {
      if (student.pinHash !== canonicalHash) {
        rosterSheet.getRange(student.row, 4).setValue(canonicalHash);
        normalizedMemberships += 1;
      }
      const activeCell = activeColumn[student.row - 2];
      if (activeCell && String(activeCell[0]).trim() === '') activeWrites.push(student.row);
      const card = (cardsByEmail.get(email) || []).find((item) => item.studentKey === student.key);
      if (card) {
        if (card.studentName !== student.name) {
          pinSheet.getRange(card.row, 2).setValue(student.name);
          normalizedMemberships += 1;
        }
        if (card.pin !== canonicalPin) {
          pinSheet.getRange(card.row, 4).setValue(canonicalPin);
          pinSheet.getRange(card.row, 6, 1, 3).clearContent();
          normalizedMemberships += 1;
        }
      } else {
        pinSheet.appendRow([student.email, student.name, student.classPeriod, canonicalPin, new Date(), '', '', '']);
        createdCards += 1;
      }
    });
  });

  activeWrites.forEach((row) => rosterSheet.getRange(row, 5).setValue(true));
  if (createdPins || normalizedMemberships || createdCards) pinSheet.showSheet();
  gdForget_('roster');
  gdForget_('unlimited');
  gdForget_('pincards');
  return { createdPins, normalizedMemberships, createdCards };
}

/* --------------------------------------------------------- PIN delivery ---- */

function previewStudentPinEmails(clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  return previewStudentPinEmails_();
}

function previewStudentPinEmails_() {
  const settings = getSettings_();
  assertTeacher_(getActiveEmail_(), settings);
  const status = getPinEmailStatus_();
  return {
    ...status,
    remainingDailyQuota: MailApp.getRemainingDailyQuota(),
    subject: settings.PIN_EMAIL_SUBJECT,
    example: [
      'Hello Jordan,',
      '',
      `Here is your private ${hallPassSiteBranded_() ? 'GrantDesk' : 'Hall Pass'} PIN:`,
      '123456',
      '',
      `Daily Check-in: ${settings.CHECKIN_URL || webAppUrl_('checkin')}`,
      `Hall Pass: ${settings.PASS_URL || webAppUrl_('')}`,
      'This one PIN works in all your classes. Keep it private.',
      '',
      '— Your teacher',
    ].join('\n'),
  };
}

function previewPinEmailDistribution() {
  const preview = previewStudentPinEmails_();
  SpreadsheetApp.getUi().alert(
    'GrantDesk PIN email preview',
    [
      `${preview.readyRecipients} student email${preview.readyRecipients === 1 ? '' : 's'} ready`,
      `${preview.sentRecipients} student PIN${preview.sentRecipients === 1 ? '' : 's'} already marked sent`,
      `${preview.missingRecipients} student${preview.missingRecipients === 1 ? '' : 's'} missing a printable PIN`,
      `${preview.invalidDomainRecipients} student address${preview.invalidDomainRecipients === 1 ? '' : 'es'} outside the student domain`,
      `${preview.remainingDailyQuota} recipient${preview.remainingDailyQuota === 1 ? '' : 's'} remaining in today’s Apps Script mail quota`,
      '',
      'Nothing was sent. Use the teacher dashboard or GrantDesk Pass → Email unsent PINs when ready.',
    ].join('\n'),
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

function emailStudentPinsFromSheet() {
  const ui = SpreadsheetApp.getUi();
  const response = ui.prompt(
    'Email student PINs',
    'This sends one private message to every ready student address. Type EMAIL PINS to confirm.',
    ui.ButtonSet.OK_CANCEL
  );
  if (response.getSelectedButton() !== ui.Button.OK) return;
  const result = runPinEmailBatch_(response.getResponseText());
  ui.alert(
    'PIN email batch finished',
    `${result.sentRecipients} student email${result.sentRecipients === 1 ? '' : 's'} sent; ${result.failedRecipients} recipient${result.failedRecipients === 1 ? '' : 's'} failed.`,
    ui.ButtonSet.OK
  );
}

function sendStudentPinEmails(confirmText, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  const result = runPinEmailBatch_(confirmText);
  const state = getTeacherState_({ includePinStatus: true });
  state.emailResult = result;
  return state;
}

/**
 * The batch guards itself with a script property rather than the script lock so
 * a long send never blocks a student pressing a button in class.
 */
function runPinEmailBatch_(confirmText) {
  const settings = getSettings_();
  const teacher = getActiveEmail_();
  assertTeacher_(teacher, settings);
  if (String(confirmText || '').trim() !== 'EMAIL PINS') {
    throw new Error('No messages were sent. Type EMAIL PINS exactly to confirm the batch.');
  }

  const properties = PropertiesService.getScriptProperties();
  // Claim the batch while holding the lock so two teacher tabs cannot both
  // pass the check and mail all 112 students twice. The lock is released
  // before the send, so a long batch never blocks a student in class.
  withLock_(() => {
    const startedAt = Number(properties.getProperty('PIN_EMAIL_RUNNING') || 0);
    if (startedAt && Date.now() - startedAt < 600000) {
      throw new Error('A PIN email batch is already running. Wait for it to finish, then refresh.');
    }
    properties.setProperty('PIN_EMAIL_RUNNING', String(Date.now()));
  }, 10000);

  try {
    const delivery = buildPinEmailGroups_();
    const groups = delivery.readyGroups;
    if (!groups.length) {
      return { sentRecipients: 0, failedRecipients: 0, failures: [], message: 'No unsent PIN emails were ready.' };
    }
    const quota = MailApp.getRemainingDailyQuota();
    if (quota < groups.length) {
      throw new Error(`No messages were sent. ${groups.length} recipients are ready, but today’s remaining mail quota is ${quota}.`);
    }

    let sentRecipients = 0;
    let failedRecipients = 0;
    const failures = [];
    groups.forEach((group) => {
      try {
        MailApp.sendEmail(buildPinEmailMessage_(group, settings, teacher));
        markPinEmailRows_(group.memberships.map((membership) => membership.row), 'SENT', settings.PIN_EMAIL_SUBJECT);
        sentRecipients += 1;
      } catch (error) {
        const detail = String(error && error.message ? error.message : error).slice(0, 250);
        markPinEmailRows_(group.memberships.map((membership) => membership.row), 'ERROR', detail);
        failedRecipients += 1;
        failures.push(`${group.email}: ${detail}`);
      }
    });

    return {
      sentRecipients,
      failedRecipients,
      failures: failures.slice(0, 10),
      message: failedRecipients
        ? `${sentRecipients} student emails sent; ${failedRecipients} need attention.`
        : `${sentRecipients} student emails sent successfully.`,
    };
  } finally {
    properties.deleteProperty('PIN_EMAIL_RUNNING');
  }
}

function getPinEmailStatus_() {
  const delivery = buildPinEmailGroups_();
  return {
    readyRecipients: delivery.readyGroups.length,
    sentRecipients: delivery.sentRecipients,
    missingRecipients: delivery.missingRecipients,
    invalidDomainRecipients: delivery.invalidDomainRecipients,
  };
}

function buildPinEmailGroups_() {
  const settings = getSettings_();
  const studentDomain = String(settings.STUDENT_EMAIL_DOMAIN || '').toLowerCase();
  const cardsByEmail = new Map();
  readPinCards_().forEach((card) => {
    if (!cardsByEmail.has(card.studentEmail)) cardsByEmail.set(card.studentEmail, []);
    cardsByEmail.get(card.studentEmail).push(card);
  });
  const studentsByEmail = new Map();
  getRoster_().forEach((student) => {
    if (!studentsByEmail.has(student.email)) {
      studentsByEmail.set(student.email, { student, activeKeys: new Set() });
    }
    studentsByEmail.get(student.email).activeKeys.add(student.key);
  });

  const readyGroups = [];
  let sentRecipients = 0;
  let missingRecipients = 0;
  let invalidDomainRecipients = 0;

  studentsByEmail.forEach((record, email) => {
    const student = record.student;
    const memberships = (cardsByEmail.get(email) || [])
      .filter((card) => record.activeKeys.has(card.studentKey));
    const pins = [...new Set(memberships.map((card) => card.pin).filter((pin) => /^\d{5,6}$/.test(pin)))];
    if (pins.length !== 1) {
      missingRecipients += 1;
      return;
    }
    if (email.split('@').pop() !== studentDomain) {
      invalidDomainRecipients += 1;
      return;
    }
    if (memberships.length && memberships.every((card) => card.emailStatus === 'SENT')) {
      sentRecipients += 1;
      return;
    }
    readyGroups.push({ email, name: student.name, pin: pins[0], memberships });
  });

  return {
    readyGroups: readyGroups.sort((a, b) => a.email.localeCompare(b.email)),
    sentRecipients,
    missingRecipients,
    invalidDomainRecipients,
  };
}

function buildPinEmailMessage_(group,settings,teacherEmail){
  const firstName=firstNameFromStudentName_(group.name),checkInUrl=settings.CHECKIN_URL||webAppUrl_('checkin')||'https://grant-desk.com/check-in/',
    passUrl=settings.PASS_URL||webAppUrl_('')||'https://grant-desk.com/pass/';
  const pinName=hallPassSiteBranded_()?'GrantDesk':'Hall Pass';
  const body=[`Hello ${firstName},`,'',`Here is your private ${pinName} PIN:`,group.pin,'',
    `Daily Check-in: ${checkInUrl}`,`Hall Pass: ${passUrl}`,
    'This one PIN works in all your classes. If you are enrolled in more than one, choose the class you are attending after you enter it.',
    'Keep this PIN private.','','— Your teacher'].join('\n');
  const htmlBody=[`<p>Hello ${escapeHtmlForEmail_(firstName)},</p>`,`<p>Here is your private ${pinName} PIN:</p>`,
    `<p style="font-family:monospace;font-size:24px;font-weight:bold;letter-spacing:.12em">${escapeHtmlForEmail_(group.pin)}</p>`,
    `<p><a href="${escapeHtmlForEmail_(checkInUrl)}">Daily Check-in</a><br><a href="${escapeHtmlForEmail_(passUrl)}">Hall Pass</a></p>`,
    '<p>This one PIN works in all your classes. If you are enrolled in more than one, choose the class you are attending after you enter it.</p>',
    '<p>Keep this PIN private.</p>','<p>— Your teacher</p>'].join('');
  return {to:group.email,subject:settings.PIN_EMAIL_SUBJECT,body,htmlBody,name:settings.APP_TITLE||'Hall Pass',replyTo:teacherEmail};
}

function firstNameFromStudentName_(value) {
  const name = String(value || 'student').trim();
  const firstSide = name.includes(',') ? name.split(',').slice(1).join(',').trim() : name;
  return firstSide.split(/\s+/)[0] || name;
}

function markPinEmailRows_(rows, status, detail) {
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.PINS);
  rows.forEach((row) => sheet.getRange(row, 6, 1, 3).setValues([[
    status,
    new Date(),
    String(detail || '').slice(0, 250),
  ]]));
  gdForget_('pincards');
}

function escapeHtmlForEmail_(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character]));
}

function teacherResetStudentPin(studentEmail,reason,clientContract){
  const teacher=getActiveEmail_(),settings=getSettings_(); assertTeacher_(teacher,settings); assertTeacherClient_(clientContract);
  if (schoolDirectorySourceId_()) throw new Error('This classroom uses the school lunch number. Correct the school directory instead of generating a different PIN.');
  const email=normalizeEmail_(studentEmail),cleanReason=String(reason||'').trim().slice(0,300);
  if(!email) throw new Error('Choose a student whose PIN needs to be reset.');
  if(!cleanReason) throw new Error('Enter a short private reason for resetting this PIN.');
  assertPlainSheetText_(cleanReason,'PIN reset reason');
  let studentName='';
  withLock_(()=>{
    assertPinEmailBatchIdle_();
    const rosterRows=readRosterRows_().filter((student)=>student.email===email);
    if(!rosterRows.some((student)=>student.active)) throw new Error('That student is not active on the roster.');
    studentName=rosterRows[0].name;
    const usedHashes=new Set(readRosterRows_().filter((student)=>student.email!==email).map((student)=>student.pinHash).filter(Boolean));
    rosterRows.map((student)=>student.pinHash).filter(Boolean).forEach((hash)=>usedHashes.add(hash));
    let newPin='',newHash='';
    do{newPin=String(Math.floor(100000+Math.random()*900000));newHash=hashPin_(newPin);}while(usedHashes.has(newHash));
    const rosterSheet=getSpreadsheet_().getSheetByName(GD_SHEETS.ROSTER);
    rosterRows.forEach((student)=>rosterSheet.getRange(student.row,4).setValue(newHash));
    const pinSheet=getSpreadsheet_().getSheetByName(GD_SHEETS.PINS),cards=readPinCards_().filter((card)=>card.studentEmail===email);
    const byKey=new Map(cards.map((card)=>[card.studentKey,card]));
    rosterRows.forEach((student)=>{
      const card=byKey.get(student.key),detail='PIN reset by teacher; delivery of the new PIN is not yet confirmed';
      if(card) pinSheet.getRange(card.row,4,1,5).setValues([[newPin,new Date(),'NEEDS_RESEND','',detail]]);
      else pinSheet.appendRow([student.email,student.name,student.classPeriod,newPin,new Date(),'NEEDS_RESEND','',detail]);
    });
    gdClearMemo_();
    auditTeacherAction_(teacher,rosterRows[0],'STUDENT_PIN_RESET',[],cleanReason,'');
  });
  const state=getTeacherState_({includePinStatus:true});
  state.noticeMessage=`${studentName}'s PIN was reset. The new PIN is ready for private delivery and the old PIN no longer works.`;
  return state;
}

/* --------------------------------------- shared school identity directory ---- */

const GD_HALL_PASS_VERSION = '1.0.0-rc.1';
const GD_HALL_PASS_PACKAGE_VERSION = '1.0.0-rc.2';
const GD_DIRECTORY_SHEET = 'School Directory';
const GD_DIRECTORY_REVIEW_SHEET = 'Directory Review';
// Until the district supplies a different authoritative id, the exact digit
// string in School Student ID is both the directory lookup id and the only
// student PIN. No second secret is stored. Five-digit values are not padded.
// Leading zeros stay because the cell is text. Credential Generation is a
// shared counter, not a secret. Classroom membership is the Roster, never Status.
const GD_DIRECTORY_HEADERS = ['School Student ID', 'Student Name', 'School Email', 'Status', 'Credential Generation'];
const GD_DIRECTORY_LEGACY_HEADERS = ['School Student ID', 'Student Name', 'School Email', 'Status'];
const GD_DIRECTORY_REVIEW_HEADERS = ['Reason', 'School Student ID', 'Student Name', 'Review State'];
const GD_DIRECTORY_SOURCE = 'SCHOOL_DIRECTORY_SOURCE_ID';
const GD_DIRECTORY_OWNED = 'SCHOOL_DIRECTORY_OWNED_ID';

function schoolDirectorySourceId_() {
  // Called once per roster row. Read the property store once per request; a
  // connection change clears every request memo before it is used again.
  return gdMemo_('directory-source', () => {
    const properties = PropertiesService.getScriptProperties();
    // Protected release checks temporarily use an isolated synthetic workbook.
    // They must never inherit the production directory or change its properties.
    const pinned = properties.getProperty('SPREADSHEET_ID');
    if (GD_SPREADSHEET && pinned && GD_SPREADSHEET.getId() !== pinned) return '';
    return properties.getProperty(GD_DIRECTORY_SOURCE) || '';
  });
}

function schoolDirectoryId_(value) {
  const text = String(value || '').trim();
  const match = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{20,120})(?:\/[^?#]*)?(?:[?#].*)?$/.exec(text);
  const id = match ? match[1] : text;
  if (!/^[A-Za-z0-9_-]{20,120}$/.test(id)) throw new Error('Paste the private school directory spreadsheet link.');
  return id;
}

/** No cross-request cache: corrections and revocations apply in every connected room. */
function readSchoolDirectory_(id) {
  if (!id) return [];
  return gdMemo_(`directory:${id}`, () => {
    let sheet;
    try { sheet = SpreadsheetApp.openById(id).getSheetByName(GD_DIRECTORY_SHEET); }
    catch (error) { throw new Error('The school directory is unavailable. Ask the directory owner to check this teacher’s access.'); }
    if (!sheet || sheet.getLastRow() < 1) throw new Error('That spreadsheet does not contain a school directory.');
    const header = sheet.getRange(1, 1, 1, GD_DIRECTORY_HEADERS.length).getValues()[0];
    const width = directoryHeaderWidth_(header);
    if (sheet.getLastRow() > 5001) throw new Error('The school directory exceeds 5,000 students.');
    const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, width).getValues() : [];
    const ids = new Set(), emails = new Set();
    return rows.filter((row) => row.some((cell) => cell !== '')).map((row, index) => {
      // Numeric cells may already have lost zeros. Require the original text.
      if (typeof row[0] !== 'string' || !/^\d{5,6}$/.test(row[0])) throw new Error(`School directory row ${index + 2}: student number must be five or six digits stored as text.`);
      const id = row[0], name = String(row[1] || '').trim(), email = normalizeEmail_(row[2]);
      const status = String(row[3] || '').trim().toUpperCase();
      const generation = width === GD_DIRECTORY_HEADERS.length ? row[4] : '1';
      if (!name || name.length > 120 || !['AVAILABLE', 'DISABLED'].includes(status)) throw new Error(`School directory row ${index + 2}: check the name and status.`);
      if (typeof generation !== 'string' || !/^[1-9]\d{0,8}$/.test(generation)) throw new Error(`School directory row ${index + 2}: credential generation must be a whole number stored as text.`);
      assertPlainSheetText_(name, 'Student name');
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(`School directory row ${index + 2}: invalid school email.`);
      if (ids.has(id) || (email && emails.has(email))) throw new Error(`School directory row ${index + 2}: duplicate student number or email.`);
      ids.add(id); if (email) emails.add(email);
      return { id, name, email, status, generation };
    });
  });
}

function directoryHeaderWidth_(header) {
  if (GD_DIRECTORY_HEADERS.every((value, index) => header[index] === value)) return GD_DIRECTORY_HEADERS.length;
  // A directory created before Credential Generation still reads. Nothing here
  // rewrites that workbook; the next owner import stores the new column.
  const legacy = GD_DIRECTORY_LEGACY_HEADERS.every((value, index) => header[index] === value) && !String(header[4] || '').trim();
  if (legacy) return GD_DIRECTORY_LEGACY_HEADERS.length;
  throw new Error('The school directory headings have changed. Ask its owner to repair them.');
}

function directoryEntryForEmail_(email) {
  const source = schoolDirectorySourceId_();
  if (!source) return null;
  const entries = gdMemo_('directory-by-email', () => new Map(readSchoolDirectory_(source).filter((row) => row.email).map((row) => [row.email, row])));
  return entries.get(email) || null;
}

function schoolDirectoryPin_(email, fallback) {
  const source = schoolDirectorySourceId_();
  if (!source) return fallback;
  const entry = directoryEntryForEmail_(email);
  if (!entry || entry.status !== 'AVAILABLE') return '';
  if (openDirectoryReviewIds_(source).has(entry.id)) return '';
  return entry.id;
}

function schoolDirectoryRecoveryPin_(email, fallback) {
  try { return schoolDirectoryPin_(email, fallback); } catch (error) { return ''; }
}

function schoolDirectoryPinHash_(email, fallback) {
  if (!schoolDirectorySourceId_()) return fallback;
  // A directory outage must never restore an old generated PIN. Teacher backup
  // still has the roster; student authorization fails closed with an empty hash.
  try {
    const pin = schoolDirectoryPin_(email, '');
    return pin ? gdMemo_(`directory-hash:${pin}`, () => hashPin_(pin)) : '';
  } catch (error) { return ''; }
}

function synchronizeDirectoryPins_() {
  const roster = readRosterRows_(), sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.ROSTER);
  const pinSheet = getSpreadsheet_().getSheetByName(GD_SHEETS.PINS);
  const cards = readPinCards_(), byKey = new Map(cards.map((card) => [card.studentKey, card]));
  let normalizedMemberships = 0, createdCards = 0;
  roster.forEach((student) => {
    const pin = schoolDirectoryPin_(student.email, '');
    if (!pin) return;
    if (sheet.getRange(student.row, 4).getValue() !== student.pinHash) {
      sheet.getRange(student.row, 4).setValue(student.pinHash); normalizedMemberships += 1;
    }
    if (!student.active) return;
    const card = byKey.get(student.key);
    const data = [pin, new Date(), 'SENT', '', 'Uses the existing school lunch number'];
    if (card) pinSheet.getRange(card.row, 4, 1, 5).setNumberFormat('@').setValues([data]);
    else { pinSheet.getRange(pinSheet.getLastRow() + 1, 1, 1, 8).setNumberFormat('@').setValues([[student.email, student.name, student.classPeriod, ...data]]); createdCards += 1; }
  });
  gdForget_('roster'); gdForget_('pincards');
  return { createdPins: 0, normalizedMemberships, createdCards };
}

function schoolDirectoryRevision_(rows) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify(rows), Utilities.Charset.UTF_8));
}

/** Accept the exact alternating number/name list or tab-separated number/name/email. */
function parseSchoolDirectoryInput_(text, mapping, settings) {
  if (String(text || '').length > 750000 || String(mapping || '').length > 750000) throw new Error('Use a list of at most 5,000 students.');
  const lines = String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const rows = [], ids = new Set(), emails = new Set();
  for (let i = 0; i < lines.length; i += 1) {
    if (i === 0 && /^School Student ID\t/i.test(lines[i])) continue;
    let cells = lines[i].split('\t').map((cell) => cell.trim());
    if (cells.length === 1 && /^\d{5,6}$/.test(cells[0])) cells = [cells[0], lines[++i] || ''];
    if (cells.length < 2 || cells.length > 4 || !/^\d{5,6}$/.test(cells[0]) || !cells[1] || /^\d+$/.test(cells[1])) throw new Error(`Entry ${rows.length + 1}: use a student number followed by a name.`);
    const row = { id: cells[0], name: cells[1], email: normalizeEmail_(cells[2]), status: cells[3] || 'AVAILABLE' };
    if (row.name.length > 120 || !['AVAILABLE', 'DISABLED'].includes(row.status)) throw new Error(`Entry ${rows.length + 1}: check the name and status.`);
    assertPlainSheetText_(row.name, 'Student name');
    if (ids.has(row.id)) throw new Error(`Entry ${rows.length + 1}: duplicate student number.`);
    ids.add(row.id); rows.push(row);
  }
  if (rows.length > 5000) throw new Error('Use a list of at most 5,000 students.');
  const byId = new Map(rows.map((row) => [row.id, row]));
  const mappings = String(mapping || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const mappedIds = new Set();
  mappings.forEach((line, index) => {
    if (index === 0 && /^(?:cafeteria_number|School Student ID)[,\t]/i.test(line)) return;
    const cells = line.split(/[,\t]/).map((cell) => cell.trim());
    if (cells.length !== 2 || !/^\d{5,6}$/.test(cells[0])) throw new Error(`Email mapping row ${index + 1}: use exact student number, then school email.`);
    const row = byId.get(cells[0]);
    if (!row || mappedIds.has(cells[0])) throw new Error(`Email mapping row ${index + 1}: unknown or repeated student number.`);
    const email = normalizeEmail_(cells[1]);
    if (row.email && row.email !== email) throw new Error(`Email mapping row ${index + 1}: conflicting email.`);
    row.email = email; mappedIds.add(cells[0]);
  });
  rows.forEach((row, index) => {
    if (!row.email) return;
    const domain = String(settings.STUDENT_EMAIL_DOMAIN || '').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email) || (domain && row.email.split('@').pop() !== domain)) throw new Error(`Entry ${index + 1}: use the verified school email domain.`);
    if (emails.has(row.email)) throw new Error(`Entry ${index + 1}: the same email is assigned to two numbers.`);
    emails.add(row.email);
  });
  return rows;
}

function teacherGetSchoolDirectoryState(clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_()); assertTeacherClient_(clientContract);
  const properties = PropertiesService.getScriptProperties();
  const ownedId = properties.getProperty(GD_DIRECTORY_OWNED) || '';
  const sourceId = schoolDirectorySourceId_();
  const rows = ownedId ? readSchoolDirectory_(ownedId) : [];
  const reviewOpen = ownedId ? openDirectoryReviewIds_(ownedId).size : 0;
  return { ok: true, version: GD_HALL_PASS_VERSION, applicationVersion: GD_HALL_PASS_VERSION,
    packageVersion: GD_HALL_PASS_PACKAGE_VERSION, automaticSoftwareUpdates: false, ownedId, sourceId,
    directoryUrl: ownedId ? `https://docs.google.com/spreadsheets/d/${ownedId}/edit` : '',
    students: rows.length, withoutEmail: rows.filter((row) => !row.email).length, reviewOpen };
}

/** Import is additive. It creates no class memberships and activates no credentials. */
function teacherImportSchoolDirectory(text, mapping, confirmation, revision, clientContract) {
  const settings = getSettings_(), teacher = getActiveEmail_();
  assertTeacher_(teacher, settings); assertTeacherClient_(clientContract);
  return withLock_(() => {
    const properties = PropertiesService.getScriptProperties();
    const ownedId = properties.getProperty(GD_DIRECTORY_OWNED) || '';
    const existing = ownedId ? readSchoolDirectory_(ownedId) : [];
    const importText = String(text || '').trim() || existing.map((row) => [row.id, row.name, row.email, row.status].join('\t')).join('\n');
    const incoming = parseSchoolDirectoryInput_(importText, mapping, settings);
    if (!incoming.length) throw new Error('Paste the school list first.');
    const byId = new Map(existing.map((row) => [row.id, row]));
    incoming.forEach((row) => {
      const prior = byId.get(row.id);
      byId.set(row.id, {
        ...row,
        status: prior && prior.status === 'DISABLED' ? 'DISABLED' : row.status,
        email: row.email || (prior && prior.email) || '',
        generation: prior && prior.generation ? String(prior.generation) : '1',
      });
    });
    const merged = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
    const seen = new Set();
    merged.forEach((row) => { if (row.email && seen.has(row.email)) throw new Error('The merged directory would assign one email to two numbers. Correct the source first.'); if (row.email) seen.add(row.email); });
    if (merged.length > 5000) throw new Error('The merged directory exceeds 5,000 students.');
    const reviewPlan = planDirectoryReviews_(ownedId ? SpreadsheetApp.openById(ownedId) : null, merged);
    const currentRevision = schoolDirectoryRevision_([existing, merged, reviewPlan]);
    const reviewOpen = reviewPlan.filter((row) => row.state === 'OPEN').length;
    const preview = { total: merged.length, added: merged.length - existing.length,
      withoutEmail: merged.filter((row) => !row.email).length, reviewOpen, membershipsCreated: 0, revision: currentRevision };
    if (confirmation !== 'IMPORT SCHOOL DIRECTORY') return { ok: true, applied: false, preview };
    if (revision !== currentRevision) throw new Error('The directory changed. Preview the import again before applying.');
    let book = ownedId ? SpreadsheetApp.openById(ownedId) : SpreadsheetApp.create('Hall Pass — Private School Directory');
    writeSchoolDirectory_(book, merged);
    const review = applyDirectoryReviews_(book, merged);
    properties.setProperty(GD_DIRECTORY_OWNED, book.getId());
    gdClearMemo_();
    auditTeacherAction_(teacher, { email: '', name: 'School directory', classPeriod: 'Unassigned' },
      'SCHOOL_DIRECTORY_IMPORTED', [], `${merged.length} directory entries; ${review.filter((row) => row.state === 'OPEN').length} review rows; no memberships created`, '');
    return { ok: true, applied: true, preview, directoryUrl: `https://docs.google.com/spreadsheets/d/${book.getId()}/edit` };
  }, 30000, 'school directory import');
}

function directoryDisplayKey_(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function proposedDirectoryReviews_(rows) {
  const counts = new Map();
  rows.forEach((row) => {
    const key = directoryDisplayKey_(row.name);
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return rows.filter((row) => counts.get(directoryDisplayKey_(row.name)) > 1).map((row) => ({
    reason: 'DUPLICATE_DISPLAY_NAME', id: row.id, name: row.name,
  }));
}

function readDirectoryReviewRows_(book) {
  if (!book) return [];
  const sheet = book.getSheetByName(GD_DIRECTORY_REVIEW_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const header = sheet.getRange(1, 1, 1, GD_DIRECTORY_REVIEW_HEADERS.length).getValues()[0];
  if (header.some((value, index) => value !== GD_DIRECTORY_REVIEW_HEADERS[index])) {
    throw new Error('The directory review headings have changed. Ask its owner to repair them.');
  }
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, GD_DIRECTORY_REVIEW_HEADERS.length).getValues();
  return rows.filter((row) => String(row[1] || '')).map((row) => ({
    reason: String(row[0] || ''), id: String(row[1]), name: String(row[2] || ''), state: String(row[3] || '').trim().toUpperCase(),
  }));
}

function planDirectoryReviews_(book, rows) {
  const prior = readDirectoryReviewRows_(book);
  const resolved = new Set(prior.filter((row) => row.state === 'RESOLVED').map((row) => `${row.reason}\t${row.id}`));
  return proposedDirectoryReviews_(rows).map((row) => ({
    ...row, state: resolved.has(`${row.reason}\t${row.id}`) ? 'RESOLVED' : 'OPEN',
  }));
}

function writeSchoolDirectory_(book, rows) {
  let sheet = book.getSheetByName(GD_DIRECTORY_SHEET);
  if (!sheet) sheet = book.insertSheet(GD_DIRECTORY_SHEET);
  if (sheet.getMaxRows() < rows.length + 1) sheet.insertRowsAfter(sheet.getMaxRows(), rows.length + 1 - sheet.getMaxRows());
  sheet.getRange(1, 1, rows.length + 1, GD_DIRECTORY_HEADERS.length).setNumberFormat('@').setValues([
    GD_DIRECTORY_HEADERS, ...rows.map((row) => [row.id, row.name, row.email, row.status, row.generation || '1']),
  ]);
  sheet.setFrozenRows(1);
}

function writeDirectoryReview_(book, review) {
  let sheet = book.getSheetByName(GD_DIRECTORY_REVIEW_SHEET);
  if (!sheet) sheet = book.insertSheet(GD_DIRECTORY_REVIEW_SHEET);
  const height = Math.max(review.length + 1, 2);
  if (sheet.getMaxRows() < height) sheet.insertRowsAfter(sheet.getMaxRows(), height - sheet.getMaxRows());
  const values = [GD_DIRECTORY_REVIEW_HEADERS, ...review.map((row) => [row.reason, row.id, row.name, row.state])];
  while (values.length < height) values.push(['', '', '', '']);
  sheet.getRange(1, 1, height, GD_DIRECTORY_REVIEW_HEADERS.length).setNumberFormat('@').setValues(values);
  sheet.setFrozenRows(1);
}

function applyDirectoryReviews_(book, rows) {
  const review = planDirectoryReviews_(book, rows);
  writeDirectoryReview_(book, review);
  return review;
}

function openDirectoryReviewIds_(directoryId) {
  if (!directoryId) return new Set();
  return gdMemo_('directory-review-open:' + directoryId, () => {
    let book;
    try { book = SpreadsheetApp.openById(directoryId); }
    catch (error) { throw new Error('The school directory is unavailable. Ask the directory owner to check this teacher’s access.'); }
    const open = new Set();
    readDirectoryReviewRows_(book).forEach((row) => { if (row.state === 'OPEN') open.add(row.id); });
    return open;
  });
}

function ownedDirectoryBook_() {
  const ownedId = PropertiesService.getScriptProperties().getProperty(GD_DIRECTORY_OWNED) || '';
  if (!ownedId) throw new Error('Only the directory owner can change a shared credential.');
  return SpreadsheetApp.openById(ownedId);
}

/** A display name never selects or changes a PIN. */
function teacherCorrectDirectoryPinByName(name, replacement, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  throw new Error('A name-only correction cannot change a PIN. Use the exact student number.');
}

function teacherBumpDirectoryCredentialGeneration(studentId, confirmation, revision, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  return withLock_(() => {
    const book = ownedDirectoryBook_();
    const rows = readSchoolDirectory_(book.getId());
    const id = String(studentId || '').trim();
    if (!/^\d{5,6}$/.test(id)) throw new Error('Use the exact student number. A name cannot select a PIN.');
    const index = rows.findIndex((row) => row.id === id);
    if (index < 0) throw new Error('That exact student number is not in the directory.');
    const next = rows.map((row) => ({ ...row }));
    const current = String(next[index].generation || '1');
    if (!/^[1-9]\d{0,8}$/.test(current)) throw new Error('The credential generation is not a whole number.');
    next[index] = { ...next[index], generation: String(Number(current) + 1) };
    const currentRevision = schoolDirectoryRevision_([rows, next]);
    const preview = { generation: next[index].generation, pinChanged: false, membershipsCreated: 0, revision: currentRevision };
    if (confirmation !== 'BUMP CREDENTIAL GENERATION') return { ok: true, applied: false, preview };
    if (revision !== currentRevision) throw new Error('The directory changed. Preview the generation bump again.');
    writeSchoolDirectory_(book, next);
    gdClearMemo_();
    auditTeacherAction_(getActiveEmail_(), { email: '', name: 'School directory', classPeriod: 'Unassigned' },
      'CREDENTIAL_GENERATION_BUMPED', [], '1 credential generation bumped; the lunch number was not changed', '');
    return { ok: true, applied: true, preview };
  }, 30000, 'credential generation');
}

function teacherResolveDirectoryReview(studentId, confirmation, revision, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_());
  assertTeacherClient_(clientContract);
  return withLock_(() => {
    const book = ownedDirectoryBook_();
    const id = String(studentId || '').trim();
    if (!/^\d{5,6}$/.test(id)) throw new Error('Use the exact student number. A name cannot resolve a review.');
    const rows = readDirectoryReviewRows_(book);
    if (!rows.some((row) => row.id === id && row.state === 'OPEN')) throw new Error('That exact student number has no open directory review.');
    const next = rows.map((row) => row.id === id && row.state === 'OPEN' ? { ...row, state: 'RESOLVED' } : row);
    const currentRevision = schoolDirectoryRevision_([rows, next]);
    const preview = { resolved: true, enrolled: false, pinChanged: false, revision: currentRevision };
    if (confirmation !== 'RESOLVE DIRECTORY REVIEW') return { ok: true, applied: false, preview };
    if (revision !== currentRevision) throw new Error('The directory review changed. Preview it again.');
    const before = readSchoolDirectory_(book.getId()).find((row) => row.id === id);
    writeDirectoryReview_(book, next);
    const after = readSchoolDirectory_(book.getId()).find((row) => row.id === id);
    if (!before || !after || before.id !== after.id || before.generation !== after.generation) {
      throw new Error('A directory review cannot change a PIN.');
    }
    gdClearMemo_();
    auditTeacherAction_(getActiveEmail_(), { email: '', name: 'School directory', classPeriod: 'Unassigned' },
      'DIRECTORY_REVIEW_RESOLVED', [], '1 directory review resolved; no enrollment and no PIN change', '');
    return { ok: true, applied: true, preview };
  }, 30000, 'directory review');
}

/** Connection is explicit, previewed, and refused if it would strand any active student. */
function teacherConnectSchoolDirectory(value, confirmation, revision, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_()); assertTeacherClient_(clientContract);
  return withLock_(() => {
    const id = schoolDirectoryId_(value), rows = readSchoolDirectory_(id);
    const byEmail = new Map(rows.filter((row) => row.email && row.status === 'AVAILABLE').map((row) => [row.email, row]));
    const activeEmails = [...new Set(readRosterRows_().filter((row) => row.active).map((row) => row.email))];
    const unmatched = activeEmails.filter((email) => !byEmail.has(email));
    const currentRevision = schoolDirectoryRevision_([id, rows, activeEmails]);
    const preview = { total: rows.length, matched: activeEmails.length - unmatched.length,
      unmatched, revision: currentRevision, membershipsCreated: 0 };
    if (confirmation !== 'USE SCHOOL DIRECTORY') return { ok: true, applied: false, preview };
    if (revision !== currentRevision) throw new Error('The directory or class roster changed. Preview the connection again.');
    if (unmatched.length) throw new Error('Some active students have no verified school number. Complete their email mappings before connecting.');
    assertPinEmailBatchIdle_();
    PropertiesService.getScriptProperties().setProperty(GD_DIRECTORY_SOURCE, id);
    setSettingValue_('SCHOOL_DIRECTORY_SOURCE_ID', id);
    gdClearMemo_();
    synchronizeDirectoryPins_();
    auditTeacherAction_(getActiveEmail_(), { email: '', name: 'School directory', classPeriod: 'All classes' },
      'SCHOOL_DIRECTORY_CONNECTED', [], `${activeEmails.length} students use their exact school lunch number`, '');
    return { ok: true, applied: true, preview };
  }, 30000, 'school directory connection');
}

function teacherEnrollSchoolStudent(studentId, classPeriod, clientContract) {
  assertTeacher_(getActiveEmail_(), getSettings_()); assertTeacherClient_(clientContract);
  const source = schoolDirectorySourceId_();
  if (!source) throw new Error('Connect this classroom to the school directory first.');
  const id = String(studentId || '').trim();
  const row = readSchoolDirectory_(source).find((entry) => entry.id === id);
  if (!row || !row.email || row.status !== 'AVAILABLE') throw new Error('That school number needs an available, verified school email before enrollment.');
  if (openDirectoryReviewIds_(source).has(row.id)) throw new Error('That school number is waiting for directory review. Resolve it before enrollment.');
  return teacherAddStudentClass(row.name, row.email, classPeriod, clientContract);
}

/* --------------------------------------------- lunch-number PIN switch ---- */

const GD_LUNCH_PIN_CONFIRMATION = 'USE LUNCH NUMBERS';

/**
 * Read a pasted "school email + 5- or 6-digit lunch number" list against the active
 * roster. Students on the list who are not in this teacher's classes are
 * counted and ignored, so a schoolwide list can be pasted as-is. Anything
 * ambiguous is a problem and nothing is written.
 */
function planLunchNumberPins_(text) {
  const lines = String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Paste the list first: a school email and a 5- or 6-digit lunch number on each line.');
  if (lines.length > 5000) throw new Error('Paste at most 5,000 lines at a time.');
  const problems = [];
  const numberByEmail = new Map();
  lines.forEach((line, index) => {
    // Only the email and the 5- or 6-digit number matter, so split on any separator.
    const cells = line.split(/[\t,;\s]+/).map((cell) => cell.trim().replace(/^"|"$/g, '')).filter(Boolean);
    const email = normalizeEmail_(cells.find((cell) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cell)) || '');
    const numbers = cells.filter((cell) => /^\d{5,6}$/.test(cell));
    if (!email) {
      if (index === 0 && /mail|number|id/i.test(line)) return; // header row
      problems.push(`line ${index + 1}: no email address`);
      return;
    }
    if (numbers.length !== 1) {
      problems.push(`line ${index + 1}: needs exactly one 5- or 6-digit number`);
      return;
    }
    const prior = numberByEmail.get(email);
    if (prior && prior !== numbers[0]) problems.push(`line ${index + 1}: ${email} is listed twice with different numbers`);
    numberByEmail.set(email, numbers[0]);
  });

  const rosterRows = readRosterRows_();
  const activeEmails = new Set(rosterRows.filter((student) => student.active).map((student) => student.email));
  const assignments = [...numberByEmail.entries()].filter(([email]) => activeEmails.has(email));
  const notInClasses = numberByEmail.size - assignments.length;

  const ownerOfNumber = new Map();
  assignments.forEach(([email, number]) => {
    const other = ownerOfNumber.get(number);
    if (other && other !== email) problems.push(`${email} and ${other} have the same number`);
    ownerOfNumber.set(number, email);
  });
  // A student who keeps an old PIN must not share it with someone's new lunch number.
  const changing = new Set(assignments.map(([email]) => email));
  const keptHashes = new Map();
  rosterRows.filter((student) => student.active && !changing.has(student.email) && student.pinHash)
    .forEach((student) => keptHashes.set(student.pinHash, student.email));
  assignments.forEach(([email, number]) => {
    const keeper = keptHashes.get(hashPin_(number));
    if (keeper) problems.push(`${email}'s number matches the current PIN of ${keeper}, who is not on the list`);
  });

  return {
    lines: lines.length,
    assignments,
    matched: assignments.length,
    notInClasses,
    keepOldPin: [...activeEmails].filter((email) => !changing.has(email)).length,
    problems,
  };
}

/**
 * Switch students' PINs to their lunch numbers. Call once without the
 * confirmation phrase to preview the counts; call again with the phrase to
 * apply. Old PINs and open sessions stop working for every switched student.
 */
function teacherSetLunchNumberPins(text, confirmation, clientContract) {
  const teacher = getActiveEmail_();
  const settings = getSettings_();
  assertTeacher_(teacher, settings);
  assertTeacherClient_(clientContract);
  if (schoolDirectorySourceId_()) throw new Error('This classroom reads lunch numbers from the shared school directory. Update that directory so every classroom stays consistent.');
  const preview = planLunchNumberPins_(text);
  const summary = (plan) => ({
    lines: plan.lines, matched: plan.matched, notInClasses: plan.notInClasses,
    keepOldPin: plan.keepOldPin, problems: plan.problems.slice(0, 8), problemCount: plan.problems.length,
  });
  if (String(confirmation || '') !== GD_LUNCH_PIN_CONFIRMATION) {
    return { ok: true, applied: false, preview: summary(preview) };
  }
  if (preview.problems.length) throw new Error(`Nothing was changed. Fix the list first — ${preview.problems.slice(0, 3).join('; ')}`);
  if (!preview.matched) throw new Error('Nothing was changed. None of the students on the list are in your classes.');

  let applied = null;
  withLock_(() => {
    assertPinEmailBatchIdle_();
    const plan = planLunchNumberPins_(text);
    if (plan.problems.length) throw new Error(`Nothing was changed. ${plan.problems[0]}`);
    const numberByEmail = new Map(plan.assignments);
    const rosterSheet = getSpreadsheet_().getSheetByName(GD_SHEETS.ROSTER);
    const pinSheet = getSpreadsheet_().getSheetByName(GD_SHEETS.PINS);
    const rows = readRosterRows_().filter((student) => numberByEmail.has(student.email));
    rows.forEach((student) => rosterSheet.getRange(student.row, 4).setValue(hashPin_(numberByEmail.get(student.email))));
    const cardsByKey = new Map(readPinCards_().map((card) => [card.studentKey, card]));
    const detail = 'PIN is the student lunch number; the student already knows it';
    const appended = [];
    rows.filter((student) => student.active).forEach((student) => {
      const number = numberByEmail.get(student.email);
      const card = cardsByKey.get(student.key);
      if (card) pinSheet.getRange(card.row, 4, 1, 5).setValues([[number, new Date(), 'SENT', '', detail]]);
      else appended.push([student.email, student.name, student.classPeriod, number, new Date(), 'SENT', '', detail]);
    });
    if (appended.length) {
      pinSheet.getRange(pinSheet.getLastRow() + 1, 1, appended.length, appended[0].length).setValues(appended);
    }
    gdClearMemo_();
    auditTeacherAction_(teacher, { email: '', name: 'Student PINs', classPeriod: 'All classes' }, 'PINS_SET_TO_LUNCH_NUMBERS', [],
      `${plan.matched} students switched; ${plan.notInClasses} list rows not in these classes`, '');
    applied = summary(plan);
  }, 30000, 'lunch-number PINs');
  const state = getTeacherState_({ includePinStatus: true });
  state.noticeMessage = `${applied.matched} student${applied.matched === 1 ? '' : 's'} now use their lunch number as their PIN. Their old PINs no longer work.`
    + (applied.keepOldPin ? ` ${applied.keepOldPin} student${applied.keepOldPin === 1 ? ' was' : 's were'} not on the list and kept their current PIN.` : '');
  return state;
}

function clearPinCards(){
  assertTeacher_(getActiveEmail_(),getSettings_());
  throw new Error('GrantDesk no longer deletes PIN recovery records. Reset an individual student PIN from the teacher dashboard instead.');
}

function assertPinEmailBatchIdle_() {
  const emailBatchStarted = Number(PropertiesService.getScriptProperties().getProperty('PIN_EMAIL_RUNNING') || 0);
  if (emailBatchStarted && Date.now() - emailBatchStarted < 600000) {
    throw new Error('PIN records cannot be changed while a PIN email batch is running. Wait for the batch to finish.');
  }
}

function openTodayCheckIns() {
  assertTeacher_(getActiveEmail_(), getSettings_());
  const spreadsheet = getSpreadsheet_();
  const sheet = spreadsheet.getSheetByName(GD_SHEETS.CHECKINS);
  spreadsheet.setActiveSheet(sheet);
  sheet.getRange(Math.max(2, sheet.getLastRow()), 1).activate();
}

/* ---------------------------------------------------------------- auth ---- */

/** The same lunch number written with or without its leading zero, or '' if none. */
function leadingZeroTwin_(pin) {
  const text = String(pin || '');
  if (/^0\d{5}$/.test(text)) return text.slice(1);
  if (/^\d{5}$/.test(text)) return `0${text}`;
  return '';
}

function hashPin_(pin) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    `${ensureSalt_()}:${String(pin)}`,
    Utilities.Charset.UTF_8
  );
  return Utilities.base64EncodeWebSafe(bytes);
}

function ensureSalt_() {
  // Hashing runs once per roster row; one property read per request is enough.
  return gdMemo_('pin-salt', () => {
    const properties = PropertiesService.getScriptProperties();
    let salt = properties.getProperty('PIN_SALT');
    if (!salt) {
      salt = `${Utilities.getUuid()}${Utilities.getUuid()}`;
      properties.setProperty('PIN_SALT', salt);
    }
    return salt;
  });
}

function assertPinAttemptAllowed_(email, attemptNonce) {
  const cache = CacheService.getScriptCache();
  const key = pinAttemptKey_(email, attemptNonce);
  const attempts = Number(cache.get(key) || 0);
  const limit = email ? 10 : 20;
  if (attempts >= limit) {
    throw new Error(email
      ? 'Too many incorrect PIN attempts. Wait fifteen minutes or ask your teacher.'
      : 'Too many incorrect PIN attempts on this device. Ask your teacher.');
  }

  const shared = Number(cache.get('pin-attempts:shared-global') || 0);
  if (!email && shared >= 1000) {
    throw new Error('Too many incorrect PIN attempts on the shared PIN screen. Ask your teacher.');
  }
}

function recordFailedPinAttempt_(email, attemptNonce) {
  const cache = CacheService.getScriptCache();
  const key = pinAttemptKey_(email, attemptNonce);
  cache.put(key, String(Number(cache.get(key) || 0) + 1), 900);
  if (!email) {
    cache.put('pin-attempts:shared-global', String(Number(cache.get('pin-attempts:shared-global') || 0) + 1), 900);
  }
}

function clearPinAttempts_(email, attemptNonce) {
  CacheService.getScriptCache().remove(pinAttemptKey_(email, attemptNonce));
}

function pinAttemptKey_(email, attemptNonce) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    email ? normalizeEmail_(email) : `anonymous:${String(attemptNonce || 'shared').slice(0, 120)}`,
    Utilities.Charset.UTF_8
  );
  return `pin-attempts:${email ? 'email' : 'anon'}:${Utilities.base64EncodeWebSafe(digest).slice(0, 32)}`;
}

function getActiveEmail_() {
  try {
    return normalizeEmail_(Session.getActiveUser().getEmail());
  } catch (error) {
    return '';
  }
}

/**
 * An empty address is not a failure. Chromebooks signed into a secondary
 * student domain can reach the app without exposing an address to the script,
 * and those students identify themselves with a PIN instead.
 */
function assertSchoolAccount_(email, settings) {
  if (!email) return;
  const domain = String(settings.SCHOOL_DOMAIN || '').toLowerCase();
  if (!domain) return;
  const emailDomain = normalizeEmail_(email).split('@').pop();
  if (emailDomain === domain || emailDomain.endsWith(`.${domain}`)) return;
  throw new Error('Open this page while signed into your school Google account.');
}

/**
 * The teacher list, readable before setupWorkbook_ has built the Settings tab.
 * Authorization has to happen before repair, and repair is what creates the
 * sheet the normal settings read depends on.
 */
function settingsForAuth_() {
  try {
    return getSettings_();
  } catch (error) {
    return defaultSettingsRows_().reduce((settings, row) => {
      settings[row[0]] = row[1];
      return settings;
    }, {});
  }
}

function assertTeacher_(email, settings) {
  const teachers = String(settings.TEACHER_EMAILS || '').split(',').map(normalizeEmail_).filter(Boolean);
  if (!email || !teachers.includes(normalizeEmail_(email))) {
    throw new Error('This view is limited to the teacher account. Sign in as the teacher and reload.');
  }
}

/* ----------------------------------------------------------- settings ---- */

function getSettings_() {
  return gdMemo_('settings', () => {
    const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.SETTINGS);
    const values = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues() : [];
    const settings = {};
    const seen = new Map();
    values.forEach((row, index) => {
      const key = String(row[0] || '').trim();
      if (!key) return;
      const rowNumber = index + 2;
      if (seen.has(key)) {
        throw new Error(`Settings contains duplicate key "${key}" on rows ${seen.get(key)} and ${rowNumber}. Keep one row for each setting before continuing.`);
      }
      seen.set(key, rowNumber);
      const value = row[1];
      settings[key] = value instanceof Date ? value.toISOString() : String(value == null ? '' : value).trim();
    });
    return settings;
  });
}

function setSettingValue_(key, value) {
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.SETTINGS);
  const lastRow = sheet.getLastRow();
  const keys = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat().map(String) : [];
  const index = keys.indexOf(String(key));
  if (index >= 0) {
    sheet.getRange(index + 2, 2).setNumberFormat('@').setValue(value);
    gdForget_('settings');
    return;
  }
  const description = (GD_DEFAULT_SETTINGS.find((row) => row[0] === key) || ['', '', ''])[2];
  sheet.appendRow([key, value, description]);
  sheet.getRange(sheet.getLastRow(), 2).setNumberFormat('@').setValue(value);
  gdForget_('settings');
}

/**
 * A blank or unreadable setting must fall back to the documented default. An
 * empty cell used to read as zero, which would have meant zero points for a
 * check-in and every pass flagged late.
 */
function numberSetting_(settings, key, fallback) {
  const raw = settings[key];
  if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

/**
 * Sheets hands back a real boolean for a checkbox, text for a typed value and
 * an empty string for a blank cell. `String(false || '')` is '', so a plain
 * boolean FALSE has to be tested before any string coercion.
 */
function isTruthyCell_(value, blankMeans) {
  if (value === true) return true;
  if (value === false) return false;
  const text = String(value == null ? '' : value).trim().toLowerCase();
  if (text === '') return blankMeans;
  if (['false', 'no', 'n', 'inactive', 'unchecked', '0'].includes(text)) return false;
  if (['true', 'yes', 'y', 'active', 'unlimited', '1'].includes(text)) return true;
  return blankMeans;
}

function parseSettingDate_(value) {
  if (value instanceof Date && !isNaN(value)) return value;
  const text = String(value == null ? '' : value).trim();
  if (!text) return new Date(0);
  const parsed = new Date(text);
  if (!isNaN(parsed)) return parsed;
  const numeric = Number(text);
  if (Number.isFinite(numeric) && numeric > 0) return new Date(numeric);
  return new Date(0);
}

/* ------------------------------------------------------------ plumbing ---- */

function withLock_(action, waitMs, operationLabel) {
  const lock = LockService.getScriptLock();
  const requestedWait = Number(waitMs);
  const maxWaitMs = Number.isFinite(requestedWait) && requestedWait > 0 ? requestedWait : 25000;
  try {
    lock.waitLock(maxWaitMs);
  } catch (error) {
    if (operationLabel) recordLockContention_(operationLabel, maxWaitMs);
    throw new Error(GD_BUSY_LOCK_MESSAGE);
  }
  try {
    gdClearVolatileMemo_();
    return action();
  } finally {
    gdClearVolatileMemo_();
    lock.releaseLock();
  }
}

/**
 * Settings, the School Calendar and bell schedules change only through
 * setup or setSettingValue_, both of which forget their memo. Everything
 * else (roster, credentials, passes, queue, check-ins) is re-read under the
 * lock so each decision still sees the committed workbook.
 */
const GD_STABLE_MEMOS = ['settings', 'school-calendar', 'bell-schedules'];

function gdClearVolatileMemo_() {
  const kept = {};
  GD_STABLE_MEMOS.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(GD_MEMO, key)) kept[key] = GD_MEMO[key];
  });
  GD_MEMO = kept;
}

/**
 * Keep a privacy-safe, best-effort count of student writes that met a busy
 * shared workbook. This intentionally stores no student key, email, PIN,
 * pass ID, or check-in ID. Property updates can collide during a traffic
 * burst, so the dashboard describes this as an approximate signal count.
 */
function recordLockContention_(operationLabel, waitMs) {
  const label = String(operationLabel || '').trim().slice(0, 60);
  if (!label) return;
  try {
    const properties = PropertiesService.getScriptProperties();
    const today = dateKey_(new Date());
    let summary = null;
    try {
      summary = JSON.parse(properties.getProperty(GD_LOCK_CONTENTION_PROPERTY) || 'null');
    } catch (error) {
      summary = null;
    }
    if (!summary || summary.date !== today) {
      summary = { date: today, retrySignals: 0, byOperation: {} };
    }
    if (!summary.byOperation || typeof summary.byOperation !== 'object' || Array.isArray(summary.byOperation)) {
      summary.byOperation = {};
    }
    summary.retrySignals = Math.max(0, Number(summary.retrySignals) || 0) + 1;
    summary.byOperation[label] = Math.max(0, Number(summary.byOperation[label]) || 0) + 1;
    summary.lastAt = new Date().toISOString();
    summary.lastOperation = label;
    summary.lastWaitMs = Math.max(0, Number(waitMs) || 0);
    properties.setProperty(GD_LOCK_CONTENTION_PROPERTY, JSON.stringify(summary));
  } catch (error) {
    // Diagnostics must never turn a recoverable traffic collision into an outage.
  }
}

function getLockContentionSummary_() {
  const today = dateKey_(new Date());
  const empty = { date: today, retrySignals: 0, byOperation: {}, lastAt: '', lastOperation: '', lastWaitMs: 0 };
  try {
    const raw = JSON.parse(
      PropertiesService.getScriptProperties().getProperty(GD_LOCK_CONTENTION_PROPERTY) || 'null'
    );
    if (!raw || raw.date !== today) return empty;
    const byOperation = {};
    Object.keys(raw.byOperation || {}).slice(0, 10).forEach((key) => {
      const label = String(key || '').slice(0, 60);
      if (label) byOperation[label] = Math.max(0, Number(raw.byOperation[key]) || 0);
    });
    return {
      date: today,
      retrySignals: Math.max(0, Number(raw.retrySignals) || 0),
      byOperation,
      lastAt: String(raw.lastAt || '').slice(0, 40),
      lastOperation: String(raw.lastOperation || '').slice(0, 60),
      lastWaitMs: Math.max(0, Number(raw.lastWaitMs) || 0),
    };
  } catch (error) {
    return empty;
  }
}

function rosterKey_(email, classPeriod) {
  return `${normalizeEmail_(email)}::${String(classPeriod || '').trim().toLowerCase()}`;
}

function normalizeEmail_(value) {
  return String(value || '').trim().toLowerCase();
}

function toDateOrNull_(value) {
  if (value instanceof Date) return isNaN(value) ? null : value;
  if (value === '' || value == null) return null;
  const parsed = new Date(value);
  return isNaN(parsed) ? null : parsed;
}

function isoOrEmpty_(date) {
  return date && !isNaN(date) ? date.toISOString() : '';
}

function dateKey_(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function safeDateKey_(date) {
  if (!date || isNaN(date)) return '';
  return dateKey_(date);
}

function normalizeDateKey_(value) {
  if (value instanceof Date && !isNaN(value)) return dateKey_(value);
  return String(value || '').trim();
}

/* ------------------------------------------------------------- cleanup ---- */

/**
 * Daily trigger target. Apps Script cannot point a trigger at a private
 * function, so this name stays public, which also means any signed-in account
 * on the school domain can reach it from a page. The teacher check runs first:
 * under the time trigger the active user is the owner, and from the web app it
 * is whoever pressed the button. Deletion then takes the same lock every live
 * pass and queue write takes, so row numbers cannot shift underneath an update
 * already in flight.
 */
function dailyCleanup(event) {
  const fromTrigger=ownedTriggerEvent_(event,'dailyCleanup',GD_CLEANUP_TRIGGER_ID_PROPERTY);
  if(!fromTrigger) assertTeacher_(getActiveEmail_(),getSettings_());
  withLock_(()=>{
    try{flushPendingCheckInsLocked_();}catch(error){
      PropertiesService.getScriptProperties().setProperty(GD_CHECKIN_FLUSH_ERROR_PROPERTY,JSON.stringify({
        at:new Date().toISOString(),message:String(error&&error.message?error.message:error).slice(0,500)}));
    }
    expirePreviousDayPasses_();
    const snapshot=getPassSnapshot_(); reapExpiredQueue_(snapshot.expiredQueue);
    purgeOldPasses_(); purgeOldQueue_(); purgeExpiredActionProofs_();
    // Rebuild the streak index overnight after a release or roster change, so the
    // first students of the day never wait on it.
    try{gdClearMemo_();ensureCheckInOperationalIndex_();}catch(error){ /* the next read retries */ }
    PropertiesService.getScriptProperties().setProperty('LAST_PURGE',dateKey_(new Date()));
  });
}

function purgeOldPasses() {
  assertTeacher_(getActiveEmail_(), getSettings_());
  const removed = withLock_(() => {
    flushPendingCheckInsLocked_();
    return {
      rolledOver: expirePreviousDayPasses_(),
      passes: purgeOldPasses_(),
      queueRows: purgeOldQueue_(),
    };
  });
  const removedPasses = removed.passes;
  const removedQueueRows = removed.queueRows;
  SpreadsheetApp.getUi().alert(`${removed.rolledOver} prior-day OUT pass${removed.rolledOver === 1 ? '' : 'es'} rolled over, ${removedPasses} old completed pass${removedPasses === 1 ? '' : 'es'} moved into permanent Pass Audit, and ${removedQueueRows} resolved queue entr${removedQueueRows === 1 ? 'y' : 'ies'} removed.`);
}

function purgeIfDue_(){
  const properties=PropertiesService.getScriptProperties(); const today=dateKey_(new Date());
  if(properties.getProperty('LAST_PURGE')===today)return;
  withLock_(()=>{
    const lockedProperties=PropertiesService.getScriptProperties(); if(lockedProperties.getProperty('LAST_PURGE')===today)return;
    try{flushPendingCheckInsLocked_();}catch(error){
      lockedProperties.setProperty(GD_CHECKIN_FLUSH_ERROR_PROPERTY,JSON.stringify({
        at:new Date().toISOString(),message:String(error&&error.message?error.message:error).slice(0,500)}));
    }
    expirePreviousDayPasses_(); const snapshot=getPassSnapshot_(); reapExpiredQueue_(snapshot.expiredQueue);
    purgeOldPasses_(); purgeOldQueue_(); purgeExpiredActionProofs_(); lockedProperties.setProperty('LAST_PURGE',today);
  });
}

/**
 * Preserve a forgotten pass as an explicit audit event while releasing it from
 * the next school day's live room state. The recorded return time is when the
 * system noticed the rollover, not a claim about when the student came back.
 */
function expirePreviousDayPasses_(nowValue) {
  const now = toDateOrNull_(nowValue) || new Date();
  const todayKey = dateKey_(now);
  const stale = readPassLog_().filter((pass) => (
    pass.status === 'OUT' && safeDateKey_(pass.outDate) !== todayKey
  ));
  if (!stale.length) {
    markRolloverChecked_(todayKey);
    return 0;
  }

  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.LOG);
  stale.forEach((pass) => {
    const minutes = pass.outDate
      ? Math.max(0, Math.round(((now.getTime() - pass.outDate.getTime()) / 60000) * 10) / 10)
      : '';
    const note = [
      String(pass.note || '').trim(),
      'Automatically rolled over because no return was recorded before the next school day',
    ].filter(Boolean).join(' · ').slice(0, 300);
    sheet.getRange(pass.row, 7, 1, 2).setValues([[now, minutes]]);
    sheet.getRange(pass.row, 10, 1, 3).setValues([['ROLLED_OVER', 'system', note]]);
    sheet.getRange(pass.row, 13, 1, 3).setValues([[
      pass.outDate ? 'COUNTABLE' : 'NON_COUNTABLE',
      pass.outDate
        ? 'No return was recorded before the next school day'
        : 'Could not verify a valid sign-out timestamp',
      now,
    ]]);
  });
  gdForget_('passlog');
  markRolloverChecked_(todayKey);
  return stale.length;
}

function markRolloverChecked_(todayKey) {
  try {
    PropertiesService.getScriptProperties().setProperty(GD_ROLLOVER_PROPERTY, String(todayKey || ''));
  } catch (error) {
    // A missing marker only costs one extra scan later; it must never fail a student write.
  }
}

/**
 * Prior-day rollover has work to do at most once per school day. Running the full
 * Pass Log scan inside every student's bathroom-request and return lock made each
 * of those requests hold the one shared lock longer than it needed to, which is
 * what a class saw as the busy message during a bell rush. Whichever action comes
 * first that day still performs the rollover; everyone after it skips the scan.
 */
function expirePreviousDayPassesIfDue_(nowValue) {
  const todayKey = dateKey_(toDateOrNull_(nowValue) || new Date());
  let marker = '';
  try {
    marker = String(PropertiesService.getScriptProperties().getProperty(GD_ROLLOVER_PROPERTY) || '');
  } catch (error) {
    marker = '';
  }
  if (marker === todayKey) return 0;
  return expirePreviousDayPasses_(nowValue);
}

function purgeOldPasses_() {
  const retentionDays = numberSetting_(getSettings_(), 'RETENTION_DAYS', 180);
  if (!retentionDays) return 0;
  const cutoff = Date.now() - retentionDays * 86400000;
  const rows = readPassLog_()
    .filter((pass) => pass.status !== 'OUT' && pass.returnDate && pass.returnDate.getTime() < cutoff)
    .map((pass) => pass.row)
    .sort((a, b) => b - a);
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.LOG);
  const auditSheet = getSpreadsheet_().getSheetByName(GD_SHEETS.AUDIT);
  const archivedIds = readPassAuditIds_();
  rows.forEach((row) => {
    const values = sheet.getRange(row, 1, 1, GD_HEADERS.LOG.length).getValues()[0];
    const passId = String(values[0] || '');
    if (!passId) throw new Error(`Pass Log row ${row} has no Pass ID and was not archived.`);
    if (!archivedIds.has(passId)) {
      auditSheet.appendRow([...values, new Date()]);
      archivedIds.add(passId);
    }
    sheet.deleteRow(row);
  });
  if (rows.length) gdForget_('passlog');
  return rows.length;
}

function readPassAuditIds_() {
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.AUDIT);
  if (!sheet || sheet.getLastRow() < 2) return new Set();
  return new Set(sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().flat().map(String).filter(Boolean));
}

function purgeOldQueue_() {
  const retentionDays = numberSetting_(getSettings_(), 'RETENTION_DAYS', 180);
  if (!retentionDays) return 0;
  const cutoff = Date.now() - retentionDays * 86400000;
  const rows = readPassQueue_()
    .filter((entry) => entry.status !== 'WAITING' && entry.resolvedAt && entry.resolvedAt.getTime() < cutoff)
    .map((entry) => entry.row)
    .sort((a, b) => b - a);
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.QUEUE);
  rows.forEach((row) => sheet.deleteRow(row));
  if (rows.length) gdForget_('queue');
  return rows.length;
}

function purgeExpiredActionProofs_() {
  const properties = PropertiesService.getScriptProperties();
  const now = Date.now();
  let removed = 0;
  Object.entries(properties.getProperties()).forEach(([key, value]) => {
    if (!key.startsWith('student-action:')) return;
    if (Number(value || 0) >= now) return;
    properties.deleteProperty(key);
    removed += 1;
  });
  return removed;
}

/**
 * Minute trigger target. A direct web call must be the teacher; a real trigger
 * is accepted only when its private trigger ID still belongs to this project.
 */
function ownedTriggerEvent_(event, handlerName, propertyKey) {
  const triggerUid = event && event.triggerUid ? String(event.triggerUid) : '';
  if (!triggerUid) return false;
  const properties = PropertiesService.getScriptProperties();
  const expected = String(properties.getProperty(propertyKey) || '');
  if (expected && expected === triggerUid) return true;

  const match = ScriptApp.getProjectTriggers().find((trigger) => (
    trigger.getUniqueId() === triggerUid && trigger.getHandlerFunction() === handlerName
  ));
  if (!match) return false;
  properties.setProperty(propertyKey, triggerUid);
  return true;
}

function flushPendingCheckIns(event){
  const fromTrigger=ownedTriggerEvent_(event,'flushPendingCheckIns',GD_CHECKIN_FLUSH_TRIGGER_ID_PROPERTY);
  if(!fromTrigger) assertTeacher_(getActiveEmail_(),getSettings_());

  // The fallback trigger fires once per minute for durability. Most minutes
  // have no inbox work and no live queue, so avoid Pass Log/settings/schedule
  // reads and the shared lock entirely on the common idle path.
  gdClearMemo_();
  const hasPending=readPendingCheckIns_().length>0;
  const hasWaiting=readPassQueue_().some((entry)=>entry.status==='WAITING');
  if(!hasPending&&!hasWaiting) return {written:0,deduplicated:0,idle:true};

  return withLock_(()=>{
    gdClearMemo_();
    if(readPassQueue_().some((entry)=>entry.status==='WAITING')){
      // The timer is also the recovery path for a return that committed before
      // queue settlement finished. Under the shared lock, settling is safe and
      // promotes the oldest still-eligible verified request into an open slot.
      settleWaitingQueue_();
    }
    if(!readPendingCheckIns_().length) return {written:0,deduplicated:0,idle:true};
    try{return flushPendingCheckInsLocked_();}
    catch(error){
      PropertiesService.getScriptProperties().setProperty(GD_CHECKIN_FLUSH_ERROR_PROPERTY,JSON.stringify({
        at:new Date().toISOString(),message:String(error&&error.message?error.message:error).slice(0,500)}));
      throw error;
    }
  });
}

function installCheckInFlushTrigger_() {
  const triggers = ScriptApp.getProjectTriggers();
  const matches = triggers.filter((trigger) => trigger.getHandlerFunction() === 'flushPendingCheckIns');
  matches.slice(1).forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  const retained = matches[0] || ScriptApp.newTrigger('flushPendingCheckIns').timeBased().everyMinutes(1).create();
  const properties = PropertiesService.getScriptProperties();
  properties.setProperty(GD_CHECKIN_FLUSH_TRIGGER_PROPERTY, '1');
  properties.setProperty(GD_CHECKIN_FLUSH_TRIGGER_ID_PROPERTY, retained.getUniqueId());
}

function ensureCheckInFlushTrigger_(){
  const properties=PropertiesService.getScriptProperties();
  const matches=ScriptApp.getProjectTriggers().filter((trigger)=>trigger.getHandlerFunction()==='flushPendingCheckIns');
  if(matches.length===1){
    properties.setProperty(GD_CHECKIN_FLUSH_TRIGGER_PROPERTY,'1');
    properties.setProperty(GD_CHECKIN_FLUSH_TRIGGER_ID_PROPERTY,matches[0].getUniqueId());
    return;
  }
  try{installCheckInFlushTrigger_();}
  catch(error){
    properties.deleteProperty(GD_CHECKIN_FLUSH_TRIGGER_PROPERTY);
    properties.deleteProperty(GD_CHECKIN_FLUSH_TRIGGER_ID_PROPERTY);
  }
}

function ensureBackgroundTriggers_(force) {
  const properties = PropertiesService.getScriptProperties();
  const now = Date.now();
  const lastAudit = Number(properties.getProperty(GD_BACKGROUND_TRIGGER_AUDIT_PROPERTY) || 0);
  if (!force && lastAudit && now - lastAudit < GD_BACKGROUND_TRIGGER_AUDIT_MS) return;

  try {
    installCleanupTrigger_();
    installCheckInFlushTrigger_();
    properties.setProperty(GD_BACKGROUND_TRIGGER_AUDIT_PROPERTY, String(now));
  } catch (error) {
    properties.deleteProperty(GD_BACKGROUND_TRIGGER_AUDIT_PROPERTY);
    properties.deleteProperty(GD_CHECKIN_FLUSH_TRIGGER_PROPERTY);
    properties.deleteProperty(GD_CHECKIN_FLUSH_TRIGGER_ID_PROPERTY);
    properties.deleteProperty(GD_CLEANUP_TRIGGER_ID_PROPERTY);
  }
}

function installCleanupTrigger_() {
  const triggers = ScriptApp.getProjectTriggers();
  const legacy = triggers.filter((trigger) => trigger.getHandlerFunction() === 'purgeIfDue_');
  legacy.forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  const matches = triggers.filter((trigger) => trigger.getHandlerFunction() === 'dailyCleanup');
  matches.slice(1).forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  const retained = matches[0] || ScriptApp.newTrigger('dailyCleanup').timeBased().everyDays(1).atHour(3).create();
  PropertiesService.getScriptProperties().setProperty(GD_CLEANUP_TRIGGER_ID_PROPERTY, retained.getUniqueId());
}

/* -------------------------------------------------------------- workbook ---- */

function getSpreadsheet_() {
  if (GD_SPREADSHEET) return GD_SPREADSHEET;
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) {
    GD_SPREADSHEET = SpreadsheetApp.openById(id);
    return GD_SPREADSHEET;
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error('Run setupProject once from the spreadsheet before deploying the web app.');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', active.getId());
  GD_SPREADSHEET = active;
  return GD_SPREADSHEET;
}

/**
 * Student page loads must not repair the workbook. This runs the full repair
 * once per schema version and then costs a single property read.
 */
function ensureWorkbookReady_() {
  const properties = PropertiesService.getScriptProperties();
  if (properties.getProperty('WORKBOOK_SCHEMA') === GD_SCHEMA_VERSION) return;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
  } catch (error) {
    throw new Error('GrantDesk is finishing a workbook update. Wait a moment, then reload this page.');
  }
  try {
    if (properties.getProperty('WORKBOOK_SCHEMA') === GD_SCHEMA_VERSION) return;
    setupWorkbook_();
    try {
      installCleanupTrigger_();
      installCheckInFlushTrigger_();
    } catch (error) {
      // A missing trigger is not worth blocking the classroom over.
    }
    properties.setProperty('WORKBOOK_SCHEMA', GD_SCHEMA_VERSION);
  } finally {
    lock.releaseLock();
  }
}

function setupWorkbook_() {
  assertPinEmailBatchIdle_();
  const spreadsheet = getSpreadsheet_();
  ensureSheet_(spreadsheet, GD_SHEETS.ROSTER, GD_HEADERS.ROSTER);
  ensureSheet_(spreadsheet, GD_SHEETS.LOG, GD_HEADERS.LOG);
  ensureSheet_(spreadsheet, GD_SHEETS.AUDIT, GD_HEADERS.AUDIT);
  ensureSheet_(spreadsheet, GD_SHEETS.CHECKINS, GD_HEADERS.CHECKINS);
  ensureSheet_(spreadsheet, GD_SHEETS.QUEUE, GD_HEADERS.QUEUE);
  ensureSheet_(spreadsheet, GD_SHEETS.SETTINGS, GD_HEADERS.SETTINGS);
  ensureSheet_(spreadsheet, GD_SHEETS.PINS, GD_HEADERS.PINS);
  ensureSheet_(spreadsheet, GD_SHEETS.UNMATCHED, GD_HEADERS.UNMATCHED);
  ensureSheet_(spreadsheet, GD_SHEETS.CALENDAR, GD_HEADERS.CALENDAR);
  ensureSheet_(spreadsheet, GD_SHEETS.BELLS, GD_HEADERS.BELLS);
  ensureSheet_(spreadsheet, GD_SHEETS.TEACHER_AUDIT, GD_HEADERS.TEACHER_AUDIT);
  gdClearMemo_();

  const settingsSheet = spreadsheet.getSheetByName(GD_SHEETS.SETTINGS);
  const existing = settingsSheet.getLastRow() > 1
    ? new Set(settingsSheet.getRange(2, 1, settingsSheet.getLastRow() - 1, 1).getValues().flat().map(String))
    : new Set();
  const missing = defaultSettingsRows_().filter((row) => !existing.has(row[0]));
  if (missing.length) {
    settingsSheet.getRange(settingsSheet.getLastRow() + 1, 1, missing.length, 3).setValues(missing);
  }
  removeLegacySettingRows_(settingsSheet, ['PASS_SESSION_LIMIT', 'PASS_SESSION_RESET_AT', 'TIME_ZONE', 'DESTINATIONS', 'QUEUE_CLAIM_MINUTES', 'SCHOOL_CALENDAR_FILE_ID', 'SCHOOL_CALENDAR_FALLBACK_URL']);
  setSettingDescription_(
    settingsSheet,
    'RETENTION_DAYS',
    'Completed passes older than this move from the hot Pass Log into permanent Pass Audit'
  );
  setSettingDescription_(
    settingsSheet,
    'CHECKIN_WINDOW_MINUTES',
    'Minutes after class starts that count as on-time; late self-check-in remains open only until that class ends'
  );
  gdForget_('settings');
  if (getSettings_().PIN_EMAIL_SUBJECT === 'Your private GrantDesk class PIN') {
    setSettingValue_('PIN_EMAIL_SUBJECT', 'Your private GrantDesk PIN');
  }
  if (isHomeDistrictOwner_()) seedOfficialSchoolCalendar_();
  migrateSessionPolicy_();
  refreshWorkbookInstructions_();

  const logSheet = spreadsheet.getSheetByName(GD_SHEETS.LOG);
  logSheet.getRange('F:G').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  logSheet.getRange('H:H').setNumberFormat('0.0');
  logSheet.getRange('O:O').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  logSheet.getRange('Q:Q').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  logSheet.getRange('S:S').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  const auditSheet = spreadsheet.getSheetByName(GD_SHEETS.AUDIT);
  auditSheet.getRange('F:G').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  auditSheet.getRange('H:H').setNumberFormat('0.0');
  auditSheet.getRange('O:O').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  auditSheet.getRange('Q:Q').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  auditSheet.getRange('S:S').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  auditSheet.getRange('V:V').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  const checkInSheet = spreadsheet.getSheetByName(GD_SHEETS.CHECKINS);
  ensureRowCapacity_(checkInSheet, Math.max(GD_CHECKIN_MIN_ROWS, checkInSheet.getLastRow() + GD_CHECKIN_ROW_GROWTH));
  checkInSheet.getRange('B:B').setNumberFormat('@');
  checkInSheet.getRange('C:C').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  checkInSheet.getRange('H:H').setNumberFormat('0');
  const queueSheet = spreadsheet.getSheetByName(GD_SHEETS.QUEUE);
  queueSheet.getRange('E:G').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  queueSheet.getRange('K:K').setNumberFormat('m/d/yyyy h:mm:ss am/pm');
  const pinSheet = spreadsheet.getSheetByName(GD_SHEETS.PINS);
  // Cafeteria IDs can have five digits or a leading zero; treat every PIN as text.
  pinSheet.getRange('D:D').setNumberFormat('@');
  pinSheet.getRange('E:E').setNumberFormat('m/d/yyyy h:mm am/pm');
  pinSheet.getRange('G:G').setNumberFormat('m/d/yyyy h:mm am/pm');
  spreadsheet.getSheetByName(GD_SHEETS.UNMATCHED).getRange('B:C').setNumberFormat('m/d/yyyy h:mm am/pm');
  spreadsheet.getSheetByName(GD_SHEETS.CALENDAR).getRange('A:A').setNumberFormat('@');

  ensureUnlimitedCheckboxes_(spreadsheet.getSheetByName(GD_SHEETS.ROSTER));
  reconcileKnownIdentityDrift_();
  ensureOnePinPerStudent_({ createMissing: false });
  rebuildCheckInOperationalIndex_();
}

function refreshWorkbookInstructions_() {
  const spreadsheet = getSpreadsheet_();
  let sheet = spreadsheet.getSheetByName(GD_SHEETS.INSTRUCTIONS);
  if (!sheet) sheet = spreadsheet.insertSheet(GD_SHEETS.INSTRUCTIONS, 0);
  if (sheet.getMaxColumns() < 2) sheet.insertColumnsAfter(sheet.getMaxColumns(), 2 - sheet.getMaxColumns());
  const rows = [
    ['1', 'Keep this file private. Do not share the spreadsheet with students or publish it to the web.'],
    ['2', 'Run setupProject after each schema update. It is idempotent and preserves existing credentials and history.'],
    ['3', 'Each daily check-in, bathroom request, and return requires a fresh student PIN.'],
    ['4', 'A verified bathroom request either starts or joins the line automatically. When a slot opens, the same request advances without a second PIN or start button.'],
    ['5', 'Completed trips under 3.0 seconds remain in the private audit but do not count toward the student limit. Teacher corrections require a reason and preserve the original row.'],
    ['6', 'Pass Log is the recent operational window. Older completed rows move into permanent Pass Audit before leaving Pass Log.'],
    ['7', 'School Calendar is seeded from the official 2026-27 Drive calendar. Reduced and half days are school days; listed closures are not. Record official amendments on that tab.'],
    ['8', 'PIN Cards are private credential recovery and delivery records. Never clear the whole table; reset only the affected student PIN and privately deliver the replacement.'],
    ['9', 'Update the existing Apps Script deployment in place. Preserve the current /exec URL, domain-only access, and execute-as-deploying-user setting.'],
    ['10', 'Daily Check-ins expands automatically. Unresolved late sign-ins stay in teacher review across school days until you decide them; student screens still show only that student\'s own state.'],
  ];
  sheet.getRange(1, 1).setValue(hallPassSiteBranded_() ? 'GrantDesk Hall Pass — private teacher log' : 'Hall Pass — private teacher log');
  sheet.getRange(2, 1).setValue(`Operational instructions · schema ${GD_SCHEMA_VERSION}`);
  sheet.getRange(3, 1, rows.length, 2).setValues(rows).setWrap(true).setVerticalAlignment('top');
}

function seedOfficialSchoolCalendar_() {
  const sheet = getSpreadsheet_().getSheetByName(GD_SHEETS.CALENDAR);
  const existing = new Set();
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().forEach((row) => {
      const key = normalizeDateKey_(row[0]);
      if (key) existing.add(key);
    });
  }
  const source = 'Drive: 26|27 - Student Calendar (1Gd3ZENe41b1AWRLdbpQ2kdsZj0mEsgoz)';
  const revision = 'Revised 08/14/26; verified 2026-09-02';
  const rows = GD_OFFICIAL_CALENDAR_2026_27
    .filter((entry) => !existing.has(entry[0]))
    .map((entry) => [entry[0], entry[1], entry[2], source, revision, entry[1] ? (/half day/i.test(entry[2]) ? 'HALF' : /reduced/i.test(entry[2]) ? 'REDUCED' : 'NORMAL') : '']);
  if (rows.length) sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, GD_HEADERS.CALENDAR.length).setValues(rows);
  gdForget_('school-calendar');
}

function ensureUnlimitedCheckboxes_(rosterSheet) {
  const lastRow = rosterSheet.getLastRow();
  if (lastRow < 2) return;
  const range = rosterSheet.getRange(2, 6, lastRow - 1, 1);
  const values = range.getValues();
  const normalized = values.map((row) => [isTruthyCell_(row[0], false)]);
  range.insertCheckboxes();
  range.setValues(normalized);
  gdForget_('roster');
  gdForget_('unlimited');
}

function removeLegacySettingRows_(sheet, keys) {
  if (sheet.getLastRow() < 2) return;
  const legacy = new Set(keys.map(String));
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues()
    .map((row, index) => ({ row: index + 2, key: String(row[0] || '').trim() }))
    .filter((entry) => legacy.has(entry.key))
    .map((entry) => entry.row)
    .sort((a, b) => b - a);
  rows.forEach((row) => sheet.deleteRow(row));
}

function setSettingDescription_(sheet, key, description) {
  if (sheet.getLastRow() < 2) return;
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  const index = values.findIndex((row) => String(row[0] || '').trim() === key);
  if (index >= 0) sheet.getRange(index + 2, 3).setValue(description);
}

function ensureSheet_(spreadsheet, name, headers) {
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  if (sheet.getMaxColumns() < headers.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  }
  if (sheet.getLastRow() === 0 || !sheet.getRange(1, 1).getValue()) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground('#eeeeee')
      .setFontWeight('bold')
      .setFontColor('#202127');
    return sheet;
  }
  const existing = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  headers.forEach((header, index) => {
    const actual = String(existing[index] || '').trim();
    if (!actual) {
      sheet.getRange(1, index + 1)
        .setValue(header)
        .setBackground('#eeeeee')
        .setFontWeight('bold')
        .setFontColor('#202127');
      return;
    }
    if (actual !== header) {
      throw new Error(`${name} has an unexpected column ${index + 1} header ("${actual}" instead of "${header}"). Restore the GrantDesk column order before continuing; no data was moved automatically.`);
    }
  });
  return sheet;
}
