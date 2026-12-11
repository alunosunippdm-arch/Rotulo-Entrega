const path = require('path');

const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);

const WEB_MODULE_SHIMS = {
  'react-native-pulsar': path.resolve(__dirname, 'shims/react-native-pulsar.web.ts'),
};

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const shim = platform === 'web' ? WEB_MODULE_SHIMS[moduleName] : undefined;
  if (shim) return { type: 'sourceFile', filePath: shim };
  return (defaultResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = withUniwindConfig(config, {
  cssEntryFile: './src/global.css',
  dtsFile: './src/uniwind-types.d.ts',
});
