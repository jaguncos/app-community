const {withAndroidManifest, withDangerousMod} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

// Bluetooth (SPP) and USB access to ESC/POS thermal printers (app-community#2164).
const TEMPLATE_DIR = path.join(__dirname, 'plugins', 'thermal-printer', 'templates');
const TEMPLATES = [
  'ThermalPrinterPackage.kt',
  'ThermalPrinterModule.kt',
  'ThermalPrinterConnections.kt',
];

const ensureFileContents = (filePath, contents) => {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});

  const currentContents = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, 'utf8')
    : null;

  if (currentContents !== contents) {
    fs.writeFileSync(filePath, contents);
  }
};

const readTemplate = (templateName, packageName) =>
  fs
    .readFileSync(path.join(TEMPLATE_DIR, `${templateName}.template`), 'utf8')
    .replace(/__PACKAGE__/g, packageName);

// Android 11 and older use BLUETOOTH/BLUETOOTH_ADMIN; Android 12+ only BLUETOOTH_CONNECT.
const PERMISSIONS = [
  {name: 'android.permission.BLUETOOTH', maxSdkVersion: '30'},
  {name: 'android.permission.BLUETOOTH_ADMIN', maxSdkVersion: '30'},
  {name: 'android.permission.BLUETOOTH_CONNECT'},
];

const FEATURES = [
  {name: 'android.hardware.usb.host', required: 'false'},
  {name: 'android.hardware.bluetooth', required: 'false'},
];

const ensurePermission = (manifest, {name, maxSdkVersion}) => {
  manifest.manifest['uses-permission'] = manifest.manifest['uses-permission'] || [];

  const alreadyPresent = manifest.manifest['uses-permission'].some(
    item => item?.$?.['android:name'] === name,
  );

  if (!alreadyPresent) {
    manifest.manifest['uses-permission'].push({
      $: {
        'android:name': name,
        ...(maxSdkVersion ? {'android:maxSdkVersion': maxSdkVersion} : {}),
      },
    });
  }
};

const ensureFeature = (manifest, {name, required}) => {
  manifest.manifest['uses-feature'] = manifest.manifest['uses-feature'] || [];

  const alreadyPresent = manifest.manifest['uses-feature'].some(
    item => item?.$?.['android:name'] === name,
  );

  if (!alreadyPresent) {
    manifest.manifest['uses-feature'].push({
      $: {'android:name': name, 'android:required': required},
    });
  }
};

const patchMainApplication = (filePath, packageName) => {
  if (!fs.existsSync(filePath)) {
    return;
  }

  let contents = fs.readFileSync(filePath, 'utf8');
  const importLine = `import ${packageName}.thermalprinter.ThermalPrinterPackage`;

  if (!contents.includes(importLine)) {
    contents = contents.replace(
      /^package\s+[^\n]+\n/m,
      match => `${match}\n${importLine}\n`,
    );
  }

  if (!contents.includes('add(ThermalPrinterPackage())')) {
    contents = contents.replace(
      /(PackageList\(this\)\.packages\.apply\s*\{\n)/,
      `$1              add(ThermalPrinterPackage())\n`,
    );
  }

  fs.writeFileSync(filePath, contents);
};

module.exports = function withThermalPrinter(config) {
  const packageName = config?.android?.package;

  if (!packageName) {
    return config;
  }

  config = withAndroidManifest(config, currentConfig => {
    const manifest = currentConfig.modResults;
    PERMISSIONS.forEach(permission => ensurePermission(manifest, permission));
    FEATURES.forEach(feature => ensureFeature(manifest, feature));
    return currentConfig;
  });

  config = withDangerousMod(config, [
    'android',
    async currentConfig => {
      const androidRoot = currentConfig.modRequest.platformProjectRoot;
      const javaRoot = path.join(androidRoot, 'app', 'src', 'main', 'java');
      const packagePath = packageName.split('.');
      const moduleRoot = path.join(javaRoot, ...packagePath, 'thermalprinter');

      TEMPLATES.forEach(templateName => {
        ensureFileContents(
          path.join(moduleRoot, templateName),
          readTemplate(templateName, packageName),
        );
      });

      patchMainApplication(
        path.join(javaRoot, ...packagePath, 'MainApplication.kt'),
        packageName,
      );

      return currentConfig;
    },
  ]);

  return config;
};

module.exports.__private__ = {
  ensureFeature,
  ensurePermission,
  patchMainApplication,
};
