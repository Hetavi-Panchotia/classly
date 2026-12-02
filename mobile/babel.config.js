// Babel configuration for React Native Reanimated
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-reanimated/plugin'], // <-- Reanimated worklet/plugin
  };
};
