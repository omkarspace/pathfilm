import { MAP_PROVIDERS } from '@/lib/constants';
import {
  getTargetCamera,
  renderStudioFrame,
  stepCamera,
  type RenderContextData,
} from '@/lib/renderer';
import { tileManager } from '@/lib/tileManager';
import type { ExportProgress } from '@/types/studio';

export async function runVideoExport(
  canvas: HTMLCanvasElement,
  data: RenderContextData,
  shouldCancel: () => boolean,
  onProgress: (p: ExportProgress) => void
): Promise<void> {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas context unavailable');

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue with available fonts
    }
  }

  const fps = parseInt(data.settings.quality.split('-')[1], 10) || 30;
  const prov = MAP_PROVIDERS[data.settings.mapStyle] || MAP_PROVIDERS.satellite;

  // PHASE 1: Tile Pre-warm
  onProgress({
    phase: 'prewarm',
    percent: 0,
    status: 'Preparing map tiles...',
    eta: '',
    meta: '',
    ffmpegCmd: '',
    isWebm: false,
  });

  if (prov.url) {
    const urls = new Set<string>();
    const preCam = { ...getTargetCamera(0, data, canvas.width, canvas.height) };

    for (let t = 0; t <= data.totalDuration; t += 0.75) {
      stepCamera(
        preCam,
        getTargetCamera(t, data, canvas.width, canvas.height),
        0.75,
        data.settings,
        data.reducedMotion
      );
      const z = Math.max(1, Math.min(prov.maxZ, Math.round(preCam.zoom)));
      const n = Math.pow(2, z);
      const sc = Math.pow(2, preCam.zoom) * 256;
      const minTx = Math.floor((preCam.wx - canvas.width / 2 / sc) * n);
      const maxTx = Math.floor((preCam.wx + canvas.width / 2 / sc) * n);
      const minTy = Math.max(
        0,
        Math.floor((preCam.wy - canvas.height / 2 / sc) * n)
      );
      const maxTy = Math.min(
        n - 1,
        Math.floor((preCam.wy + canvas.height / 2 / sc) * n)
      );

      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          const wx = ((tx % n) + n) % n;
          urls.add(prov.url(z, wx, ty));
          if (prov.overlay) urls.add(prov.overlay(z, wx, ty));
        }
      }
    }

    const arr = Array.from(urls);
    let done = 0;
    await Promise.all(
      arr.map((u) =>
        tileManager.requestTile(u).promise.then(() => {
          done++;
          const pct = Math.round((done / Math.max(1, arr.length)) * 100);
          onProgress({
            phase: 'prewarm',
            percent: pct,
            status: `Loaded ${done} / ${arr.length} map tiles`,
            eta: '',
            meta: '',
            ffmpegCmd: '',
            isWebm: false,
          });
        })
      )
    );
  }

  if (shouldCancel()) throw new Error('CANCELLED');

  // PHASE 2: Silent Video Capture
  const totalFrames = Math.ceil(data.totalDuration * fps);
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  const chosen =
    candidates.find((c) => MediaRecorder.isTypeSupported(c.mime)) || {
      mime: '',
      ext: 'webm',
    };

  const stream = canvas.captureStream(fps);
  const rec = new MediaRecorder(stream, {
    mimeType: chosen.mime || undefined,
    videoBitsPerSecond: data.settings.bitrateMbps * 1_000_000,
  });

  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => {
    if (e.data && e.data.size) chunks.push(e.data);
  };
  const stoppedPromise = new Promise<void>((resolve) => {
    rec.onstop = () => resolve();
  });

  rec.start();

  const t0 = performance.now();
  const expCam = { ...getTargetCamera(0, data, canvas.width, canvas.height) };

  for (let f = 0; f <= totalFrames; f++) {
    if (shouldCancel()) {
      rec.stop();
      throw new Error('CANCELLED');
    }
    const t = f / fps;
    stepCamera(
      expCam,
      getTargetCamera(t, data, canvas.width, canvas.height),
      1 / fps,
      data.settings,
      data.reducedMotion
    );
    renderStudioFrame(ctx, canvas.width, canvas.height, t, expCam, data);

    const pct = Math.round((f / totalFrames) * 100);
    const elapsed = (performance.now() - t0) / 1000;
    const eta =
      f > 5 ? Math.max(0, Math.round((elapsed / f) * (totalFrames - f))) : 0;

    onProgress({
      phase: 'recording',
      percent: pct,
      status: `Frame ${f} / ${totalFrames}`,
      eta: eta ? `About ${eta}s left` : '',
      meta: '',
      ffmpegCmd: '',
      isWebm: chosen.ext === 'webm',
    });

    await new Promise((r) => setTimeout(r, 1000 / fps));
  }

  rec.stop();
  await stoppedPromise;

  const slug = (data.settings.title || 'travel-recap')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const fname = `${slug || 'travel-recap'}.${chosen.ext}`;
  const blob = new Blob(chunks, { type: chosen.mime || 'video/webm' });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fname;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);

  const ffmpegCmd =
    chosen.ext === 'webm'
      ? `ffmpeg -i ${fname} -c:v libx264 -pix_fmt yuv420p -r ${fps} -crf 18 -movflags +faststart ${slug || 'travel-recap'}.mp4`
      : '';

  onProgress({
    phase: 'done',
    percent: 100,
    status: 'Video downloaded!',
    eta: '',
    meta: `${chosen.ext.toUpperCase()} · ${(blob.size / 1048576).toFixed(1)} MB`,
    ffmpegCmd,
    isWebm: chosen.ext === 'webm',
  });
}
