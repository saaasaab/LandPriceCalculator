import { ChangeEvent, CSSProperties, useEffect, useRef, useState } from 'react';
import {
  buildSat,
  cleanName,
  decodeFile,
  drawSample,
  isFileDrag,
  isImageFile,
  radiusFromSize,
  rangeFill,
  renderStipple,
  spacingFromDensity,
  stippleFilename,
  type StippleSettings,
  workingSize,
} from './stippleEngine';
import './Stipple.scss';

type LoadedImage = {
  picW: number;
  picH: number;
  sat: Float64Array | null;
  pictureName: string;
  loadId: number;
};

const Stipple = () => {
  const [density, setDensity] = useState(74);
  const [dotSize, setDotSize] = useState(28);
  const [contrast, setContrast] = useState(58);
  const [ink, setInk] = useState('#16130f');
  const [paper, setPaper] = useState('#f3ead7');
  const [invert, setInvert] = useState(false);
  const [meta, setMeta] = useState('Generating sample...');
  const [note, setNote] = useState('');
  const [dragging, setDragging] = useState(false);
  const [showingOriginal, setShowingOriginal] = useState(false);

  const outputRef = useRef<HTMLCanvasElement>(null);
  const sourceRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<LoadedImage>({
    picW: 0,
    picH: 0,
    sat: null,
    pictureName: 'Sample',
    loadId: 0,
  });
  const frameRef = useRef(0);
  const dragDepthRef = useRef(0);
  const settingsRef = useRef<StippleSettings>({
    density,
    size: dotSize,
    contrast,
    ink,
    paper,
    invert,
  });
  settingsRef.current = { density, size: dotSize, contrast, ink, paper, invert };

  const paint = () => {
    const output = outputRef.current;
    const image = imageRef.current;
    if (!output || !image.sat) return;
    const text = renderStipple(
      output,
      image.sat,
      image.picW,
      image.picH,
      settingsRef.current,
      image.pictureName,
    );
    if (text) setMeta(text);
  };

  const schedule = () => {
    if (frameRef.current) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      paint();
    });
  };

  const fitDisplay = () => {
    const stage = stageRef.current;
    const output = outputRef.current;
    const source = sourceRef.current;
    const { picW, picH } = imageRef.current;
    if (!stage || !output || !source) return;
    if (!picW || !picH) return;
    const maxW = Math.max(260, stage.clientWidth);
    const maxH = Math.max(260, window.innerHeight - 230);
    const scale = Math.min(maxW / picW, maxH / picH);
    const width = `${Math.max(1, Math.round(picW * scale))}px`;
    const height = `${Math.max(1, Math.round(picH * scale))}px`;
    output.style.width = width;
    output.style.height = height;
    source.style.width = width;
    source.style.height = height;
  };

  const adoptCanvas = (buffer: HTMLCanvasElement) => {
    const output = outputRef.current;
    const source = sourceRef.current;
    if (!output || !source) return;
    const picW = buffer.width;
    const picH = buffer.height;
    imageRef.current.picW = picW;
    imageRef.current.picH = picH;
    source.width = picW;
    source.height = picH;
    output.width = picW;
    output.height = picH;
    const sourceCtx = source.getContext('2d', { willReadFrequently: true });
    if (!sourceCtx) return;
    sourceCtx.drawImage(buffer, 0, 0);
    imageRef.current.sat = buildSat(sourceCtx.getImageData(0, 0, picW, picH));
    fitDisplay();
    paint();
  };

  const loadSample = () => {
    imageRef.current.loadId += 1;
    imageRef.current.pictureName = 'Sample';
    const buffer = document.createElement('canvas');
    buffer.width = 1000;
    buffer.height = 760;
    const ctx = buffer.getContext('2d');
    if (!ctx) return;
    drawSample(ctx, buffer.width, buffer.height);
    adoptCanvas(buffer);
    setNote('');
  };

  const loadFile = async (file: File) => {
    if (!isImageFile(file)) {
      setNote('That file is not a picture.');
      return;
    }
    const id = ++imageRef.current.loadId;
    setNote('Reading picture...');
    try {
      const bitmap = await decodeFile(file);
      if (id !== imageRef.current.loadId) {
        bitmap.close();
        return;
      }
      const size = workingSize(bitmap.width, bitmap.height);
      const buffer = document.createElement('canvas');
      buffer.width = size.w;
      buffer.height = size.h;
      const ctx = buffer.getContext('2d');
      if (!ctx) {
        bitmap.close();
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size.w, size.h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, 0, 0, size.w, size.h);
      bitmap.close();
      if (id !== imageRef.current.loadId) return;
      imageRef.current.pictureName = cleanName(file.name);
      adoptCanvas(buffer);
      setNote('');
    } catch {
      if (id !== imageRef.current.loadId) return;
      setNote('Could not read that picture.');
    }
  };

  const actionsRef = useRef({ loadFile, loadSample, fitDisplay, schedule });
  actionsRef.current = { loadFile, loadSample, fitDisplay, schedule };

  useEffect(() => {
    actionsRef.current.loadSample();

    const onResize = () => actionsRef.current.fitDisplay();
    const onPaste = (event: ClipboardEvent) => {
      const files = event.clipboardData?.files;
      if (!files || !files.length) return;
      if (!isImageFile(files[0])) return;
      event.preventDefault();
      void actionsRef.current.loadFile(files[0]);
    };
    const onDragEnter = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      dragDepthRef.current += 1;
      setDragging(true);
    };
    const onDragOver = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
    };
    const onDragLeave = () => {
      dragDepthRef.current -= 1;
      if (dragDepthRef.current <= 0) {
        dragDepthRef.current = 0;
        setDragging(false);
      }
    };
    const onDrop = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      dragDepthRef.current = 0;
      setDragging(false);
      const file = event.dataTransfer?.files?.[0];
      if (!file) return;
      void actionsRef.current.loadFile(file);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('paste', onPaste);
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  useEffect(() => {
    actionsRef.current.schedule();
  }, [density, dotSize, contrast, ink, paper, invert]);

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    void loadFile(file);
  };

  const downloadPicture = () => {
    const output = outputRef.current;
    if (!output) return;
    const filename = stippleFilename(imageRef.current.pictureName);
    output.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const toggleCompare = () => {
    setShowingOriginal((current) => !current);
  };

  const plateClass = showingOriginal ? 'plate is-comparing' : 'plate';

  const densityFill = { '--fill': rangeFill(density) } as CSSProperties;
  const sizeFill = { '--fill': rangeFill(dotSize) } as CSSProperties;
  const contrastFill = { '--fill': rangeFill(contrast) } as CSSProperties;
  const compareLabel = showingOriginal ? 'Show stipple' : 'Show original';

  return (
    <div className="stipple">
      <div className="stipple-app">
        <header>
          <p className="eyebrow">Ink study</p>
          <h1>Stipple</h1>
          <p className="lede">Turn a picture into a field of ink dots. Darker tones gather more of them.</p>
        </header>

        <div className="workspace">
          <div className="stage" ref={stageRef}>
            <div className={plateClass}>
              <canvas className="source" ref={sourceRef} width={1000} height={760} aria-hidden="true" />
              <canvas className="output" ref={outputRef} width={1000} height={760} aria-label="Stippled picture" />
              <div className="drop-hint" hidden={!dragging}>Drop the picture</div>
            </div>
            <p className="meta">{meta}</p>
          </div>

          <aside className="controls">
            <section className="group">
              <p className="group-label">Picture</p>
              <div className="actions">
                <label className="file-btn">
                  Choose picture
                  <input type="file" accept="image/*" onChange={onFileChange} />
                </label>
                <button type="button" className="ghost" onClick={loadSample}>Use sample</button>
              </div>
              <p className="quiet">Drop a picture on the page, or paste one.</p>
              <p className="note" hidden={!note}>{note}</p>
            </section>

            <section className="group">
              <p className="group-label">Dots</p>

              <div className="field">
                <div className="field-label">
                  <label htmlFor="density">Density</label>
                  <span className="readout">{spacingFromDensity(density).toFixed(1)} px</span>
                </div>
                <input
                  id="density"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={density}
                  style={densityFill}
                  onChange={(event) => setDensity(Number(event.target.value))}
                />
                <div className="scale"><span>Sparse</span><span>Dense</span></div>
              </div>

              <div className="field">
                <div className="field-label">
                  <label htmlFor="size">Dot size</label>
                  <span className="readout">{radiusFromSize(dotSize).toFixed(1)} px</span>
                </div>
                <input
                  id="size"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={dotSize}
                  style={sizeFill}
                  onChange={(event) => setDotSize(Number(event.target.value))}
                />
                <div className="scale"><span>Small</span><span>Large</span></div>
              </div>

              <div className="field">
                <div className="field-label">
                  <label htmlFor="contrast">Contrast</label>
                </div>
                <input
                  id="contrast"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={contrast}
                  style={contrastFill}
                  onChange={(event) => setContrast(Number(event.target.value))}
                />
                <div className="scale"><span>Soft</span><span>Firm</span></div>
              </div>
            </section>

            <section className="group">
              <p className="group-label">Ink</p>
              <div className="colors">
                <label className="color-field">
                  <input type="color" value={ink} onChange={(event) => setInk(event.target.value)} />
                  Ink
                </label>
                <label className="color-field">
                  <input type="color" value={paper} onChange={(event) => setPaper(event.target.value)} />
                  Paper
                </label>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={invert}
                  onChange={(event) => setInvert(event.target.checked)}
                />
                Invert tones
              </label>
            </section>

            <section className="group">
              <div className="actions">
                <button type="button" onClick={downloadPicture}>Download PNG</button>
                <button
                  type="button"
                  className="ghost"
                  aria-pressed={showingOriginal}
                  onClick={toggleCompare}
                >
                  {compareLabel}
                </button>
              </div>
              <p className="quiet">The picture stays in this browser.</p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Stipple;
