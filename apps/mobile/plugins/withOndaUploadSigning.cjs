const {withAppBuildGradle} = require('expo/config-plugins');

/**
 * Signs release builds with the Play upload key when ONDA_UPLOAD_STORE_FILE is set (see scripts/build-aab.ps1).
 * Without it, release keeps the debug key so the existing beta APK flow is unchanged.
 * The keystore and its passwords live outside the repository and reach Gradle only through the environment.
 */
module.exports = config => withAppBuildGradle(config, mod => {
  if (mod.modResults.language !== 'groovy') throw new Error('ONDA upload signing requires a Groovy app/build.gradle.');
  let gradle = mod.modResults.contents;
  if (gradle.includes('// ONDA upload signing')) return mod;

  const configs = /signingConfigs \{\r?\n(\s+)debug \{/;
  if (!configs.test(gradle)) throw new Error('build.gradle template changed: missing signingConfigs.debug.');
  gradle = gradle.replace(configs, (match, indent) => `signingConfigs {
${indent}// ONDA upload signing
${indent}if (System.getenv('ONDA_UPLOAD_STORE_FILE')) {
${indent}    upload {
${indent}        storeFile file(System.getenv('ONDA_UPLOAD_STORE_FILE'))
${indent}        storePassword System.getenv('ONDA_UPLOAD_STORE_PASSWORD')
${indent}        keyAlias System.getenv('ONDA_UPLOAD_KEY_ALIAS')
${indent}        keyPassword System.getenv('ONDA_UPLOAD_KEY_PASSWORD')
${indent}    }
${indent}}
${indent}debug {`);

  const release = /(release \{[\s\S]*?signingConfig )signingConfigs\.debug/;
  if (!release.test(gradle)) throw new Error('build.gradle template changed: missing release signingConfig.');
  gradle = gradle.replace(release, "$1signingConfigs.findByName('upload') ?: signingConfigs.debug");

  mod.modResults.contents = gradle;
  return mod;
});
