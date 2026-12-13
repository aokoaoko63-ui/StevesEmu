import { AvdSkinProfile, BezelTheme, QemuX86Config, VmProfile } from '../types/emulator';

export const DEFAULT_VM_PROFILES: VmProfile[] = [
  {
    id: 'vm-android14-x86_64',
    name: 'Android 14 GSI (x86_64)',
    guestOs: 'Android-x86 14 (AEmulator+ Kernel)',
    androidApiLevel: 34,
    firmwareFormat: 'qcow2',
    imagePath: 'C:\\StevesEmulator\\images\\android14_gsi_x86_64.qcow2',
    diskSizeGb: 32,
    bezelTheme: 'modern-qt',
    avdSkinId: 'pixel_8_pro',
    posture: 'flat',
    qemu: {
      machine: 'q35',
      accel: 'whpx',
      cpuModel: 'Haswell-v4',
      smpCores: 4,
      ramMb: 4096,
      vga: 'virtio-gpu-gl-pci',
      displayBackend: 'qt-gl-angle',
      audioBackend: 'wasapi',
      networkModel: 'virtio-net-pci',
      adbPort: 5555,
      sshPort: 2222,
      biosMode: 'ovmf-uefi',
      usbTablet: true,
      resolution: '1600x900',
    },
    bridges: {
      emulatedBinder: true,
      glBridgeD3D12: true,
      nmeaGpsEnabled: true,
      gpsLat: 47.6062,
      gpsLon: -122.3321,
      gpsAltitudeM: 54,
      nfcEnabled: true,
      nfcTagUid: '04:A2:7F:1B:9C:40:80',
      bluetoothEnabled: true,
      cameraPassthrough: true,
      fingerprintEnrolled: true,
    },
    snapshots: [
      {
        id: 'snap-clean-boot',
        name: 'Clean First Boot (GSI)',
        createdAt: '2026-12-10 14:22',
        ramStateMb: 1420,
      },
      {
        id: 'snap-gl-bench',
        name: 'ANGLE D3D12 GL Verified',
        createdAt: '2026-12-12 09:15',
        ramStateMb: 1890,
      },
    ],
  },
  {
    id: 'vm-kitkat-44-x86',
    name: 'Android 4.4.4 KitKat (Holo)',
    guestOs: 'Android-x86 4.4-r5 (Legacy QEMU)',
    androidApiLevel: 19,
    firmwareFormat: 'iso',
    imagePath: 'C:\\StevesEmulator\\images\\android-x86-4.4-r5.iso',
    diskSizeGb: 8,
    bezelTheme: 'holo-4',
    avdSkinId: 'nexus_5',
    posture: 'flat',
    qemu: {
      machine: 'pc-i440fx',
      accel: 'tcg',
      cpuModel: 'qemu64',
      smpCores: 2,
      ramMb: 2048,
      vga: 'virtio-vga-gl',
      displayBackend: 'qt-gl-angle',
      audioBackend: 'wasapi',
      networkModel: 'e1000',
      adbPort: 5557,
      sshPort: 2224,
      biosMode: 'seabios',
      usbTablet: true,
      resolution: '1280x720',
    },
    bridges: {
      emulatedBinder: true,
      glBridgeD3D12: true,
      nmeaGpsEnabled: true,
      gpsLat: 37.422,
      gpsLon: -122.0841,
      gpsAltitudeM: 18,
      nfcEnabled: false,
      nfcTagUid: '04:10:88:22:3F:A1:09',
      bluetoothEnabled: false,
      cameraPassthrough: false,
      fingerprintEnrolled: false,
    },
    snapshots: [
      {
        id: 'snap-holo-home',
        name: 'Holo Launcher Idle',
        createdAt: '2026-12-08 18:04',
        ramStateMb: 640,
      },
    ],
  },
  {
    id: 'vm-gingerbread-23',
    name: 'Android 2.3.7 Gingerbread',
    guestOs: 'AEmulator+ Legacy x86 Firmware',
    androidApiLevel: 10,
    firmwareFormat: 'tar.md5',
    imagePath: 'C:\\StevesEmulator\\firmware\\gingerbread_237_x86.tar.md5',
    diskSizeGb: 4,
    bezelTheme: 'gingerbread-2',
    avdSkinId: 'nexus_s_legacy',
    posture: 'flat',
    qemu: {
      machine: 'pc-i440fx',
      accel: 'tcg',
      cpuModel: 'qemu64',
      smpCores: 1,
      ramMb: 1024,
      vga: 'std',
      displayBackend: 'sdl-gl',
      audioBackend: 'dsound',
      networkModel: 'e1000',
      adbPort: 5559,
      sshPort: 2226,
      biosMode: 'seabios',
      usbTablet: true,
      resolution: '1280x720',
    },
    bridges: {
      emulatedBinder: true,
      glBridgeD3D12: false,
      nmeaGpsEnabled: true,
      gpsLat: 51.5074,
      gpsLon: -0.1278,
      gpsAltitudeM: 11,
      nfcEnabled: false,
      nfcTagUid: '04:00:00:00:00:00:01',
      bluetoothEnabled: false,
      cameraPassthrough: false,
      fingerprintEnrolled: false,
    },
    snapshots: [],
  },
  {
    id: 'vm-foldable-lollipop',
    name: 'Android 5.1 Foldable Testbed',
    guestOs: 'AEmulator+ x86_64 Material',
    androidApiLevel: 22,
    firmwareFormat: 'tgz',
    imagePath: 'C:\\StevesEmulator\\firmware\\lollipop_x86_64_factory.tgz',
    diskSizeGb: 16,
    bezelTheme: 'lollipop-5',
    avdSkinId: 'pixel_fold',
    posture: 'flex',
    qemu: {
      machine: 'q35',
      accel: 'whpx',
      cpuModel: 'EPYC-Milan',
      smpCores: 4,
      ramMb: 3072,
      vga: 'virtio-gpu-gl-pci',
      displayBackend: 'qt-gl-angle',
      audioBackend: 'wasapi',
      networkModel: 'virtio-net-pci',
      adbPort: 5561,
      sshPort: 2228,
      biosMode: 'ovmf-uefi',
      usbTablet: true,
      resolution: '1080x2400',
    },
    bridges: {
      emulatedBinder: true,
      glBridgeD3D12: true,
      nmeaGpsEnabled: true,
      gpsLat: 35.6762,
      gpsLon: 139.6503,
      gpsAltitudeM: 40,
      nfcEnabled: true,
      nfcTagUid: '04:5E:91:C0:33:12:4A',
      bluetoothEnabled: true,
      cameraPassthrough: true,
      fingerprintEnrolled: true,
    },
    snapshots: [],
  },
];

export const BEZEL_THEME_LABELS: Record<BezelTheme, { label: string; era: string; navStyle: string }> = {
  'modern-qt': {
    label: 'Modern Qt6 Fluent',
    era: 'Windows 11 / Android 14',
    navStyle: 'Gesture pill & crisp chamfered bezel',
  },
  'lollipop-5': {
    label: 'Lollipop 5.x Material',
    era: '2014 Material Nav',
    navStyle: 'Triangle · Circle · Square',
  },
  'holo-4': {
    label: 'Holo 4.x Dark',
    era: '2011–2013 Ice Cream / KitKat',
    navStyle: 'Cyan accent · Classic soft keys',
  },
  'honeycomb-3': {
    label: 'Honeycomb 3.x Tablet',
    era: '2011 Holographic Blue',
    navStyle: 'Corner system bar & status dock',
  },
  'gingerbread-2': {
    label: 'Gingerbread 2.x',
    era: '2010 Capacitive Hardware Keys',
    navStyle: 'Menu · Home · Back · Search',
  },
};

export function buildQemuArgs(vm: VmProfile, avdSkin?: AvdSkinProfile): string[] {
  const q: QemuX86Config = vm.qemu;
  const args: string[] = [
    'qemu-system-x86_64.exe',
    '-name',
    `"${vm.name}"`,
    '-machine',
    `${q.machine},accel=${q.accel}${q.accel === 'whpx' ? ',kernel-irqchip=off' : ''}`,
    '-cpu',
    q.cpuModel,
    '-smp',
    `cores=${q.smpCores},threads=1,sockets=1`,
    '-m',
    `${q.ramMb}M`,
  ];

  if (q.biosMode === 'ovmf-uefi') {
    args.push('-bios', 'C:\\StevesEmulator\\firmware\\OVMF_CODE.fd');
  }

  if (vm.firmwareFormat === 'iso') {
    args.push('-cdrom', `"${vm.imagePath}"`, '-boot', 'd');
  } else {
    const driveFmt = vm.firmwareFormat === 'qcow2' ? 'qcow2' : 'raw';
    args.push(
      '-drive',
      `file="${vm.imagePath}",if=virtio,format=${driveFmt},cache=writeback`
    );
  }

  if (q.vga === 'virtio-gpu-gl-pci' || q.vga === 'virtio-vga-gl') {
    const resSuffix = avdSkin ? `,xres=${avdSkin.width},yres=${avdSkin.height}` : '';
    args.push('-device', `${q.vga}${resSuffix}`);
  } else {
    args.push('-vga', q.vga);
  }

  if (q.displayBackend === 'qt-gl-angle') {
    args.push('-display', 'sdl,gl=es');
  } else if (q.displayBackend === 'sdl-gl') {
    args.push('-display', 'sdl,gl=on');
  } else if (q.displayBackend === 'gtk-gl') {
    args.push('-display', 'gtk,gl=on');
  } else {
    args.push('-display', 'vnc=127.0.0.1:0');
  }

  if (q.audioBackend !== 'none') {
    args.push('-audiodev', `${q.audioBackend},id=snd0`, '-device', 'intel-hda', '-device', 'hda-duplex,audiodev=snd0');
  }

  args.push(
    '-netdev',
    `user,id=net0,hostfwd=tcp::${q.adbPort}-:5555,hostfwd=tcp::${q.sshPort}-:22`,
    '-device',
    `${q.networkModel},netdev=net0`
  );

  if (q.usbTablet) {
    args.push('-usb', '-device', 'usb-tablet');
  }

  if (vm.bridges.emulatedBinder) {
    args.push('-chardev', 'pipe,id=aemubinder,path=\\\\.\\pipe\\steves_aemu_binder');
    args.push('-device', 'virtserialport,chardev=aemubinder,name=com.aemuplus.binder');
  }

  if (vm.bridges.nmeaGpsEnabled) {
    args.push('-chardev', 'pipe,id=aemugps,path=\\\\.\\pipe\\steves_aemu_nmea');
    args.push('-device', 'virtserialport,chardev=aemugps,name=com.aemuplus.nmea');
  }

  if (vm.bridges.glBridgeD3D12) {
    args.push('-fw_cfg', 'name=opt/aemuplus/gl_bridge,string=angle_d3d12');
  }

  if (avdSkin && avdSkin.id !== 'desktop_frameless') {
    args.push(
      '-fw_cfg',
      `name=opt/aemuplus/avd_skin,string=${avdSkin.id}:${avdSkin.width}x${avdSkin.height}@${avdSkin.densityDpi}dpi`
    );
  }

  args.push('-qmp', 'tcp:127.0.0.1:4444,server,nowait');
  return args;
}

export function buildQemuCommandLine(vm: VmProfile, avdSkin?: AvdSkinProfile): string {
  return buildQemuArgs(vm, avdSkin).join(' ');
}

export function buildWindowsBatScript(vm: VmProfile, avdSkin?: AvdSkinProfile): string {
  const args = buildQemuArgs(vm, avdSkin);
  const exe = args[0];
  const rest: string[] = [];
  for (let i = 1; i < args.length; i++) {
    if (args[i].startsWith('-') && i + 1 < args.length && !args[i + 1].startsWith('-')) {
      rest.push(`  ${args[i]} ${args[i + 1]} ^`);
      i++;
    } else {
      rest.push(`  ${args[i]} ^`);
    }
  }
  const last = rest[rest.length - 1];
  if (last) {
    rest[rest.length - 1] = last.replace(/ \^$/, '');
  }
  return [
    '@echo off',
    `REM Steve's Emulator — AEmulator+ x86_64 Windows Launcher`,
    `REM Profile: ${vm.name} (${vm.guestOs})`,
    'setlocal',
    'set QEMU_DIR=C:\\StevesEmulator\\qemu-x86_64',
    'set PATH=%QEMU_DIR%;%PATH%',
    vm.bridges.glBridgeD3D12 ? 'set ANGLE_DEFAULT_PLATFORM=d3d12' : 'REM Software GL fallback active',
    '',
    `"%QEMU_DIR%\\${exe}" ^`,
    ...rest,
    '',
    'endlocal',
  ].join('\n');
}
