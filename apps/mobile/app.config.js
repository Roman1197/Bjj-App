// Extends app.json (Expo passes it in as `config`) with what depends on the environment.
//
// Google sign-in's native setup needs the iOS client id's reversed form as a URL scheme, and its
// config plugin refuses to build without one. So the plugin is added only when the id is set,
// and a build made without it simply has no Google button.
//
//   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=…  EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=…  eas build
module.exports = ({ config }) => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!iosClientId) return config;

  // 1234-abc.apps.googleusercontent.com → com.googleusercontent.apps.1234-abc
  const iosUrlScheme = iosClientId.split('.').reverse().join('.');
  return {
    ...config,
    plugins: [...config.plugins, ['@react-native-google-signin/google-signin', { iosUrlScheme }]],
  };
};
