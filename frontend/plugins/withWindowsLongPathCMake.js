/**
 * Expo config plugin: on Windows, point the Android build at the newest SDK CMake.
 *
 * React Native's C++ build creates paths longer than 260 characters. The Android SDK's
 * default CMake 3.22.1 ships ninja 1.10, which fails on them ("Filename longer than 260
 * characters"). CMake 3.31+/4.x ship ninja >= 1.12, which supports Windows long paths
 * (LongPathsEnabled must be on). AGP only reads `cmake.dir` from android/local.properties,
 * and `expo prebuild` regenerates android/, so this plugin re-writes it every prebuild.
 *
 * No-op on macOS/Linux, or when no suitable CMake is installed (install one via
 * Android Studio > SDK Manager > SDK Tools > CMake).
 */
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MIN_VERSION = [3, 31, 0];

function parseVersion(name) {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(name);
  return m ? m.slice(1, 4).map(Number) : null;
}

function compare(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function sdkDir() {
  const fromEnv = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (fromEnv) return fromEnv;
  if (process.env.LOCALAPPDATA) return path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk');
  return null;
}

function newestCMake(sdk) {
  const cmakeRoot = path.join(sdk, 'cmake');
  if (!fs.existsSync(cmakeRoot)) return null;
  const candidates = fs
    .readdirSync(cmakeRoot)
    .map((name) => ({ name, version: parseVersion(name) }))
    .filter((c) => c.version && compare(c.version, MIN_VERSION) >= 0)
    .filter((c) => fs.existsSync(path.join(cmakeRoot, c.name, 'bin', 'ninja.exe')))
    .sort((a, b) => compare(b.version, a.version));
  return candidates[0] ? path.join(cmakeRoot, candidates[0].name) : null;
}

/** local.properties values are Java properties: escape backslashes and colons. */
function escape(value) {
  return value.replace(/\\/g, '\\\\').replace(/:/g, '\\:');
}

module.exports = function withWindowsLongPathCMake(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      if (process.platform !== 'win32') return cfg;
      const sdk = sdkDir();
      const cmake = sdk && newestCMake(sdk);
      if (!sdk || !cmake) {
        console.warn(
          '[withWindowsLongPathCMake] No SDK CMake >= 3.31 found; the Android C++ build may hit ' +
            'the 260-character path limit. Install one in Android Studio > SDK Manager > SDK Tools.',
        );
        return cfg;
      }
      const file = path.join(cfg.modRequest.platformProjectRoot, 'local.properties');
      const kept = fs.existsSync(file)
        ? fs
            .readFileSync(file, 'utf8')
            .split(/\r?\n/)
            .filter((line) => line.trim() && !/^(sdk|cmake)\.dir\s*=/.test(line))
        : [];
      const lines = [
        '# Written by plugins/withWindowsLongPathCMake.js on every prebuild.',
        `sdk.dir=${escape(sdk)}`,
        `cmake.dir=${escape(cmake)}`,
        ...kept.filter((line) => !line.startsWith('# Written by plugins/')),
      ];
      fs.writeFileSync(file, `${lines.join('\n')}\n`);
      return cfg;
    },
  ]);
};
