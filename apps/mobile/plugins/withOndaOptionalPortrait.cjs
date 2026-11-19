const {withAndroidManifest} = require('expo/config-plugins');

/**
 * ONDA keeps its portrait layout (app.json "orientation"), but a fixed screenOrientation makes Google Play infer
 * android.hardware.screen.portrait as a required feature, which hides the app from tablets, Chromebooks and XR.
 * Declaring the feature optional keeps those devices eligible; Android 16 already lets large screens rotate it.
 */
const FEATURE = 'android.hardware.screen.portrait';

module.exports = config => withAndroidManifest(config, mod => {
  const manifest = mod.modResults.manifest;
  const features = manifest['uses-feature'] ?? [];
  const existing = features.find(f => f.$?.['android:name'] === FEATURE);
  if (existing) existing.$['android:required'] = 'false';
  else features.push({$: {'android:name': FEATURE, 'android:required': 'false'}});
  manifest['uses-feature'] = features;
  return mod;
});
