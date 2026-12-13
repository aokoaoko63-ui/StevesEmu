import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { AvdSkinProfile, VmProfile } from '../types/emulator';
import { generateQt6WindowsSources } from '../data/qtSourceGenerator';

interface QtSourceStudioProps {
  vm: VmProfile;
  activeSkin: AvdSkinProfile;
  onExportZip: () => void;
}

export const QtSourceStudio: React.FC<QtSourceStudioProps> = ({ vm, activeSkin, onExportZip }) => {
  const files = useMemo(() => generateQt6WindowsSources(vm, activeSkin), [vm, activeSkin]);
  const [selectedPath, setSelectedPath] = useState<string>(files[0].path);
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopyFile = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] px-5 py-4">
        <div>
          <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            Qt 6.8 + CMake Windows x86_64 C++ Source Kit
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Native C++20 desktop source adapting AEmulator-Plus QEMU x86_64, ANGLE D3D12 GL Bridge, and Named Pipe Binder for Windows.
          </p>
        </div>

        <button
          onClick={onExportZip}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Download Full Qt6 Source (.zip)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Source File Tree */}
        <div className="lg:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
            Project Files ({files.length})
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {files.map((file) => {
              const isSelected = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900/50'
                  }`}
                >
                  <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="font-mono truncate">{file.path}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Source Viewer */}
        <div className="lg:col-span-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="min-w-0">
              <div className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeFile.path}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {activeFile.summary}
              </div>
            </div>
            <button
              onClick={handleCopyFile}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <pre className="flex-1 p-4 bg-slate-50 dark:bg-[#080B11] text-xs font-mono text-slate-800 dark:text-slate-200 overflow-auto max-h-[540px] leading-relaxed">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
