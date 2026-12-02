# Publishing to the Joplin plugin repository (not done yet)

The Joplin plugin repository picks up plugins from npm automatically. What is needed:

1. **npm package name** starts with `joplin-plugin-`: it is `joplin-plugin-hue-md` (free on npm as of 18 Nov 2026).
2. **`keywords`** in `package.json` include `joplin-plugin` (done).
3. **`files`** ships `publish/` (the `.jpl` and `.json`); the `prepare` script runs `npm run dist`, so `npm publish` builds first (done).
4. **Plugin id** `io.github.spingras.hue-md` in `src/manifest.json` is permanent: never change it after the first publish.
5. **Version:** `version` in `package.json` and `src/manifest.json` must match, and must go up for every release (`npm run updateVersion` bumps both). It is kept equal to the root `hue-md` version.
6. **Manifest fields** used by the repository page: `name`, `description`, `homepage_url`, `repository_url`, `categories` (`viewer`, `appearance`) are set. Optional: add `screenshots` and `icons` before publishing, for a better listing.
7. **npm account** that owns the package (decide whether it is the spingras npm account), then from `packages/joplin-hue`: `npm publish`.
8. Within about 30 minutes the repository bot adds the plugin to [joplin/plugins](https://github.com/joplin/plugins). Check that it shows up in Joplin's plugin search.
9. Optional: announce it in the Joplin forum's *Plugins* category.
