import React, { useRef } from 'react';
import { Copy, FolderOpen, Plus, Search, Trash2 } from 'lucide-react';
import { FirmwareFormat, VmPowerState, VmProfile } from '../types/emulator';

interface VmSidebarProps {
  vms: VmProfile[];
  activeVmId: string;
  runningVmId: string | null;
  powerState: VmPowerState;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectVm: (id: string) => void;
  onCreateNewVm: () => void;
  onImportFirmwareFile: (fileName: string, sizeBytes: number) => void;
  onCloneVm: (id: string) => void;
  onDeleteVm: (id: string) => void;
}

function detectFormat(name: string): FirmwareFormat {
  const lower = name.toLowerCase();
  if (lower.endsWith('.qcow2')) return 'qcow2';
  if (lower.endsWith('.iso')) return 'iso';
  if (lower.endsWith('.tar.md5')) return 'tar.md5';
  if (lower.endsWith('.tgz') || lower.endsWith('.tar.gz')) return 'tgz';
  if (lower.endsWith('.zip')) return 'zip';
  return 'raw';
}

export const VmSidebar: React.FC<VmSidebarProps> = ({
  vms,
  activeVmId,
  runningVmId,
  powerState,
  searchQuery,
  onSearchChange,
  onSelectVm,
  onCreateNewVm,
  onImportFirmwareFile,
  onCloneVm,
  onDeleteVm,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = vms.filter(
    (vm) =>
      vm.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vm.guestOs.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vm.firmwareFormat.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <aside className="w-full lg:w-[272px] shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E131D]">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
            x86_64 Machines
          </h2>
          <span className="text-xs font-mono text-slate-500 tabular-nums">{vms.length} VMs</span>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter machines or formats..."
            className="w-full rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141B29] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onCreateNewVm}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New VM
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#141B29] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Import Image
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".iso,.qcow2,.img,.tgz,.zip,.md5,.tar"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                detectFormat(file.name);
                onImportFirmwareFile(file.name, file.size);
                e.target.value = '';
              }
            }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No matching x86_64 machines found.
          </div>
        ) : (
          filtered.map((vm) => {
            const isSelected = vm.id === activeVmId;
            const isRunning = vm.id === runningVmId && powerState !== 'stopped';
            return (
              <div
                key={vm.id}
                onClick={() => onSelectVm(vm.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectVm(vm.id);
                  }
                }}
                className={`group flex flex-col gap-1.5 px-4 py-3 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/70 dark:bg-blue-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-medium truncate ${
                      isSelected
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {vm.name}
                  </span>
                  {isRunning && (
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                      {powerState === 'paused' ? 'Paused' : 'Active'}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                  <span className="uppercase font-mono">{vm.firmwareFormat}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{vm.qemu.smpCores}C / {vm.qemu.ramMb}M</span>
                  <span aria-hidden="true">·</span>
                  <span>{vm.qemu.accel.toUpperCase()}</span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-400 truncate">{vm.guestOs}</span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloneVm(vm.id);
                      }}
                      title="Clone VM"
                      className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {vms.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteVm(vm.id);
                        }}
                        title="Delete VM"
                        className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
