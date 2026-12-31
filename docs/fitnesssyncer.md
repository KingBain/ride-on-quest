# Optional FitnessSyncer uploads

The normal title menu exposes a personal test after the existing PIN screen. The PIN is a convenience gate. Only the owner of this personal FitnessSyncer registration should authorize it.

Choose Connect FitnessSyncer, optionally select Remember, then Connect and sync. Open the authorization link, approve and copy the entire resulting personal.fitnesssyncer.com URL from the address bar. Paste it into the original game tab within ten minutes and finish connecting. Treat that URL as private and clear it from clipboard history. The game checks the exact return address and one-time state before exchanging the code. Browser CORS support remains unverified.

## Moving to a multi-user registration

Set personalRedirect to an empty string when replacing the personal client ID with an approved multi-user ID. No API subscription or account is created by deploying this code.

1. Contact FitnessSyncer through https://www.fitnesssyncer.com/developers for a multi-user public client. Confirm pricing, browser redirect support and CORS for the token, revoke and Notebook upload endpoints (including the Authorization header). Use a personal client only for private testing.
2. Register the exact HTTPS callback. For the current Pages site use `https://kingbain.github.io/ride-on-quest/play/renderer/fitnesssyncer.html`. For another host use its equivalent path. Ask for `notebook_activity_write` only. This grants activity editing and deletion as well as creation. The game only uploads.
3. Set the public client ID in `ride-on-quest/play/renderer/platform/fitnesssyncer.js`. Never deploy a client secret. Use a trusted origin. Other scripts on the same origin can access browser storage.
4. On the title screen choose FitnessSyncer. Sign in in the same tab. Only check Remember on a private device. Closing a session-only tab removes local access under normal browser settings. Disconnect explicitly to request revocation. If revocation fails, remove access in FitnessSyncer.
5. Test a new ride of at least 60 recorded samples. Stay on the summary until the upload completes. Verify the FIT in FitnessSyncer Notebook before trying a Strava destination. Check virtual ride classification, cadence, power and timing. Configure Strava separately in FitnessSyncer. A successful Notebook upload does not confirm delivery to Strava.

Only new rides started with an active connection are eligible. Restored rides use manual export. There is no background queue or automatic retry. After an interrupted upload check Notebook before manually uploading to avoid duplicates.

Run `node --test tests/fitnesssyncer.test.cjs` for the offline simulated flow.
