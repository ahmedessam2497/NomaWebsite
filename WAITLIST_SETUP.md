# NōMA Stays — Partner form + Waitlist → Google Sheet setup

Live sheet: "NōMA Website Leads (Partner + Waitlist)" in Ahmed Essam's Drive
(https://docs.google.com/spreadsheets/d/1o9d8Ika8FeRmSJdto4OHfEzwz94DYHMJw_qpMwKkBRI). The Partner page form
(`partner.html`) posts to the same `/api/waitlist` with `property: "partner"` and lands in the "Partner" tab;
the waitlist modal lands in the "Waitlist" tab.

**Current setup (17 Dec 2026):** both forms post straight from the browser to the Apps Script web app
(project "NoMA Website Leads" in script.google.com, owned by ahmed.essam@t-regholding.com), whose URL is in
`partner.html` (LEADS_URL) and `chrome.js` (ENDPOINT). The same script also serves the Beit Hend site. It emails
every lead (subject "NoMA Lead - ...", all fields incl. description, plus a link to the sheet) to
operations@noma-stays.com, ahmed.essam@t-regholding.com, hussein@noma-stays.com, an@t-regholding.com and
alynour66@gmail.com. After editing the script: Deploy → Manage deployments → Edit → Version: New version → Deploy
(keeps the same URL). `/api/waitlist` and `WAITLIST_SHEET_URL` are no longer needed. The steps below are the
original setup, kept for reference.

The "Join the waitlist" buttons (Beit Hend, NōMA District 9) open a modal form
that captures **name, email, phone, and which property**. Submissions flow:

`form → /api/waitlist (Vercel) → your Google Apps Script → your Google Sheet`

You need to do three short things once.

## 1. Create the Sheet
Make a new Google Sheet (e.g. "NōMA Waitlist"). Optionally add a header row:

| Timestamp | Name | Email | Phone | Property | Source | Notes |
|---|---|---|---|---|---|---|

## 2. Add the Apps Script
In that Sheet: **Extensions → Apps Script**, delete the sample, paste this, and Save:

```javascript
// NōMA website leads → this Google Sheet (tabs: "Partner" and "Waitlist")
// Also emails each new lead to operations@noma-stays.com.
var NOTIFY = 'operations@noma-stays.com';

function t(v) {
  v = String(v == null ? '' : v);
  return /^[=+\-@0]/.test(v) ? "'" + v : v;   // keep phone numbers as text, block formulas
}

function doPost(e) {
  var d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) {}
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var partner = (d.property || '') === 'partner';
  var row = partner
    ? [new Date(), t(d.name), t(d.email), t(d.phone), t(d.note), t(d.source), 'New']
    : [new Date(), t(d.name), t(d.email), t(d.phone), t(d.note), t(d.property), t(d.source)];
  ss.getSheetByName(partner ? 'Partner' : 'Waitlist').appendRow(row);
  try {
    MailApp.sendEmail(NOTIFY,
      (partner ? 'New partner enquiry: ' : 'New waitlist sign-up: ') + (d.name || d.email),
      'Name: ' + (d.name || '') + '\nEmail: ' + (d.email || '') + '\nPhone: ' + (d.phone || '') +
      '\nDetails: ' + (d.note || '') + '\nProperty: ' + (d.property || '') + '\nPage: ' + (d.source || '') +
      '\n\nSheet: ' + ss.getUrl());
  } catch (err) {}
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

Then deploy it:
- Click **Deploy → New deployment**
- Type: **Web app**
- **Execute as:** Me
- **Who has access:** **Anyone**
- Click **Deploy**, authorise when prompted, and **copy the Web app URL**
  (looks like `https://script.google.com/macros/s/AKfy…/exec`).

## 3. Add the URL to Vercel
Vercel project → **Settings → Environment Variables**:

| Name | Value |
|---|---|
| `WAITLIST_SHEET_URL` | the Web app URL from step 2 |

Make sure **Production** is ticked, save, then **redeploy** (push any commit, or Deployments → ⋯ → Redeploy).

## Done
Submitting the waitlist form now appends a row to your Sheet. Until the env var
is set, the form shows a friendly "please email us" message instead of failing
silently — so nothing looks broken during setup.

To change the form fields, edit the waitlist modal block in `chrome.js`
(and mirror the columns in the Apps Script `appendRow`).
