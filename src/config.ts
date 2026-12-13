import { workspace } from 'vscode';

export enum ConfigId {
  ConvertOnRename = 'convertOnRename',
  ConvertOnSave = 'convertOnSave',
  FileExtensionsJson = 'fileExtensions.json',
  FileExtensionsYaml = 'fileExtensions.yaml',
  KeepOriginalFiles = 'keepOriginalFiles',
  OverwriteExistentFiles = 'overwriteExistentFiles',
  YamlIndent = 'yamlIndent',
  YamlSchema = 'yamlSchema',
  YamlLineWidth = 'yamlLineWidth',
  YamlMerge = 'yamlMerge',
  YamlOptions = 'yamlOptions',
  JsonOptions = 'jsonOptions',
  DirectoryConversion = 'directoryConversion',
  PreserveComments = 'preserveComments',
}

export enum ConversionDirection {
  YamlToJson = 'yamlToJson',
  JsonToYaml = 'jsonToYaml',
}

/**
 * Value of an automatic conversion config (e.g. convertOnSave or convertOnRename).
 * `true` enables both directions, `false` disables it, a direction enables only that direction.
 */
export type AutoConvertConfig = boolean | `${ConversionDirection}`;

export type Configs = {
  [ConfigId.ConvertOnRename]?: AutoConvertConfig;
  [ConfigId.ConvertOnSave]?: AutoConvertConfig;
  [ConfigId.FileExtensionsJson]?: string;
  [ConfigId.FileExtensionsYaml]?: string;
  [ConfigId.KeepOriginalFiles]?: 'ask' | 'always';
  [ConfigId.OverwriteExistentFiles]?: 'ask' | 'always';
  [ConfigId.YamlIndent]?: number;
  [ConfigId.YamlLineWidth]?: number;
  [ConfigId.YamlMerge]?: boolean;
  [ConfigId.YamlOptions]?: object;
  [ConfigId.YamlSchema]?: 'core' | 'failsafe' | 'json' | 'yaml-1.1';
  [ConfigId.JsonOptions]?: object;
  [ConfigId.DirectoryConversion]?: boolean;
  [ConfigId.PreserveComments]?: boolean;
};

enum ConfigIdLegacy {
  // Same key as new - only here for convenience/transparency
  ConvertOnRename = 'convertOnRename',
  Indent = 'yaml-indent',
}

const EXTENSION_CONFIG_ID = 'yaml-plus-json';

// TODO set extended type of generic
export function getConfig<T = unknown>(configId: ConfigId | `${ConfigId}`): T | undefined {
  const config = workspace.getConfiguration(EXTENSION_CONFIG_ID);

  const legacyConfigKey = getLegacyConfigKey(configId as ConfigId);

  if (legacyConfigKey) {
    const legacyValue = config.get<T | undefined>(legacyConfigKey);
    if (legacyValue !== undefined) {
      return legacyValue;
    }
  }

  return config.get<T>(configId);
}

export function isDirectionEnabled(value: AutoConvertConfig | undefined, direction: ConversionDirection): boolean {
  if (typeof value === 'boolean') {
    return value;
  }

  return value === direction;
}

export function isAutoConvertEnabled(
  configId: ConfigId.ConvertOnSave | ConfigId.ConvertOnRename,
  direction: ConversionDirection,
): boolean {
  return isDirectionEnabled(getConfig<AutoConvertConfig>(configId), direction);
}

/**
 * @deprecated do not add new configs here
 */
const LEGACY_CONFIGS = Object.freeze({
  [ConfigId.ConvertOnRename]: ConfigIdLegacy.ConvertOnRename,
  [ConfigId.YamlIndent]: ConfigIdLegacy.Indent,
});

function getLegacyConfigKey(configId: ConfigId): string | undefined {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-expect-error
  const value: unknown = LEGACY_CONFIGS[configId];
  return typeof value === 'string' ? value : undefined;
}
