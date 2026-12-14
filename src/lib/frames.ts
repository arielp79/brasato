export function publicAsset(path: string) {
  const base = import.meta.env.BASE_URL;
  return `${base}${path.replace(/^\//, "")}`;
}

export function frameSrc(index: number) {
  return publicAsset(`frames/frame_${String(index + 1).padStart(4, "0")}.webp`);
}

function probe(fileNumber: number) {
  return new Promise<boolean>((resolve) => {
    const img = new Image();
    const finish = (ok: boolean) => {
      img.onload = null;
      img.onerror = null;
      resolve(ok);
    };
    img.onload = () => finish(true);
    img.onerror = () => finish(false);
    img.src = frameSrc(fileNumber - 1);
  });
}

export async function detectFrameCount() {
  if (!(await probe(1))) return 0;

  let low = 1;
  let high = 4000;
  if (await probe(high)) return high;

  while (low < high) {
    const mid = Math.floor((low + high + 1) / 2);
    if (await probe(mid)) low = mid;
    else high = mid - 1;
  }

  return low;
}

const CACHE_LIMIT = 24;

export class FrameCache {
  private readonly images = new Map<number, HTMLImageElement>();
  private direction = 1;
  private last = 0;

  constructor(private readonly count: number) {}

  touch(center: number, onReady: (index: number) => void) {
    if (center !== this.last) this.direction = center >= this.last ? 1 : -1;
    this.last = center;
    this.ensure(center, onReady);
    for (let step = 1; step <= 14; step += 1) this.ensure(center + this.direction * step, onReady);
    for (let step = 1; step <= 4; step += 1) this.ensure(center - this.direction * step, onReady);
    this.evict(center);
  }

  get(index: number) {
    const img = this.images.get(index);
    if (img && img.complete && img.naturalWidth > 0) return img;
    return undefined;
  }

  dispose() {
    for (const img of this.images.values()) {
      img.onload = null;
      img.src = "";
    }
    this.images.clear();
  }

  private ensure(index: number, onReady: (index: number) => void) {
    if (index < 0 || index >= this.count || this.images.has(index)) return;
    const img = new Image();
    img.decoding = "async";
    img.src = frameSrc(index);
    this.images.set(index, img);
    img.onload = () => onReady(index);
  }

  private evict(center: number) {
    while (this.images.size > CACHE_LIMIT) {
      let drop = -1;
      let distance = -1;
      for (const key of this.images.keys()) {
        const gap = Math.abs(key - center);
        if (gap > distance) {
          distance = gap;
          drop = key;
        }
      }
      if (drop < 0) break;
      const img = this.images.get(drop);
      this.images.delete(drop);
      if (img) {
        img.onload = null;
        img.src = "";
      }
    }
  }
}
