import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Download, Moon, Sun } from 'lucide-react';
import {
  AvdSkinProfile,
  BezelTheme,
  FirmwareFormat,
  FoldablePosture,
  VmPowerState,
  VmProfile,
  WorkspaceTab,
} from './types/emulator';
import {
  BEZEL_THEME_LABELS,
  buildWindowsBatScript,
  DEFAULT_VM_PROFILES,
} from './data/presets';
import { BUILTIN_AVD_SKINS } from './data/avdSkins';
import { generateQt6WindowsSources } from './data/qtSourceGenerator';
import { VmSidebar } from './components/VmSidebar';
import { EmulatorViewport } from './components/EmulatorViewport';
import { AvdSkinManager } from './components/AvdSkinManager';
import { HardwareQemuPanel } from './components/HardwareQemuPanel';
import { BridgesSensorsPanel } from './components/BridgesSensorsPanel';
import { QtSourceStudio } from './components/QtSourceStudio';

const STORAGE_KEY = 'steves_emulator_vms_v1';
const CUSTOM_SKINS_KEY = 'steves_emulator_avd_skins_v1';
const THEME_KEY = 'steves_emulator_theme_v1';

function detectFirmwareFormat(fileName: string): FirmwareFormat {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.qcow2')) return 'qcow2';
  if (lower.endsWith('.iso')) return 'iso';
  if (lower.endsWith('.tar.md5')) return 'tar.md5';
  if (lower.endsWith('.tgz') || lower.endsWith('.tar.gz')) return 'tgz';
  if (lower.endsWith('.zip')) return 'zip';
  return 'raw';
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved ? saved === 'dark' : true;
  });

  const [vms, setVms] = useState<VmProfile[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as VmProfile[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return DEFAULT_VM_PROFILES;
  });

  const [customSkins, setCustomSkins] = useState<AvdSkinProfile[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_SKINS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AvdSkinProfile[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [];
  });

  const allSkins = [...BUILTIN_AVD_SKINS, ...customSkins];

  const [activeVmId, setActiveVmId] = useState<string>(() => vms[0]?.id ?? DEFAULT_VM_PROFILES[0].id);
  const [runningVmId, setRunningVmId] = useState<string | null>(null);
  const [powerState, setPowerState] = useState<VmPowerState>('stopped');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('emulator');
  const [searchQuery, setSearchQuery] = useState('');
  const [bootLines, setBootLines] = useState<string[]>([]);
  const [eventLog, setEventLog] = useState<string[]>([
    "Initialized Steve's Emulator Windows x86_64 studio (AEmulator+ base)",
  ]);

  const bootTimersRef = useRef<number[]>([]);

  const activeVm = vms.find((v) => v.id === activeVmId) ?? vms[0];
  const activeSkin =
    allSkins.find((s) => s.id === activeVm.avdSkinId) ?? BUILTIN_AVD_SKINS[0];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vms));
  }, [vms]);

  useEffect(() => {
    localStorage.setItem(CUSTOM_SKINS_KEY, JSON.stringify(customSkins));
  }, [customSkins]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    return () => {
      bootTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const appendLog = (msg: string) => {
    const ts = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setEventLog((prev) => [`[${ts}] ${msg}`, ...prev.slice(0, 49)]);
  };

  const clearBootTimers = () => {
    bootTimersRef.current.forEach((id) => window.clearTimeout(id));
    bootTimersRef.current = [];
  };

  const startVm = (targetVm: VmProfile) => {
    clearBootTimers();
    setRunningVmId(targetVm.id);
    setPowerState('booting');
    setBootLines([]);
    appendLog(`Booting ${targetVm.name} (${targetVm.qemu.accel.toUpperCase()}, ${targetVm.qemu.smpCores} vCPU)`);

    const stagedBoot = [
      `[0.00] QEMU x86_64: machine=${targetVm.qemu.machine} accel=${targetVm.qemu.accel} cpu=${targetVm.qemu.cpuModel}`,
      `[0.18] Firmware: ${targetVm.qemu.biosMode === 'ovmf-uefi' ? 'OVMF UEFI x86_64' : 'SeaBIOS'} initializing ${targetVm.qemu.ramMb} MiB RAM`,
      `[0.45] Mounting ${targetVm.firmwareFormat.toUpperCase()} -> ${targetVm.imagePath}`,
      `[0.82] Linux 6.6.30-aemuplus-x86_64 SMP (${targetVm.qemu.smpCores} cores) mounted rootfs`,
      targetVm.bridges.emulatedBinder
        ? '[1.15] AEmulator+ Binder: Named Pipe \\\\.\\pipe\\steves_aemu_binder attached'
        : '[1.15] Kernel Binder: /dev/binder active',
      targetVm.bridges.glBridgeD3D12
        ? '[1.48] GL Bridge: ANGLE Direct3D 12 pipeline bound to QOpenGLWidget'
        : '[1.48] Graphics: Software rasterizer active',
      `[1.85] SurfaceFlinger & SystemUI ready (${targetVm.qemu.resolution})`,
    ];

    stagedBoot.forEach((line, idx) => {
      const timer = window.setTimeout(() => {
        setBootLines((prev) => [...prev, line]);
        if (idx === stagedBoot.length - 1) {
          setPowerState('running');
          appendLog(`${targetVm.name} reached interactive desktop`);
        }
      }, idx * 280);
      bootTimersRef.current.push(timer);
    });
  };

  const handleStopVm = () => {
    clearBootTimers();
    setPowerState('stopped');
    setRunningVmId(null);
    setBootLines([]);
    appendLog(`Shut down ${activeVm.name} via QMP system_powerdown`);
  };

  const handlePauseToggle = () => {
    if (powerState === 'running') {
      setPowerState('paused');
      appendLog(`Paused ${activeVm.name} via QMP stop`);
    } else if (powerState === 'paused') {
      setPowerState('running');
      appendLog(`Resumed ${activeVm.name} via QMP cont`);
    }
  };

  const handleResetVm = () => {
    appendLog(`Resetting ${activeVm.name} via QMP system_reset`);
    startVm(activeVm);
  };

  const handleSelectVm = (id: string) => {
    if (id !== runningVmId && powerState !== 'stopped') {
      clearBootTimers();
      setPowerState('stopped');
      setRunningVmId(null);
      setBootLines([]);
    }
    setActiveVmId(id);
  };

  const handleUpdateVm = (updated: VmProfile) => {
    setVms((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
  };

  const handleCreateNewVm = () => {
    const index = vms.length + 1;
    const newVm: VmProfile = {
      ...DEFAULT_VM_PROFILES[0],
      id: `vm-custom-${Date.now()}`,
      name: `Custom x86_64 VM ${index}`,
      guestOs: 'Android-x86 14 Custom',
      imagePath: `C:\\StevesEmulator\\images\\custom_vm_${index}.qcow2`,
      snapshots: [],
    };
    setVms((prev) => [newVm, ...prev]);
    handleSelectVm(newVm.id);
    setActiveTab('hardware');
    appendLog(`Created new x86_64 VM profile "${newVm.name}"`);
  };

  const handleImportFirmwareFile = (fileName: string, sizeBytes: number) => {
    const fmt = detectFirmwareFormat(fileName);
    const sizeGb = Math.max(4, Math.ceil(sizeBytes / (1024 * 1024 * 1024)) || 8);
    const cleanName = fileName.replace(/\.[^/.]+$/, '');
    const importedVm: VmProfile = {
      ...DEFAULT_VM_PROFILES[0],
      id: `vm-import-${Date.now()}`,
      name: cleanName,
      guestOs: `Imported ${fmt.toUpperCase()} Firmware`,
      firmwareFormat: fmt,
      imagePath: `C:\\StevesEmulator\\imports\\${fileName}`,
      diskSizeGb: sizeGb,
      bezelTheme: fmt === 'tar.md5' ? 'holo-4' : 'modern-qt',
      snapshots: [],
    };
    setVms((prev) => [importedVm, ...prev]);
    handleSelectVm(importedVm.id);
    setActiveTab('emulator');
    appendLog(`Imported ${fileName} (${fmt.toUpperCase()}) as new x86_64 machine`);
  };

  const handleCloneVm = (id: string) => {
    const source = vms.find((v) => v.id === id);
    if (!source) return;
    const clone: VmProfile = {
      ...source,
      id: `vm-clone-${Date.now()}`,
      name: `${source.name} (Copy)`,
      snapshots: [...source.snapshots],
    };
    setVms((prev) => [clone, ...prev]);
    handleSelectVm(clone.id);
    appendLog(`Cloned "${source.name}"`);
  };

  const handleDeleteVm = (id: string) => {
    if (vms.length <= 1) return;
    const target = vms.find((v) => v.id === id);
    const remaining = vms.filter((v) => v.id !== id);
    setVms(remaining);
    if (activeVmId === id) {
      handleSelectVm(remaining[0].id);
    }
    if (target) {
      appendLog(`Removed VM "${target.name}"`);
    }
  };

  const handleExportQt6Zip = async () => {
    const zip = new JSZip();
    const sources = generateQt6WindowsSources(activeVm, activeSkin);
    for (const file of sources) {
      zip.file(file.path, file.content);
    }
    zip.file(`profiles/${activeVm.id}.bat`, buildWindowsBatScript(activeVm, activeSkin));
    zip.file(
      'resources/resources.qrc',
      `<RCC>\n  <qresource prefix="/styles">\n    <file alias="steves_emulator.qss">steves_emulator.qss</file>\n  </qresource>\n</RCC>\n`
    );
    zip.file(
      'README_WINDOWS.md',
      [
        "# Steve's Emulator (Windows x86_64 Qt6 Port)",
        '',
        'Based on AEmulator-Plus QEMU architecture with x86_64 support and a Qt 6.8 Fluent interface.',
        '',
        '## Requirements',
        '- Windows 10 / 11 (x86_64) with WHPX enabled (or TCG fallback)',
        '- Qt 6.5+ (MSVC 2022 64-bit)',
        '- CMake 3.24+',
        '- QEMU for Windows x86_64 (`qemu-system-x86_64.exe`) placed in `qemu-x86_64/`',
        '',
        '## Build',
        '```powershell',
        '.\\build_windows.ps1',
        '```',
      ].join('\n')
    );

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'StevesEmulator-Qt6-Win64-Source.zip';
    a.click();
    URL.revokeObjectURL(url);
    appendLog('Exported StevesEmulator-Qt6-Win64-Source.zip');
  };

  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'emulator', label: 'Emulator' },
    { id: 'avd-skins', label: 'AVD Skins' },
    { id: 'hardware', label: 'Hardware & QEMU' },
    { id: 'bridges', label: 'Sensors & Bridges' },
    { id: 'qt-source', label: 'Qt6 Source' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="flex items-center justify-between gap-8 px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E131D]">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('emulator');
          }}
          className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          Steve&apos;s Emulator
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`py-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-blue-600 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            onClick={handleExportQt6Zip}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export Qt6 ZIP
          </button>
        </div>
      </header>

      {/* Workspace Body */}
      <div className="flex-1 flex flex-col lg:flex-row">
        <VmSidebar
          vms={vms}
          activeVmId={activeVm.id}
          runningVmId={runningVmId}
          powerState={powerState}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectVm={handleSelectVm}
          onCreateNewVm={handleCreateNewVm}
          onImportFirmwareFile={handleImportFirmwareFile}
          onCloneVm={handleCloneVm}
          onDeleteVm={handleDeleteVm}
        />

        <main className="flex-1 min-w-0 flex flex-col">
          {/* Sub-Toolbar: Unboxed Metadata & Qt6 Style Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-[#0E131D]/60">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-slate-100">{activeVm.name}</span>
              <span aria-hidden="true">·</span>
              <span>Windows x86_64</span>
              <span aria-hidden="true">·</span>
              <span>{activeVm.qemu.accel.toUpperCase()}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activeVm.qemu.smpCores} Cores / {activeVm.qemu.ramMb} MB</span>
              <span aria-hidden="true">·</span>
              <span>{activeSkin.name}</span>
              <span aria-hidden="true">·</span>
              <span>{BEZEL_THEME_LABELS[activeVm.bezelTheme].label}</span>
            </div>

            <button
              onClick={() => setDarkMode((d) => !d)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {darkMode ? 'Fluent Light' : 'Fluent Dark'}
            </button>
          </div>

          <div className="flex-1 p-6 max-w-[1200px] w-full mx-auto space-y-6">
            {activeTab === 'emulator' && (
              <>
                <EmulatorViewport
                  vm={activeVm}
                  avdSkins={allSkins}
                  activeSkin={activeSkin}
                  powerState={runningVmId === activeVm.id ? powerState : 'stopped'}
                  bootLines={bootLines}
                  onStart={() => startVm(activeVm)}
                  onPauseToggle={handlePauseToggle}
                  onStop={handleStopVm}
                  onReset={handleResetVm}
                  onChangeBezel={(bezel: BezelTheme) => {
                    handleUpdateVm({ ...activeVm, bezelTheme: bezel });
                    appendLog(`Switched device frame theme to ${BEZEL_THEME_LABELS[bezel].label}`);
                  }}
                  onChangeAvdSkin={(skinId: string) => {
                    const skin = allSkins.find((s) => s.id === skinId);
                    handleUpdateVm({ ...activeVm, avdSkinId: skinId });
                    if (skin) {
                      appendLog(`Applied AVD skin "${skin.name}" (${skin.width}×${skin.height} @ ${skin.densityDpi} dpi)`);
                    }
                  }}
                  onChangePosture={(posture: FoldablePosture) => {
                    handleUpdateVm({ ...activeVm, posture });
                    appendLog(`Changed foldable hinge posture to ${posture}`);
                  }}
                  onLogEvent={appendLog}
                />

                {/* QEMU & Binder Event Log */}
                <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-display font-semibold text-slate-700 dark:text-slate-300">
                      QEMU x86_64 &amp; Bridge Console
                    </h3>
                    <button
                      onClick={() => setEventLog([])}
                      className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="max-h-32 overflow-y-auto font-mono text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    {eventLog.length === 0 ? (
                      <div>No console events recorded.</div>
                    ) : (
                      eventLog.map((entry, idx) => <div key={idx}>{entry}</div>)
                    )}
                  </div>
                </section>
              </>
            )}

            {activeTab === 'avd-skins' && (
              <AvdSkinManager
                skins={allSkins}
                activeSkinId={activeSkin.id}
                onSelectSkin={(skinId) => {
                  const skin = allSkins.find((s) => s.id === skinId);
                  handleUpdateVm({ ...activeVm, avdSkinId: skinId });
                  if (skin) {
                    appendLog(`Applied AVD skin "${skin.name}" to ${activeVm.name}`);
                  }
                }}
                onAddCustomSkin={(skin) => setCustomSkins((prev) => [skin, ...prev])}
                onDeleteCustomSkin={(skinId) => {
                  setCustomSkins((prev) => prev.filter((s) => s.id !== skinId));
                  if (activeVm.avdSkinId === skinId) {
                    handleUpdateVm({ ...activeVm, avdSkinId: BUILTIN_AVD_SKINS[0].id });
                  }
                  appendLog('Removed custom AVD skin');
                }}
                onLogEvent={appendLog}
              />
            )}

            {activeTab === 'hardware' && (
              <HardwareQemuPanel
                vm={activeVm}
                activeSkin={activeSkin}
                onUpdateVm={handleUpdateVm}
                onLogEvent={appendLog}
              />
            )}

            {activeTab === 'bridges' && (
              <BridgesSensorsPanel
                vm={activeVm}
                onUpdateVm={handleUpdateVm}
                onLogEvent={appendLog}
              />
            )}

            {activeTab === 'qt-source' && (
              <QtSourceStudio
                vm={activeVm}
                activeSkin={activeSkin}
                onExportZip={handleExportQt6Zip}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
