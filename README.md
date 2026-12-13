# Життя після

The [Android download page](https://scrapworks-game.onrender.com/) serves the current signed APK for «Життя після». Render publishes `public/` after running `node release.mjs build`.

## Publish an update

Build and verify the APK with the existing Android package name and signing certificate. Increment the Android version code, then attach the APK to a GitHub release named `vVERSION` as `Scrapworks-VERSION.apk`.

Run `node release.mjs prepare VERSION VERSION_CODE /path/to/the/signed.apk`. Commit and push the new `public/latest.json` to `main`, then deploy the latest commit if Render has not queued it. Render fetches the release and verifies its size and SHA-256 before deploying the page and APK together.
