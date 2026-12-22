export interface FrameSizeInfo {
  width: number;
  height: number;
  bytes: number;
  megabytes: number;
  avgFrameKB: number;
}

export interface FrameManifest {
  frameCount: number;
  fps: number;
  aspectRatio: number;
  widths: number[];
  padLength: number;
  pattern: string;
  backgroundColor: string;
  sizes?: Record<string, FrameSizeInfo>;
}

export const FALLBACK_MANIFEST: FrameManifest = {
  frameCount: 171,
  fps: 20,
  aspectRatio: 16 / 9,
  widths: [1920, 1280, 768],
  padLength: 4,
  pattern: '/frames/{width}/{index}.webp',
  backgroundColor: '#0f1712',
};

export interface NetworkConditions {
  saveData: boolean;
  isSlowConnection: boolean;
}

interface NavigatorConnection {
  saveData?: boolean;
  effectiveType?: string;
}

export function getNetworkConditions(): NetworkConditions {
  if (typeof navigator === 'undefined') {
    return { saveData: false, isSlowConnection: false };
  }
  const conn = (navigator as Navigator & { connection?: NavigatorConnection })
    .connection;
  const saveData = Boolean(conn?.saveData);
  const eff = conn?.effectiveType;
  const isSlowConnection =
    eff === 'slow-2g' || eff === '2g' || eff === '3g';
  return { saveData, isSlowConnection };
}

export function formatFrameUrl(
  manifest: FrameManifest,
  width: number,
  index: number,
): string {
  const clamped = Math.max(0, Math.min(manifest.frameCount - 1, Math.round(index)));
  const padded = String(clamped).padStart(manifest.padLength, '0');
  return manifest.pattern
    .replace('{width}', String(width))
    .replace('{index}', padded);
}

export function pickFrameWidth(
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
  manifest: FrameManifest,
  net: NetworkConditions,
): number {
  const sortedAsc = [...manifest.widths].sort((a, b) => a - b);
  const aspect = manifest.aspectRatio || 16 / 9;
  // Width of the drawn frame under "contain" fitting
  const containCssWidth = Math.min(cssWidth, cssHeight * aspect);
  const targetPx = Math.max(1, containCssWidth) * Math.min(Math.max(devicePixelRatio, 1), 2);

  let chosen = sortedAsc[sortedAsc.length - 1];
  for (const w of sortedAsc) {
    if (w >= targetPx) {
      chosen = w;
      break;
    }
  }

  // On Save-Data or slow connections, cap width at 1280 or smaller
  if (net.saveData || net.isSlowConnection) {
    const cap = Math.min(chosen, 1280);
    const allowed = sortedAsc.filter((w) => w <= cap);
    chosen = allowed.length > 0 ? allowed[allowed.length - 1] : sortedAsc[0];
  }

  return chosen;
}

export async function loadManifest(signal?: AbortSignal): Promise<FrameManifest> {
  try {
    const res = await fetch('/frames/manifest.json', { signal });
    if (!res.ok) return FALLBACK_MANIFEST;
    const data = (await res.json()) as Partial<FrameManifest>;
    if (
      typeof data.frameCount !== 'number' ||
      !Array.isArray(data.widths) ||
      data.widths.length === 0
    ) {
      return FALLBACK_MANIFEST;
    }
    return {
      ...FALLBACK_MANIFEST,
      ...data,
    };
  } catch {
    return FALLBACK_MANIFEST;
  }
}
