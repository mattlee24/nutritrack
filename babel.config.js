module.exports = function (api) {
  api.cache(true);
  const isTest = process.env.NODE_ENV === 'test';
  return {
    presets: ['babel-preset-expo', './babel-preset-nutritrack-nativewind.js'],
    plugins: [...(isTest ? [] : ['react-native-reanimated/plugin'])],
  };
};

