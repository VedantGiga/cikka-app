const fs = require('fs');
const path = require('path');

// Dynamic wrapper around app.json.
//  - Release builds (EAS production / preview) must not allow plain http:// traffic; development builds
//    keep it so the dev client can reach a local backend on the LAN.
//  - Firebase (Android push) is wired in automatically once the Firebase file exists, so no code change
//    is needed after the Play/Firebase accounts are created:
//      * EAS build: create an EAS "file" secret named GOOGLE_SERVICES_JSON (EAS exposes its path), or
//      * local build: drop google-services.json in the project root.
module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE || '';
  const isRelease = profile === 'production' || profile === 'preview';

  const plugins = (config.plugins || []).map((plugin) => {
    if (Array.isArray(plugin) && plugin[0] === 'expo-build-properties') {
      const options = plugin[1] || {};
      return [
        'expo-build-properties',
        { ...options, android: { ...(options.android || {}), usesCleartextTraffic: !isRelease } },
      ];
    }
    return plugin;
  });

  const localGoogleServices = path.join(__dirname, 'google-services.json');
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(localGoogleServices) ? './google-services.json' : undefined);

  if (isRelease && !googleServicesFile) {
    console.warn(
      '[app.config] google-services.json not found: Android push notifications will NOT work in this build. ' +
        'Add it (or the GOOGLE_SERVICES_JSON EAS file secret) once the Firebase project exists.'
    );
  }

  return {
    ...config,
    plugins,
    android: { ...config.android, ...(googleServicesFile ? { googleServicesFile } : {}) },
  };
};
