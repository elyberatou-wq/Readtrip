/*! h264-mp4-encoder 2.0.0 | MIT License | https://github.com/TrevorSundberg/h264-mp4-encoder | Contains code listed in THIRD_PARTY_LICENSES.md there */

// src/canvas.ts
var scratch = {};
var draw = (place, image, width, height, read) => {
  let context = scratch[place];
  if (!context || context.canvas.width !== width || context.canvas.height !== height) {
    const canvas = typeof OffscreenCanvas === "undefined" ? Object.assign(document.createElement("canvas"), { width, height }) : new OffscreenCanvas(width, height);
    context = scratch[place] = canvas.getContext("2d", { alpha: false, willReadFrequently: place === "cpu" });
  }
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0);
  try {
    return read(context);
  } catch (error) {
    scratch[place] = void 0;
    throw error;
  }
};
var readPixels = (image, width, height) => draw("cpu", image, width, height, (context) => context.getImageData(0, 0, width, height).data);
var flatten = (image, width, height) => draw("gpu", image, width, height, ({ canvas }) => new VideoFrame(canvas, { timestamp: 0, alpha: "discard" }));
var get2d = (canvas) => {
  try {
    return canvas.getContext("2d");
  } catch {
    return null;
  }
};
var blendWithBlack = (pixels) => {
  const words = new Uint32Array(pixels.buffer);
  let all = -1;
  for (let i = 0; i < words.length; ++i) all &= words[i];
  if (all >>> 24 === 255) return;
  for (let at = 0; at < pixels.length; at += 4) {
    const alpha = pixels[at + 3];
    for (let channel2 = at; channel2 < at + 3; ++channel2) pixels[channel2] = pixels[channel2] * alpha / 255;
  }
};
var grabCanvas = (canvas, width, height) => {
  if (canvas.width !== width || canvas.height !== height) {
    throw new RangeError(`The canvas is ${canvas.width}x${canvas.height}, but the video is ${width}x${height}`);
  }
  const context = get2d(canvas);
  const attributes = context?.getContextAttributes?.();
  const isAccelerated = "userAgentData" in navigator && !attributes?.willReadFrequently;
  if (!context || isAccelerated) return readPixels(canvas, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  if (attributes?.alpha !== false) blendWithBlack(pixels);
  return pixels;
};

// src/avc.ts
var joinBytes = (parts) => {
  const joined = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let at = 0;
  for (const part of parts) {
    joined.set(part, at);
    at += part.length;
  }
  return joined;
};

// wasm:simd
var simd_default = new URL("./simd.wasm", import.meta.url);

// src/native.ts
var FORMATS = ["rgba", "bgra", "i420", "nv12"];
var frameSize = (width, height, format) => format === "rgba" || format === "bgra" ? width * height * 4 : width * height * 3 / 2;
var unpack = (text) => {
  const bytes = Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
};
var download = async (source) => {
  if (!(source instanceof Response)) {
    const files2 = String(source).startsWith("file:") ? globalThis.process?.getBuiltinModule?.("node:fs/promises") : void 0;
    if (files2) return files2.readFile(new URL(source));
  }
  const response = source instanceof Response ? source : await fetch(source);
  if (!response.ok) throw new Error(`Cannot load the WebAssembly from ${response.url}: HTTP ${response.status}`);
  return response.arrayBuffer();
};
var compile = async (source) => {
  if (source instanceof WebAssembly.Module) return source;
  const isRemote = typeof source === "string" || source instanceof URL || source instanceof Response;
  const bytes = isRemote ? await download(source) : source;
  try {
    return await WebAssembly.compile(bytes);
  } catch (error) {
    throw new Error(
      `Cannot compile the WebAssembly: ${error.message}. If this engine lacks SIMD, pass { wasm } with the URL of h264-mp4-encoder/scalar.wasm.`,
      { cause: error }
    );
  }
};
var embeddedModule;
var loadModule = (source) => {
  if (source) return compile(source);
  if (!embeddedModule) {
    embeddedModule = typeof simd_default === "string" ? unpack(simd_default).then(compile) : compile(simd_default);
    embeddedModule.catch(() => embeddedModule = void 0);
  }
  return embeddedModule;
};
var instantiate = async (module) => {
  const { exports } = await WebAssembly.instantiate(module);
  const native = exports;
  native._initialize();
  return { ...native, view: (pointer, size) => new Uint8Array(native.memory.buffer, pointer >>> 0, size) };
};
var outOfMemory = () => new Error("Out of memory");
var toBytes = (data) => ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : new Uint8Array(data);

// src/settings.ts
var DEFAULTS = {
  width: 0,
  height: 0,
  frameRate: 30,
  kbps: 0,
  speed: 0,
  quantizationParameter: 33,
  groupOfPictures: 20,
  temporalDenoise: false,
  desiredNaluBytes: 0,
  colorSpace: "bt709",
  onData: null
};
var MAX_SIDE = 8176;
var integer = (settings, name, low, high) => {
  const value = settings[name];
  if (!Number.isInteger(value) || value < low || value > high) {
    throw new RangeError(`${name} must be an integer from ${low} to ${high}, not ${String(value)}`);
  }
};
var positive = (name, value) => {
  if (!(value > 0 && value < Infinity)) throw new RangeError(`${name} must be greater than 0, not ${String(value)}`);
};
var checkRate = (settings) => {
  positive("frameRate", settings.frameRate);
  integer(settings, "kbps", 0, 2147483647);
  integer(settings, "speed", 0, 10);
  integer(settings, "quantizationParameter", 10, 51);
};
var checkSettings = (settings) => {
  for (const side of ["width", "height"]) {
    integer(settings, side, 2, MAX_SIDE);
    if (settings[side] % 2) throw new RangeError(`${side} must be a multiple of 2, not ${settings[side]}`);
  }
  checkRate(settings);
  integer(settings, "groupOfPictures", 0, 2147483647);
  integer(settings, "desiredNaluBytes", 0, 2147483647);
  if (settings.colorSpace !== "bt709" && settings.colorSpace !== "bt601") {
    throw new RangeError(`colorSpace must be "bt709" or "bt601", not ${String(settings.colorSpace)}`);
  }
};
var checkDuration = (duration) => {
  if (duration !== void 0) positive("duration", duration);
};
var matrixOf = (settings) => settings.colorSpace === "bt601" ? 0 : 1;

// src/container.ts
var VIDEO = 0;
var AUDIO = 1;
var AAC_RATES = [96e3, 88200, 64e3, 48e3, 44100, 32e3, 24e3, 22050, 16e3, 12e3, 11025, 8e3, 7350];
var INTERLEAVE = 0.5;
var describeAudio = (track) => {
  if (track.description) return toBytes(track.description).slice();
  const { sampleRate, numberOfChannels: channels } = track;
  if (track.codec === "opus") {
    if (channels > 2) throw new Error("Opus with more than 2 channels needs a description");
    const head = new Uint8Array([79, 112, 117, 115, 72, 101, 97, 100, 1, channels, 56, 1, 0, 0, 0, 0, 0, 0, 0]);
    new DataView(head.buffer).setUint32(12, sampleRate, true);
    return head;
  }
  const rate = AAC_RATES.indexOf(sampleRate);
  const layout = channels === 8 ? 7 : channels;
  if (rate < 0 || channels === 7 || !(layout > 0 && layout < 8)) throw new Error(`AAC at ${sampleRate} Hz with ${channels} channels needs a description`);
  return new Uint8Array([2 << 3 | rate >> 1, (rate & 1) << 7 | layout << 3]);
};
var opusDuration = ([first = 31 << 3, second = 0]) => {
  const kind = first >> 3;
  const frame = kind < 12 ? [10, 20, 40, 60][kind & 3] : kind < 16 ? [10, 20][kind & 1] : [2.5, 5, 10, 20][kind & 3];
  return frame * [1, 2, 2, second & 63][first & 3] / 1e3 || 0.02;
};
var isPlainAac = ([first, second], sampleRate) => (first << 8 | second) >> 7 === (2 << 4 | AAC_RATES.indexOf(sampleRate)) && !(second & 4);
var createContainer = (native, settings) => {
  const muxer = native.hme_muxer_create();
  if (!muxer) throw outOfMemory();
  let video = [];
  let audio = [];
  let audioTrack;
  let audioDuration;
  let hasVideo = false;
  let sets = new Uint8Array(0);
  let setsInSamples = false;
  let started = false;
  const check = (result) => {
    if (result < 0) throw result === -2 ? outOfMemory() : new Error("The video is too large, or its settings are not valid in an MP4");
    return result;
  };
  const withBytes = (arrays, use) => {
    const pointers = arrays.map((array) => native.hme_alloc(array.length));
    try {
      if (pointers.includes(0)) throw outOfMemory();
      arrays.forEach((array, i) => native.view(pointers[i], array.length).set(array));
      check(use(...pointers));
    } finally {
      pointers.forEach(native.hme_free);
    }
  };
  const durationOf = (sample) => sample.duration ?? 1 / settings.frameRate;
  const record = (track, sample) => {
    check(native.hme_muxer_sample(muxer, track, sample.data.length, durationOf(sample), +sample.isKey));
  };
  const assemble = (build, media) => {
    const headerSize = check(build(muxer));
    const file = new Uint8Array(media.reduce((size, data) => size + data.length, headerSize));
    file.set(native.view(native.hme_muxer_output(muxer), headerSize));
    let at = headerSize;
    for (const data of media) {
      file.set(data, at);
      at += data.length;
    }
    return file;
  };
  const flushFragment = () => {
    if (!hasVideo || !(video.length || audio.length)) return;
    if (!started) {
      started = true;
      settings.onData(assemble(native.hme_muxer_init_segment, []));
    }
    const samples = [...video, ...audio];
    video.forEach((sample) => record(VIDEO, sample));
    audio.forEach((sample) => record(AUDIO, sample));
    video = [];
    audio = [];
    settings.onData(assemble(native.hme_muxer_fragment, samples.map((sample) => sample.data)));
  };
  return {
    setVideo(sps, pps) {
      const next = joinBytes([sps, pps].flatMap((set) => [new Uint8Array([0, 0, set.length >> 8, set.length]), set]));
      if (hasVideo) {
        if (next.length === sets.length && next.every((byte, i) => byte === sets[i])) return;
        if (!setsInSamples) video.forEach((sample) => {
          if (sample.isKey) sample.data = joinBytes([sets, sample.data]);
        });
        setsInSamples = true;
        sets = next;
        return;
      }
      sets = next;
      hasVideo = true;
      withBytes(
        [sps, pps],
        (spsAt, ppsAt) => native.hme_muxer_video(muxer, settings.width, settings.height, matrixOf(settings), spsAt, sps.length, ppsAt, pps.length)
      );
    },
    addVideo(data, isKey, duration) {
      if (isKey && settings.onData && video.length) flushFragment();
      video.push({ data: isKey && setsInSamples ? joinBytes([sets, data]) : data, isKey, duration });
    },
    addAudioTrack(track) {
      if (audioTrack) throw new Error("There is already an audio track");
      if (started) throw new Error("Add the audio track before the second group of pictures when using onData");
      if (track.codec !== "aac" && track.codec !== "opus") throw new Error(`Unsupported audio codec: ${String(track.codec)}`);
      const config = describeAudio(track);
      withBytes(
        [config],
        (at) => native.hme_muxer_audio(muxer, track.codec === "aac" ? 0 : 1, track.sampleRate, track.numberOfChannels, at, config.length)
      );
      audioTrack = { ...track };
      const standard = 1024 / track.sampleRate;
      const isPlain2 = isPlainAac(config, track.sampleRate);
      audioDuration = track.codec === "opus" ? opusDuration : (_, own) => own && !isPlain2 ? own / 1e6 : standard;
    },
    addAudioChunk(chunk, duration) {
      if (!audioTrack) throw new Error("Call addAudioTrack before addAudioChunk");
      checkDuration(duration);
      let data;
      let own;
      if ("copyTo" in chunk) {
        data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        own = chunk.duration;
      } else {
        data = toBytes(chunk).slice();
      }
      audio.push({ data, isKey: true, duration: duration ?? audioDuration(data, own) });
    },
    finish() {
      if (!hasVideo) throw new Error("No frames were added");
      if (settings.onData) {
        flushFragment();
        return new Uint8Array(0);
      }
      const media = [];
      let nextAudio = 0;
      let videoTime = 0;
      let audioTime = 0;
      const addAudioUntil = (time) => {
        while (nextAudio < audio.length && audioTime < time) {
          const sample = audio[nextAudio++];
          record(AUDIO, sample);
          media.push(sample.data);
          audioTime += sample.duration;
        }
      };
      let switchAt = 0;
      for (const sample of video) {
        if (videoTime >= switchAt) {
          switchAt = videoTime + INTERLEAVE;
          addAudioUntil(switchAt);
        }
        record(VIDEO, sample);
        media.push(sample.data);
        videoTime += durationOf(sample);
      }
      addAudioUntil(Infinity);
      return assemble(native.hme_muxer_faststart, media);
    },
    destroy: () => native.hme_muxer_destroy(muxer)
  };
};

// src/file-system.ts
var files = /* @__PURE__ */ new Map();
var normalize = (path) => path.replace(/^(\.?\/)+/, "");
var find = (path) => {
  const file = files.get(normalize(path));
  if (!file) throw new Error(`No such file: ${path}`);
  return file;
};
function readFile(path, options) {
  const file = find(path);
  return options?.encoding === "utf8" ? new TextDecoder().decode(file) : file.slice();
}
var fileSystem = {
  readFile,
  writeFile(path, data) {
    files.set(normalize(path), typeof data === "string" ? new TextEncoder().encode(data) : toBytes(data).slice());
  },
  unlink(path) {
    find(path);
    files.delete(normalize(path));
  },
  rename(from, to) {
    const file = find(from);
    files.delete(normalize(from));
    files.set(normalize(to), file);
  },
  // Files may have any path, so there is nothing to create.
  mkdir() {
  },
  readdir(path) {
    const folder = normalize(`${path}/`).replace(/\/+$/, "/");
    const inside = [...files.keys()].filter((name) => name.startsWith(folder));
    return [".", "..", ...new Set(inside.map((name) => name.slice(folder.length).split("/")[0]))];
  },
  stat: (path) => ({ size: find(path).length })
};

// src/frames.ts
var createFrameEncoder = (native, settings) => {
  const { width, height } = settings;
  const encoder = native.hme_encoder_create(
    width,
    height,
    settings.groupOfPictures,
    +settings.temporalDenoise,
    matrixOf(settings),
    settings.frameRate,
    settings.kbps
  );
  if (!encoder) throw new Error(`Cannot create a ${width}x${height} encoder: too large, or out of memory`);
  const copy = (pointer, size) => native.view(pointer, size).slice();
  const packet = (size) => {
    if (size < 0) throw size === -2 ? outOfMemory() : new Error("Encoding failed");
    return { data: copy(native.hme_encoder_output(encoder), size), isKey: !!native.hme_encoder_is_key(encoder) };
  };
  return {
    input(format) {
      const pointer = native.hme_encoder_input(encoder, FORMATS.indexOf(format));
      if (!pointer) throw outOfMemory();
      return native.view(pointer, frameSize(width, height, format));
    },
    setRate(rate) {
      native.hme_encoder_rate(encoder, rate.speed, rate.quantizationParameter, rate.kbps, rate.frameRate, settings.desiredNaluBytes);
    },
    encode: (format) => packet(native.hme_encoder_encode(encoder, FORMATS.indexOf(format))),
    store(format) {
      const stored = native.hme_encoder_store(encoder, FORMATS.indexOf(format));
      if (!stored) throw outOfMemory();
      return stored;
    },
    encodeStored(stored) {
      const result = packet(native.hme_encoder_encode_stored(encoder, stored));
      native.hme_free(stored);
      return result;
    },
    beginGroup: (index) => native.hme_encoder_begin_group(encoder, index),
    destroy: () => native.hme_encoder_destroy(encoder),
    parameterSets: () => ({
      sps: copy(native.hme_encoder_sps(encoder), native.hme_encoder_sps_size(encoder)),
      pps: copy(native.hme_encoder_pps(encoder), native.hme_encoder_pps_size(encoder))
    })
  };
};

// src/encoder.ts
var LOCKED = [
  "width",
  "height",
  "groupOfPictures",
  "temporalDenoise",
  "desiredNaluBytes",
  "colorSpace",
  "onData"
];
var INTEGERS = [
  "width",
  "height",
  "kbps",
  "speed",
  "quantizationParameter",
  "groupOfPictures",
  "desiredNaluBytes"
];
var createH264MP4Encoder = async (options = {}) => {
  let native = await instantiate(await loadModule(options.wasm));
  const properties = { ...DEFAULTS, outputFilename: "output.mp4", debug: false };
  let video;
  const current = () => {
    if (!native) throw new Error("The encoder was deleted");
    if (!video) throw new Error("Function initialize has not been called");
    return video;
  };
  const addFrame = (buffer, format, frameOptions) => {
    const state = current();
    const { frames, container } = state;
    if (!FORMATS.includes(format)) throw new RangeError(`Unknown pixel format: ${String(format)}`);
    checkDuration(frameOptions?.duration);
    checkRate(properties);
    const bytes = typeof buffer === "string" ? new TextEncoder().encode(buffer) : toBytes(buffer);
    const expected = frameSize(properties.width, properties.height, format);
    if (bytes.length !== expected) {
      throw new RangeError(`A ${properties.width}x${properties.height} ${format} frame has ${expected} bytes, not ${bytes.length}`);
    }
    frames.input(format).set(bytes);
    frames.setRate(properties);
    const { data, isKey } = frames.encode(format);
    if (!state.count) {
      const { sps, pps } = frames.parameterSets();
      container.setVideo(sps, pps);
    }
    container.addVideo(data, isKey, frameOptions?.duration);
    if (properties.debug) console.log(`frame=${state.count}, key=${isKey}, bytes=${data.length}`);
    ++state.count;
  };
  const encoder = {
    initialize() {
      if (!native) throw new Error("The encoder was deleted");
      if (video) throw new Error("Cannot call initialize more than once without calling finalize");
      checkSettings(properties);
      video = { frames: createFrameEncoder(native, properties), container: createContainer(native, properties), count: 0 };
    },
    addFrameYuv: (buffer, frameOptions) => addFrame(buffer, "i420", frameOptions),
    addFrameRgba: (buffer, frameOptions) => addFrame(buffer, "rgba", frameOptions),
    addFrame,
    addFrameCanvas(canvas, frameOptions) {
      current();
      addFrame(grabCanvas(canvas, properties.width, properties.height), "rgba", frameOptions);
    },
    addAudioTrack: (track) => current().container.addAudioTrack(track),
    addAudioChunk: (chunk, duration) => current().container.addAudioChunk(chunk, duration),
    finalize() {
      const { frames, container } = current();
      checkRate(properties);
      const file = container.finish();
      container.destroy();
      frames.destroy();
      video = void 0;
      if (!properties.onData) fileSystem.writeFile(properties.outputFilename, file);
      return file;
    },
    delete() {
      video = void 0;
      native = void 0;
    },
    FS: fileSystem
  };
  for (const name of Object.keys(properties)) {
    Object.defineProperty(encoder, name, {
      configurable: true,
      enumerable: true,
      get: () => properties[name],
      set(value) {
        if (video && LOCKED.includes(name)) throw new Error(`Cannot set ${name} after initialize`);
        properties[name] = INTEGERS.includes(name) && typeof value === "number" ? Math.trunc(value) : value;
      }
    });
  }
  return encoder;
};

// src/webgpu/registry.ts
var KEY = /* @__PURE__ */ Symbol.for(`h264-mp4-encoder ${"2.0.0"} webgpu`);
var registry = globalThis;
var getWebGpu = () => {
  const create = registry[KEY];
  if (create) return create;
  throw new Error(`The backend "webgpu" is a separate file. Add import "h264-mp4-encoder/webgpu", or a <script> with dist/h264-mp4-encoder.webgpu.min.js of version ${"2.0.0"}.`);
};

// src/backend.ts
var BACKENDS = ["wasm", "webcodecs", "webgpu", "auto"];
var BUDGET = 600;
var ATTEMPTS = 2;
var FAST = 3;
var ADVANTAGE = 0.8;
var known = /* @__PURE__ */ new Map();
var distrust = (choice) => {
  for (const entry of known.values()) if (entry.choice === choice) Object.assign(entry, { choice: void 0, attempts: ATTEMPTS });
};
var isHardwareKnown;
var askForHardware = () => {
  isHardwareKnown = false;
  const answer = () => {
    isHardwareKnown = true;
  };
  VideoEncoder.isConfigSupported({ codec: "avc1.64001F", width: 1280, height: 720, hardwareAcceleration: "prefer-hardware" }).then(answer, answer);
};
var checkBackend = (backend) => {
  if (!BACKENDS.includes(backend)) throw new RangeError(`backend must be "wasm", "webcodecs", "webgpu" or "auto", not ${String(backend)}`);
  if (backend === "webcodecs" && typeof VideoEncoder === "undefined") {
    throw new Error('There is no WebCodecs VideoEncoder here. It needs a recent browser and a page from https or localhost. Use the backend "auto" or "wasm" instead.');
  }
  if (backend === "webgpu" && !globalThis.navigator?.gpu) {
    throw new Error('There is no WebGPU here. It needs a recent browser and a page from https or localhost. Use the backend "wasm" instead.');
  }
  if (backend === "webgpu") getWebGpu();
  if (backend === "auto" && isHardwareKnown === void 0 && typeof VideoEncoder !== "undefined") askForHardware();
};
var probe = async (ask, worker, groupOfPictures, budget) => {
  const [answer] = await ask([worker], { type: "probe", groupOfPictures, budget });
  return answer.result;
};
var chooseBackend = async (backend, settings, groupOfPictures, workers, ask) => {
  if (backend === "wasm" || backend === "webgpu" || typeof VideoEncoder === "undefined") return;
  const { width, height, frameRate, kbps, speed } = settings;
  const isConstantQuality = !kbps;
  const key = [backend, width, height, frameRate, isConstantQuality, groupOfPictures, ...backend === "auto" ? [speed, workers.length] : []].join();
  const before = known.get(key);
  if (before && (before.choice || before.attempts >= ATTEMPTS)) return before.choice;
  if (backend === "webcodecs") {
    const { choice: choice2 } = await probe(ask, workers[0], groupOfPictures);
    if (!choice2) throw new Error(`This browser has no usable WebCodecs encoder for H.264 at ${width}x${height}. Use the backend "auto" or "wasm" instead.`);
    known.set(key, { choice: choice2, attempts: 1 });
    return choice2;
  }
  const measured = await ask(workers, { type: "measure" });
  const ours = 1 / measured.reduce((perMillisecond, { milliseconds }) => perMillisecond + 1 / milliseconds, 0);
  const isWorthIt = ours > FAST;
  if (isWorthIt && !isHardwareKnown) return;
  const found = isWorthIt ? await probe(ask, workers[0], groupOfPictures, BUDGET) : void 0;
  const choice = found && found.milliseconds < ours * ADVANTAGE ? found.choice : void 0;
  known.set(key, { choice, attempts: found?.isLate ? (before?.attempts ?? 0) + 1 : ATTEMPTS });
  return choice;
};

// worker:worker
var worker_default = '"use strict";(()=>{var N={},we=(e,r,o,a,t)=>{let i=N[e];if(!i||i.canvas.width!==o||i.canvas.height!==a){let n=typeof OffscreenCanvas>"u"?Object.assign(document.createElement("canvas"),{width:o,height:a}):new OffscreenCanvas(o,a);i=N[e]=n.getContext("2d",{alpha:!1,willReadFrequently:e==="cpu"})}i.fillRect(0,0,o,a),i.drawImage(r,0,0);try{return t(i)}catch(n){throw N[e]=void 0,n}},J=(e,r,o)=>we("cpu",e,r,o,a=>a.getImageData(0,0,r,o).data);var F={bt601:["8414, 16520, 3208","-4857, -9535, 14392","14392, -12052, -2340"],bt709:["5983, 20127, 2032","-3298, -11094, 14392","14392, -13072, -1320"]};var z=540672,X=(128<<17)+65536,D=e=>Math.ceil(e/8)*8,q=(e,r,o,a)=>{let t=D(o);if(t===o)return r.set(e);let[i,n]=[0,0];for(let s=0;s<a*2;++s){let u=s<a?1:2;r.set(e.subarray(i,i+o/u),n),i+=t/u,n+=o/u}},xe=`#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`,ge=({width:e,height:r,colorSpace:o,isUpsideDown:a,isTransparent:t})=>`#version 300 es\nprecision highp float;\nprecision highp int;\nuniform highp sampler2D image;\nout uvec4 result;\nivec3 rgb(int x, int y) {\nivec4 color = ivec4(texelFetch(image, ivec2(x, ${a?`${r-1} - y`:"y"}), 0) * 255. + .5);\nreturn ${t?"(color.rgb * color.a + 127) / 255":"color.rgb"};\n}\nint weigh(ivec3 color, ivec3 row) { return color.r * row.r + color.g * row.g + color.b * row.b; }\nint luma(int x, int y) { return (weigh(rgb(x, y), ivec3(${F[o][0]})) + ${z}) >> 15; }\nint chroma(int x, int y, ivec3 row) {\nreturn (weigh(rgb(x, y) + rgb(x + 1, y) + rgb(x, y + 1) + rgb(x + 1, y + 1), row) + ${X}) >> 17;\n}\nvoid main() {\nint x = int(gl_FragCoord.x), y = int(gl_FragCoord.y);\nif (y < ${r}) {\nx *= 4;\nresult = uvec4(luma(x, y), luma(x + 1, y), luma(x + 2, y), luma(x + 3, y));\nreturn;\n}\ny = (y - ${r}) * 2;\nif (x >= ${D(e)/8}) {\nx -= ${D(e)/8};\n++y;\n}\nbool isV = y >= ${r/2};\nivec3 row = isV ? ivec3(${F[o][2]}) : ivec3(${F[o][1]});\nx *= 8;\ny = (isV ? y - ${r/2} : y) * 2;\nresult = uvec4(chroma(x, y, row), chroma(x + 2, y, row), chroma(x + 4, y, row), chroma(x + 6, y, row));\n}`,re=(e,r,o)=>{let{width:a,height:t}=r,[i,n]=[D(a)/4,t*1.5];if(Math.max(a,n)>e.getParameter(e.MAX_TEXTURE_SIZE))return;let s=e.createProgram(),u=e.createVertexArray(),b=e.createFramebuffer(),[y,g]=[e.createTexture(),e.createTexture()],w=Array.from({length:o},()=>e.createBuffer()),A=[...w],P=!1,m=()=>{P=!0,e.deleteProgram(s),e.deleteVertexArray(u),e.deleteFramebuffer(b),[y,g].forEach(f=>e.deleteTexture(f)),w.forEach(f=>e.deleteBuffer(f))};for(let[f,E]of[[e.VERTEX_SHADER,xe],[e.FRAGMENT_SHADER,ge(r)]]){let h=e.createShader(f);e.shaderSource(h,E),e.compileShader(h),e.attachShader(s,h),e.deleteShader(h)}e.linkProgram(s),e.bindFramebuffer(e.FRAMEBUFFER,b);for(let[f,E,...h]of[[g,e.RGBA8UI,i,n],[y,r.isRgb?e.RGB8:e.RGBA8,a,t]])e.bindTexture(e.TEXTURE_2D,f),e.texStorage2D(e.TEXTURE_2D,1,E,...h),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let c=f=>(e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,f,0),e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE),p=f=>(e.bindBuffer(e.PIXEL_PACK_BUFFER,f),e.bufferData(e.PIXEL_PACK_BUFFER,i*n*4,e.STREAM_READ),e.getBufferParameter(e.PIXEL_PACK_BUFFER,e.BUFFER_SIZE)===i*n*4);if(!(c(y)&&c(g)&&e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)===e.RGBA_INTEGER&&e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)===e.UNSIGNED_BYTE&&w.every(p)&&e.getProgramParameter(s,e.LINK_STATUS))){m();return}return{isAlive:()=>!P&&!e.isContextLost()&&e.isProgram(s),destroy:m,start(f){let E=A.pop();if(!E)return;e.bindTexture(e.TEXTURE_2D,y),f(),e.bindFramebuffer(e.FRAMEBUFFER,b),e.viewport(0,0,i,n),e.useProgram(s),e.bindVertexArray(u),e.drawArrays(e.TRIANGLES,0,3),e.bindBuffer(e.PIXEL_PACK_BUFFER,E),e.readPixels(0,0,i,n,e.RGBA_INTEGER,e.UNSIGNED_BYTE,0);let h=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0);return e.flush(),{isReady(){let v=P||e.isContextLost()?e.WAIT_FAILED:e.clientWaitSync(h,0,0);if(v===e.WAIT_FAILED)throw e.deleteSync(h),new Error("The WebGL context of the canvas was lost before the frame could be read");return v!==e.TIMEOUT_EXPIRED},read(v){e.deleteSync(h),e.bindBuffer(e.PIXEL_PACK_BUFFER,E);let T=new Uint8Array(v),R=T.length===i*n*4?T:new Uint8Array(i*n*4);e.getBufferSubData(e.PIXEL_PACK_BUFFER,0,R),R!==T&&q(R,T,a,t),A.push(E)}}}}},L,ee=[],Ee=()=>(L||(L=new MessageChannel,L.port1.onmessage=()=>ee.shift()()),new Promise(e=>{ee.push(e),L.port2.postMessage(0)})),te=async e=>{for(;!e.isReady();){let r=performance.now();for(;performance.now()-r<.5;)await Ee()}};var Ae=3,_e=64*1024*1024,ve=60*1920*1080,k,Se=(e,r)=>{if((!k||k.isContextLost())&&(k=new OffscreenCanvas(1,1).getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,failIfMajorPerformanceCaveat:!0}),k?.pixelStorei(k.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0)),!k)return;let o=k,a=re(o,e,r);return a&&{destroy:a.destroy,start(t,i){let n=a.start(()=>o.texSubImage2D(o.TEXTURE_2D,0,0,0,o.RGBA,o.UNSIGNED_BYTE,t));return n&&te(n).then(()=>n.read(i))}}},Pe=({width:e,height:r,colorSpace:o},a)=>`\n@group(0) @binding(0) var image: texture_2d<f32>;\n@group(0) @binding(1) var<storage, read_write> yuv: array<u32>;\nfn rgb(x: u32, y: u32) -> vec3i { return vec3i(textureLoad(image, vec2u(x, y), 0).rgb * 255 + 0.5); }\nfn luma(color: vec3i) -> u32 { return u32((dot(color, vec3i(${F[o][0]})) + ${z}) >> 15); }\nfn chroma(sum: vec3i, row: vec3i) -> u32 { return u32((dot(sum, row) + ${X}) >> 17); }\n@compute @workgroup_size(8, 8) fn convert(@builtin(global_invocation_id) id: vec3u) {\nlet x = id.x * 8;\nlet y = id.y * 2;\nif (x >= ${e} || y >= ${r}) { return; }\nvar top: vec2u;\nvar bottom: vec2u;\nvar u: u32;\nvar v: u32;\nfor (var i = 0u; i < 4; i++) {\nlet a = rgb(x + i * 2, y);\nlet b = rgb(x + i * 2 + 1, y);\nlet c = rgb(x + i * 2, y + 1);\nlet d = rgb(x + i * 2 + 1, y + 1);\nlet shift = i % 2 * 16;\ntop[i / 2] |= (luma(a) | (luma(b) << 8)) << shift;\nbottom[i / 2] |= (luma(c) | (luma(d) << 8)) << shift;\nu |= chroma(a + b + c + d, vec3i(${F[o][1]})) << (i * 8);\nv |= chroma(a + b + c + d, vec3i(${F[o][2]})) << (i * 8);\n}\nlet at = (y * ${a} + x) / 4;\nyuv[at] = top.x;\nyuv[at + 1] = top.y;\nyuv[at + ${a/4}] = bottom.x;\nyuv[at + ${a/4+1}] = bottom.y;\nlet chroma_at = ${a*r/4} + id.y * ${a/8} + id.x;\nyuv[chroma_at] = u;\nyuv[chroma_at + ${a*r/16}] = v;\n}`,G,Re=async()=>{let e=await navigator.gpu?.requestAdapter();if(!e||e.info.isFallbackAdapter)return;let r=await e.requestDevice();return r.lost.then(()=>G=void 0),r},Te=async(e,r)=>{let o=await(G??=Re());if(!o)return;let{width:a,height:t}=e,i=D(a),n=i*t*3/2,s=o.createShaderModule({code:Pe(e,i)}),u=await o.createComputePipelineAsync({layout:"auto",compute:{module:s}}),b=o.createTexture({size:[a,t],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),y=o.createBuffer({size:n,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),g=o.createBindGroup({layout:u.getBindGroupLayout(0),entries:[{binding:0,resource:b.createView()},{binding:1,resource:{buffer:y}}]}),w=Array.from({length:r},()=>o.createBuffer({size:n,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})),A=[...w],P=async(m,c,p)=>{o.pushErrorScope("validation"),o.queue.copyExternalImageToTexture({source:m},{texture:b,premultipliedAlpha:!0},[a,t]);let _=o.createCommandEncoder(),l=_.beginComputePass();l.setPipeline(u),l.setBindGroup(0,g),l.dispatchWorkgroups(Math.ceil(i/64),Math.ceil(t/16)),l.end(),_.copyBufferToBuffer(y,0,p,0,n),o.queue.submit([_.finish()]);let[f]=await Promise.all([o.popErrorScope(),p.mapAsync(GPUMapMode.READ)]);if(f)throw f;q(new Uint8Array(p.getMappedRange()),new Uint8Array(c),a,t),p.unmap(),A.push(p)};return{start(m,c){let p=A.pop();return p&&P(m,c,p)},destroy:()=>[b,y,...w].forEach(m=>m.destroy())}},Ce=async(e,r,o)=>{let a=r.width*r.height,t=Math.max(1,Math.min(Ae,Math.floor(_e/(a*1.5)))),i=()=>Te(r,t).catch(()=>{}),n=!G,s=G&&await i()||Se(r,t),u=[],b=Promise.resolve(),y=0,g=0,w=!1,A=()=>{for(;u.length&&!w;){let{frame:m,output:c}=u[0],p;try{p=s.start(m,c)}catch(_){p=Promise.reject(_)}if(!p)return;u.shift(),m.close(),p.catch(()=>{}),b=b.then(()=>p).then(()=>o({type:"converted",id:e,data:c},[c]),()=>o({type:"converted",id:e})).then(()=>{--y,A()})}},P=async()=>{let m=await i();if(!m||w)return m?.destroy();let c=s;s=m;let p=b;A(),await p,c.destroy()};return{isUsable:!!s,add(m,c){u.push({frame:m,output:c}),A(),++y>1&&n&&(g+=a)>ve&&(n=!1,P())},close(){w=!0,u.splice(0).forEach(({frame:m})=>m.close()),s?.destroy()}}},oe=e=>{let r=new Map;return o=>{let{id:a}=o;if(o.type==="open"){let t=Ce(a,o,e);r.set(a,t),t.then(({isUsable:i})=>e({type:"opened",id:a,isUsable:i}),()=>e({type:"opened",id:a,isUsable:!1}));return}r.get(a)?.then(t=>o.type==="convert"?t.add(o.frame,o.output):t.close(),()=>{}),o.type==="close"&&r.delete(a)}};var $=["rgba","bgra","i420","nv12"],ne=(e,r,o)=>o==="rgba"||o==="bgra"?e*r*4:e*r*3/2;var K=async e=>{let{exports:r}=await WebAssembly.instantiate(e),o=r;return o._initialize(),{...o,view:(a,t)=>new Uint8Array(o.memory.buffer,a>>>0,t)}},V=()=>new Error("Out of memory"),ae=e=>ArrayBuffer.isView(e)?new Uint8Array(e.buffer,e.byteOffset,e.byteLength):new Uint8Array(e);var se=8e5;var ie=e=>e.colorSpace==="bt601"?0:1;var W=(e,r)=>{let{width:o,height:a}=r,t=e.hme_encoder_create(o,a,r.groupOfPictures,+r.temporalDenoise,ie(r),r.frameRate,r.kbps);if(!t)throw new Error(`Cannot create a ${o}x${a} encoder: too large, or out of memory`);let i=(s,u)=>e.view(s,u).slice(),n=s=>{if(s<0)throw s===-2?V():new Error("Encoding failed");return{data:i(e.hme_encoder_output(t),s),isKey:!!e.hme_encoder_is_key(t)}};return{input(s){let u=e.hme_encoder_input(t,$.indexOf(s));if(!u)throw V();return e.view(u,ne(o,a,s))},setRate(s){e.hme_encoder_rate(t,s.speed,s.quantizationParameter,s.kbps,s.frameRate,r.desiredNaluBytes)},encode:s=>n(e.hme_encoder_encode(t,$.indexOf(s))),store(s){let u=e.hme_encoder_store(t,$.indexOf(s));if(!u)throw V();return u},encodeStored(s){let u=n(e.hme_encoder_encode_stored(t,s));return e.hme_free(s),u},beginGroup:s=>e.hme_encoder_begin_group(t,s),destroy:()=>e.hme_encoder_destroy(t),parameterSets:()=>({sps:i(e.hme_encoder_sps(t),e.hme_encoder_sps_size(t)),pps:i(e.hme_encoder_pps(t),e.hme_encoder_pps_size(t))})}};var Me=[100,110,122,244,44,83,86,118,128,138,139,134,135],Be=e=>Array.from(e,r=>r.toString(2).padStart(8,"0")).join(""),j=(e,r)=>e.toString(2).padStart(r,"0"),O=e=>"0".repeat(Math.floor(Math.log2(e+1)))+(e+1).toString(2),ce=(e,r,o,a)=>{let t=Be(e.filter((d,x)=>!(d===3&&x>1&&!e[x-1]&&!e[x-2]))),i=8,n=d=>{if(i+d>t.length)throw new Error("The browser\'s encoder returned a damaged SPS");return d?parseInt(t.slice(i,i+=d),2):0},s=()=>{let d=0;for(;!n(1);)++d;return 2**d-1+n(d)},u=d=>{for(;d>0;--d)s()},b=()=>{let d=s();return d%2?(d+1)/2:-d/2},y=n(8);n(16),s();let g=1;if(Me.includes(y)&&(g=s(),g===3&&n(1),s(),s(),n(1),n(1))){for(let d=0;d<(g===3?12:8);++d)if(n(1))for(let x=0,C=8,S=8;x<(d<6?16:64);++x)S&&(S=(C+b()+256)%256),S&&(C=S)}s();let w=s();if(w===0&&s(),w===1){n(1),b(),b();for(let d=s();d>0;--d)b()}let A=s();n(1);let P=s()+1,m=s()+1,c=n(1);c||n(1),n(1);let[p,_,l,f]=n(1)?[s(),s(),s(),s()]:[0,0,0,0],E=P*16-(p+_)*2,h=(m*16-(l+f)*2)*(2-c);if(g!==1)throw new Error("The browser\'s encoder did not return 4:2:0 video");if(E!==r||h!==o)throw new Error(`The browser\'s encoder returned ${E}x${h} instead of ${r}x${o}`);let v=i;if(n(1)){n(1)&&n(8)===255&&n(32),n(1)&&n(1),n(1)&&n(5)&1&&n(24),n(1)&&u(2),n(1)&&n(65);let d=!1;for(let x=0;x<2;++x){if(!n(1))continue;d=!0;let C=s()+1;n(8);for(let S=0;S<C;++S)u(2),n(1);n(20)}if(n(d?2:1),n(1)&&(n(1),u(4),s()))throw new Error("The browser\'s encoder may reorder frames")}let T=[t.slice(0,v),"1","001","10101",j(1,8)+j(13,8)+j(a==="bt601"?6:1,8),"00000","11",O(0)+O(0)+O(15)+O(15),O(0)+O(A),"1"].join(""),R=[e[0]];for(let d=8;d<T.length;d+=8){let x=parseInt(T.slice(d,d+8).padEnd(8,"0"),2);x<4&&R.length>1&&!R.at(-1)&&!R.at(-2)&&R.push(3),R.push(x)}return new Uint8Array(R)},ue=e=>{let r=[],o=e[0]===1&&(e[4]&3)===3;for(let a=5,t=0;o&&t<2&&(e[a++]&(t?255:31))===1;++t){let n=e[a]<<8|e[a+1],s=e.slice(a+2,a+=2+n);n&&s.length===n&&r.push(s)}if(r.length!==2)throw new Error("The browser\'s encoder returned an unusable description");return{sps:r[0],pps:r[1]}},de=e=>{let r=new DataView(e.buffer,e.byteOffset,e.byteLength),o=[],a=!1;for(let t=0;t<e.length;){let i=t+4+(t+4<e.length?r.getUint32(t):0);if(i>e.length||i===t+4)throw new Error("The browser\'s encoder returned a damaged frame");let n=e[t+4]&31;n>=1&&n<=5&&o.push(e.subarray(t,i)),a||=n===5,t=i}if(!o.length)throw new Error("The browser\'s encoder returned an empty frame");return{data:Ue(o),isKey:a}},Ue=e=>{let r=new Uint8Array(e.reduce((a,t)=>a+t.length,0)),o=0;for(let a of e)r.set(a,o),o+=a.length;return r};var Fe=10,ke=4,Ie=512*1024*1024,De=15e3,fe=[[30,40500,1620,12500],[31,108e3,3600,17500],[32,216e3,5120,25e3],[40,245760,8192,25e3],[41,245760,8192,62500],[42,522240,8704,62500],[50,589824,22080,168750],[51,983040,36864,3e5],[52,2073600,36864,3e5],[60,4177920,139264,3e5],[61,8355840,139264,6e5],[62,16711680,139264,1e6]],Oe=(e,r,o,a)=>{let[t,i]=[Math.ceil(e/16),Math.ceil(r/16)],n=([,s,u,b])=>t*i<=u&&Math.max(t,i)**2<=u*8&&t*i*o<=s&&a<=b;return(fe.find(n)??fe.at(-1))[0]},Le=({width:e,height:r},{frameRate:o,quantizationParameter:a})=>{let t=e*r;return Math.max(20,t*o*.045*(2073600/t)**.25*2**((33-a)/6)/1e3)},H=(e,r,o)=>{let{width:a,height:t}=r,{profile:i,quantizer:n,...s}=e,u=n&&!o.kbps,b=Math.min(se,o.kbps||Math.round(Le(r,o)));return{...s,codec:`avc1.${i}${Oe(a,t,o.frameRate,u?0:b).toString(16).toUpperCase()}`,width:a,height:t,framerate:o.frameRate,avc:{format:"avc"},...u?{bitrateMode:"quantizer"}:{bitrate:b*1e3,bitrateMode:e.scalabilityMode?"variable":"constant"}}},me=e=>({matrix:e.colorSpace==="bt601"?"smpte170m":"bt709",primaries:"bt709",transfer:"iec61966-2-1",fullRange:!1}),le=e=>{let r,o=0;return{progress(){o=0,r?.()},until:a=>new Promise(t=>{o=0;let i=setInterval(()=>++o>Fe?e():r?.(),1e3);r=()=>{a()&&(clearInterval(i),r=void 0,t())},r()})}},pe=e=>{let r;return(o,a)=>{let{description:t,colorSpace:i}=a?.decoderConfig??{};if(t){if(i?.fullRange)throw new Error("The browser\'s encoder changed the range of the colors");let{sps:b,pps:y}=ue(ArrayBuffer.isView(t)?new Uint8Array(t.buffer,t.byteOffset,t.byteLength):new Uint8Array(t));r={sps:ce(b,e.width,e.height,e.colorSpace),pps:y}}let n=new Uint8Array(o.byteLength);o.copyTo(n);let{data:s,isKey:u}=de(n);if(!r)throw new Error("The browser\'s encoder returned no description");return{data:s,isKey:u,sets:u?r:void 0}}},be=(e,r,o,a,t,i,n)=>{let{width:s,height:u,groupOfPictures:b}=r,y=Math.ceil(s/16)*16,g=y*u,w=Math.max(32,Math.floor(Ie/(g*1.5))),A=me(r),P=d=>{let x=o(d,g*1.5);if(y===s)return x;let C=new Uint8Array(s*u*1.5),[S,U]=[0,0];for(let B=0;B<u*2;++B){let[M,I]=B<u?[s,y]:[s/2,y/2];C.set(x.subarray(S,S+M),U),S+=I,U+=M}return C},m,c=!1,p="",_=0,l=!1,f=[],E=()=>{m&&m.state!=="closed"&&m.close(),m=void 0},h=d=>{l||(l=!0,E(),i(d instanceof Error?d:new Error(String(d)),f.splice(0)),v.progress())},v=le(()=>h(new Error("The browser\'s encoder stopped responding"))),T=d=>{let x=pe(r),C=H(e,r,d),S=new VideoEncoder({output(U,B){if(!(l||m!==S))try{let M=f[0];if(!M||Math.abs(U.timestamp-M.time)*2>=M.duration)throw new Error("The browser\'s encoder reordered or dropped frames");let I=x(U,B);f.shift(),n&&a(M.stored),t({index:M.index,...I}),v.progress()}catch(M){h(M)}},error:h});m=S,S.ondequeue=v.progress,S.configure(C),c=C.bitrateMode==="quantizer"},R=async()=>{if(!m||l)return;let d=!1;m.flush().then(()=>{d=!0,v.progress()},h),await v.until(()=>l||d),!l&&f.length&&h(new Error("The browser\'s encoder dropped frames")),E()};return{finish:R,async add(d){try{let{rate:x,group:C,stored:S}=d;if(n&&!x.kbps&&!e.quantizer)throw new Error("The browser\'s encoder cannot hold the quality constant");let U=e.quantizer&&!x.kbps?"quantizer":`${x.kbps||`quality ${x.quantizationParameter}`} at ${x.frameRate}`,B=C!==void 0;if(!m||U!==p&&(B||!b)){if(await R(),l)return!1;T(x),p=U,B=!0}let M=Math.max(1,Math.round(1e6/x.frameRate)),I=new VideoFrame(P(S),{format:"I420",codedWidth:s,codedHeight:u,timestamp:_,duration:M,colorSpace:A});return f.push({...d,time:_,duration:M}),_+=M,m.encode(I,{keyFrame:B,...c&&{avc:{quantizer:x.quantizationParameter}}}),I.close(),n||a(S),await v.until(()=>l||m.encodeQueueSize<=ke&&f.length<w),!0}catch(x){let C=f.at(-1)?.index===d.index;return h(x),C}}}},Y=(e,r)=>{let o=e*r,a=new Uint8Array(o+4096),t=Uint8Array.from({length:4093},(i,n)=>Math.imul(n+1,2654435761)>>>28);for(let i=0;i<a.length;i+=t.length)a.set(t.subarray(0,a.length-i),i);for(let i=0,n=0;n<a.length;++i)for(let s=0;s<e&&n<a.length;++s,++n)a[n]+=90+((s>>3)*(i>>3)&63);return i=>{let n=new Uint8Array(o*1.5).fill(128,o);return n.set(a.subarray(i*6%4096,i*6%4096+o)),n}},Ge=[{profile:"6400",latencyMode:"quality"},{profile:"6400",latencyMode:"realtime",scalabilityMode:"L1T2"},{profile:"42E0",latencyMode:"quality"}],$e=1280*736,Q=({width:e,height:r})=>{for(;e*r>$e;)[e,r]=[e,r].map(o=>Math.ceil(o/4)*2);return{width:e,height:r}},Ve=async(e,r,o,a)=>{if(e.scalabilityMode&&r.groupOfPictures%4||!(await VideoEncoder.isConfigSupported(H(e,r,r))).supported||a())return;let{width:t,height:i}=o?Q(r):r,n={...r,width:t,height:i},s=H(e,n,n),u=Y(t,i),b=pe(n),y=[],g=!1,w=0,A=()=>{g=!0,P.progress()},P=le(A),m=new VideoEncoder({output(l,f){try{g||=l.timestamp!==y.length*1e3,y.push(b(l,f)),P.progress()}catch{A()}},error:A}),c=e.hardwareAcceleration==="prefer-hardware",p=s.bitrateMode==="quantizer",_=async(l,f)=>{let E=performance.now();for(;l>0;--l,++w){let v=new VideoFrame(u(w),{format:"I420",codedWidth:t,codedHeight:i,timestamp:w*1e3,duration:1e3,colorSpace:me(r)});m.encode(v,{keyFrame:w%4===0,...p&&{avc:{quantizer:w?20:40}}}),v.close()}let h=!0;return(f||!c)&&(h=!1,m.flush().then(()=>{h=!0,P.progress()},A)),await P.until(()=>g||a()||h&&y.length===w),performance.now()-E};try{m.configure(s);let l=0;if(o){await _(1,!1);let E=await _(4,c);if(l=E/4,!c&&!g&&!a()){let h=await _(10,!0);l=Math.max((h-E)/6,h/20)}}else await _(5,!0);if(!g&&!a()&&y.length===w&&y[0].isKey&&y[4].isKey&&!(p&&y[4].data.length<y[0].data.length*1.5))return l*r.width*r.height/(t*i)}catch{}finally{m.state!=="closed"&&m.close()}},ye=async(e,r)=>{let o=performance.now()+(r??De),a=()=>performance.now()>=o,t={milliseconds:1/0,isLate:!1},i=async(b,y)=>{for(let g of Ge){if(a())return;let w={...g,hardwareAcceleration:b,quantizer:y},A=await Ve(w,e,r!==void 0,a).catch(()=>{});if(A!==void 0){A<t.milliseconds&&Object.assign(t,{choice:w,milliseconds:A});return}}};if(typeof VideoEncoder>"u")return t;if(r===void 0){for(let b of e.kbps?[!1]:[!0,!1])for(let y of["prefer-hardware","prefer-software"])if(await i(y,b),t.choice)return t;return t}let n,s=new Promise(b=>{n=setTimeout(b,r)}),u=Promise.all([i("prefer-hardware",!e.kbps),i("prefer-software",!e.kbps)]);return await Promise.race([u,s]),clearTimeout(n),{...t,isLate:a()}};var We={RGBX:"rgba",BGRX:"bgra",I420:"i420",NV12:"nv12"},Ne={bt709:"bt709",smpte170m:"bt601",bt470bg:"bt601"},ze=async(e,r)=>{let{width:o,height:a}=Q(r),t=W(await K(e),{...r,width:o,height:a,kbps:0,groupOfPictures:0,onData:null});t.setRate({...r,kbps:0});let i=Y(o,a),n=[performance.now()],s=0;do t.input("i420").set(i(n.length)),t.encode("i420"),n.push(performance.now()),s=n.length>>1;while(n.at(-1)-n[s]<30);return(n.at(-1)-n[s])/(n.length-1-s)*r.width*r.height/(o*a)},he=e=>{let r,o,a,t,i,n=[],s=new MessageChannel,u=!1,b=()=>{!u&&n.length&&(u=!0,s.port2.postMessage(0))},y=c=>e.postMessage({type:"error",error:c instanceof Error?c:new Error(String(c))});s.port1.onmessage=()=>{u=!1;try{let{index:c,group:p,rate:_,stored:l}=n.shift();p!==void 0&&t.beginGroup(p),t.setRate(_);let{data:f,isKey:E}=t.encodeStored(l);e.postMessage({type:"packet",index:c,data:f,isKey:E,sets:E?t.parameterSets():void 0},[f.buffer]),b()}catch(c){y(c)}};let g,w=async c=>{if(g=void 0,"data"in c)return t.input(c.format).set(ae(c.data)),c.format;let{width:p,height:_}=r,l=c;typeof VideoFrame<"u"&&!(l instanceof VideoFrame)&&(l=new VideoFrame(c,{timestamp:0,alpha:"discard"}),c.close());try{if(typeof VideoFrame<"u"&&l instanceof VideoFrame){let f=We[l.format??""];if(f&&(f==="rgba"||f==="bgra"||Ne[l.colorSpace.matrix??""]===r.colorSpace&&!l.colorSpace.fullRange)){let{visibleRect:h,rotation:v,flip:T}=l,R=t.input(f);if(h?.width===p&&h.height===_&&!v&&!T&&l.allocationSize()===R.length){let d=performance.now();try{return await l.copyTo(R),g=performance.now()-d,f}catch{}}}}return t.input("rgba").set(J(l,p,_)),"rgba"}finally{l.close()}},A=c=>{i=void 0;let p=c.at(0);p&&(p.group??=r.groupOfPictures?Math.floor(p.index/r.groupOfPictures):0),n.push(...c),e.postMessage({type:"recovered"}),b()},P=oe((c,p)=>e.postMessage(c,p)),m=Promise.resolve();return c=>{if("id"in c)return P(c);m=m.then(async()=>{switch(c.type){case"start":return{settings:r,module:o}=c,a=await K(o),t=W(a,{...r,onData:null}),e.postMessage({type:"ready"});case"measure":return e.postMessage({type:"measured",milliseconds:await ze(o,r)});case"probe":return e.postMessage({type:"probed",result:await ye({...r,groupOfPictures:c.groupOfPictures},c.budget)});case"browser":r.groupOfPictures=c.groupOfPictures,t.destroy(),t=W(a,{...r,onData:null}),i=be(c.choice,r,a.view,a.hme_free,T=>e.postMessage({type:"packet",...T},[T.data.buffer]),(T,R)=>c.recover?A(R):y(T),c.recover);return;case"finish":return i?.finish()}let{index:p,group:_,rate:l,source:f}=c,E=await w(f),h={index:p,group:_,rate:l,stored:t.store(E)};await i?.add(h)||n.push(h);let v="data"in f&&f.reuse?f.data:void 0;e.postMessage({type:"taken",buffer:v,copyTime:g},v?[v]:[]),b()}).catch(y)}},Z=globalThis.process?.getBuiltinModule?.("node:worker_threads")?.parentPort;if(Z)Z.on("message",he(Z));else{let e=he(globalThis);globalThis.onmessage=r=>e(r.data)}})();\n';

// src/thread.ts
var spawn = (source, onMessage, onError) => {
  const node = globalThis.process?.getBuiltinModule?.("node:worker_threads");
  if (node && typeof source !== "function") {
    const worker2 = source ? new node.Worker(source) : new node.Worker(worker_default, { eval: true });
    worker2.on("message", onMessage);
    worker2.on("error", (error) => onError(error));
    return {
      postMessage: (message, transfer) => worker2.postMessage(message, transfer),
      terminate: () => void worker2.terminate()
    };
  }
  let worker;
  if (typeof source === "function") {
    worker = source();
  } else if (source) {
    worker = new Worker(source);
  } else {
    const url = URL.createObjectURL(new Blob([worker_default], { type: "text/javascript" }));
    worker = new Worker(url);
    URL.revokeObjectURL(url);
  }
  worker.onmessage = (event) => onMessage(event.data);
  worker.onmessageerror = () => onError(new Error("A message from the worker could not be read"));
  worker.onerror = (event) => {
    event.preventDefault();
    onError(
      new Error(
        event.message || "The worker could not start. If a Content-Security-Policy blocks blob: workers, host h264-mp4-encoder/worker yourself and pass its URL as the worker option."
      )
    );
  };
  return {
    postMessage: (message, transfer) => worker.postMessage(message, transfer),
    terminate: () => worker.terminate()
  };
};

// src/gpu.ts
var BACKLOG = 5;
var FIRST_READS = 3;
var MIN_PIXELS = 640 * 360;
var plainCopy = (pixels) => 1 + pixels * 2e-6;
var PATIENCE = 10;
var LINGER = 2e3;
var clients = /* @__PURE__ */ new Map();
var nextId = 0;
var converters;
var stopping;
var isBroken = false;
var stop = () => {
  converters?.terminate();
  converters = void 0;
};
var connect = (worker, client) => {
  clearTimeout(stopping);
  converters ??= spawn(
    worker,
    (message) => {
      const receiver = clients.get(message.id);
      if (message.type === "opened") receiver?.opened(message.isUsable);
      else receiver?.converted(message.data);
    },
    () => {
      isBroken = true;
      stop();
      clients.forEach((receiver) => receiver.opened(false));
    }
  );
  const id = nextId++;
  clients.set(id, client);
  return { id, thread: converters };
};
var disconnect = (id) => {
  if (!clients.delete(id)) return;
  converters?.postMessage({ type: "close", id }, []);
  if (!clients.size) stopping = setTimeout(stop, LINGER);
};
var isPlain = ({ format, colorSpace }) => (format === "RGBX" || format === "BGRX") && colorSpace.primaries === "bt709" && colorSpace.transfer === "iec61966-2-1";
var createGpuPath = (isAllowed, width, height, colorSpace, worker, createOutput) => {
  let isIdle = isAllowed && width * height >= MIN_PIXELS && "userAgentData" in (globalThis.navigator ?? {});
  let isWanted = false;
  let connection;
  let isReady = false;
  const plain = plainCopy(width * height);
  let measurements = 0;
  let fastest = Infinity;
  let excess = 0;
  let hasHeldUp = false;
  const waiting2 = [];
  const close = () => {
    isReady = false;
    if (connection) disconnect(connection.id);
    connection = void 0;
    waiting2.splice(0).forEach((resolve) => resolve());
  };
  return {
    measured(milliseconds, isHeldUp) {
      if (!isWanted) return;
      ++measurements;
      fastest = Math.min(fastest, milliseconds);
      excess += Math.max(0, milliseconds - plain);
      hasHeldUp ||= isHeldUp;
      if (!isIdle || !hasHeldUp || measurements < FIRST_READS || fastest < plain || excess < PATIENCE) return;
      isIdle = false;
      if (isBroken) return;
      connection = connect(worker, {
        opened(isUsable) {
          isReady = isUsable;
          if (!isUsable) close();
        },
        converted(data) {
          if (data) waiting2.shift()?.(data);
          else close();
        }
      });
      connection.thread.postMessage({ type: "open", id: connection.id, width, height, colorSpace }, []);
    },
    convert(source, isCanvas2) {
      if (!isCanvas2 || !("colorSpace" in source) || !isPlain(source)) return source;
      isWanted = true;
      if (!isReady) return source;
      const frame = source.clone();
      const output = createOutput();
      connection.thread.postMessage({ type: "convert", id: connection.id, frame, output }, [frame, output]);
      return new Promise((resolve) => waiting2.push(resolve)).then((data) => {
        if (!data) return source;
        source.close();
        return { data, format: "i420", reuse: true };
      });
    },
    hasRoom(unread) {
      const isUndecided = connection ? !isReady : isIdle && isWanted && measurements < FIRST_READS;
      return waiting2.length < BACKLOG && !(isUndecided && unread > FIRST_READS);
    },
    destroy: close
  };
};

// src/color.ts
var MATRICES = {
  bt601: ["8414, 16520, 3208", "-4857, -9535, 14392", "14392, -12052, -2340"],
  bt709: ["5983, 20127, 2032", "-3298, -11094, 14392", "14392, -13072, -1320"]
};

// src/webgl.ts
var LUMA_BIAS = (16 << 15) + (1 << 14);
var CHROMA_BIAS = (128 << 17) + (1 << 16);
var strideOf = (width) => Math.ceil(width / 8) * 8;
var copyRows = (from, to, width, height) => {
  const stride = strideOf(width);
  if (stride === width) return to.set(from);
  let [source, target] = [0, 0];
  for (let row = 0; row < height * 2; ++row) {
    const half = row < height ? 1 : 2;
    to.set(from.subarray(source, source + width / half), target);
    source += stride / half;
    target += width / half;
  }
};
var VERTEX_SHADER = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`;
var createFragmentShader = ({ width, height, colorSpace: matrix, isUpsideDown, isTransparent }) => `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D image;
out uvec4 result;
ivec3 rgb(int x, int y) {
ivec4 color = ivec4(texelFetch(image, ivec2(x, ${isUpsideDown ? `${height - 1} - y` : "y"}), 0) * 255. + .5);
return ${isTransparent ? "(color.rgb * color.a + 127) / 255" : "color.rgb"};
}
int weigh(ivec3 color, ivec3 row) { return color.r * row.r + color.g * row.g + color.b * row.b; }
int luma(int x, int y) { return (weigh(rgb(x, y), ivec3(${MATRICES[matrix][0]})) + ${LUMA_BIAS}) >> 15; }
int chroma(int x, int y, ivec3 row) {
return (weigh(rgb(x, y) + rgb(x + 1, y) + rgb(x, y + 1) + rgb(x + 1, y + 1), row) + ${CHROMA_BIAS}) >> 17;
}
void main() {
int x = int(gl_FragCoord.x), y = int(gl_FragCoord.y);
if (y < ${height}) {
x *= 4;
result = uvec4(luma(x, y), luma(x + 1, y), luma(x + 2, y), luma(x + 3, y));
return;
}
y = (y - ${height}) * 2;
if (x >= ${strideOf(width) / 8}) {
x -= ${strideOf(width) / 8};
++y;
}
bool isV = y >= ${height / 2};
ivec3 row = isV ? ivec3(${MATRICES[matrix][2]}) : ivec3(${MATRICES[matrix][1]});
x *= 8;
y = (isV ? y - ${height / 2} : y) * 2;
result = uvec4(chroma(x, y, row), chroma(x + 2, y, row), chroma(x + 4, y, row), chroma(x + 6, y, row));
}`;
var createGlConverter = (gl, picture, slots) => {
  const { width, height } = picture;
  const [columns, rows] = [strideOf(width) / 4, height * 1.5];
  if (Math.max(width, rows) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return;
  const program = gl.createProgram();
  const vertices = gl.createVertexArray();
  const framebuffer = gl.createFramebuffer();
  const [image, output] = [gl.createTexture(), gl.createTexture()];
  const buffers = Array.from({ length: slots }, () => gl.createBuffer());
  const free = [...buffers];
  let isDestroyed = false;
  const destroy = () => {
    isDestroyed = true;
    gl.deleteProgram(program);
    gl.deleteVertexArray(vertices);
    gl.deleteFramebuffer(framebuffer);
    [image, output].forEach((texture) => gl.deleteTexture(texture));
    buffers.forEach((buffer) => gl.deleteBuffer(buffer));
  };
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, createFragmentShader(picture)]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  for (const [texture, format, ...size] of [[output, gl.RGBA8UI, columns, rows], [image, picture.isRgb ? gl.RGB8 : gl.RGBA8, width, height]]) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, ...size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }
  const isComplete = (texture) => {
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  };
  const isAllocated = (buffer) => {
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, columns * rows * 4, gl.STREAM_READ);
    return gl.getBufferParameter(gl.PIXEL_PACK_BUFFER, gl.BUFFER_SIZE) === columns * rows * 4;
  };
  const isUsable = isComplete(image) && isComplete(output) && // Every browser that was tested has this, but it could also be numbers of 32 bits.
  gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT) === gl.RGBA_INTEGER && gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE) === gl.UNSIGNED_BYTE && buffers.every(isAllocated) && gl.getProgramParameter(program, gl.LINK_STATUS);
  if (!isUsable) {
    destroy();
    return;
  }
  const isAlive = () => !isDestroyed && !gl.isContextLost() && gl.isProgram(program);
  return {
    isAlive,
    destroy,
    start(load) {
      const buffer = free.pop();
      if (!buffer) return;
      gl.bindTexture(gl.TEXTURE_2D, image);
      load();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, columns, rows);
      gl.useProgram(program);
      gl.bindVertexArray(vertices);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
      gl.readPixels(0, 0, columns, rows, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, 0);
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      return {
        isReady() {
          const status = isDestroyed || gl.isContextLost() ? gl.WAIT_FAILED : gl.clientWaitSync(fence, 0, 0);
          if (status === gl.WAIT_FAILED) {
            gl.deleteSync(fence);
            throw new Error("The WebGL context of the canvas was lost before the frame could be read");
          }
          return status !== gl.TIMEOUT_EXPIRED;
        },
        read(output2) {
          gl.deleteSync(fence);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
          const target = new Uint8Array(output2);
          const padded = target.length === columns * rows * 4 ? target : new Uint8Array(columns * rows * 4);
          gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, padded);
          if (padded !== target) copyRows(padded, target, width, height);
          free.push(buffer);
        }
      };
    }
  };
};
var channel;
var waiting = [];
var nextTask = () => {
  if (!channel) {
    channel = new MessageChannel();
    channel.port1.onmessage = () => waiting.shift()();
  }
  return new Promise((resolve) => {
    waiting.push(resolve);
    channel.port2.postMessage(0);
  });
};
var untilReady = async (conversion) => {
  while (!conversion.isReady()) {
    const asked = performance.now();
    while (performance.now() - asked < 0.5) await nextTask();
  }
};

// src/page-canvas.ts
var SLOTS = 3;
var MAX_CANVASES = 4;
var MIN_PIXELS2 = 640 * 360;
var isBusy = (gl) => {
  const program = gl.getParameter(gl.CURRENT_PROGRAM);
  return (
    // Firefox answers this only after a wait, so ask only where it is possible.
    program && gl.getProgramParameter(program, gl.TRANSFORM_FEEDBACK_VARYINGS) && gl.getParameter(gl.TRANSFORM_FEEDBACK_ACTIVE) || gl.getQuery(gl.ANY_SAMPLES_PASSED, gl.CURRENT_QUERY) || gl.getQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, gl.CURRENT_QUERY) || program && (gl.getProgramParameter(program, gl.DELETE_STATUS) || !gl.getProgramParameter(program, gl.LINK_STATUS))
  );
};
var undisturbed = (gl, work) => {
  const get = (name) => gl.getParameter(name);
  const enabled = [gl.SCISSOR_TEST, gl.CULL_FACE, gl.RASTERIZER_DISCARD].filter((name) => gl.isEnabled(name));
  const packing = [gl.PACK_ROW_LENGTH, gl.PACK_SKIP_PIXELS, gl.PACK_SKIP_ROWS].map((name) => [name, get(name)]).filter(([, value]) => value);
  const mask = get(gl.COLOR_WRITEMASK);
  const isMasked = mask.includes(false);
  const buffers = isMasked && gl.getExtension("OES_draw_buffers_indexed");
  const setMask = (...values) => buffers ? buffers.colorMaskiOES(0, ...values) : gl.colorMask(...values);
  const polygons = gl.getExtension("WEBGL_polygon_mode");
  const polygonMode = polygons ? get(polygons.POLYGON_MODE_WEBGL) : void 0;
  const isFilled = polygonMode === polygons?.FILL_WEBGL;
  const viewport = get(gl.VIEWPORT);
  const program = get(gl.CURRENT_PROGRAM);
  const vertices = get(gl.VERTEX_ARRAY_BINDING);
  const pack = get(gl.PIXEL_PACK_BUFFER_BINDING);
  const drawTarget = get(gl.DRAW_FRAMEBUFFER_BINDING);
  const readTarget = get(gl.READ_FRAMEBUFFER_BINDING);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  const readBuffer = get(gl.READ_BUFFER);
  const unit = get(gl.ACTIVE_TEXTURE);
  gl.activeTexture(gl.TEXTURE0);
  const texture = get(gl.TEXTURE_BINDING_2D);
  const sampler = get(gl.SAMPLER_BINDING);
  gl.readBuffer(gl.BACK);
  gl.bindSampler(0, null);
  if (isMasked) setMask(true, true, true, true);
  if (!isFilled) polygons.polygonModeWEBGL(gl.FRONT_AND_BACK, polygons.FILL_WEBGL);
  enabled.forEach((name) => gl.disable(name));
  packing.forEach(([name]) => gl.pixelStorei(name, 0));
  try {
    return work();
  } finally {
    packing.forEach(([name, value]) => gl.pixelStorei(name, value));
    enabled.forEach((name) => gl.enable(name));
    if (isMasked) setMask(...mask);
    if (!isFilled) polygons.polygonModeWEBGL(gl.FRONT_AND_BACK, polygonMode);
    gl.bindSampler(0, sampler);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.activeTexture(unit);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.readBuffer(readBuffer);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, readTarget);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, drawTarget);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack);
    gl.bindVertexArray(vertices);
    gl.useProgram(program);
    gl.viewport(...viewport);
  }
};
var contexts = /* @__PURE__ */ new WeakMap();
var findContext = (canvas) => {
  let context;
  try {
    context = canvas.getContext("webgl2");
  } catch {
  }
  contexts.set(canvas, Object.prototype.toString.call(context) === "[object WebGL2RenderingContext]" ? context : null);
};
var scratch2;
var hasContent = (image) => {
  scratch2 ??= new OffscreenCanvas(16, 16).getContext("2d", { willReadFrequently: true });
  scratch2.clearRect(0, 0, 16, 16);
  scratch2.drawImage(image, 0, 0, 16, 16);
  try {
    return scratch2.getImageData(0, 0, 16, 16).data.some((value) => value);
  } catch (error) {
    scratch2 = void 0;
    throw error;
  }
};
var createPageCapture = (width, height, colorSpace, createOutput) => {
  const hasVideoFrame = typeof VideoFrame !== "undefined";
  const isFirefox = / Gecko\//.test(globalThis.navigator?.userAgent ?? "");
  const converters2 = /* @__PURE__ */ new Map();
  const convert = (gl) => {
    const { alpha, premultipliedAlpha } = gl.getContextAttributes() ?? {};
    if (gl.isContextLost() || gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height || (gl.drawingBufferColorSpace ?? "srgb") !== "srgb" || isBusy(gl)) return;
    if (converters2.get(gl)?.isAlive() === false) converters2.delete(gl);
    const conversion = undisturbed(gl, () => {
      if (!converters2.has(gl) && converters2.size < MAX_CANVASES) {
        const picture = { width, height, colorSpace, isUpsideDown: true, isTransparent: alpha && !premultipliedAlpha, isRgb: !alpha };
        converters2.set(gl, createGlConverter(gl, picture, SLOTS));
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      }
      return converters2.get(gl)?.start(() => gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, width, height));
    });
    if (!conversion) return;
    const read = () => {
      const data = createOutput();
      const pack = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
      conversion.read(data);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack);
      return { data, format: "i420", reuse: true };
    };
    return hasVideoFrame ? untilReady(conversion).then(read) : read();
  };
  return {
    capture(canvas) {
      if (hasVideoFrame && !isFirefox) return;
      if (!hasVideoFrame && !contexts.has(canvas) && !get2d(canvas)) findContext(canvas);
      const gl = contexts.get(canvas);
      const converted = gl && width * height >= MIN_PIXELS2 ? convert(gl) : void 0;
      if (converted || !hasVideoFrame) return converted;
      return createImageBitmap(canvas).then((image) => {
        try {
          if (!contexts.has(canvas) && hasContent(image)) findContext(canvas);
        } catch (error) {
          image.close();
          throw error;
        }
        return image;
      });
    },
    destroy() {
      converters2.forEach((converter) => converter?.destroy());
      converters2.clear();
    }
  };
};

// src/worker-encoder.ts
var MAX_QUEUED_BYTES = 512 * 1024 * 1024;
var MAX_UNREAD_BYTES = 128 * 1024 * 1024;
var MAX_ON_GPU = 3;
var IS_WEBKIT = /AppleWebKit\/(?!537\.36)/.test(globalThis.navigator?.userAgent);
var kindOf = (source) => Object.prototype.toString.call(source).slice(8, -1);
var isCanvas = (source) => ["HTMLCanvasElement", "OffscreenCanvas"].includes(kindOf(source));
var isBitmap = (source) => kindOf(source) === "ImageBitmap";
var isVideoFrame = (source) => kindOf(source) === "VideoFrame";
var isImageData = (source) => kindOf(source) === "ImageData";
var MAX_DEFAULT_WORKERS = 8;
var defaultWorkers = () => Math.max(1, Math.min(MAX_DEFAULT_WORKERS, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1));
var createH264MP4WorkerEncoder = async (options) => {
  const settings = { ...DEFAULTS };
  for (const name of Object.keys(DEFAULTS)) {
    if (options[name] !== void 0) settings[name] = options[name];
  }
  checkSettings(settings);
  const wantedBackend = options.backend ?? "wasm";
  checkBackend(wantedBackend);
  const usesShaders = wantedBackend === "webgpu";
  const { width, height } = settings;
  const wanted = options.workers ?? defaultWorkers();
  if (!Number.isInteger(wanted) || wanted < 1) throw new RangeError(`workers must be a positive integer, not ${String(options.workers)}`);
  if (options.maxQueuedFrames !== void 0 && !(options.maxQueuedFrames >= 0)) {
    throw new RangeError(`maxQueuedFrames must be a positive number, not ${String(options.maxQueuedFrames)}`);
  }
  if (options.groupOfPictures === void 0 && !usesShaders) {
    const fitting = Math.floor(MAX_QUEUED_BYTES / (width * height * 1.5) / MAX_DEFAULT_WORKERS);
    settings.groupOfPictures = Math.max(5, Math.min(DEFAULTS.groupOfPictures, fitting));
  }
  let { groupOfPictures } = settings;
  const maxQueued = usesShaders ? Math.min(MAX_ON_GPU, options.maxQueuedFrames ?? MAX_ON_GPU) : Math.max(
    wanted,
    options.maxQueuedFrames ?? Math.min(groupOfPictures ? wanted * groupOfPictures : 60, Math.floor(MAX_QUEUED_BYTES / (width * height * 1.5)))
  );
  let count = usesShaders ? 0 : groupOfPictures && wantedBackend !== "webcodecs" ? Math.min(wanted, Math.ceil(maxQueued / groupOfPictures) + 1) : 1;
  const maxUnread = Math.max(2, Math.floor(MAX_UNREAD_BYTES / (width * height * 4)));
  const module = await loadModule(options.wasm);
  let container = createContainer(await instantiate(module), settings);
  let failure;
  let finished = false;
  let added = 0;
  let sent = 0;
  let taken = 0;
  let written = 0;
  const packets = /* @__PURE__ */ new Map();
  const durations = [];
  const pool = [];
  const waiting2 = [];
  const threads = [];
  let backend = "wasm";
  let choice;
  const answers = [];
  let shaders;
  const takeBuffer = (size) => {
    const reusable = pool.findIndex((candidate) => candidate.byteLength === size);
    return reusable < 0 ? new ArrayBuffer(size) : pool.splice(reusable, 1)[0];
  };
  const stop2 = () => {
    gpu.destroy();
    canvases?.destroy();
    shaders?.destroy();
    threads.forEach((thread) => thread.terminate());
    pool.length = 0;
    packets.clear();
  };
  const fail = (error) => {
    failure ??= error;
    container = void 0;
    stop2();
    waiting2.splice(0).forEach(({ reject }) => reject(failure));
  };
  const { colorSpace } = settings;
  const usesGpu = (options.gpu ?? true) && !usesShaders;
  const createYuv = () => takeBuffer(frameSize(width, height, "i420"));
  const gpu = createGpuPath(usesGpu, width, height, colorSpace, options.worker, createYuv);
  const canvases = usesGpu ? createPageCapture(width, height, colorSpace, createYuv) : void 0;
  const wait = (until) => failure ? Promise.reject(failure) : until() ? Promise.resolve() : new Promise((resolve, reject) => waiting2.push({ until, resolve, reject }));
  const wake = () => {
    for (let i = waiting2.length - 1; i >= 0; --i) {
      if (waiting2[i].until()) waiting2.splice(i, 1)[0].resolve();
    }
  };
  let late = 0;
  let last = Promise.resolve();
  const inOrder = (captured, send) => {
    if (!(captured instanceof Promise) && !late) {
      send(captured);
      return;
    }
    ++late;
    if (captured instanceof Promise) captured.catch(() => {
    });
    const passed = last.then(() => captured).then(send).finally(() => --late);
    last = passed.catch(() => {
    });
    return passed;
  };
  let ready = 0;
  const receive = (message) => {
    if (failure) return;
    switch (message.type) {
      case "ready":
        ++ready;
        break;
      case "taken":
        ++taken;
        if (message.buffer) pool.push(message.buffer);
        if (message.copyTime) gpu.measured(message.copyTime, !finished && waiting2.length > 0);
        break;
      case "packet": {
        packets.set(message.index, message);
        for (let packet; packet = packets.get(written); ++written) {
          packets.delete(written);
          try {
            if (packet.sets) container.setVideo(packet.sets.sps, packet.sets.pps);
            container.addVideo(packet.data, packet.isKey, durations[written]);
          } catch (error) {
            return fail(error);
          }
        }
        break;
      }
      case "measured":
      case "probed":
        answers.push(message);
        break;
      case "recovered":
        backend = "wasm";
        distrust(choice);
        break;
      case "error":
        return fail(message.error);
    }
    wake();
  };
  try {
    if (usesShaders) {
      shaders = await getWebGpu()(settings, maxQueued, (frame) => receive({ type: "packet", ...frame }), fail).catch((error) => {
        throw new Error(`The backend "webgpu" cannot start: ${error.message}. Use "wasm" instead.`, { cause: error });
      });
      backend = "webgpu";
    }
    const { onData: _, ...workerSettings } = settings;
    for (let i = 0; i < count; ++i) {
      const thread = spawn(options.worker, receive, fail);
      threads.push(thread);
      thread.postMessage({ type: "start", module, settings: workerSettings }, []);
    }
    await wait(() => ready === count);
    const ask = async (some, request) => {
      some.forEach((thread) => thread.postMessage(request, []));
      await wait(() => answers.length === some.length);
      return answers.splice(0);
    };
    const browserGroup = options.groupOfPictures ?? DEFAULTS.groupOfPictures;
    choice = await chooseBackend(wantedBackend, settings, browserGroup, threads, ask);
    if (choice) {
      backend = "webcodecs";
      threads.splice(1).forEach((thread) => thread.terminate());
      count = 1;
      groupOfPictures = settings.groupOfPictures = browserGroup;
      threads[0].postMessage({ type: "browser", choice, groupOfPictures, recover: wantedBackend === "auto" }, []);
    }
  } catch (error) {
    stop2();
    throw error;
  }
  const ensureOpen = () => {
    if (failure) throw failure;
    if (finished) throw new Error("The video is already finished");
  };
  const checkSize = (what, sourceWidth, sourceHeight) => {
    if (sourceWidth !== width || sourceHeight !== height) {
      throw new RangeError(`The ${what} is ${sourceWidth}x${sourceHeight}, but the video is ${width}x${height}`);
    }
  };
  const copyPixels = (bytes) => {
    const buffer = takeBuffer(bytes.length);
    new Uint8Array(buffer).set(bytes);
    return buffer;
  };
  const readRaw = ({ data, format }) => {
    if (!FORMATS.includes(format)) throw new TypeError("Unsupported frame source or pixel format");
    const bytes = toBytes(data);
    const size = frameSize(width, height, format);
    if (bytes.length !== size) throw new RangeError(`A ${width}x${height} ${format} frame has ${size} bytes, not ${bytes.length}`);
    return { bytes, format };
  };
  const toPicture = (source) => {
    if (isVideoFrame(source)) {
      checkSize("VideoFrame", source.displayWidth, source.displayHeight);
      return source;
    }
    if (isCanvas(source) || isBitmap(source)) {
      checkSize(isCanvas(source) ? "canvas" : "ImageBitmap", source.width, source.height);
      return source;
    }
    if (!isImageData(source)) return readRaw(source);
    checkSize("ImageData", source.width, source.height);
    return { bytes: toBytes(source.data), format: "rgba" };
  };
  const capture = (source) => {
    const canvas = isCanvas(source);
    if (canvas || isBitmap(source)) {
      checkSize(canvas ? "canvas" : "ImageBitmap", source.width, source.height);
      const captured = canvas && canvases?.capture(source);
      if (captured) return captured;
      if (typeof VideoFrame !== "undefined") {
        return canvas && !IS_WEBKIT ? new VideoFrame(source, { timestamp: 0, alpha: "discard" }) : flatten(source, width, height);
      }
      const pixels = canvas ? grabCanvas(source, width, height) : readPixels(source, width, height);
      return { data: pixels.buffer, format: "rgba" };
    }
    if (isVideoFrame(source)) {
      checkSize("VideoFrame", source.displayWidth, source.displayHeight);
      return source.format?.includes("A") ? flatten(source, width, height) : source.clone();
    }
    if (isImageData(source)) {
      checkSize("ImageData", source.width, source.height);
      return { data: copyPixels(source.data), format: "rgba", reuse: true };
    }
    const { transfer } = source;
    const { bytes, format } = readRaw(source);
    const whole = bytes.buffer instanceof ArrayBuffer && bytes.buffer.byteLength === bytes.length;
    return transfer && whole ? { data: bytes.buffer, format } : { data: copyPixels(bytes), format, reuse: true };
  };
  return {
    get frameRate() {
      return settings.frameRate;
    },
    set frameRate(value) {
      settings.frameRate = value;
    },
    get kbps() {
      return settings.kbps;
    },
    set kbps(value) {
      settings.kbps = value;
    },
    get speed() {
      return settings.speed;
    },
    set speed(value) {
      settings.speed = value;
    },
    get quantizationParameter() {
      return settings.quantizationParameter;
    },
    set quantizationParameter(value) {
      settings.quantizationParameter = value;
    },
    get workers() {
      return count;
    },
    get backend() {
      return backend;
    },
    async addFrame(source, frameOptions) {
      ensureOpen();
      checkDuration(frameOptions?.duration);
      checkRate(settings);
      const rate = {
        speed: settings.speed,
        quantizationParameter: settings.quantizationParameter,
        kbps: settings.kbps,
        frameRate: settings.frameRate
      };
      if (shaders) {
        shaders.add(toPicture(source), rate);
        ++added;
        durations.push(frameOptions?.duration);
        return wait(() => added - written <= maxQueued);
      }
      const captured = capture(source);
      const isPending = captured instanceof Promise;
      ++added;
      try {
        const passed = inOrder(isPending ? captured : gpu.convert(captured, isCanvas(source)), (result) => {
          if (failure) return "close" in result ? result.close() : void 0;
          const group = groupOfPictures ? Math.floor(sent / groupOfPictures) : 0;
          const isFirst = groupOfPictures ? sent % groupOfPictures === 0 : sent === 0;
          try {
            threads[group % count].postMessage(
              { type: "frame", index: sent, group: isFirst ? group : void 0, rate, source: result },
              ["data" in result ? result.data : result]
            );
          } catch (error) {
            if ("close" in result) result.close();
            throw error;
          }
          ++sent;
          durations.push(frameOptions?.duration);
          wake();
        });
        if (isPending) await passed;
        else passed?.catch(fail);
      } catch (error) {
        --added;
        wake();
        const isTainted = isPending && error.name === "DataCloneError";
        throw failure ?? (isTainted ? new DOMException("The canvas contains an image of another origin", "SecurityError") : error);
      }
      await wait(() => (backend === "webcodecs" || added - written <= maxQueued) && added - taken <= Math.min(maxUnread, maxQueued) && gpu.hasRoom(added - taken));
    },
    addAudioTrack(track) {
      ensureOpen();
      container.addAudioTrack(track);
    },
    addAudioChunk(chunk, duration) {
      ensureOpen();
      container.addAudioChunk(chunk, duration);
    },
    async finalize() {
      ensureOpen();
      checkRate(settings);
      const video = container;
      finished = true;
      if (backend === "webcodecs") {
        await last;
        threads[0].postMessage({ type: "finish" }, []);
      }
      await wait(() => written === added);
      stop2();
      checkRate(settings);
      container = void 0;
      return video.finish();
    },
    delete() {
      finished = true;
      fail(new Error("The encoder was deleted"));
    }
  };
};

// src/index.ts
var index_default = { createH264MP4Encoder, createH264MP4WorkerEncoder };
export {
  createH264MP4Encoder,
  createH264MP4WorkerEncoder,
  index_default as default
};
