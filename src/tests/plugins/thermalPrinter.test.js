const {describe, expect, it} = global;

const fs = require('fs');
const os = require('os');
const path = require('path');

const withThermalPrinter = require('../../../withThermalPrinter');

const root = path.resolve(__dirname, '../../..');
const TEMPLATES = 'plugins/thermal-printer/templates';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

const {ensureFeature, ensurePermission, patchMainApplication} =
  withThermalPrinter.__private__;

describe('withThermalPrinter helpers (app-community#2164)', () => {
  it('adds each permission once, limiting the legacy Bluetooth ones to Android 11', () => {
    const manifest = {manifest: {}};

    ensurePermission(manifest, {
      name: 'android.permission.BLUETOOTH',
      maxSdkVersion: '30',
    });
    ensurePermission(manifest, {
      name: 'android.permission.BLUETOOTH',
      maxSdkVersion: '30',
    });
    ensurePermission(manifest, {name: 'android.permission.BLUETOOTH_CONNECT'});

    expect(manifest.manifest['uses-permission']).toEqual([
      {
        $: {
          'android:name': 'android.permission.BLUETOOTH',
          'android:maxSdkVersion': '30',
        },
      },
      {$: {'android:name': 'android.permission.BLUETOOTH_CONNECT'}},
    ]);
  });

  it('declares USB host and Bluetooth as optional so the app still installs without them', () => {
    const manifest = {manifest: {}};

    ensureFeature(manifest, {name: 'android.hardware.usb.host', required: 'false'});
    ensureFeature(manifest, {name: 'android.hardware.usb.host', required: 'false'});

    expect(manifest.manifest['uses-feature']).toEqual([
      {$: {'android:name': 'android.hardware.usb.host', 'android:required': 'false'}},
    ]);
  });

  it('registers the package in MainApplication once', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'thermal-printer-'));
    const file = path.join(directory, 'MainApplication.kt');
    fs.writeFileSync(
      file,
      'package com.example.app\n\nclass MainApplication {\n  val list = PackageList(this).packages.apply {\n    // add\n  }\n}\n',
    );

    patchMainApplication(file, 'com.example.app');
    patchMainApplication(file, 'com.example.app');

    const contents = fs.readFileSync(file, 'utf8');
    expect(contents.match(/import com\.example\.app\.thermalprinter\.ThermalPrinterPackage/g)).toHaveLength(1);
    expect(contents.match(/add\(ThermalPrinterPackage\(\)\)/g)).toHaveLength(1);
  });

  it('is registered in the app config as a native-only plugin', () => {
    expect(JSON.parse(read('app.json')).expo.plugins).toContain('./withThermalPrinter');
    expect(read('app.config.js')).toContain("'./withThermalPrinter'");
  });
});

describe('thermal printer native templates', () => {
  const module_ = read(`${TEMPLATES}/ThermalPrinterModule.kt.template`);
  const connections = read(`${TEMPLATES}/ThermalPrinterConnections.kt.template`);
  const pkg = read(`${TEMPLATES}/ThermalPrinterPackage.kt.template`);

  it('exposes the ThermalPrinter module the JS service calls', () => {
    expect(module_).toContain('override fun getName(): String = "ThermalPrinter"');
    ['listBluetoothDevices', 'listUsbDevices', 'requestUsbPermission', 'fun write', 'fun query', 'fun disconnect'].forEach(
      name => expect(module_).toContain(name),
    );
    expect(pkg).toContain('ThermalPrinterModule(reactContext)');
  });

  it('uses the SPP profile for Bluetooth and the printer class for USB', () => {
    expect(connections).toContain('00001101-0000-1000-8000-00805F9B34FB');
    expect(connections).toContain('UsbConstants.USB_CLASS_PRINTER');
  });

  it('reopens a dead link once before failing the job', () => {
    expect(module_).toContain('catch (first: IOException)');
    expect(module_).toContain('catch (second: IOException)');
  });

  it('keeps the package placeholder so each app flavor gets its own package', () => {
    [module_, connections, pkg].forEach(source =>
      expect(source).toContain('package __PACKAGE__.thermalprinter'),
    );
  });
});
