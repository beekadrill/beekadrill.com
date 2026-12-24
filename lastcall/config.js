/* Last Call settings. Paste your Google "Web application" client ID between the quotes.
   See README.txt, "Google Drive sync". */
window.LASTCALL_GOOGLE_CLIENT_ID = '874649761458-27r2l0qs4ok0f0tu8spkkdce5io930m7.apps.googleusercontent.com';

/* Ads (Google AdSense) - shown in the browser, not in the installed Home Screen app.
   Leave client/slot empty to show no ads. See the AdSense steps in the chat / README. */
window.LASTCALL_ADS = {
  client: 'ca-pub-2496586681205247',                  // your publisher ID, like 'ca-pub-1234567890123456'
  slot: '7160252675',                    // the ad unit's slot ID, like '1234567890'
  hosts: ['beekadrill.com'],   // only show ads on these addresses
  showInInstalledApp: false    // true = also show in the Home Screen app (see note in chat)
};

/* Feedback: paste your Google Form's link between the quotes to show a "Send feedback" button. */
window.LASTCALL_FEEDBACK_URL = 'https://forms.gle/DkipyvbNfPFGFJW27';

/* Bill reminders (optional). Until all of these are filled in, reminders stay hidden.
   See lastcall/apps-script/README.md for the setup steps. These values are public; no secrets go here. */
window.LASTCALL_REMINDERS = {
  server: 'https://script.google.com/macros/s/AKfycbx7_GMEKPmFlJ6-5wPaZzJT_AT0dLalyqF-M4Zv8e0EKuQoUM2ZwYweKiCfg3HSl6Vp/exec',            // the reminder server's web app address, ending in /exec
  firebase: {            // from your "lastcall" Firebase project: Project settings > General > Your apps
    apiKey: 'AIzaSyCkNPJ1l1BWr7FGcp6dLSBbPk9LSaIVw3Q',
    projectId: 'lastcall-4ffbe',
    messagingSenderId: '174107296973',
    appId: '1:174107296973:web:e06c1b2d4b10751dbd1584',
    vapidKey: 'BGmlv1cFvNF_LZDNNYzsiwGkPS8p1gwxmiI7sq-6NqGwuMsfGFjGyCClVnLCmNTXVQFEu0X2V0ecRj7egD90hUY'         // Project settings > Cloud Messaging > Web Push certificates
  }
};
