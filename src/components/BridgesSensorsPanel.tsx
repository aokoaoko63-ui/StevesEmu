import React from 'react';
import { Bluetooth, Camera, Fingerprint, Globe, Layers, Radio, Send } from 'lucide-react';
import { VmProfile } from '../types/emulator';

interface BridgesSensorsPanelProps {
  vm: VmProfile;
  onUpdateVm: (updated: VmProfile) => void;
  onLogEvent: (msg: string) => void;
}

const GPS_PRESETS = [
  { label: 'Seattle', lat: 47.6062, lon: -122.3321, alt: 54 },
  { label: 'Mountain View', lat: 37.422, lon: -122.0841, alt: 18 },
  { label: 'London', lat: 51.5074, lon: -0.1278, alt: 11 },
  { label: 'Tokyo', lat: 35.6762, lon: 139.6503, alt: 40 },
];

export const BridgesSensorsPanel: React.FC<BridgesSensorsPanelProps> = ({
  vm,
  onUpdateVm,
  onLogEvent,
}) => {
  const updateBridge = <K extends keyof VmProfile['bridges']>(
    key: K,
    value: VmProfile['bridges'][K]
  ) => {
    onUpdateVm({
      ...vm,
      bridges: {
        ...vm.bridges,
        [key]: value,
      },
    });
  };

  const nmeaSentence = `$GPGGA,123519,${Math.abs(vm.bridges.gpsLat).toFixed(4)},${
    vm.bridges.gpsLat >= 0 ? 'N' : 'S'
  },${Math.abs(vm.bridges.gpsLon).toFixed(4)},${
    vm.bridges.gpsLon >= 0 ? 'E' : 'W'
  },1,08,0.9,${vm.bridges.gpsAltitudeM}.0,M,46.9,M,,*47`;

  return (
    <div className="space-y-6">
      {/* Core AEmulator+ Windows Bridges */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
        <div>
          <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            AEmulator+ Windows Subsystems
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Userspace Binder IPC and Direct3D 12 GL Bridge ported from AEmulator-Plus to Windows Named Pipes and ANGLE.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start justify-between gap-4 rounded-md border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-[#0D121C]">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                <Layers className="h-4 w-4 text-blue-500" />
                Emulated Userspace Binder
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Routes Android IPC parcels over Windows Named Pipe <code className="text-slate-700 dark:text-slate-300">\\.\pipe\steves_aemu_binder</code>.
              </p>
            </div>
            <input
              type="checkbox"
              checked={vm.bridges.emulatedBinder}
              onChange={(e) => {
                updateBridge('emulatedBinder', e.target.checked);
                onLogEvent(`Emulated Binder IPC ${e.target.checked ? 'enabled' : 'disabled'}`);
              }}
              className="h-4 w-4 accent-blue-600 cursor-pointer mt-1"
            />
          </div>

          <div className="flex items-start justify-between gap-4 rounded-md border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-[#0D121C]">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                <Layers className="h-4 w-4 text-emerald-500" />
                ANGLE Direct3D 12 GL Bridge
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Translates guest OpenGL ES calls directly to the Windows host GPU via ANGLE D3D12.
              </p>
            </div>
            <input
              type="checkbox"
              checked={vm.bridges.glBridgeD3D12}
              onChange={(e) => {
                updateBridge('glBridgeD3D12', e.target.checked);
                onLogEvent(`ANGLE D3D12 GL Bridge ${e.target.checked ? 'enabled' : 'disabled'}`);
              }}
              className="h-4 w-4 accent-blue-600 cursor-pointer mt-1"
            />
          </div>
        </div>
      </section>

      {/* Virtual NMEA GPS */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-blue-500" />
            <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
              Virtual NMEA GPS Injector
            </h3>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={vm.bridges.nmeaGpsEnabled}
              onChange={(e) => updateBridge('nmeaGpsEnabled', e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
            Enable NMEA Bridge
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {GPS_PRESETS.map((city) => (
            <button
              key={city.label}
              onClick={() => {
                onUpdateVm({
                  ...vm,
                  bridges: {
                    ...vm.bridges,
                    gpsLat: city.lat,
                    gpsLon: city.lon,
                    gpsAltitudeM: city.alt,
                  },
                });
                onLogEvent(`Set virtual GPS coordinates to ${city.label}`);
              }}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {city.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Latitude</span>
            <input
              type="number"
              step="0.0001"
              value={vm.bridges.gpsLat}
              onChange={(e) => updateBridge('gpsLat', Number(e.target.value))}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Longitude</span>
            <input
              type="number"
              step="0.0001"
              value={vm.bridges.gpsLon}
              onChange={(e) => updateBridge('gpsLon', Number(e.target.value))}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Altitude (m)</span>
            <input
              type="number"
              value={vm.bridges.gpsAltitudeM}
              onChange={(e) => updateBridge('gpsAltitudeM', Number(e.target.value))}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080B11] px-3.5 py-2.5">
          <code className="text-xs font-mono text-slate-700 dark:text-slate-300 break-all">
            {nmeaSentence}
          </code>
          <button
            onClick={() => onLogEvent(`Injected NMEA fix -> ${nmeaSentence}`)}
            disabled={!vm.bridges.nmeaGpsEnabled}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            Inject NMEA Fix
          </button>
        </div>
      </section>

      {/* NFC, Bluetooth, Camera & Fingerprint */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
        <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
          Peripheral Passthrough &amp; Hardware Simulation
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-md border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                <Radio className="h-4 w-4 text-blue-500" />
                Virtual NFC Controller
              </div>
              <input
                type="checkbox"
                checked={vm.bridges.nfcEnabled}
                onChange={(e) => updateBridge('nfcEnabled', e.target.checked)}
                className="h-4 w-4 accent-blue-600 cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={vm.bridges.nfcTagUid}
                onChange={(e) => updateBridge('nfcTagUid', e.target.value)}
                className="flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
              <button
                onClick={() => onLogEvent(`Simulated NFC tap with UID ${vm.bridges.nfcTagUid}`)}
                disabled={!vm.bridges.nfcEnabled}
                className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Tap Tag
              </button>
            </div>
          </div>

          <div className="rounded-md border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                <Fingerprint className="h-4 w-4 text-blue-500" />
                Biometric Fingerprint HAL
              </div>
              <input
                type="checkbox"
                checked={vm.bridges.fingerprintEnrolled}
                onChange={(e) => updateBridge('fingerprintEnrolled', e.target.checked)}
                className="h-4 w-4 accent-blue-600 cursor-pointer"
              />
            </div>
            <button
              onClick={() => onLogEvent('Sent valid biometric fingerprint match event to guest HAL')}
              disabled={!vm.bridges.fingerprintEnrolled}
              className="rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              Simulate Touch Match
            </button>
          </div>

          <div className="flex items-center justify-between rounded-md border border-slate-200 dark:border-slate-800 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
              <Camera className="h-4 w-4 text-blue-500" />
              Windows DirectShow Webcam Passthrough
            </div>
            <input
              type="checkbox"
              checked={vm.bridges.cameraPassthrough}
              onChange={(e) => {
                updateBridge('cameraPassthrough', e.target.checked);
                onLogEvent(`Webcam passthrough ${e.target.checked ? 'enabled' : 'disabled'}`);
              }}
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between rounded-md border border-slate-200 dark:border-slate-800 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
              <Bluetooth className="h-4 w-4 text-blue-500" />
              USB Bluetooth HCI Passthrough
            </div>
            <input
              type="checkbox"
              checked={vm.bridges.bluetoothEnabled}
              onChange={(e) => {
                updateBridge('bluetoothEnabled', e.target.checked);
                onLogEvent(`Bluetooth HCI passthrough ${e.target.checked ? 'enabled' : 'disabled'}`);
              }}
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
