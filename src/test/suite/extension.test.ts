import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';

suite('Extension Test Suite', () => {
  test('engines.vscode uses a non-exact version range', () => {
    const packageJsonPath = path.resolve(__dirname, '../../../package.json');
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8')) as {
      engines?: { vscode?: string };
    };
    const vscodeEngine = packageJson.engines?.vscode;

    assert.strictEqual(typeof vscodeEngine, 'string');
    assert.ok(vscodeEngine && vscodeEngine.length > 0, 'engines.vscode should not be empty');
    assert.match(vscodeEngine, /^(\*|\^|>=)/, `engines.vscode (${vscodeEngine}) must not lock to an exact version`);
  });
});
