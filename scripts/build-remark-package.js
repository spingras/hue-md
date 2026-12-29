// Build the npm package of remark-hue in dist/remark-hue.
//
// In the repository, remark-hue uses the parser rules of this checkout through
// "hue-md": "file:../..". npm cannot install a file: path, so the published
// package.json asks for hue-md at the version of this repository instead.
//
//   node scripts/build-remark-package.js
//   npm publish ./dist/remark-hue
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { css } from '../src/index.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))

/** Return the package.json that npm gets: the exact hue-md version, no development parts. */
export function publishedManifest (pkg, hueVersion) {
  const { devDependencies, scripts, ...rest } = pkg
  return { ...rest, dependencies: { ...pkg.dependencies, 'hue-md': hueVersion } }
}

/** Write the package to `out` and return its folder. */
export function buildRemarkPackage (out = join(root, 'dist/remark-hue')) {
  const source = join(root, 'packages/remark-hue')
  const pkg = read('packages/remark-hue/package.json')
  const { version } = read('package.json')
  if (pkg.version !== version) throw new Error(`remark-hue is ${pkg.version}, hue-md is ${version}`)
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  for (const entry of ['src', 'README.md']) cpSync(join(source, entry), join(out, entry), { recursive: true })
  writeFileSync(join(out, 'hue.css'), css())
  cpSync(join(root, 'LICENSE'), join(out, 'LICENSE'))
  writeFileSync(join(out, 'package.json'), JSON.stringify(publishedManifest(pkg, version), null, 2) + '\n')
  return out
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(buildRemarkPackage())
}
