export type FirmwareFormat = 'qcow2' | 'iso' | 'tar.md5' | 'tgz' | 'zip' | 'raw';

export type QemuMachineType = 'q35' | 'pc-i440fx';
export type QemuAccelType = 'whpx' | 'tcg' | 'aehd';
export type QemuCpuModel = 'qemu64' | 'Haswell-v4' | 'EPYC-Milan' | 'max';
export type QemuVgaDevice = 'virtio-gpu-gl-pci' | 'virtio-vga-gl' | 'qxl-vga' | 'std';
export type QtDisplayBackend = 'qt-gl-angle' | 'sdl-gl' | 'gtk-gl' | 'vnc';
export type WindowsAudioBackend = 'wasapi' | 'dsound' | 'none';
export type NetworkAdapterModel = 'virtio-net-pci' | 'e1000';
export type BiosMode = 'ovmf-uefi' | 'seabios';

export type BezelTheme =
  | 'modern-qt'
  | 'lollipop-5'
  | 'holo-4'
  | 'honeycomb-3'
  | 'gingerbread-2';

export type FoldablePosture = 'flat' | 'flex' | 'closed';

export type VmPowerState = 'stopped' | 'booting' | 'running' | 'paused';

export interface QemuX86Config {
  machine: QemuMachineType;
  accel: QemuAccelType;
  cpuModel: QemuCpuModel;
  smpCores: number;
  ramMb: number;
  vga: QemuVgaDevice;
  displayBackend: QtDisplayBackend;
  audioBackend: WindowsAudioBackend;
  networkModel: NetworkAdapterModel;
  adbPort: number;
  sshPort: number;
  biosMode: BiosMode;
  usbTablet: boolean;
  resolution: '1280x720' | '1600x900' | '1920x1080' | '1080x2400';
}

export interface AEmulatorBridges {
  emulatedBinder: boolean;
  glBridgeD3D12: boolean;
  nmeaGpsEnabled: boolean;
  gpsLat: number;
  gpsLon: number;
  gpsAltitudeM: number;
  nfcEnabled: boolean;
  nfcTagUid: string;
  bluetoothEnabled: boolean;
  cameraPassthrough: boolean;
  fingerprintEnrolled: boolean;
}

export interface VmSnapshot {
  id: string;
  name: string;
  createdAt: string;
  ramStateMb: number;
}

export type AvdSkinCutout = 'none' | 'punch-hole' | 'notch' | 'bezel-camera' | 'round';

export interface AvdSkinProfile {
  id: string;
  name: string;
  manufacturer: string;
  width: number;
  height: number;
  densityDpi: number;
  cornerRadiusPx: number;
  bezelThicknessPx: number;
  cutout: AvdSkinCutout;
  hasHardwareKeys: boolean;
  isRound?: boolean;
  isCustom?: boolean;
  rawLayoutText: string;
}

export interface VmProfile {
  id: string;
  name: string;
  guestOs: string;
  androidApiLevel: number;
  firmwareFormat: FirmwareFormat;
  imagePath: string;
  diskSizeGb: number;
  bezelTheme: BezelTheme;
  avdSkinId: string;
  posture: FoldablePosture;
  qemu: QemuX86Config;
  bridges: AEmulatorBridges;
  snapshots: VmSnapshot[];
}

export type WorkspaceTab = 'emulator' | 'avd-skins' | 'hardware' | 'bridges' | 'qt-source';

export interface QtSourceFile {
  path: string;
  language: 'cpp' | 'cmake' | 'qss' | 'powershell' | 'markdown';
  summary: string;
  content: string;
}
