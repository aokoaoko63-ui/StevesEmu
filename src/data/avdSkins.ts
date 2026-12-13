import { AvdSkinProfile } from '../types/emulator';

function buildLayoutFile(
  name: string,
  width: number,
  height: number,
  dpi: number,
  hasDpad = false
): string {
  return [
    `parts {`,
    `    device {`,
    `        display {`,
    `            width   ${width}`,
    `            height  ${height}`,
    `            x       0`,
    `            y       0`,
    `        }`,
    `    }`,
    `    portrait {`,
    `        background {`,
    `            image   back_port.webp`,
    `        }`,
    `    }`,
    `    landscape {`,
    `        background {`,
    `            image   back_land.webp`,
    `        }`,
    `    }`,
    `}`,
    `layouts {`,
    `    portrait {`,
    `        width     ${width + 96}`,
    `        height    ${height + 160}`,
    `        color     0x121620`,
    `        part1 { name portrait x 0 y 0 }`,
    `        part2 { name device x 48 y 80 }`,
    `    }`,
    `    landscape {`,
    `        width     ${height + 160}`,
    `        height    ${width + 96}`,
    `        color     0x121620`,
    `        dpad-rotation 3`,
    `        part1 { name landscape x 0 y 0 }`,
    `        part2 { name device x 80 y 48 }`,
    `    }`,
    `}`,
    `# hardware.ini metadata`,
    `skin.name=${name}`,
    `hw.lcd.width=${width}`,
    `hw.lcd.height=${height}`,
    `hw.lcd.density=${dpi}`,
    `hw.mainKeys=${hasDpad ? 'yes' : 'no'}`,
  ].join('\n');
}

export const BUILTIN_AVD_SKINS: AvdSkinProfile[] = [
  {
    id: 'pixel_8_pro',
    name: 'Pixel 8 Pro',
    manufacturer: 'Google',
    width: 1344,
    height: 2992,
    densityDpi: 480,
    cornerRadiusPx: 30,
    bezelThicknessPx: 10,
    cutout: 'punch-hole',
    hasHardwareKeys: false,
    rawLayoutText: buildLayoutFile('pixel_8_pro', 1344, 2992, 480),
  },
  {
    id: 'pixel_fold',
    name: 'Pixel Fold (Inner 7.6")',
    manufacturer: 'Google',
    width: 2208,
    height: 1840,
    densityDpi: 420,
    cornerRadiusPx: 20,
    bezelThicknessPx: 14,
    cutout: 'bezel-camera',
    hasHardwareKeys: false,
    rawLayoutText: buildLayoutFile('pixel_fold', 2208, 1840, 420),
  },
  {
    id: 'pixel_tablet',
    name: 'Pixel Tablet (11")',
    manufacturer: 'Google',
    width: 2560,
    height: 1600,
    densityDpi: 320,
    cornerRadiusPx: 18,
    bezelThicknessPx: 16,
    cutout: 'bezel-camera',
    hasHardwareKeys: false,
    rawLayoutText: buildLayoutFile('pixel_tablet', 2560, 1600, 320),
  },
  {
    id: 'nexus_5',
    name: 'Nexus 5 (Classic 1080p)',
    manufacturer: 'LG / Google',
    width: 1080,
    height: 1920,
    densityDpi: 440,
    cornerRadiusPx: 22,
    bezelThicknessPx: 14,
    cutout: 'bezel-camera',
    hasHardwareKeys: false,
    rawLayoutText: buildLayoutFile('nexus_5', 1080, 1920, 440),
  },
  {
    id: 'nexus_s_legacy',
    name: 'Nexus S (Gingerbread Keys)',
    manufacturer: 'Samsung',
    width: 480,
    height: 800,
    densityDpi: 240,
    cornerRadiusPx: 26,
    bezelThicknessPx: 18,
    cutout: 'bezel-camera',
    hasHardwareKeys: true,
    rawLayoutText: buildLayoutFile('nexus_s_legacy', 480, 800, 240, true),
  },
  {
    id: 'wear_os_round',
    name: 'Wear OS Large Round',
    manufacturer: 'Generic Wear',
    width: 454,
    height: 454,
    densityDpi: 320,
    cornerRadiusPx: 999,
    bezelThicknessPx: 18,
    cutout: 'round',
    hasHardwareKeys: false,
    isRound: true,
    rawLayoutText: buildLayoutFile('wear_os_round', 454, 454, 320),
  },
  {
    id: 'desktop_frameless',
    name: 'No Skin (Frameless x86_64)',
    manufacturer: 'QEMU Display',
    width: 1600,
    height: 900,
    densityDpi: 160,
    cornerRadiusPx: 8,
    bezelThicknessPx: 4,
    cutout: 'none',
    hasHardwareKeys: false,
    rawLayoutText: buildLayoutFile('desktop_frameless', 1600, 900, 160),
  },
];

/**
 * Parses an Android SDK AVD `layout` or `hardware.ini` / `config.ini` file
 * into an AvdSkinProfile usable by Steve's Emulator.
 */
export function parseAvdSkinText(
  fileName: string,
  content: string
): AvdSkinProfile {
  const cleanName = fileName
    .replace(/\.(layout|ini|txt)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim() || 'Custom AVD Skin';

  const widthMatch =
    content.match(/hw\.lcd\.width\s*=\s*(\d+)/i) ||
    content.match(/display\s*\{[^}]*?width\s+(\d+)/is) ||
    content.match(/\bwidth\s+(\d+)/i);

  const heightMatch =
    content.match(/hw\.lcd\.height\s*=\s*(\d+)/i) ||
    content.match(/display\s*\{[^}]*?height\s+(\d+)/is) ||
    content.match(/\bheight\s+(\d+)/i);

  const dpiMatch = content.match(/hw\.lcd\.density\s*=\s*(\d+)/i);
  const nameMatch = content.match(/skin\.name\s*=\s*([^\r\n]+)/i);
  const mainKeysMatch = content.match(/hw\.mainKeys\s*=\s*(yes|true|1)/i);
  const isRound = /round|watch|wear/i.test(fileName + ' ' + content);

  const width = widthMatch ? Math.max(240, Math.min(3840, Number(widthMatch[1]))) : 1080;
  const height = heightMatch ? Math.max(240, Math.min(3840, Number(heightMatch[1]))) : 2400;
  const densityDpi = dpiMatch ? Number(dpiMatch[1]) : 420;

  return {
    id: `custom-skin-${Date.now()}`,
    name: nameMatch ? nameMatch[1].trim() : cleanName,
    manufacturer: 'Custom AVD Import',
    width,
    height,
    densityDpi,
    cornerRadiusPx: isRound ? 999 : 24,
    bezelThicknessPx: 12,
    cutout: isRound ? 'round' : width < height ? 'punch-hole' : 'bezel-camera',
    hasHardwareKeys: Boolean(mainKeysMatch),
    isRound,
    isCustom: true,
    rawLayoutText: content,
  };
}
