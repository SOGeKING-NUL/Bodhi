/** Microphone in (16 kHz PCM, 100 ms at a time) and speech out (gapless PCM). */

export const MIC_RATE = 16000;

// Averages each group of input samples down to 16 kHz. Runs off the main thread so a
// busy page cannot make the recording stutter.
const WORKLET = `
registerProcessor("mic", class extends AudioWorkletProcessor {
  constructor() { super(); this.ratio = sampleRate / ${MIC_RATE}; this.out = new Int16Array(${MIC_RATE / 10}); this.n = 0; this.sum = 0; this.count = 0; this.pos = 0; }
  process(inputs) {
    const ch = inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      this.sum += ch[i]; this.count++; this.pos++;
      if (this.pos >= this.ratio) {
        this.pos -= this.ratio;
        const s = Math.max(-1, Math.min(1, this.sum / this.count));
        this.out[this.n++] = s * 32767; this.sum = 0; this.count = 0;
        if (this.n === this.out.length) { this.port.postMessage(this.out.slice().buffer); this.n = 0; }
      }
    }
    return true;
  }
});`;

/** 0..1 loudness of a chunk, for the level meter. */
export function loudness(pcm: ArrayBuffer): number {
  const s = new Int16Array(pcm);
  let sum = 0;
  for (let i = 0; i < s.length; i += 4) sum += s[i] * s[i];
  return Math.min(1, Math.sqrt(sum / (s.length / 4)) / 5000);
}

export class Mic {
  onChunk: (pcm: ArrayBuffer) => void = () => {};
  /** 0..1 loudness of the last tenth of a second. */
  level = 0;
  private ctx?: AudioContext;
  private stream?: MediaStream;

  async start(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    const ctx = (this.ctx = new AudioContext());
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const node = new AudioWorkletNode(ctx, "mic", { numberOfOutputs: 0 });
    node.port.onmessage = (e) => { const pcm = e.data as ArrayBuffer; this.level = loudness(pcm); this.onChunk(pcm); };
    ctx.createMediaStreamSource(this.stream).connect(node);
    await ctx.resume();
  }

  stop(): void {
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.ctx?.close().catch(() => {});
    this.stream = this.ctx = undefined;
  }
}

/** Plays the sentences of one turn back to back and reports what is actually being heard. */
export class Player {
  rate = 24000;
  onSentence: (turn: number, seq: number) => void = () => {};
  onDone: (turn: number) => void = () => {};
  private ctx?: AudioContext;
  private out?: AnalyserNode;
  private samples = new Float32Array(512);
  private sources = new Set<AudioBufferSourceNode>();
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private nextAt = 0;
  private turn = -1;
  private pending: { turn: number; seq: number; chars: number }[] = [];

  /** Must be called from a click, or browsers keep the sound off. */
  async unlock(): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = this.ctx.createAnalyser();
      this.out.fftSize = 512;
      this.out.connect(this.ctx.destination);
    }
    await this.ctx.resume();
  }

  /** 0..1 loudness of what is coming out of the speakers right now. */
  level(): number {
    if (!this.out) return 0;
    this.out.getFloatTimeDomainData(this.samples);
    return Math.min(1, Math.sqrt(this.samples.reduce((sum, v) => sum + v * v, 0) / this.samples.length) * 5);
  }

  private at(time: number, run: () => void): void {
    const id = setTimeout(() => { this.timers.delete(id); run(); }, Math.max(0, (time - (this.ctx?.currentTime ?? 0)) * 1000));
    this.timers.add(id);
  }

  private head(): number {
    return Math.max(this.nextAt, (this.ctx?.currentTime ?? 0) + 0.06);
  }

  sentence(turn: number, seq: number, text: string): void {
    this.settleSilent();
    this.turn = turn;
    if (seq >= 0) this.pending.push({ turn, seq, chars: text.length });
  }

  /** A sentence that arrived without sound is shown for about as long as it takes to read. */
  private settleSilent(): void {
    for (const s of this.pending) {
      const start = this.head();
      this.at(start, () => this.onSentence(s.turn, s.seq));
      this.nextAt = start + s.chars * 0.06;
    }
    this.pending = [];
  }

  audio(data: ArrayBuffer): void {
    const ctx = this.ctx;
    if (!ctx || data.byteLength < 2) return;
    const start = this.head();
    for (const s of this.pending.splice(0)) this.at(start, () => this.onSentence(s.turn, s.seq));
    const pcm = new Int16Array(data, 0, data.byteLength >> 1);
    const buffer = ctx.createBuffer(1, pcm.length, this.rate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.out!);
    src.onended = () => this.sources.delete(src);
    this.sources.add(src);
    src.start(start);
    this.nextAt = start + buffer.duration;
  }

  end(turn: number): void {
    this.settleSilent();
    this.at(this.nextAt, () => this.onDone(turn));
  }

  stop(turn: number): void {
    if (turn < this.turn) return; // a newer turn is already playing
    this.sources.forEach((s) => { s.onended = null; s.stop(); });
    this.sources.clear();
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.pending = [];
    this.nextAt = 0;
  }

  close(): void {
    this.stop(Infinity);
    void this.ctx?.close().catch(() => {});
    this.ctx = undefined;
  }
}
