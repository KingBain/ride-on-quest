# Vélo 514 ghost services

The production PHP API, Bainer Auth PKCE callback, MariaDB schema and [deployment guide](https://github.com/KingBain/velo-ghost-backend) live in **KingBain/velo-ghost-backend**. Deploy that repository separately. No client secret belongs in the game.

This directory retains the optional [loopback development server](local-server/). It serves a local game checkout and uses SQLite. It does not implement production sign-in.

The Ghost API workflow checks out a pinned service revision for disposable HTTPS integration tests in tests/ghost/. Update the workflow pin when adopting a new backend revision.
