import {
  formatFrameUrl,
  type FrameManifest,
  type NetworkConditions,
} from './frameConfig';

export interface FrameSource {
  index: number;
  width: number;
  bitmap: ImageBitmap;
}

interface LoaderOptions {
  manifest: FrameManifest;
  width: number;
  network: NetworkConditions;
  initialFocusIndex: number;
  onFrameReady: (index: number) => void;
}

const MAX_CONCURRENT_REQUESTS = 6;
const MAX_DECODED_BITMAPS = 30;
const MAX_RETRIES = 2;

export class FrameLoader {
  private manifest: FrameManifest;
  private width: number;
  private network: NetworkConditions;
  private onFrameReady: (index: number) => void;

  private focusIndex = 0;
  private destroyed = false;

  // Store compressed blobs so evicted bitmaps can be re-decoded without re-fetching
  private blobs = new Map<number, Blob>();
  private bitmaps = new Map<number, ImageBitmap>();
  private decoding = new Set<number>();
  private inFlight = new Set<number>();
  private failedCounts = new Map<number, number>();
  private permanentlyFailed = new Set<number>();

  // Progressive target schedule: every 8th, 4th, 2nd, then all remaining frames
  private scheduledPassIndex = new Map<number, number>();
  private scheduledIndices: number[] = [];

  private activeRequests = 0;
  private abortController = new AbortController();

  // Retain fallback bitmap from a previous width tier during resize transitions
  private fallbackBitmap: FrameSource | null = null;

  constructor(options: LoaderOptions) {
    this.manifest = options.manifest;
    this.width = options.width;
    this.network = options.network;
    this.focusIndex = options.initialFocusIndex;
    this.onFrameReady = options.onFrameReady;
    this.buildSchedule();
    this.pumpQueue();
  }

  get currentWidth(): number {
    return this.width;
  }

  get frameCount(): number {
    return this.manifest.frameCount;
  }

  private buildSchedule(): void {
    const count = this.manifest.frameCount;
    const strides = this.network.saveData || this.network.isSlowConnection
      ? [8, 4]
      : [8, 4, 2, 1];

    const seen = new Set<number>();
    this.scheduledIndices = [];
    this.scheduledPassIndex.clear();

    // Always prioritize poster (0) and final settled frame (last) in pass 0
    const endpoints = [0, count - 1];
    for (const idx of endpoints) {
      if (idx >= 0 && idx < count && !seen.has(idx)) {
        seen.add(idx);
        this.scheduledPassIndex.set(idx, 0);
        this.scheduledIndices.push(idx);
      }
    }

    strides.forEach((stride, passIdx) => {
      for (let i = 0; i < count; i += stride) {
        if (!seen.has(i)) {
          seen.add(i);
          this.scheduledPassIndex.set(i, passIdx);
          this.scheduledIndices.push(i);
        }
      }
    });
  }

  setFocusIndex(index: number): void {
    const clamped = Math.max(0, Math.min(this.manifest.frameCount - 1, Math.round(index)));
    if (clamped === this.focusIndex) return;
    this.focusIndex = clamped;
    this.evictFarBitmaps();
    this.ensureNearbyDecoded();
    this.pumpQueue();
  }

  setWidth(nextWidth: number): void {
    if (nextWidth === this.width || this.destroyed) return;

    // Keep the currently visible frame as a seamless visual bridge while new width loads
    const bridge = this.getBestFrame(this.focusIndex);
    if (bridge) {
      this.fallbackBitmap = bridge;
    }

    this.abortController.abort();
    this.abortController = new AbortController();

    // Close old bitmaps EXCEPT the bridge bitmap
    for (const [idx, bmp] of this.bitmaps.entries()) {
      if (!this.fallbackBitmap || bmp !== this.fallbackBitmap.bitmap) {
        bmp.close();
      }
      this.bitmaps.delete(idx);
    }

    this.blobs.clear();
    this.decoding.clear();
    this.inFlight.clear();
    this.failedCounts.clear();
    this.permanentlyFailed.clear();
    this.activeRequests = 0;

    this.width = nextWidth;
    this.pumpQueue();
  }

  getBestFrame(targetIndex: number): FrameSource | null {
    const exact = this.bitmaps.get(targetIndex);
    if (exact) {
      return { index: targetIndex, width: this.width, bitmap: exact };
    }

    // Nearest already-decoded bitmap
    let bestIdx = -1;
    let bestDist = Infinity;
    for (const idx of this.bitmaps.keys()) {
      const dist = Math.abs(idx - targetIndex);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    }

    if (bestIdx !== -1) {
      const bmp = this.bitmaps.get(bestIdx);
      if (bmp) {
        return { index: bestIdx, width: this.width, bitmap: bmp };
      }
    }

    // Fallback bridge bitmap during width swap
    if (this.fallbackBitmap) {
      return this.fallbackBitmap;
    }

    return null;
  }

  private pickNextToFetch(): number | null {
    let bestIdx: number | null = null;
    let bestPass = Infinity;
    let bestDist = Infinity;

    for (let k = 0; k < this.scheduledIndices.length; k++) {
      const idx = this.scheduledIndices[k];
      if (
        this.blobs.has(idx) ||
        this.inFlight.has(idx) ||
        this.permanentlyFailed.has(idx)
      ) {
        continue;
      }

      // Immediately boost frames very close to focus index if pass 0 endpoints exist
      const dist = Math.abs(idx - this.focusIndex);
      const basePass = this.scheduledPassIndex.get(idx) ?? 99;
      const effectivePass = dist <= 2 && this.blobs.has(0) ? Math.min(basePass, 0) : basePass;

      if (
        effectivePass < bestPass ||
        (effectivePass === bestPass && dist < bestDist)
      ) {
        bestPass = effectivePass;
        bestDist = dist;
        bestIdx = idx;
      }
    }

    return bestIdx;
  }

  private pumpQueue(): void {
    if (this.destroyed) return;
    while (this.activeRequests < MAX_CONCURRENT_REQUESTS) {
      const next = this.pickNextToFetch();
      if (next === null) break;
      void this.fetchFrame(next, this.width, this.abortController.signal);
    }
  }

  private async fetchFrame(
    index: number,
    width: number,
    signal: AbortSignal,
  ): Promise<void> {
    this.inFlight.add(index);
    this.activeRequests += 1;
    const url = formatFrameUrl(this.manifest, width, index);

    try {
      const res = await fetch(url, { signal });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      const blob = await res.blob();
      if (this.destroyed || signal.aborted || width !== this.width) return;

      this.blobs.set(index, blob);
      this.inFlight.delete(index);
      this.activeRequests = Math.max(0, this.activeRequests - 1);

      if (this.shouldDecode(index)) {
        void this.decodeFrame(index, blob, width);
      }

      this.pumpQueue();
    } catch {
      if (signal.aborted || this.destroyed || width !== this.width) {
        this.inFlight.delete(index);
        this.activeRequests = Math.max(0, this.activeRequests - 1);
        return;
      }

      const attempts = (this.failedCounts.get(index) ?? 0) + 1;
      this.failedCounts.set(index, attempts);
      this.inFlight.delete(index);
      this.activeRequests = Math.max(0, this.activeRequests - 1);

      if (attempts <= MAX_RETRIES) {
        const delayMs = attempts * 350;
        window.setTimeout(() => {
          if (!this.destroyed && width === this.width) {
            this.pumpQueue();
          }
        }, delayMs);
      } else {
        this.permanentlyFailed.add(index);
        this.pumpQueue();
      }
    }
  }

  private shouldDecode(index: number): boolean {
    if (this.bitmaps.has(index) || this.decoding.has(index)) return false;
    if (this.bitmaps.size < MAX_DECODED_BITMAPS) return true;
    const dist = Math.abs(index - this.focusIndex);
    let farthestDist = -1;
    for (const key of this.bitmaps.keys()) {
      const d = Math.abs(key - this.focusIndex);
      if (d > farthestDist) farthestDist = d;
    }
    return dist < farthestDist;
  }

  private ensureNearbyDecoded(): void {
    // Decode any already-fetched blobs close to the current focus index
    const candidates: Array<{ idx: number; dist: number }> = [];
    for (const idx of this.blobs.keys()) {
      if (!this.bitmaps.has(idx) && !this.decoding.has(idx)) {
        candidates.push({ idx, dist: Math.abs(idx - this.focusIndex) });
      }
    }
    candidates.sort((a, b) => a.dist - b.dist);

    const budget = Math.min(8, MAX_DECODED_BITMAPS);
    for (let i = 0; i < Math.min(budget, candidates.length); i++) {
      const { idx } = candidates[i];
      if (!this.shouldDecode(idx)) break;
      const blob = this.blobs.get(idx);
      if (blob) void this.decodeFrame(idx, blob, this.width);
    }
  }

  private async decodeFrame(
    index: number,
    blob: Blob,
    width: number,
  ): Promise<void> {
    if (this.destroyed || width !== this.width || this.decoding.has(index)) {
      return;
    }
    this.decoding.add(index);
    try {
      const bitmap = await createImageBitmap(blob);
      if (this.destroyed || width !== this.width) {
        bitmap.close();
        return;
      }

      const prev = this.bitmaps.get(index);
      if (prev) prev.close();
      this.bitmaps.set(index, bitmap);

      // Retire bridge bitmap once the new width has decoded at least one frame
      if (this.fallbackBitmap && this.bitmaps.size >= 1) {
        const bridge = this.fallbackBitmap.bitmap;
        this.fallbackBitmap = null;
        if (bridge !== bitmap) {
          bridge.close();
        }
      }

      this.evictFarBitmaps();
      this.onFrameReady(index);
    } catch {
      // Corrupt or aborted decode; let nearest loaded frame stay visible
    } finally {
      this.decoding.delete(index);
    }
  }

  private evictFarBitmaps(): void {
    while (this.bitmaps.size > MAX_DECODED_BITMAPS) {
      let evictIdx = -1;
      let maxDist = -1;
      for (const idx of this.bitmaps.keys()) {
        // Keep the single closest endpoint slightly less eager to evict if idle at start
        const d = Math.abs(idx - this.focusIndex);
        if (d > maxDist) {
          maxDist = d;
          evictIdx = idx;
        }
      }
      if (evictIdx === -1) break;
      const bmp = this.bitmaps.get(evictIdx);
      this.bitmaps.delete(evictIdx);
      bmp?.close();
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.abortController.abort();
    for (const bmp of this.bitmaps.values()) {
      bmp.close();
    }
    this.bitmaps.clear();
    this.blobs.clear();
    if (this.fallbackBitmap) {
      this.fallbackBitmap.bitmap.close();
      this.fallbackBitmap = null;
    }
  }
}
