import * as assert from 'assert';
import * as Sinon from 'sinon';
import { Uri } from 'vscode';
import type { TextDocument, FileRenameEvent } from 'vscode';

import { onFileRename } from '../../onFileRename';
import { AutoConvertConfig, ConfigId, Configs } from '../../config';
import { WorkspaceConfigurationMock, createMockVscode, createMockDocument } from '../testUtil';
import { contextProvider } from '../../contextProvider';

const YAML_CONTENT = 'name: foo\nvalue: 1\n';
const JSON_CONTENT = JSON.stringify({ name: 'foo', value: 1 }, null, 2);

suite('onFileRename', () => {
  let showErrorMessageStub: Sinon.SinonStub;
  let configMock: WorkspaceConfigurationMock | undefined;
  let mockOpenTextDocument: Sinon.SinonStub;
  let mockApplyEdit: Sinon.SinonStub;

  setup(() => {
    showErrorMessageStub = Sinon.stub();
    mockOpenTextDocument = Sinon.stub();
    mockApplyEdit = Sinon.stub().resolves(true);

    contextProvider.setVscode(
      createMockVscode({
        workspace: {
          openTextDocument: mockOpenTextDocument,
          applyEdit: mockApplyEdit,
        },
        window: {
          showErrorMessage: showErrorMessageStub,
        },
      }),
    );
  });

  teardown(() => {
    configMock?.restore();
    configMock = undefined;
    Sinon.restore();
    contextProvider.reset();
  });

  function withConfig(config: Partial<Configs>) {
    configMock = new WorkspaceConfigurationMock(config);
  }

  function createRenameEvent(oldPath: string, newPath: string): FileRenameEvent {
    return {
      files: [
        {
          oldUri: Uri.file(oldPath),
          newUri: Uri.file(newPath),
        },
      ],
    };
  }

  suite('convertOnRename disabled', () => {
    test('does nothing when convertOnRename is false', async () => {
      withConfig({ [ConfigId.ConvertOnRename]: false });
      const event = createRenameEvent('/fake/file.json', '/fake/file.yaml');

      mockOpenTextDocument.resolves(createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 0);
    });

    test('does nothing when convertOnRename is not set', async () => {
      withConfig({});
      const event = createRenameEvent('/fake/file.json', '/fake/file.yaml');

      mockOpenTextDocument.resolves(createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 0);
    });
  });

  suite('one-way conversion', () => {
    test('converts yaml and yml to json and jsonc when set to yamlToJson', async () => {
      withConfig({ [ConfigId.ConvertOnRename]: 'yamlToJson' });
      const event = {
        files: [
          { oldUri: Uri.file('/fake/file1.yaml'), newUri: Uri.file('/fake/file1.json') },
          { oldUri: Uri.file('/fake/file2.yml'), newUri: Uri.file('/fake/file2.json') },
          { oldUri: Uri.file('/fake/file3.yaml'), newUri: Uri.file('/fake/file3.jsonc') },
        ],
      } as FileRenameEvent;

      mockOpenTextDocument
        .onCall(0)
        .resolves(createMockDocument({ text: YAML_CONTENT, languageId: 'json' }))
        .onCall(1)
        .resolves(createMockDocument({ text: YAML_CONTENT, languageId: 'json' }))
        .onCall(2)
        .resolves(createMockDocument({ text: YAML_CONTENT, languageId: 'jsonc' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 3);
      assert.strictEqual(mockApplyEdit.callCount, 3);
    });

    test('does not convert json or jsonc to yaml or yml when set to yamlToJson', async () => {
      withConfig({ [ConfigId.ConvertOnRename]: 'yamlToJson' });
      const event = {
        files: [
          { oldUri: Uri.file('/fake/file1.json'), newUri: Uri.file('/fake/file1.yaml') },
          { oldUri: Uri.file('/fake/file2.json'), newUri: Uri.file('/fake/file2.yml') },
          { oldUri: Uri.file('/fake/file3.jsonc'), newUri: Uri.file('/fake/file3.yaml') },
        ],
      } as FileRenameEvent;

      mockOpenTextDocument.resolves(createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 0);
    });

    test('converts json and jsonc to yaml and yml when set to jsonToYaml', async () => {
      withConfig({ [ConfigId.ConvertOnRename]: 'jsonToYaml' });
      const event = {
        files: [
          { oldUri: Uri.file('/fake/file1.json'), newUri: Uri.file('/fake/file1.yaml') },
          { oldUri: Uri.file('/fake/file2.json'), newUri: Uri.file('/fake/file2.yml') },
          { oldUri: Uri.file('/fake/file3.jsonc'), newUri: Uri.file('/fake/file3.yaml') },
        ],
      } as FileRenameEvent;

      mockOpenTextDocument.resolves(createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 3);
      assert.strictEqual(mockApplyEdit.callCount, 3);
    });

    test('does not convert yaml or yml to json or jsonc when set to jsonToYaml', async () => {
      withConfig({ [ConfigId.ConvertOnRename]: 'jsonToYaml' });
      const event = {
        files: [
          { oldUri: Uri.file('/fake/file1.yaml'), newUri: Uri.file('/fake/file1.json') },
          { oldUri: Uri.file('/fake/file2.yml'), newUri: Uri.file('/fake/file2.json') },
          { oldUri: Uri.file('/fake/file3.yaml'), newUri: Uri.file('/fake/file3.jsonc') },
        ],
      } as FileRenameEvent;

      mockOpenTextDocument.resolves(createMockDocument({ text: YAML_CONTENT, languageId: 'json' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 0);
    });

    test('filters mixed-direction batch rename to yaml -> json only when set to yamlToJson', async () => {
      withConfig({ [ConfigId.ConvertOnRename]: 'yamlToJson' });
      const event = {
        files: [
          { oldUri: Uri.file('/fake/file1.yaml'), newUri: Uri.file('/fake/file1.json') },
          { oldUri: Uri.file('/fake/file2.json'), newUri: Uri.file('/fake/file2.yaml') },
        ],
      } as FileRenameEvent;

      mockOpenTextDocument.resolves(createMockDocument({ text: YAML_CONTENT, languageId: 'json' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 1);
      assert.strictEqual(mockApplyEdit.callCount, 1);
      const [openedUri] = mockOpenTextDocument.firstCall.args as [Uri];
      assert.strictEqual(openedUri.fsPath, '/fake/file1.json');
    });

    test('filters mixed-direction batch rename to json -> yaml only when set to jsonToYaml', async () => {
      withConfig({ [ConfigId.ConvertOnRename]: 'jsonToYaml' });
      const event = {
        files: [
          { oldUri: Uri.file('/fake/file1.yaml'), newUri: Uri.file('/fake/file1.json') },
          { oldUri: Uri.file('/fake/file2.json'), newUri: Uri.file('/fake/file2.yaml') },
        ],
      } as FileRenameEvent;

      mockOpenTextDocument.resolves(createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 1);
      assert.strictEqual(mockApplyEdit.callCount, 1);
      const [openedUri] = mockOpenTextDocument.firstCall.args as [Uri];
      assert.strictEqual(openedUri.fsPath, '/fake/file2.yaml');
    });

    test('follows convertOnRename independently of convertOnSave', async () => {
      withConfig({
        [ConfigId.ConvertOnRename]: 'yamlToJson',
        [ConfigId.ConvertOnSave]: 'jsonToYaml',
      });
      const event = {
        files: [
          { oldUri: Uri.file('/fake/file1.yaml'), newUri: Uri.file('/fake/file1.json') },
          { oldUri: Uri.file('/fake/file2.json'), newUri: Uri.file('/fake/file2.yaml') },
        ],
      } as FileRenameEvent;

      mockOpenTextDocument.resolves(createMockDocument({ text: YAML_CONTENT, languageId: 'json' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 1);
      assert.strictEqual(mockApplyEdit.callCount, 1);
      const [openedUri] = mockOpenTextDocument.firstCall.args as [Uri];
      assert.strictEqual(openedUri.fsPath, '/fake/file1.json');
    });

    test('does nothing for both directions when set to an unrecognized string', async () => {
      withConfig({ [ConfigId.ConvertOnRename]: 'invalid' as AutoConvertConfig });
      const event = {
        files: [
          { oldUri: Uri.file('/fake/file1.yaml'), newUri: Uri.file('/fake/file1.json') },
          { oldUri: Uri.file('/fake/file2.json'), newUri: Uri.file('/fake/file2.yaml') },
        ],
      } as FileRenameEvent;

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 0);
    });
  });

  suite('JSON to YAML conversion', () => {
    setup(() => {
      withConfig({ [ConfigId.ConvertOnRename]: true });
    });

    test('converts content when renaming .json to .yaml', async () => {
      const event = createRenameEvent('/fake/file.json', '/fake/file.yaml');
      const document = createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 1);
      assert.strictEqual(mockApplyEdit.callCount, 1);
    });

    test('converts content when renaming .json to .yml', async () => {
      const event = createRenameEvent('/fake/file.json', '/fake/file.yml');
      const document = createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 1);
      assert.strictEqual(mockApplyEdit.callCount, 1);
    });

    test('does not convert when old file is not .json', async () => {
      const event = createRenameEvent('/fake/file.txt', '/fake/file.yaml');
      const document = createMockDocument({ text: 'some text', languageId: 'yaml' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockApplyEdit.callCount, 0);
    });

    test('does not convert when new file is not .yaml or .yml', async () => {
      const event = createRenameEvent('/fake/file.json', '/fake/file.txt');
      const document = createMockDocument({ text: JSON_CONTENT, languageId: 'plaintext' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockApplyEdit.callCount, 0);
    });
  });

  suite('YAML to JSON conversion', () => {
    setup(() => {
      withConfig({ [ConfigId.ConvertOnRename]: true });
    });

    test('converts content when renaming .yaml to .json', async () => {
      const event = createRenameEvent('/fake/file.yaml', '/fake/file.json');
      const document = createMockDocument({ text: YAML_CONTENT, languageId: 'json' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 1);
      assert.strictEqual(mockApplyEdit.callCount, 1);
    });

    test('converts content when renaming .yml to .json', async () => {
      const event = createRenameEvent('/fake/file.yml', '/fake/file.json');
      const document = createMockDocument({ text: YAML_CONTENT, languageId: 'json' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 1);
      assert.strictEqual(mockApplyEdit.callCount, 1);
    });

    test('does not convert when old file is not .yaml or .yml', async () => {
      const event = createRenameEvent('/fake/file.txt', '/fake/file.json');
      const document = createMockDocument({ text: 'some text', languageId: 'json' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockApplyEdit.callCount, 0);
    });

    test('does not convert when new file is not .json', async () => {
      const event = createRenameEvent('/fake/file.yaml', '/fake/file.txt');
      const document = createMockDocument({ text: YAML_CONTENT, languageId: 'plaintext' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockApplyEdit.callCount, 0);
    });
  });

  suite('multiple file renames', () => {
    setup(() => {
      withConfig({ [ConfigId.ConvertOnRename]: true });
    });

    test('converts multiple files in a single rename event', async () => {
      const event = {
        files: [
          {
            oldUri: Uri.file('/fake/file1.json'),
            newUri: Uri.file('/fake/file1.yaml'),
          },
          {
            oldUri: Uri.file('/fake/file2.yml'),
            newUri: Uri.file('/fake/file2.json'),
          },
        ],
      } as FileRenameEvent;

      mockOpenTextDocument
        .onFirstCall()
        .resolves(createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' }))
        .onSecondCall()
        .resolves(createMockDocument({ text: YAML_CONTENT, languageId: 'json' }));

      await onFileRename(event);

      assert.strictEqual(mockOpenTextDocument.callCount, 2);
      assert.strictEqual(mockApplyEdit.callCount, 2);
    });

    test('processes only convertible file renames', async () => {
      const event = {
        files: [
          {
            oldUri: Uri.file('/fake/file1.json'),
            newUri: Uri.file('/fake/file1.yaml'),
          },
          {
            oldUri: Uri.file('/fake/file2.txt'),
            newUri: Uri.file('/fake/file2.md'),
          },
          {
            oldUri: Uri.file('/fake/file3.yml'),
            newUri: Uri.file('/fake/file3.json'),
          },
        ],
      } as FileRenameEvent;

      mockOpenTextDocument
        .onFirstCall()
        .resolves(createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' }))
        .onSecondCall()
        .resolves(createMockDocument({ text: 'text', languageId: 'plaintext' }))
        .onThirdCall()
        .resolves(createMockDocument({ text: YAML_CONTENT, languageId: 'json' }));

      await onFileRename(event);

      // Only the 2 convertible renames (json->yaml, yml->json) open a document; txt->md is skipped
      assert.strictEqual(mockOpenTextDocument.callCount, 2);
      // The mock returns 'plaintext' for the 2nd openTextDocument call (file3.yml->file3.json),
      // so only 1 edit is applied (the switch only handles 'json' and 'yaml' languageIds)
      assert.strictEqual(mockApplyEdit.callCount, 1);
    });
  });

  suite('document language detection', () => {
    setup(() => {
      withConfig({ [ConfigId.ConvertOnRename]: true });
    });

    test('uses languageId to determine conversion type', async () => {
      const event = createRenameEvent('/fake/file.json', '/fake/file.yaml');
      // Document has JSON content but yaml language ID
      const document = createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      // Should convert because languageId is 'yaml'
      assert.strictEqual(mockApplyEdit.callCount, 1);
    });

    test('handles different content based on languageId', async () => {
      const event = createRenameEvent('/fake/file.yaml', '/fake/file.json');
      // Document has YAML content but json language ID
      const document = createMockDocument({ text: YAML_CONTENT, languageId: 'json' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      // Should convert because languageId is 'json'
      assert.strictEqual(mockApplyEdit.callCount, 1);
    });
  });

  suite('error handling', () => {
    setup(() => {
      withConfig({ [ConfigId.ConvertOnRename]: true });
    });

    test('shows error message for invalid JSON content', async () => {
      const event = createRenameEvent('/fake/file.json', '/fake/file.yaml');
      const document = createMockDocument({ text: '{ invalid json }', languageId: 'yaml' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(showErrorMessageStub.callCount, 1);
      assert.strictEqual(mockApplyEdit.callCount, 0);
    });

    test('shows error message for invalid YAML content', async () => {
      const event = createRenameEvent('/fake/file.yaml', '/fake/file.json');
      const document = createMockDocument({ text: '--- {unclosed', languageId: 'json' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(showErrorMessageStub.callCount, 1);
      assert.strictEqual(mockApplyEdit.callCount, 0);
    });

    test('handles errors when opening document fails', async () => {
      const event = createRenameEvent('/fake/file.json', '/fake/file.yaml');

      mockOpenTextDocument.rejects(new Error('File not found'));

      await onFileRename(event);

      // Should not throw, but error handling depends on implementation
      assert.strictEqual(mockOpenTextDocument.callCount, 1);
    });

    test('handles dirty documents by saving first', async () => {
      const event = createRenameEvent('/fake/file.json', '/fake/file.yaml');
      const saveStub = Sinon.stub().resolves();
      // Create a proper mock document that will save before conversion
      const document = {
        getText: () => JSON_CONTENT,
        languageId: 'yaml',
        lineCount: JSON_CONTENT.split('\n').length,
        isDirty: true,
        uri: Uri.file('/fake/file.yaml'),
        save: saveStub,
      } as unknown as TextDocument;

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      // Should call save twice: once before conversion (because isDirty) and once after
      assert.strictEqual(saveStub.callCount, 2);
      // applyEdit should be called at least once for the replace operation
      assert.ok(mockApplyEdit.callCount >= 1, 'applyEdit should be called at least once');
    });
  });

  suite('edge cases', () => {
    setup(() => {
      withConfig({ [ConfigId.ConvertOnRename]: true });
    });

    test('handles empty rename event', async () => {
      const event = {
        files: [],
      } as FileRenameEvent;

      // Reset the stub to ensure clean state
      mockOpenTextDocument.resolves(createMockDocument({ languageId: 'plaintext' }));

      await onFileRename(event);

      // With empty files array, no documents should be opened
      assert.strictEqual(mockOpenTextDocument.callCount, 0);
    });

    test('handles paths with dots in directory names', async () => {
      const event = createRenameEvent('/some.dir/file.json', '/some.dir/file.yaml');
      const document = createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockApplyEdit.callCount, 1);
    });

    test('handles paths with multiple extensions', async () => {
      const event = createRenameEvent('/fake/file.test.json', '/fake/file.test.yaml');
      const document = createMockDocument({ text: JSON_CONTENT, languageId: 'yaml' });

      mockOpenTextDocument.resolves(document);

      await onFileRename(event);

      assert.strictEqual(mockApplyEdit.callCount, 1);
    });
  });
});
