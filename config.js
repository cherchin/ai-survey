// Settings you may want to change. See README.md.
window.QUIZ_CONFIG = {
  // Paste the Google Apps Script web-app URL here (ends in /exec).
  // Leave empty for test mode: answers are kept only in the browser
  // and can be downloaded as CSV at the end.
  SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbx7JIxCOdNQMQ0kRvoWASgiNRvl3BYEtDUJrW6ltZQope6A5GDZSNym-FXmSsAc9xZYig/exec',

  STUDY_TITLE: 'Reasoning with an AI assistant',
  COURSE: 'The Effects of AI on Individuals and Society',
  // Who participants should contact (used in the "saving failed" message).
  CONTACT: 'Amritha or Cheryl',

  SHUFFLE: true,       // random question order per participant
  AI_DELAY_MS: 1000,   // short "AI is thinking" pause before the suggestion appears
};
