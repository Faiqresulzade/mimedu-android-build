const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    // 7000+ ikon adının siyahısı əvəzinə yalnız istifadə olunanlar (tools/icons.js).
    resolveRequest: (context, moduleName, platform) =>
      moduleName.endsWith('glyphmaps/MaterialCommunityIcons.json')
        ? { type: 'sourceFile', filePath: path.join(__dirname, 'src/assets/icons/MaterialCommunityIcons.json') }
        : context.resolveRequest(context, moduleName, platform),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
