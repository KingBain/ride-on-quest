# Vélo 514 ghost API

The game and API can run on separate HTTPS hosts, including different ports. The PHP host needs no game assets or Node runtime. Use PHP 8.2+ with PDO MySQL and MariaDB 10.6+.

## Install

1. Create a database and import [private/schema.sql](private/schema.sql) once. Give the runtime account SELECT, INSERT and DELETE on rq_ghosts. Race rows use the same table with laps and seconds. The earlier branch's rq_ghosts table is compatible.
2. Put the contents of private/ outside the web root, by default in velo-private beside the document root. Override VELO_PRIVATE or edit the path in public/index.php if necessary. Copy config.example.php to config.php there. Set the DSN, database credentials and exact frontend origins (scheme, host and optional port, no path or trailing slash). Include the API origin if the game also runs there.
3. Generate a random group key and its digest locally with the following command. Share the first line privately with riders and put only the second line in key_hash. Never put either database credentials or the group key in frontend files.

   ```sh
   php -r '$key=bin2hex(random_bytes(32)); echo $key,PHP_EOL,hash("sha256",$key),PHP_EOL;'
   ```
4. Publish only public/index.php, for example at https://api.example.org/velo/index.php. Enable HTTPS and PATH_INFO or map /velo/index.php/* to that script preserving REQUEST_URI. Forward OPTIONS, GET, POST, DELETE and the X-Ride-Key and X-Delete-Key headers. PHP must see HTTPS=on or 1. Configure this on the trusted TLS terminator. Avoid directory login prompts because preflight is anonymous. Limit request rates and monitor storage at the host.
5. Serve the contents of ride-on-quest/ on any HTTPS static host. If the host adds a CSP, allow the API origin in connect-src. In Settings → Ghost sharing, enter the full API URL through index.php and the group key, then connect. The URL persists. Reconnect after reload because the key stays in memory. Enable automatic uploads separately. Leave the URL blank to disable sharing.

## Behaviour and checks

GET /health verifies access and the table. POST /ghosts returns a record ID and a private deletion key. GET /ghosts filters by course, map version and direction. GET /races matches course, version and lap count, then orders by proximity to the target time in seconds. DELETE /ghosts/{id} also needs the original deletion key. All paths follow index.php.

Riders with the group key can read and contribute records. This is a trusted group, with no individual accounts or anti-cheat. Only the rider name, avatar, game route, timing and replay points are shared. Rides stay until deleted. Back up both the database and browser data. The browser keeps the newest 100 deletion keys per server. Older records may require administrator removal. Rotate the group key if leaked.

Free rides qualify after 3 minutes. Race the Canal de Lachine from the island title screen. Results are asynchronous. Missing or unavailable opponents are filled by the simulator. Local saves still work offline. Failed uploads are not queued. Reports, stories, cloud saves and account management are outside this API.

For a disposable installation, set RQ_TEST_URL, RQ_TEST_ORIGIN and RQ_TEST_KEY in the environment, then run `node --test backend/php-server/tests/integration.test.mjs` from the repository root with Node 24. The test creates and deletes synthetic records. The Ghost API workflow also exercises a mobile landscape browser.
