import React, { useState } from 'react';
import { Check, Copy, Download, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  AvdSkinProfile,
  BiosMode,
  FirmwareFormat,
  NetworkAdapterModel,
  QemuAccelType,
  QemuCpuModel,
  QemuMachineType,
  QemuVgaDevice,
  QtDisplayBackend,
  VmProfile,
  WindowsAudioBackend,
} from '../types/emulator';
import { buildQemuCommandLine, buildWindowsBatScript } from '../data/presets';

interface HardwareQemuPanelProps {
  vm: VmProfile;
  activeSkin: AvdSkinProfile;
  onUpdateVm: (updated: VmProfile) => void;
  onLogEvent: (msg: string) => void;
}

export const HardwareQemuPanel: React.FC<HardwareQemuPanelProps> = ({
  vm,
  activeSkin,
  onUpdateVm,
  onLogEvent,
}) => {
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [snapshotName, setSnapshotName] = useState('');

  const cmdLine = buildQemuCommandLine(vm, activeSkin);
  const batScript = buildWindowsBatScript(vm, activeSkin);

  const updateQemu = <K extends keyof VmProfile['qemu']>(
    key: K,
    value: VmProfile['qemu'][K]
  ) => {
    onUpdateVm({
      ...vm,
      qemu: {
        ...vm.qemu,
        [key]: value,
      },
    });
  };

  const handleCopyCommand = async () => {
    await navigator.clipboard.writeText(cmdLine);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
    onLogEvent('Copied qemu-system-x86_64.exe command line to clipboard');
  };

  const handleDownloadBat = () => {
    const blob = new Blob([batScript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${vm.id}_launch.bat`;
    a.click();
    URL.revokeObjectURL(url);
    onLogEvent(`Exported Windows batch launcher ${vm.id}_launch.bat`);
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const label = snapshotName.trim() || `Snapshot ${vm.snapshots.length + 1}`;
    const newSnap = {
      id: `snap-${Date.now()}`,
      name: label,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      ramStateMb: Math.round(vm.qemu.ramMb * 0.45),
    };
    onUpdateVm({
      ...vm,
      snapshots: [newSnap, ...vm.snapshots],
    });
    setSnapshotName('');
    onLogEvent(`Saved VM snapshot "${label}"`);
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Firmware & Guest Identity */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
        <div>
          <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            Firmware Image &amp; Target OS
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Supports AEmulator+ formats (.qcow2, .iso, Odin .tar.md5, factory .tgz, recovery .zip, raw .img).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Machine Name</span>
            <input
              type="text"
              value={vm.name}
              onChange={(e) => onUpdateVm({ ...vm, name: e.target.value })}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Guest OS Label</span>
            <input
              type="text"
              value={vm.guestOs}
              onChange={(e) => onUpdateVm({ ...vm, guestOs: e.target.value })}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Firmware Format</span>
            <select
              value={vm.firmwareFormat}
              onChange={(e) => onUpdateVm({ ...vm, firmwareFormat: e.target.value as FirmwareFormat })}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="qcow2">QEMU Copy-On-Write (.qcow2)</option>
              <option value="iso">Bootable ISO (.iso)</option>
              <option value="tar.md5">Samsung Odin (.tar.md5)</option>
              <option value="tgz">Factory Archive (.tgz)</option>
              <option value="zip">Recovery / OTA (.zip)</option>
              <option value="raw">Raw Disk Image (.img)</option>
            </select>
          </label>

          <label className="space-y-1.5 md:col-span-2">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Windows Image Path</span>
            <input
              type="text"
              value={vm.imagePath}
              onChange={(e) => onUpdateVm({ ...vm, imagePath: e.target.value })}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Virtual Disk Size ({vm.diskSizeGb} GB)
            </span>
            <input
              type="range"
              min={4}
              max={128}
              step={4}
              value={vm.diskSizeGb}
              onChange={(e) => onUpdateVm({ ...vm, diskSizeGb: Number(e.target.value) })}
              className="w-full accent-blue-600 cursor-pointer mt-2"
            />
          </label>
        </div>
      </section>

      {/* Section 2: QEMU x86_64 Compute & Virtualization */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
        <div>
          <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            QEMU x86_64 Architecture &amp; Windows Acceleration
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure Windows Hypervisor Platform (WHPX), AEHD, or cross-platform TCG JIT instruction translation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Accelerator</span>
            <select
              value={vm.qemu.accel}
              onChange={(e) => updateQemu('accel', e.target.value as QemuAccelType)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="whpx">WHPX (Windows Hypervisor Platform)</option>
              <option value="aehd">AEHD (Android Hypervisor Driver)</option>
              <option value="tcg">TCG (QEMU Software JIT x86_64)</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Machine Chipset</span>
            <select
              value={vm.qemu.machine}
              onChange={(e) => updateQemu('machine', e.target.value as QemuMachineType)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="q35">Q35 (PCIe + AHCI Modern)</option>
              <option value="pc-i440fx">i440FX (Legacy PC Compatibility)</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">x86_64 CPU Model</span>
            <select
              value={vm.qemu.cpuModel}
              onChange={(e) => updateQemu('cpuModel', e.target.value as QemuCpuModel)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="Haswell-v4">Haswell-v4 (AVX2 / BMI2)</option>
              <option value="EPYC-Milan">AMD EPYC-Milan</option>
              <option value="qemu64">qemu64 (Universal x86_64)</option>
              <option value="max">max (All Supported Features)</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              vCPU Cores ({vm.qemu.smpCores})
            </span>
            <input
              type="range"
              min={1}
              max={16}
              step={1}
              value={vm.qemu.smpCores}
              onChange={(e) => updateQemu('smpCores', Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer mt-2"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Guest Memory ({vm.qemu.ramMb} MB)
            </span>
            <input
              type="range"
              min={512}
              max={16384}
              step={512}
              value={vm.qemu.ramMb}
              onChange={(e) => updateQemu('ramMb', Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer mt-2"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">System Firmware</span>
            <select
              value={vm.qemu.biosMode}
              onChange={(e) => updateQemu('biosMode', e.target.value as BiosMode)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="ovmf-uefi">OVMF UEFI x86_64</option>
              <option value="seabios">SeaBIOS Legacy</option>
            </select>
          </label>
        </div>
      </section>

      {/* Section 3: Graphics, Audio & Network */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
        <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
          Graphics, Audio &amp; Network Devices
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">GPU Device</span>
            <select
              value={vm.qemu.vga}
              onChange={(e) => updateQemu('vga', e.target.value as QemuVgaDevice)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="virtio-gpu-gl-pci">VirtIO-GPU GL PCI</option>
              <option value="virtio-vga-gl">VirtIO-VGA GL</option>
              <option value="qxl-vga">QXL Paravirtual VGA</option>
              <option value="std">Standard Bochs VGA</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Qt6 Display Backend</span>
            <select
              value={vm.qemu.displayBackend}
              onChange={(e) => updateQemu('displayBackend', e.target.value as QtDisplayBackend)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="qt-gl-angle">Qt6 OpenGL / ANGLE D3D12</option>
              <option value="sdl-gl">SDL2 OpenGL</option>
              <option value="gtk-gl">GTK3 OpenGL</option>
              <option value="vnc">VNC Loopback</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Windows Audio</span>
            <select
              value={vm.qemu.audioBackend}
              onChange={(e) => updateQemu('audioBackend', e.target.value as WindowsAudioBackend)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="wasapi">Windows WASAPI (Low Latency)</option>
              <option value="dsound">DirectSound Legacy</option>
              <option value="none">Disabled</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Network Adapter</span>
            <select
              value={vm.qemu.networkModel}
              onChange={(e) => updateQemu('networkModel', e.target.value as NetworkAdapterModel)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="virtio-net-pci">VirtIO Net PCI</option>
              <option value="e1000">Intel e1000 Gigabit</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Host ADB Port</span>
            <input
              type="number"
              min={1024}
              max={65535}
              value={vm.qemu.adbPort}
              onChange={(e) => updateQemu('adbPort', Number(e.target.value) || 5555)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Host SSH Port</span>
            <input
              type="number"
              min={1024}
              max={65535}
              value={vm.qemu.sshPort}
              onChange={(e) => updateQemu('sshPort', Number(e.target.value) || 2222)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>
      </section>

      {/* Section 4: Generated QEMU x86_64 Command Line */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
              Generated Windows QEMU Invocation
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Synchronized live with the Qt6 QemuProcessController C++ runtime.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyCommand}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCmd ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCmd ? 'Copied' : 'Copy Command'}
            </button>
            <button
              onClick={handleDownloadBat}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download .bat
            </button>
          </div>
        </div>

        <pre className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080B11] p-3.5 text-xs font-mono text-slate-800 dark:text-slate-200 overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
          {cmdLine}
        </pre>
      </section>

      {/* Section 5: Snapshots */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            QCOW2 &amp; QMP Snapshots
          </h3>
          <form onSubmit={handleSaveSnapshot} className="flex items-center gap-2">
            <input
              type="text"
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
              placeholder="Snapshot label..."
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 dark:bg-slate-800 border border-slate-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Snapshot
            </button>
          </form>
        </div>

        {vm.snapshots.length === 0 ? (
          <p className="text-xs text-slate-500">No snapshots saved for this machine yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
            {vm.snapshots.map((snap) => (
              <div key={snap.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">{snap.name}</div>
                  <div className="text-slate-500 tabular-nums mt-0.5">
                    {snap.createdAt} · {snap.ramStateMb} MB RAM state
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onLogEvent(`Restored snapshot "${snap.name}" via QMP loadvm`)}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restore
                  </button>
                  <button
                    onClick={() => {
                      onUpdateVm({
                        ...vm,
                        snapshots: vm.snapshots.filter((s) => s.id !== snap.id),
                      });
                      onLogEvent(`Deleted snapshot "${snap.name}"`);
                    }}
                    className="p-1.5 rounded text-slate-400 hover:text-red-500 cursor-pointer"
                    title="Delete Snapshot"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
