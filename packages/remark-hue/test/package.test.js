// The package that npm gets: no file: path, and every exported file exists.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildRemarkPackage } from '../../../scripts/build-remark-package.js'

test('the published package is complete and installable', () => {
  const temp = mkdtempSync(join(tmpdir(), 'remark-hue-'))
  try {
    const out = buildRemarkPackage(join(temp, 'package'))
    const pkg = JSON.parse(readFileSync(join(out, 'package.json'), 'utf8'))
    assert.equal(pkg.dependencies['hue-md'], pkg.version)
    assert.doesNotMatch(JSON.stringify(pkg), /file:|devDependencies/)
    for (const file of [...Object.values(pkg.exports['.']), pkg.exports['./hue.css'], 'README.md', 'LICENSE']) {
      assert.ok(existsSync(join(out, file)), file)
    }
    assert.match(readFileSync(join(out, 'hue.css'), 'utf8'), /\.hue-box/)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
