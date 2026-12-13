import React, { useRef, useState } from 'react';
import JSZip from 'jszip';
import { Check, Download, FolderOpen, Plus, Smartphone, Trash2 } from 'lucide-react';
import { AvdSkinProfile } from '../types/emulator';
import { parseAvdSkinText } from '../data/avdSkins';

interface AvdSkinManagerProps {
  skins: AvdSkinProfile[];
  activeSkinId: string;
  onSelectSkin: (skinId: string) => void;
  onAddCustomSkin: (skin: AvdSkinProfile) => void;
  onDeleteCustomSkin: (skinId: string) => void;
  onLogEvent: (msg: string) => void;
}

const SAMPLE_CUSTOM_LAYOUT = `parts {
    device {
        display {
            width   1220
            height  2712
            x       0
            y       0
        }
    }
}
layouts {
    portrait {
        width     1316
        height    2872
        color     0x111827
        part1 { name device x 48 y 80 }
    }
}
skin.name=Custom 1.5K Phone
hw.lcd.width=1220
hw.lcd.height=2712
hw.lcd.density=440
hw.mainKeys=no`;

export const AvdSkinManager: React.FC<AvdSkinManagerProps> = ({
  skins,
  activeSkinId,
  onSelectSkin,
  onAddCustomSkin,
  onDeleteCustomSkin,
  onLogEvent,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [customDraft, setCustomDraft] = useState(SAMPLE_CUSTOM_LAYOUT);
  const [customName, setCustomName] = useState('Custom 1.5K Phone');
  const [showBuilder, setShowBuilder] = useState(false);

  const activeSkin = skins.find((s) => s.id === activeSkinId) ?? skins[0];

  const handleImportFile = async (file: File) => {
    try {
      let text = '';
      if (file.name.toLowerCase().endsWith('.zip')) {
        const zip = await JSZip.loadAsync(file);
        const layoutEntry = Object.values(zip.files).find(
          (f) => !f.dir && /(^|\/)(layout|hardware\.ini|config\.ini)$/i.test(f.name)
        );
        if (!layoutEntry) {
          onLogEvent(`No "layout" or "hardware.ini" found inside ${file.name}`);
          return;
        }
        text = await layoutEntry.async('string');
      } else {
        text = await file.text();
      }
      const parsed = parseAvdSkinText(file.name, text);
      onAddCustomSkin(parsed);
      onSelectSkin(parsed.id);
      onLogEvent(`Imported AVD skin "${parsed.name}" (${parsed.width}×${parsed.height} @ ${parsed.densityDpi} dpi)`);
    } catch {
      onLogEvent(`Failed to parse AVD skin package ${file.name}`);
    }
  };

  const handleCreateFromDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAvdSkinText(customName, customDraft);
    const namedSkin: AvdSkinProfile = {
      ...parsed,
      name: customName.trim() || parsed.name,
    };
    onAddCustomSkin(namedSkin);
    onSelectSkin(namedSkin.id);
    setShowBuilder(false);
    onLogEvent(`Created custom AVD skin "${namedSkin.name}" (${namedSkin.width}×${namedSkin.height})`);
  };

  const handleDownloadLayout = () => {
    const blob = new Blob([activeSkin.rawLayoutText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSkin.id}_layout`;
    a.click();
    URL.revokeObjectURL(url);
    onLogEvent(`Exported AVD layout file for ${activeSkin.name}`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Import Actions */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
              Android AVD Device Skins
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select an Android SDK device skin or import custom <code className="font-mono">layout</code>, <code className="font-mono">hardware.ini</code>, or zipped skin packages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowBuilder((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {showBuilder ? 'Close Editor' : 'Write Custom Layout'}
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Import AVD Skin
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".layout,.ini,.txt,.zip"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleImportFile(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>

        {showBuilder && (
          <form onSubmit={handleCreateFromDraft} className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Skin Display Name
                </span>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                AVD layout / hardware.ini Definition
              </span>
              <textarea
                rows={10}
                value={customDraft}
                onChange={(e) => setCustomDraft(e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080B11] p-3 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer"
              >
                Parse &amp; Apply Skin
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Skin Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {skins.map((skin) => {
          const isSelected = skin.id === activeSkin.id;
          return (
            <div
              key={skin.id}
              className={`rounded-lg border p-4 flex flex-col justify-between gap-4 transition-colors ${
                isSelected
                  ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                      {skin.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {skin.manufacturer}
                    </div>
                  </div>
                  <Smartphone className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  <span>{skin.width}×{skin.height}</span>
                  <span aria-hidden="true">·</span>
                  <span>{skin.densityDpi} dpi</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans">
                    {skin.isRound ? 'Round' : skin.cutout === 'punch-hole' ? 'Punch-hole' : skin.cutout === 'none' ? 'Frameless' : 'Bezel'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  onClick={() => onSelectSkin(skin.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" />}
                  {isSelected ? 'Active Skin' : 'Apply Skin'}
                </button>

                {skin.isCustom && (
                  <button
                    onClick={() => onDeleteCustomSkin(skin.id)}
                    title="Delete custom skin"
                    className="p-1.5 rounded text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active AVD Skin Layout Spec Inspector */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
              Active AVD Layout Definition ({activeSkin.name})
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Parsed by <code className="font-mono">AvdSkinLoader.cpp</code> in the Qt6 Windows binary and bundled into exported ZIP archives.
            </p>
          </div>
          <button
            onClick={handleDownloadLayout}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download layout
          </button>
        </div>

        <pre className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080B11] p-3.5 text-xs font-mono text-slate-800 dark:text-slate-200 overflow-x-auto leading-relaxed">
          {activeSkin.rawLayoutText}
        </pre>
      </section>
    </div>
  );
};
