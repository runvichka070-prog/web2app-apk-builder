const fs = require('fs');
const path = require('path');

const APP_VERSION_NAME = "ver.1";
const APP_VERSION_CODE = 2;
const THEME_COLOR = "#09090b";
const PERMISSIONS = [
  "android.permission.INTERNET",
  "android.permission.ACCESS_NETWORK_STATE",
  "android.permission.CAMERA",
  "android.permission.RECORD_AUDIO",
  "android.permission.MODIFY_AUDIO_SETTINGS",
  "android.permission.ACCESS_FINE_LOCATION",
  "android.permission.ACCESS_COARSE_LOCATION",
  "android.permission.READ_EXTERNAL_STORAGE",
  "android.permission.WRITE_EXTERNAL_STORAGE"
];

function run() {
  const androidDir = path.join(process.cwd(), 'android');
  if (!fs.existsSync(androidDir)) {
    console.error('[setup_android] android/ directory not found!');
    process.exit(1);
  }

  // 1. Update versionCode & versionName in app/build.gradle
  const buildGradlePath = path.join(androidDir, 'app', 'build.gradle');
  if (fs.existsSync(buildGradlePath)) {
    let gradle = fs.readFileSync(buildGradlePath, 'utf8');
    gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode ' + APP_VERSION_CODE);
    gradle = gradle.replace(/versionName\s+"[^"]*"/, 'versionName "' + APP_VERSION_NAME + '"');
    fs.writeFileSync(buildGradlePath, gradle, 'utf8');
    console.log('[setup_android] Updated app/build.gradle version.');
  }

  // 2. Inject permissions & cleartext flag into AndroidManifest.xml
  const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
  if (fs.existsSync(manifestPath)) {
    let manifest = fs.readFileSync(manifestPath, 'utf8');
    if (!manifest.includes('android:usesCleartextTraffic')) {
      manifest = manifest.replace('<application', '<application android:usesCleartextTraffic="true"');
    }
    for (const perm of PERMISSIONS) {
      if (!manifest.includes(perm)) {
        manifest = manifest.replace('</manifest>', '    <uses-permission android:name="' + perm + '" />\n</manifest>');
      }
    }
    fs.writeFileSync(manifestPath, manifest, 'utf8');
    console.log('[setup_android] Updated AndroidManifest.xml permissions.');
  }

  // 3. Apply App Icon to mipmap folders
  const iconSrc = path.join(process.cwd(), 'assets', 'icon.png');
  if (fs.existsSync(iconSrc)) {
    const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
    const densities = ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi'];
    for (const d of densities) {
      const dir = path.join(resDir, d);
      if (fs.existsSync(dir)) {
        fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher.png'));
        fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher_round.png'));
        fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher_foreground.png'));
      }
    }
    console.log('[setup_android] Copied custom app icon to mipmap folders.');
  }

  // 4. Write Theme Color to colors.xml
  const valuesDir = path.join(androidDir, 'app', 'src', 'main', 'res', 'values');
  if (fs.existsSync(valuesDir)) {
    const colorsPath = path.join(valuesDir, 'colors.xml');
    const colorsXml = '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="colorPrimary">' + THEME_COLOR + '</color>\n  <color name="colorPrimaryDark">' + THEME_COLOR + '</color>\n  <color name="colorAccent">' + THEME_COLOR + '</color>\n</resources>\n';
    fs.writeFileSync(colorsPath, colorsXml, 'utf8');
  }

  // 5. Lock org.gradle.java.home if JAVA_HOME is provided (prevents Java 25 vs Gradle 8.2.1 crash)
  if (process.env.JAVA_HOME) {
    const propsPath = path.join(androidDir, 'gradle.properties');
    let props = fs.existsSync(propsPath) ? fs.readFileSync(propsPath, 'utf8') : '';
    const escapedJavaHome = process.env.JAVA_HOME.replace(/\\/g, '/');
    props = props.replace(/^org\.gradle\.java\.home=.*$/gm, '').trim();
    props += '\norg.gradle.java.home=' + escapedJavaHome + '\norg.gradle.daemon=false\n';
    fs.writeFileSync(propsPath, props, 'utf8');
    console.log('[setup_android] Locked org.gradle.java.home to JDK 17.');
  }
}

run();
