import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  Circle,
  Cpu,
  Globe,
  Pause,
  Play,
  Power,
  RotateCw,
  Square,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AvdSkinProfile,
  BezelTheme,
  FoldablePosture,
  VmPowerState,
  VmProfile,
} from '../types/emulator';
import { BEZEL_THEME_LABELS } from '../data/presets';

interface EmulatorViewportProps {
  vm: VmProfile;
  avdSkins: AvdSkinProfile[];
  activeSkin: AvdSkinProfile;
  powerState: VmPowerState;
  bootLines: string[];
  onStart: () => void;
  onPauseToggle: () => void;
  onStop: () => void;
  onReset: () => void;
  onChangeBezel: (bezel: BezelTheme) => void;
  onChangeAvdSkin: (skinId: string) => void;
  onChangePosture: (posture: FoldablePosture) => void;
  onLogEvent: (msg: string) => void;
}

type GuestApp = 'launcher' | 'terminal' | 'glbench' | 'sensors' | 'hmp';

export const EmulatorViewport: React.FC<EmulatorViewportProps> = ({
  vm,
  avdSkins,
  activeSkin,
  powerState,
  bootLines,
  onStart,
  onPauseToggle,
  onStop,
  onReset,
  onChangeBezel,
  onChangeAvdSkin,
  onChangePosture,
  onLogEvent,
}) => {
  const [guestApp, setGuestApp] = useState<GuestApp>('launcher');
  const [rotated, setRotated] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(75);
  const [shellInput, setShellInput] = useState('');
  const [shellHistory, setShellHistory] = useState<string[]>([
    `Steve's Emulator x86_64 adb shell — ${vm.guestOs}`,
    'Type "help" for available guest commands.',
  ]);
  const [fps, setFps] = useState(60);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setGuestApp('launcher');
    setShellHistory([
      `Steve's Emulator x86_64 adb shell — ${vm.guestOs}`,
      'Type "help" for available guest commands.',
    ]);
  }, [vm.id, vm.guestOs]);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [shellHistory]);

  // Real 3D wireframe cube on Canvas when GL Bridge Benchmark is open
  useEffect(() => {
    if (powerState !== 'running' || guestApp !== 'glbench') return;
    const canvas = glCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let angle = 0;
    let frameCount = 0;
    let lastTime = performance.now();

    const vertices = [
      [-1, -1, -1],
      [1, -1, -1],
      [1, 1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    const render = (now: number) => {
      frameCount++;
      if (now - lastTime >= 500) {
        setFps(Math.round((frameCount * 1000) / (now - lastTime)));
        frameCount = 0;
        lastTime = now;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, w, h);

      // Subtle perspective grid
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const speed = vm.bridges.glBridgeD3D12 ? 0.022 : 0.008;
      angle += speed;
      const cosY = Math.cos(angle);
      const sinY = Math.sin(angle);
      const cosX = Math.cos(angle * 0.65);
      const sinX = Math.sin(angle * 0.65);

      const projected = vertices.map(([vx, vy, vz]) => {
        const x1 = vx * cosY - vz * sinY;
        const z1 = vx * sinY + vz * cosY;
        const y2 = vy * cosX - z1 * sinX;
        const z2 = vy * sinX + z1 * cosX;
        const scale = 155 / (3.8 + z2);
        return [w / 2 + x1 * scale, h / 2 + y2 * scale];
      });

      ctx.strokeStyle = vm.bridges.glBridgeD3D12 ? '#3B82F6' : '#94A3B8';
      ctx.lineWidth = 2.2;
      for (const [a, b] of edges) {
        ctx.beginPath();
        ctx.moveTo(projected[a][0], projected[a][1]);
        ctx.lineTo(projected[b][0], projected[b][1]);
        ctx.stroke();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [powerState, guestApp, vm.bridges.glBridgeD3D12]);

  const handleShellCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = shellInput.trim();
    if (!cmd) return;
    setShellInput('');

    let response: string[] = [];
    const lower = cmd.toLowerCase();
    if (lower === 'help') {
      response = [
        'Commands: help, uname -a, lscpu, getprop, binder, glinfo, gps, ps, clear',
      ];
    } else if (lower === 'clear') {
      setShellHistory([]);
      return;
    } else if (lower === 'uname -a') {
      response = [
        `Linux localhost 6.6.30-aemuplus-x86_64 #1 SMP PREEMPT x86_64 GNU/Linux`,
      ];
    } else if (lower === 'lscpu') {
      response = [
        `Architecture:        x86_64`,
        `CPU(s):              ${vm.qemu.smpCores}`,
        `Model name:          QEMU Virtual CPU (${vm.qemu.cpuModel})`,
        `Hypervisor vendor:   ${vm.qemu.accel === 'whpx' ? 'Microsoft WHPX' : vm.qemu.accel === 'aehd' ? 'Android AEHD' : 'QEMU TCG JIT'}`,
      ];
    } else if (lower === 'getprop') {
      response = [
        `[ro.product.cpu.abi]: [x86_64]`,
        `[ro.build.version.sdk]: [${vm.androidApiLevel}]`,
        `[ro.aemuplus.machine]: [${vm.qemu.machine}]`,
        `[ro.aemuplus.gl_bridge]: [${vm.bridges.glBridgeD3D12 ? 'angle_d3d12' : 'swiftshader_sw'}]`,
        `[ro.aemuplus.posture]: [${vm.posture}]`,
      ];
    } else if (lower === 'binder') {
      response = [
        vm.bridges.emulatedBinder
          ? 'Emulated Userspace Binder: ACTIVE (\\\\.\\pipe\\steves_aemu_binder) -> 42 services registered'
          : 'Emulated Userspace Binder: DISABLED (falling back to guest kernel /dev/binder)',
      ];
    } else if (lower === 'glinfo') {
      response = [
        `GL_VENDOR:   ${vm.bridges.glBridgeD3D12 ? 'Google Inc. (Microsoft D3D12)' : 'Mesa / SwiftShader'}`,
        `GL_RENDERER: ${vm.bridges.glBridgeD3D12 ? 'ANGLE (Direct3D 12 x86_64 GL Bridge)' : 'llvmpipe (LLVM x86_64)'}`,
        `GL_VERSION:  OpenGL ES 3.2 AEmulator+`,
      ];
    } else if (lower === 'gps') {
      response = [
        vm.bridges.nmeaGpsEnabled
          ? `$GPGGA,123519,${vm.bridges.gpsLat.toFixed(4)},N,${vm.bridges.gpsLon.toFixed(4)},W,1,08,0.9,${vm.bridges.gpsAltitudeM}.0,M*47`
          : 'Virtual NMEA GPS bridge is disabled.',
      ];
    } else if (lower === 'ps') {
      response = [
        'PID   USER     NAME',
        '1     root     /system/bin/init',
        '112   system   /system/bin/servicemanager',
        '118   system   /vendor/bin/aemuplus-binderd',
        '204   system   /system/bin/surfaceflinger',
        '319   system   system_server',
      ];
    } else {
      response = [`sh: ${cmd}: command not found (try "help")`];
    }

    setShellHistory((prev) => [...prev, `x86_64:/ # ${cmd}`, ...response]);
  };

  const handleCaptureScreenshot = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0B0F17';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(`Steve's Emulator — ${vm.name}`, 40, 64);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '16px monospace';
      ctx.fillText(`Guest: ${vm.guestOs} · Arch: x86_64 (${vm.qemu.accel.toUpperCase()})`, 40, 102);
      ctx.fillText(`RAM: ${vm.qemu.ramMb} MB · Cores: ${vm.qemu.smpCores} · Theme: ${BEZEL_THEME_LABELS[vm.bezelTheme].label}`, 40, 132);
      ctx.fillText(`State: ${powerState.toUpperCase()} · Posture: ${vm.posture}`, 40, 162);
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${vm.id}-screenshot.png`;
      a.click();
    }
    onLogEvent(`Saved framebuffer PNG screenshot for ${vm.name}`);
  };

  const bezelStyles: Record<BezelTheme, string> = {
    'modern-qt': 'border-slate-700 bg-slate-900 rounded-xl shadow-xl',
    'lollipop-5': 'border-zinc-700 bg-zinc-900 rounded-2xl shadow-xl',
    'holo-4': 'border-cyan-900/70 bg-slate-950 rounded-xl',
    'honeycomb-3': 'border-sky-800/80 bg-slate-950 rounded-lg',
    'gingerbread-2': 'border-stone-700 bg-stone-900 rounded-2xl',
  };

  const isClosedPosture = vm.posture === 'closed';
  const isFlexPosture = vm.posture === 'flex';

  return (
    <div className="flex flex-col gap-4">
      {/* Qt6 Toolbar Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] px-4 py-2.5">
        <div className="flex items-center gap-2">
          {powerState === 'stopped' ? (
            <button
              onClick={onStart}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              Start VM
            </button>
          ) : (
            <>
              <button
                onClick={onPauseToggle}
                disabled={powerState === 'booting'}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {powerState === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {powerState === 'paused' ? 'Resume' : 'Pause'}
              </button>
              <button
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCw className="h-4 w-4" />
                Reset
              </button>
              <button
                onClick={onStop}
                className="inline-flex items-center gap-1.5 rounded-md border border-red-300 dark:border-red-900/70 px-3 py-1.5 text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Power className="h-4 w-4" />
                Shut Down
              </button>
            </>
          )}
        </div>

        {/* AVD Skin, Bezel Theme & Foldable Posture Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="whitespace-nowrap">AVD Skin</span>
            <select
              value={activeSkin.id}
              onChange={(e) => onChangeAvdSkin(e.target.value)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {avdSkins.map((skin) => (
                <option key={skin.id} value={skin.id}>
                  {skin.name} ({skin.width}×{skin.height})
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="whitespace-nowrap">Theme</span>
            <select
              value={vm.bezelTheme}
              onChange={(e) => onChangeBezel(e.target.value as BezelTheme)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {(Object.keys(BEZEL_THEME_LABELS) as BezelTheme[]).map((key) => (
                <option key={key} value={key}>
                  {BEZEL_THEME_LABELS[key].label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-0.5">
            {(['flat', 'flex', 'closed'] as FoldablePosture[]).map((p) => (
              <button
                key={p}
                onClick={() => onChangePosture(p)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                  vm.posture === p
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {p === 'flex' ? 'Flex 120°' : p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Qt6 OpenGL / ANGLE Display Frame + Side Hardware Strip */}
      <div className="flex items-stretch gap-3">
        <div className="flex-1 flex flex-col items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#080B11] p-4 sm:p-6 min-h-[500px]">
          {(() => {
            const skinPortrait = activeSkin.height > activeSkin.width;
            const effectivePortrait = isClosedPosture
              ? true
              : rotated
              ? !skinPortrait
              : skinPortrait;
            const isRound = Boolean(activeSkin.isRound);
            const hasHardwareFrame = activeSkin.id !== 'desktop_frameless';

            return (
              <div className="relative flex items-center justify-center w-full">
                <div
                  style={{
                    borderRadius: isRound ? '9999px' : `${activeSkin.cornerRadiusPx}px`,
                    padding: hasHardwareFrame ? `${Math.min(14, activeSkin.bezelThicknessPx)}px` : '2px',
                  }}
                  className={`relative flex flex-col border-2 transition-all duration-200 ${
                    bezelStyles[vm.bezelTheme]
                  } ${
                    isRound
                      ? 'w-[340px] h-[340px]'
                      : isClosedPosture
                      ? 'w-full max-w-[300px] aspect-[9/19]'
                      : effectivePortrait
                      ? 'w-full max-w-[320px] aspect-[9/18]'
                      : 'w-full max-w-[820px] aspect-[16/10]'
                  }`}
                >
                  {/* Physical Side Hardware Buttons (Power + Volume Rocker) */}
                  {hasHardwareFrame && (
                    <div className="hidden sm:flex flex-col gap-2 absolute -right-[7px] top-20 z-30">
                      <button
                        type="button"
                        onClick={() => {
                          if (powerState === 'stopped') onStart();
                          else onPauseToggle();
                        }}
                        title="Hardware Power / Sleep Key"
                        className="w-1.5 h-8 rounded-r bg-slate-500 hover:bg-blue-400 transition-colors cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMuted(false);
                          setVolume((v) => Math.min(100, v + 10));
                          onLogEvent('AVD Skin Volume Up key pressed');
                        }}
                        title="Volume Up"
                        className="w-1.5 h-7 rounded-r bg-slate-600 hover:bg-blue-400 transition-colors cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMuted(false);
                          setVolume((v) => Math.max(0, v - 10));
                          onLogEvent('AVD Skin Volume Down key pressed');
                        }}
                        title="Volume Down"
                        className="w-1.5 h-7 rounded-r bg-slate-600 hover:bg-blue-400 transition-colors cursor-pointer"
                      />
                    </div>
                  )}

                  {/* AVD Punch-Hole / Bezel Camera Cutout */}
                  {activeSkin.cutout === 'punch-hole' && !isRound && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2"
                    >
                      <div className="h-2.5 w-2.5 rounded-full bg-black border border-slate-700" />
                    </div>
                  )}
                  {activeSkin.cutout === 'bezel-camera' && !isRound && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none flex items-center justify-center gap-2 pb-1.5 pt-0.5"
                    >
                      <div className="h-1 w-10 rounded-full bg-slate-700" />
                      <div className="h-2 w-2 rounded-full bg-slate-700" />
                    </div>
                  )}

                  <div
                    className={`relative flex-1 flex flex-col overflow-hidden bg-[#090D16] ${
                      isRound ? 'rounded-full' : 'rounded-lg'
                    }`}
                  >
                    {/* Simulated Hinged Flex Fold Crease */}
                    {isFlexPosture && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-1 -translate-y-1/2 bg-gradient-to-b from-black/40 via-white/10 to-black/50"
                      />
                    )}

                    {/* Guest Android/Linux Status Bar */}
                    <div className="flex items-center justify-between px-3 py-1 bg-black/85 text-[11px] font-mono text-slate-300 border-b border-white/10">
                      <span className="truncate">{activeSkin.name}</span>
                      <span className="tabular-nums shrink-0">
                        {activeSkin.width}×{activeSkin.height} · {activeSkin.densityDpi}dpi
                      </span>
                    </div>

                    {/* Guest Display Surface */}
                    <div className="relative flex-1 bg-[#090D16] text-slate-100 overflow-hidden flex flex-col">
              {powerState === 'stopped' && (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                  <Cpu className="h-10 w-10 text-blue-500 mb-3" />
                  <h3 className="text-base font-semibold text-white">{vm.name}</h3>
                  <p className="mt-1 text-xs text-slate-400 max-w-md">
                    {vm.firmwareFormat.toUpperCase()} image · {vm.qemu.machine.toUpperCase()} chipset ·{' '}
                    {vm.bridges.glBridgeD3D12 ? 'ANGLE Direct3D 12 GL Bridge' : 'Software Renderer'}
                  </p>
                  <button
                    onClick={onStart}
                    className="mt-5 inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 transition-colors cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    Boot x86_64 Guest
                  </button>
                </div>
              )}

              {powerState === 'booting' && (
                <div className="flex-1 p-4 font-mono text-xs text-emerald-400 overflow-y-auto space-y-1">
                  {bootLines.map((line, idx) => (
                    <div key={idx} className="leading-relaxed">
                      {line}
                    </div>
                  ))}
                </div>
              )}

              {(powerState === 'running' || powerState === 'paused') && (
                <>
                  {guestApp === 'launcher' && (
                    <div className="flex-1 flex flex-col justify-between p-5 bg-gradient-to-br from-[#0F172A] via-[#111C33] to-[#0B1120]">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-2xl font-display font-semibold tracking-tight text-white tabular-nums">
                            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            API {vm.androidApiLevel} · x86_64 · {activeSkin.width}×{activeSkin.height} ({activeSkin.densityDpi} dpi)
                          </div>
                        </div>
                        <div className="text-right text-xs font-mono text-slate-400">
                          <div>Binder: {vm.bridges.emulatedBinder ? 'Pipe Active' : 'Kernel'}</div>
                          <div>GPU: {vm.bridges.glBridgeD3D12 ? 'D3D12 ANGLE' : 'Software'}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-auto py-4">
                        <button
                          onClick={() => setGuestApp('terminal')}
                          className="flex flex-col items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Terminal className="h-6 w-6 text-blue-400" />
                          <span className="text-xs font-medium text-slate-100">ADB Shell</span>
                        </button>
                        <button
                          onClick={() => setGuestApp('glbench')}
                          className="flex flex-col items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Cpu className="h-6 w-6 text-emerald-400" />
                          <span className="text-xs font-medium text-slate-100">GL Bridge 3D</span>
                        </button>
                        <button
                          onClick={() => setGuestApp('sensors')}
                          className="flex flex-col items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Globe className="h-6 w-6 text-amber-400" />
                          <span className="text-xs font-medium text-slate-100">GPS &amp; Sensors</span>
                        </button>
                        <button
                          onClick={() => setGuestApp('hmp')}
                          className="flex flex-col items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-4 hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Power className="h-6 w-6 text-sky-400" />
                          <span className="text-xs font-medium text-slate-100">QEMU Monitor</span>
                        </button>
                      </div>

                      <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between border-t border-white/10 pt-2">
                        <span>ADB tcp:127.0.0.1:{vm.qemu.adbPort}</span>
                        <span>Posture: {vm.posture}</span>
                      </div>
                    </div>
                  )}

                  {guestApp === 'terminal' && (
                    <div className="flex-1 flex flex-col p-3 bg-[#070A10] font-mono text-xs">
                      <div className="flex-1 overflow-y-auto space-y-1 text-slate-200 pr-1">
                        {shellHistory.map((line, i) => (
                          <div key={i} className={line.startsWith('x86_64:/') ? 'text-blue-400' : 'text-slate-300'}>
                            {line}
                          </div>
                        ))}
                        <div ref={terminalEndRef} />
                      </div>
                      <form onSubmit={handleShellCommand} className="mt-2 flex items-center gap-2 border-t border-slate-800 pt-2">
                        <span className="text-emerald-400 shrink-0">x86_64:/ #</span>
                        <input
                          type="text"
                          value={shellInput}
                          onChange={(e) => setShellInput(e.target.value)}
                          placeholder="uname -a, lscpu, binder, glinfo, gps..."
                          className="flex-1 bg-transparent text-slate-100 placeholder-slate-600 focus:outline-none"
                        />
                      </form>
                    </div>
                  )}

                  {guestApp === 'glbench' && (
                    <div className="relative flex-1 flex flex-col bg-[#090D16]">
                      <canvas
                        ref={glCanvasRef}
                        width={640}
                        height={340}
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute top-3 left-3 bg-black/70 border border-white/10 rounded px-2.5 py-1.5 text-xs font-mono text-slate-200 tabular-nums">
                        {vm.bridges.glBridgeD3D12 ? 'ANGLE D3D12 GL Bridge' : 'Software Rasterizer'} · {fps} FPS
                      </div>
                    </div>
                  )}

                  {guestApp === 'sensors' && (
                    <div className="flex-1 p-5 bg-[#0B101B] overflow-y-auto space-y-3 text-xs font-mono">
                      <div className="text-sm font-sans font-semibold text-white">Guest HAL Sensor Feed</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="border border-slate-800 rounded p-3 bg-slate-900/60">
                          <div className="text-slate-400">NMEA GPS Fix</div>
                          <div className="mt-1 text-slate-100 tabular-nums">
                            {vm.bridges.nmeaGpsEnabled
                              ? `${vm.bridges.gpsLat.toFixed(4)}, ${vm.bridges.gpsLon.toFixed(4)} (${vm.bridges.gpsAltitudeM}m)`
                              : 'Bridge Disabled'}
                          </div>
                        </div>
                        <div className="border border-slate-800 rounded p-3 bg-slate-900/60">
                          <div className="text-slate-400">NFC Virtual Tag UID</div>
                          <div className="mt-1 text-slate-100">
                            {vm.bridges.nfcEnabled ? vm.bridges.nfcTagUid : 'NFC Off'}
                          </div>
                        </div>
                        <div className="border border-slate-800 rounded p-3 bg-slate-900/60">
                          <div className="text-slate-400">Host Webcam Passthrough</div>
                          <div className="mt-1 text-slate-100">
                            {vm.bridges.cameraPassthrough ? 'DirectShow -> /dev/video0' : 'Test Pattern'}
                          </div>
                        </div>
                        <div className="border border-slate-800 rounded p-3 bg-slate-900/60">
                          <div className="text-slate-400">Bluetooth &amp; Fingerprint</div>
                          <div className="mt-1 text-slate-100">
                            BT: {vm.bridges.bluetoothEnabled ? 'HCI USB' : 'Off'} · FP:{' '}
                            {vm.bridges.fingerprintEnrolled ? 'Enrolled' : 'None'}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {guestApp === 'hmp' && (
                    <div className="flex-1 p-4 bg-[#070A10] font-mono text-xs text-slate-300 overflow-y-auto space-y-1.5">
                      <div className="text-blue-400 font-semibold">QEMU 9.x x86_64 Machine Protocol (QMP tcp:4444)</div>
                      <div>machine: {vm.qemu.machine} · accel: {vm.qemu.accel} · cpu: {vm.qemu.cpuModel}</div>
                      <div>smp: {vm.qemu.smpCores} cores · memory: {vm.qemu.ramMb} MiB</div>
                      <div>vga: {vm.qemu.vga} · display: {vm.qemu.displayBackend}</div>
                      <div>netdev: {vm.qemu.networkModel} (adb :{vm.qemu.adbPort}, ssh :{vm.qemu.sshPort})</div>
                      <div>chardev aemubinder: \\.\pipe\steves_aemu_binder ({vm.bridges.emulatedBinder ? 'connected' : 'inactive'})</div>
                    </div>
                  )}

                  {powerState === 'paused' && (
                    <div className="absolute inset-0 bg-black/65 backdrop-blur-[1px] flex flex-col items-center justify-center z-30">
                      <div className="text-sm font-semibold text-white">Virtual Machine Paused</div>
                      <button
                        onClick={onPauseToggle}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Resume Execution
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

                    {/* Era-Accurate Android Navigation Bar */}
                    <div
                      className={`flex items-center justify-center gap-8 py-2 border-t border-white/10 ${
                        vm.bezelTheme === 'holo-4'
                          ? 'bg-black text-cyan-400'
                          : vm.bezelTheme === 'gingerbread-2' || activeSkin.hasHardwareKeys
                          ? 'bg-stone-950 text-stone-300'
                          : 'bg-black/95 text-slate-300'
                      }`}
                    >
                      <button
                        onClick={() => setGuestApp('launcher')}
                        title="Back"
                        className="p-1.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setGuestApp('launcher')}
                        title="Home"
                        className="p-1.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Circle className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setGuestApp(guestApp === 'terminal' ? 'hmp' : 'terminal')}
                        title="Recents / Shell"
                        className="p-1.5 rounded hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Square className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Qt6 Hardware Side Controls */}
        <div className="flex flex-col items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-2 w-12 shrink-0">
          <button
            onClick={() => {
              setRotated((r) => !r);
              onLogEvent(`Rotated display orientation to ${!rotated ? 'Portrait' : 'Landscape'}`);
            }}
            title="Rotate Screen"
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCw className="h-4 w-4" />
          </button>
          <button
            onClick={handleCaptureScreenshot}
            title="Capture PNG Screenshot"
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Camera className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              setMuted((m) => !m);
              onLogEvent(!muted ? 'WASAPI audio muted' : `WASAPI audio unmuted (${volume}%)`);
            }}
            title={muted ? 'Unmute WASAPI Audio' : 'Mute WASAPI Audio'}
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <div className="mt-auto text-[10px] font-mono text-slate-500 tabular-nums">
            {muted ? '0%' : `${volume}%`}
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            onChange={(e) => {
              setMuted(false);
              setVolume(Number(e.target.value));
            }}
            aria-label="Guest audio volume"
            className="w-8 accent-blue-600 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
