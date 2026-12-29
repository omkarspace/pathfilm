interface TileEntry {
  img: HTMLImageElement;
  status: 'loading' | 'loaded' | 'error';
  loadedAt: number;
  promise: Promise<TileEntry>;
}

const MAX_CACHE_TILES = 560;

class TileManager {
  private cache = new Map<string, TileEntry>();
  private _version = 0;
  private _lastLoadedAt = 0;

  get size(): number {
    return this.cache.size;
  }

  get version(): number {
    return this._version;
  }

  get lastLoadedAt(): number {
    return this._lastLoadedAt;
  }

  getCached(url: string): TileEntry | undefined {
    return this.cache.get(url);
  }

  requestTile(url: string | null): TileEntry {
    if (!url || typeof Image === 'undefined') {
      const dummy = {
        img: null as unknown as HTMLImageElement,
        status: 'error' as const,
        loadedAt: 0,
        promise: Promise.resolve(null as unknown as TileEntry),
      };
      return dummy;
    }

    const existing = this.cache.get(url);
    if (existing) {
      // Refresh LRU position
      this.cache.delete(url);
      this.cache.set(url, existing);
      return existing;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    const entry: TileEntry = {
      img,
      status: 'loading',
      loadedAt: 0,
      promise: Promise.resolve(null as unknown as TileEntry),
    };

    entry.promise = new Promise<TileEntry>((resolve) => {
      img.onload = () => {
        entry.status = 'loaded';
        entry.loadedAt = performance.now();
        this._lastLoadedAt = entry.loadedAt;
        this._version++;
        resolve(entry);
      };
      img.onerror = () => {
        entry.status = 'error';
        resolve(entry);
      };
    });

    img.src = url;
    this.cache.set(url, entry);

    if (this.cache.size > MAX_CACHE_TILES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }

    return entry;
  }
}

export const tileManager = new TileManager();
