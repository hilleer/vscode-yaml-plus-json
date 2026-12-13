import * as assert from 'assert';
import * as Sinon from 'sinon';

import {
  AutoConvertConfig,
  ConfigId,
  ConversionDirection,
  getConfig,
  isAutoConvertEnabled,
  isDirectionEnabled,
} from '../../config';
import { WorkspaceConfigurationMock } from '../testUtil';

suite('config', () => {
  let configMock: WorkspaceConfigurationMock | undefined;

  teardown(() => {
    configMock?.restore();
    configMock = undefined;
    Sinon.restore();
  });

  suite('directoryConversion', () => {
    test('returns true when directoryConversion is set to true', () => {
      configMock = new WorkspaceConfigurationMock({ [ConfigId.DirectoryConversion]: true });
      assert.strictEqual(getConfig<boolean>(ConfigId.DirectoryConversion), true);
    });

    test('returns false when directoryConversion is set to false', () => {
      configMock = new WorkspaceConfigurationMock({ [ConfigId.DirectoryConversion]: false });
      assert.strictEqual(getConfig<boolean>(ConfigId.DirectoryConversion), false);
    });

    test('returns undefined when not present in config mock (real VS Code returns default true)', () => {
      configMock = new WorkspaceConfigurationMock({});
      assert.strictEqual(getConfig<boolean>(ConfigId.DirectoryConversion), undefined);
    });
  });

  suite('isDirectionEnabled', () => {
    const { YamlToJson, JsonToYaml } = ConversionDirection;

    test('enables both directions when value is true', () => {
      assert.strictEqual(isDirectionEnabled(true, YamlToJson), true);
      assert.strictEqual(isDirectionEnabled(true, JsonToYaml), true);
    });

    test('disables both directions when value is false or undefined', () => {
      assert.strictEqual(isDirectionEnabled(false, YamlToJson), false);
      assert.strictEqual(isDirectionEnabled(false, JsonToYaml), false);
      assert.strictEqual(isDirectionEnabled(undefined, YamlToJson), false);
      assert.strictEqual(isDirectionEnabled(undefined, JsonToYaml), false);
    });

    test('only enables matching direction for yamlToJson and jsonToYaml', () => {
      assert.strictEqual(isDirectionEnabled('yamlToJson', YamlToJson), true);
      assert.strictEqual(isDirectionEnabled('yamlToJson', JsonToYaml), false);
      assert.strictEqual(isDirectionEnabled('jsonToYaml', YamlToJson), false);
      assert.strictEqual(isDirectionEnabled('jsonToYaml', JsonToYaml), true);
    });

    test('disables both directions for unrecognized string values', () => {
      assert.strictEqual(isDirectionEnabled('invalid' as AutoConvertConfig, YamlToJson), false);
      assert.strictEqual(isDirectionEnabled('invalid' as AutoConvertConfig, JsonToYaml), false);
      assert.strictEqual(isDirectionEnabled('' as AutoConvertConfig, YamlToJson), false);
      assert.strictEqual(isDirectionEnabled('' as AutoConvertConfig, JsonToYaml), false);
    });
  });

  suite('isAutoConvertEnabled', () => {
    const { YamlToJson, JsonToYaml } = ConversionDirection;

    test('enables both directions when set to true', () => {
      configMock = new WorkspaceConfigurationMock({ [ConfigId.ConvertOnSave]: true });
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, YamlToJson), true);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, JsonToYaml), true);
    });

    test('disables both directions when set to false', () => {
      configMock = new WorkspaceConfigurationMock({ [ConfigId.ConvertOnSave]: false });
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, YamlToJson), false);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, JsonToYaml), false);
    });

    test('disables both directions when not set', () => {
      configMock = new WorkspaceConfigurationMock({});
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, YamlToJson), false);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, JsonToYaml), false);
    });

    test('only enables yaml to json when convertOnSave is set to yamlToJson', () => {
      configMock = new WorkspaceConfigurationMock({ [ConfigId.ConvertOnSave]: 'yamlToJson' });
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, YamlToJson), true);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, JsonToYaml), false);
    });

    test('only enables json to yaml when convertOnSave is set to jsonToYaml', () => {
      configMock = new WorkspaceConfigurationMock({ [ConfigId.ConvertOnSave]: 'jsonToYaml' });
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, YamlToJson), false);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, JsonToYaml), true);
    });

    test('only enables yaml to json when convertOnRename is set to yamlToJson', () => {
      configMock = new WorkspaceConfigurationMock({ [ConfigId.ConvertOnRename]: 'yamlToJson' });
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnRename, YamlToJson), true);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnRename, JsonToYaml), false);
    });

    test('only enables json to yaml when convertOnRename is set to jsonToYaml', () => {
      configMock = new WorkspaceConfigurationMock({ [ConfigId.ConvertOnRename]: 'jsonToYaml' });
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnRename, YamlToJson), false);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnRename, JsonToYaml), true);
    });

    test('disables both directions when configured with an unrecognized string', () => {
      configMock = new WorkspaceConfigurationMock({
        [ConfigId.ConvertOnSave]: 'invalid' as AutoConvertConfig,
        [ConfigId.ConvertOnRename]: '' as AutoConvertConfig,
      });
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, YamlToJson), false);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnSave, JsonToYaml), false);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnRename, YamlToJson), false);
      assert.strictEqual(isAutoConvertEnabled(ConfigId.ConvertOnRename, JsonToYaml), false);
    });
  });
});
