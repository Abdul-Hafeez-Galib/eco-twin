# Reports backend setup (about 10 minutes, free)

Reports are stored in a Google Sheet you own. Photos go to a folder in your Google Drive.
A small Google Apps Script connects the app to the Sheet. No server and no cost.

## 1. Create the Sheet and script
1. Go to https://sheets.new and name the sheet **Eco Twin Reports**.
2. Menu **Extensions → Apps Script**.
3. Delete the sample code, paste in everything from [`backend/Code.gs`](../backend/Code.gs), and click **Save**.

## 2. Publish it as a web app
1. Click **Deploy → New deployment**.
2. Gear icon → **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
4. Click **Deploy**, then **Authorize access** and allow it. Google warns that the app is unverified,
   because you wrote it yourself: click **Advanced → Go to (project name)**.
5. Copy the **Web app URL** (it ends in `/exec`).

## 3. Connect the app
Paste the URL into [`js/config.js`](../js/config.js):

```js
export const REPORTS_API = 'https://script.google.com/macros/s/XXXX/exec';
```

Commit and push.

## 4. Moderate reports
- New reports arrive with status **pending** and are not shown publicly.
- In the **Reports** tab of the Sheet, change `status` to **approved** to show a report on the map,
  or **hidden** to keep it off.
- `cleanupStatus` (`open`, `planned`, `done`) is used by the clean-up feature.

Check the sheet at least once a day during testing. Never approve a report that names a person, shows
faces or car plates, or looks like spam.

## Updating the script later
Edit the code, then **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**.
The URL stays the same.

## Privacy
- The app does not collect names, phone numbers or emails.
- Photos are re-encoded in the browser before upload, which removes hidden metadata (EXIF, including GPS).
- Approved photos are viewable by anyone with the link.
