/**
 * Wraps NativeWind (react-native-css-interop) babel preset but omits
 * "react-native-worklets/plugin" so we can use Reanimated 3 without worklets.
 */
const nativewindPreset = require('react-native-css-interop/babel');

module.exports = function (api, options) {
  const result = nativewindPreset(api, options);
  if (result.plugins) {
    result.plugins = result.plugins.filter((p) => {
      const name = Array.isArray(p) ? p[0] : p;
      return name !== 'react-native-worklets/plugin';
    });
  }
  return result;
};
