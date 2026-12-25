/*
 * audio.js — 交互网页的 WebAudio 配乐与音效模块
 * ---------------------------------------------------------------------------
 * 普通脚本（非 ES module），整体包在 IIFE 里，只暴露全局 window.Sound。
 * 不加载任何外部音频/字体/图片，全部声音由 WebAudio 实时合成。
 *
 * 对外 API：
 *   Sound.init()        懒创建 AudioContext（可重复调用；suspended 时 resume）
 *   Sound.sfx(kind)     播放一个短音效（tap/pop/send/ding/thump/swish/
 *                       chirp/heart/coin/star/swipe），未知 kind 静默忽略
 *   Sound.setMusic(on)  开/关背景配乐（配乐总线 0.2 s 平滑过渡；init 前调用只记开关）
 *   Sound.setDuck(on)   视频原声播放时把配乐压低（0.42 → 0.10），可和 setMusic 组合
 *   Sound.musicOn       getter，当前配乐开关
 *   Sound._debug()      只读调试信息（排程状态、步数、增益等）
 *
 * 配乐风格：轻松、活泼、俏皮的“手绘动画短片”小配乐。
 *   - C 大调五声音阶：C D E G A（旋律里不用 F、B）
 *   - 108 BPM，4 小节循环，每小节 8 个八分音符，共 32 步
 *   - 和声走向 I–vi–IV–V：C – Am – F – G
 *   - 主旋律：木琴/马林巴质感的正弦拨音（基频 + 2×、4× 泛音，快起、指数衰减）
 *   - 低音：圆润的正弦 + 低通三角波，第 1 拍根音、第 3 拍五度、偶尔第 4 拍八度轻跳
 *   - 打击：八分/十六分位置的很轻高频沙锤（滤波噪声）
 *   - 点缀：每 4 小节里的第 2、4 小节各一次高八度闪光音；很浅的反馈延迟
 *
 * 32 步循环谱表（每格 = 一个八分音符；"–" 为停顿；括号里是倚音）：
 *   小节 1  C ： E5  G5  A5  G5 | E5  D5  E5  –        A5 前有 G5 倚音
 *   小节 2  Am： A5  C6  A5  G5 | E5  G5  A5  –        E5 前有 D5 倚音
 *   小节 3  F ： C6  A5  C6  D6 | E6  D6  C6  A5        C6 前有 A5 倚音；E6 处高八度闪光
 *   小节 4  G ： G5  A5  C6  D6 | E6  D6  C6  –        C6 前有 A5 倚音；第 4 拍低音八度轻跳
 *   闪光音：第 2 小节第 3 个八分音符（A5 → A6），第 4 小节第 5 个八分音符（E6 → E7）
 *   沙锤：64 个十六分位置里按 4 行谱表轻重摆放（见 SHAKER_16），偶数位为八分、奇数位为十六分
 */
(function () {
  'use strict';

  if (typeof window === 'undefined') return;

  /* ========================================================================
   * 一、常量与状态
   * ====================================================================== */

  var BPM = 108;                          // 4 小节 = 8.89 s，轻快但不赶
  var STEP_DUR = 60 / BPM / 2;            // 一个八分音符的秒数（约 0.2778 s）
  var LOOP_STEPS = 32;                    // 4 小节 × 8 个八分音符
  var LOOKAHEAD = 0.42;                   // 排程提前量（秒）
  var SCHED_INTERVAL = 120;               // setInterval 间隔（毫秒）
  var MUSIC_LEVEL = 0.42;                 // 配乐总线正常增益
  var DUCK_LEVEL = 0.10;                  // 视频原声播放时的压低增益
  var FADE_TIME = 0.2;                    // 总线平滑过渡时间（秒）
  var MASTER_LEVEL = 0.9;                 // 总输出前留一点余量

  var AC = window.AudioContext || window.webkitAudioContext;

  var ctx = null;                         // AudioContext（懒创建）
  var graphReady = false;

  // 节点（buildGraph 中创建）
  var master = null;
  var compressor = null;
  var musicBus = null;                    // 配乐总总线：musicOn / duck 只控制它
  var leadBus = null;                     // 木琴主旋律
  var bassBus = null;                     // 低音
  var percBus = null;                     // 沙锤
  var sparkleBus = null;                  // 高八度闪光音
  var sfxBus = null;                      // 音效总线（不受配乐开关影响）
  var echoSend = null, echoDelay = null, echoLp = null, echoFb = null, echoWet = null;
  var noiseBuf = null;                    // 2 秒白噪声，沙锤与噪声类音效共用

  // 状态
  var _musicOn = false;
  var _ducked = false;
  var schedulerId = null;
  var stepCursor = 0;                     // 下一次要排的是谱表第几步（0..31）
  var nextStepTime = 0;                   // 下一步的 AudioContext 时间
  var stepsScheduled = 0;                 // 已排程的步数（调试用）
  var sfxCount = 0;                       // 已触发音效次数（调试用）

  /* ========================================================================
   * 二、乐谱：音阶、和弦、32 步旋律、沙锤节奏、闪光音
   * ====================================================================== */

  // C 大调五声音阶 C D E G A 对应 C、D、E、G、A 五个音级；
  // 旋律只取这五个音级（不出现 F、B），所以听感干净、带一点民间小调式的俏皮。
  var PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  // 音名 → 频率（十二平均律，A4 = 440 Hz）；只支持自然音与 #/b。
  function freqOf(name) {
    var m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    if (!m) return 440;
    var semitone = PC[m[1]];
    if (m[2] === '#') semitone += 1;
    else if (m[2] === 'b') semitone -= 1;
    var midi = 12 * (parseInt(m[3], 10) + 1) + semitone;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // 四小节和声：I–vi–IV–V = C – Am – F – G。
  // 每个和弦给出第 1 拍根音、第 3 拍五度、第 4 拍偶尔用的八度音，都在 C2–C3 附近。
  var CHORDS = [
    { name: 'C',  root: 'C2', fifth: 'G2', octave: 'C3' },   // I
    { name: 'Am', root: 'A2', fifth: 'E3', octave: 'A3' },   // vi
    { name: 'F',  root: 'F2', fifth: 'C3', octave: 'F3' },   // IV
    { name: 'G',  root: 'G2', fifth: 'D3', octave: 'G3' }    // V
  ];

  // 第 2、4 小节（下标 1、3）的第 4 拍，低音轻跳一下八度，其余小节不跳。
  var OCTAVE_BARS = [false, true, false, true];

  // 32 步主旋律（每步是一个八分音符，null 表示停顿）。
  //   n = 音名（C5–A6 音区）, v = 力度（0.62–0.96 映射到 0.03–0.09 的峰值）,
  //   d = 基频衰减时长（0.7–1.2 s，省略用 0.82）, g = 倚音（先轻点一下再进主音）。
  var MELODY = [
    // ---- 小节 1：C（C–E–G 和弦，旋律 C 五声）----
    { n: 'E5', v: 0.86, d: 0.90 }, { n: 'G5', v: 0.70 }, { n: 'A5', v: 0.92, d: 0.95, g: 'G5' }, { n: 'G5', v: 0.64 },
    { n: 'E5', v: 0.84, d: 0.96 }, { n: 'D5', v: 0.62 }, { n: 'E5', v: 0.76 }, null,
    // ---- 小节 2：Am（A–C–E 和弦）----
    { n: 'A5', v: 0.94, d: 1.00 }, { n: 'C6', v: 0.76 }, { n: 'A5', v: 0.84 }, { n: 'G5', v: 0.66 },
    { n: 'E5', v: 0.82, d: 0.85, g: 'D5' }, { n: 'G5', v: 0.68 }, { n: 'A5', v: 0.86 }, null,
    // ---- 小节 3：F（F–A–C 和弦，旋律落在 A、C、D、E 五声内）----
    { n: 'C6', v: 0.96, d: 1.00 }, { n: 'A5', v: 0.74 }, { n: 'C6', v: 0.82, g: 'A5' }, { n: 'D6', v: 0.76 },
    { n: 'E6', v: 0.94, d: 1.00 }, { n: 'D6', v: 0.70 }, { n: 'C6', v: 0.86 }, { n: 'A5', v: 0.66 },
    // ---- 小节 4：G（G–B–D 和弦，避开 B 只用五声 G、A、C、D、E）----
    { n: 'G5', v: 0.90, d: 0.92 }, { n: 'A5', v: 0.72 }, { n: 'C6', v: 0.94, g: 'A5' }, { n: 'D6', v: 0.74 },
    { n: 'E6', v: 0.92, d: 0.98 }, { n: 'D6', v: 0.70 }, { n: 'C6', v: 0.80 }, null
  ];

  // 沙锤：每小节 16 个十六分位置（偶数位 = 八分位置，奇数位 = 十六分位置）。
  // 数值 0 表示不敲；0.18–0.94 映射到峰值 0.0236–0.0388（始终落在 0.02–0.04 之内）。
  // 每小节第 1、3 拍稍重，第 4 拍前加一点十六分碎步，让律动轻快。
  var SHAKER_16 = [
    [0.78, 0,    0.32, 0,    0.86, 0.24, 0.42, 0,    0.78, 0,    0.32, 0,    0.90, 0.28, 0.50, 0.32],
    [0.78, 0,    0.32, 0,    0.86, 0.24, 0.42, 0,    0.78, 0,    0.32, 0,    0.86, 0.24, 0.48, 0.32],
    [0.82, 0,    0.36, 0,    0.88, 0.28, 0.46, 0.18, 0.82, 0,    0.36, 0,    0.90, 0.32, 0.52, 0.36],
    [0.82, 0,    0.36, 0,    0.90, 0.28, 0.48, 0.18, 0.82, 0,    0.36, 0,    0.94, 0.36, 0.56, 0.40]
  ];

  // 高八度闪光音：每 4 小节两次（第 2 小节第 3 个八分、第 4 小节第 5 个八分）。
  // 音名分别是旋律音 A5、E6 的高八度；很轻，只负责“叮”一下空气感。
  var SPARKLES = { 10: 'A6', 28: 'E7' };

  /* ========================================================================
   * 三、基础设施：AudioContext、总线、噪声缓冲、安全参数工具
   * ====================================================================== */

  function gainNode(value) {
    var g = ctx.createGain();
    g.gain.value = Math.max(0, value);
    return g;
  }

  function makeNoiseBuffer(seconds) {
    var length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // 建图：所有声音都汇到 master，再经 DynamicsCompressor 兜底后送到 destination。
  //   master 0.9 → compressor → destination
  //     ├─ musicBus（0 / 0.10 / 0.42，由 setMusic + setDuck 决定）
  //     │    ├─ leadBus（木琴）→ musicBus，同时 → echoSend
  //     │    ├─ sparkleBus（闪光音）→ musicBus，同时 → echoSend
  //     │    ├─ bassBus（低音）→ musicBus
  //     │    ├─ percBus（沙锤）→ musicBus
  //     │    └─ echoWet → musicBus（反馈延迟：echoSend → delay → lowpass → wet / feedback）
  //     └─ sfxBus（音效）→ master
  function buildGraph() {
    master = gainNode(MASTER_LEVEL);
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;     // 超过 -14 dB 开始压
    compressor.knee.value = 16;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.24;
    master.connect(compressor);
    compressor.connect(ctx.destination);

    // 配乐总线：初始静音，等 setMusic(true) 再淡入
    musicBus = gainNode(0);
    musicBus.connect(master);

    // 音效总线：不受配乐开关影响
    sfxBus = gainNode(1);
    sfxBus.connect(master);

    // 各声部总线
    leadBus = gainNode(1);
    sparkleBus = gainNode(1);
    bassBus = gainNode(1);
    percBus = gainNode(1);

    leadBus.connect(musicBus);
    sparkleBus.connect(musicBus);
    bassBus.connect(musicBus);
    percBus.connect(musicBus);

    // 很浅的反馈延迟：只在主旋律和闪光音上挂一点，低音和沙锤保持干声，避免糊。
    echoSend = gainNode(0.42);
    echoDelay = ctx.createDelay(1.0);
    echoDelay.delayTime.value = STEP_DUR * 1.5;   // 附点八分音符（约 0.417 s）
    echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.value = 2400;
    echoLp.Q.value = 0.6;
    echoFb = gainNode(0.24);                      // 反馈小于 1，保证衰减
    echoWet = gainNode(0.34);

    leadBus.connect(echoSend);
    sparkleBus.connect(echoSend);
    echoSend.connect(echoDelay);
    echoDelay.connect(echoLp);
    echoLp.connect(echoWet);
    echoWet.connect(musicBus);
    echoLp.connect(echoFb);
    echoFb.connect(echoDelay);

    noiseBuf = makeNoiseBuffer(2.0);
  }

  function safeResume() {
    if (!ctx || ctx.state !== 'suspended') return;
    try {
      var p = ctx.resume();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) { /* 忽略：下次排程或用户手势会再试 */ }
  }

  // 懒创建 AudioContext；重复调用只做 resume；首次调用时建图并启动排程定时器。
  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') safeResume();
      return ctx;
    }
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch (e) {
      ctx = null;
      return null;
    }
    buildGraph();
    graphReady = true;

    // 页面可能先调用 setMusic(true)（记下开关），稍后在用户手势里才 init()。
    // 首次 init 时如果配乐已经是开的，就直接按当前目标增益起步，并从第 0 步排程。
    if (_musicOn) {
      musicBus.gain.value = musicTarget();
      stepCursor = 0;
      nextStepTime = ctx.currentTime + 0.10;
    }

    startScheduler();
    if (ctx.state === 'suspended') safeResume();
    if (_musicOn) schedulerTick();     // 若已在 running 就立刻排第一批
    return ctx;
  }

  // 配乐总线目标增益：music 关 = 0；music 开且视频原声在播 = 0.10；否则 0.42。
  function musicTarget() {
    if (!_musicOn) return 0;
    return _ducked ? DUCK_LEVEL : MUSIC_LEVEL;
  }

  // 平滑移动配乐总线增益（0.2 s 线性过渡；所有值下限钳到 0）。
  function rampMusicBus(duration) {
    if (!ctx || !musicBus) return;
    var now = ctx.currentTime;
    var param = musicBus.gain;
    var target = Math.max(0, musicTarget());
    var current = (typeof param.value === 'number' && isFinite(param.value)) ? Math.max(0, param.value) : 0;
    var dur = Math.max(0.05, duration || FADE_TIME);
    try { param.cancelScheduledValues(now); } catch (e) {}
    param.setValueAtTime(current, now);
    param.linearRampToValueAtTime(target, now + dur);
  }

  /* ========================================================================
   * 四、音色合成
   * ====================================================================== */

  // 注意：所有 AudioParam 事件的时间戳都由调用方保证 >= currentTime，
  // 频率、增益、滤波器 Q 等一律 >= 0；exponentialRamp 的目标值一律 > 0，
  // 避免 Chrome 抛 RangeError。

  // 一个带指数衰减的“拨音”正弦（木琴、低音、闪光音都用它）。
  // t 起音，attack 秒到 peak，之后指数衰减到 0.0001（dur 秒处），再停。
  function pluckOsc(t, freq, peak, attack, dur, dest) {
    t = Math.max(t, ctx.currentTime + 0.001);
    var a = Math.max(0.001, attack);
    var d = Math.max(dur, a + 0.02);
    var p = Math.max(0.0002, peak);

    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(1, freq), t);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(p, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.gain.setValueAtTime(0, t + d + 0.012);

    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + d + 0.035);
  }

  // 木琴/马林巴：正弦基频 + 少量 2×、4× 泛音；快起（3–4 ms）、快落（泛音先没，基频余音 0.8–1.0 s）。
  // 基频峰值 0.07×v（v 0.62–0.96 → 0.043–0.067），加上泛音后总峰值不超过 0.10。
  function marimba(t, freq, vel, decay) {
    var v = Math.max(0.2, Math.min(1, vel));
    var d = (typeof decay === 'number') ? Math.max(0.22, Math.min(1.2, decay)) : 0.82;
    pluckOsc(t, freq, 0.070 * v, 0.004, d, leadBus);            // 基频（余音最长）
    pluckOsc(t, freq * 2, 0.013 * v, 0.003, Math.min(0.22, d), leadBus); // 2× 泛音，短促
    pluckOsc(t, freq * 4, 0.005 * v, 0.002, 0.085, leadBus);    // 4× 泛音（木条敲击的“木头味”）
  }

  // 闪光音：很高、很短、很轻的正弦“叮”，峰值约 0.013 + 0.004 = 0.017。
  function sparkle(t, freq) {
    pluckOsc(t, freq, 0.013, 0.002, 0.5, sparkleBus);
    pluckOsc(t, freq * 2, 0.004, 0.002, 0.18, sparkleBus);
  }

  // 低音：圆润的正弦基频 + 低通三角波（加一点厚度）。
  // 峰值：正弦 0.07×vel + 三角 0.022×vel，合计 0.092×vel；最低的八度轻跳 vel 0.56 → 0.052。
  function bass(t, freq, vel, dur) {
    t = Math.max(t, ctx.currentTime + 0.001);
    var v = Math.max(0.2, Math.min(1, vel));
    var a = 0.014;
    var d = Math.max(dur, a + 0.05);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.070 * v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.gain.setValueAtTime(0, t + d + 0.012);
    g.connect(bassBus);

    // 正弦基频
    var sine = ctx.createOscillator();
    sine.type = 'sine';
    sine.frequency.setValueAtTime(Math.max(1, freq), t);
    sine.connect(g);
    sine.start(t);
    sine.stop(t + d + 0.035);

    // 三角波经低通（480 Hz）后混入，占 0.022/0.070 ≈ 0.314，保持圆润
    var tri = ctx.createOscillator();
    tri.type = 'triangle';
    tri.frequency.setValueAtTime(Math.max(1, freq), t);
    var triGain = gainNode(0.022 / 0.070);
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, t);
    lp.Q.value = 0.7;
    tri.connect(triGain);
    triGain.connect(lp);
    lp.connect(g);
    tri.start(t);
    tri.stop(t + d + 0.035);
  }

  // 沙锤：2 秒白噪声取随机片段 → 高通 5.2 kHz + 峰值均衡 7.5 kHz → 极短包络。
  // 峰值 = 0.020 + 0.020×vel（vel 0.18–0.94 → 0.0236–0.0388），时长约 0.055–0.07 s。
  function shaker(t, vel) {
    t = Math.max(t, ctx.currentTime + 0.001);
    var v = Math.max(0.1, Math.min(1, vel));
    var peak = 0.020 + 0.020 * v;
    var len = 0.050 + 0.018 * v;

    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.94 + Math.random() * 0.12;

    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;
    hp.Q.value = 0.6;

    var air = ctx.createBiquadFilter();
    air.type = 'peaking';
    air.frequency.value = 7500;
    air.Q.value = 0.8;
    air.gain.value = 4;

    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    g.gain.setValueAtTime(0, t + len + 0.012);

    src.connect(hp);
    hp.connect(air);
    air.connect(g);
    g.connect(percBus);

    src.start(t, Math.random() * 1.2);
    src.stop(t + len + 0.035);
  }

  /* ========================================================================
   * 五、32 步配乐排程（lookahead）
   * ====================================================================== */

  // 把第 i 步（0..31）在上下文时间 t 的子事件全部排好。
  function scheduleStep(i, t) {
    var bar = Math.floor(i / 8);        // 0=C, 1=Am, 2=F, 3=G
    var slot = i % 8;                   // 小节内第几个八分音符，0..7
    var chord = CHORDS[bar];

    // 1) 低音：第 1 拍根音（slot 0）、第 3 拍五度（slot 4）、
    //    第 4 拍（slot 6）只在第 2、4 小节轻跳八度。
    if (slot === 0) bass(t, freqOf(chord.root), 0.95, STEP_DUR * 4.0);
    if (slot === 4) bass(t, freqOf(chord.fifth), 0.82, STEP_DUR * 2.8);
    if (slot === 6 && OCTAVE_BARS[bar]) bass(t, freqOf(chord.octave), 0.56, STEP_DUR * 1.7);

    // 2) 沙锤：一个八分步对应两个十六分位置；偶数位在 t，奇数位在 t + 半个八分音符。
    var pat = SHAKER_16[bar];
    var v1 = pat[slot * 2];
    var v2 = pat[slot * 2 + 1];
    if (v1 > 0) shaker(t, v1);
    if (v2 > 0) shaker(t + STEP_DUR * 0.5, v2);

    // 3) 主旋律：有倚音时先轻点倚音（0.32 s 短衰减），主音延后 0.07 s 进入。
    var note = MELODY[i];
    if (note) {
      var mainT = t;
      if (note.g) {
        marimba(t, freqOf(note.g), note.v * 0.62, 0.32);
        mainT = t + 0.07;
      }
      marimba(mainT, freqOf(note.n), note.v, note.d);
    }

    // 4) 高八度闪光音（每 4 小节两次，很轻）。
    if (SPARKLES[i]) sparkle(t, freqOf(SPARKLES[i]));
  }

  // lookahead 排程：每 120 ms 看一次，把未来 0.42 s 内的步排掉。
  function schedulerTick() {
    if (!ctx || !_musicOn || !graphReady) return;
    if (ctx.state === 'suspended') {
      safeResume();
      return;
    }
    if (ctx.state !== 'running') return;

    var now = ctx.currentTime;

    // 如果因为挂起/后台节流落后了，不要补排一串过去的事件，直接从第 0 步重新起。
    if (nextStepTime < now + 0.005) {
      stepCursor = 0;
      nextStepTime = now + 0.12;
    }

    var guard = 0;
    while (nextStepTime < now + LOOKAHEAD && guard < 16) {
      scheduleStep(stepCursor, nextStepTime);
      stepCursor = (stepCursor + 1) % LOOP_STEPS;
      stepsScheduled += 1;
      nextStepTime += STEP_DUR;
      guard += 1;
    }
  }

  function startScheduler() {
    if (schedulerId !== null) return;
    schedulerId = window.setInterval(schedulerTick, SCHED_INTERVAL);
  }

  /* ========================================================================
   * 六、音效（11 种，全部短促、轻量、单次触发）
   * ====================================================================== */

  // 通用单音：可选频率滑音（f0→f1）、线性起音、指数衰减。
  function playTone(t, o) {
    t = Math.max(t, ctx.currentTime + 0.001);
    var a = Math.max(0.001, o.attack || 0.004);
    var d = Math.max(o.dur, a + 0.015);
    var p = Math.max(0.0002, o.peak);

    var osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, o.f0), t);
    if (o.f1 && o.f1 !== o.f0) {
      var glide = Math.max(0.005, Math.min(o.glide || d * 0.6, d));
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + glide);
    }

    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(p, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.gain.setValueAtTime(0, t + d + 0.012);

    osc.connect(g);
    g.connect(sfxBus);
    osc.start(t);
    osc.stop(t + d + 0.035);
  }

  // 通用噪声：hp 高通、lp 低通、bp 带通（可 f0→f1→f2 扫频）。
  function noiseHit(t, o) {
    t = Math.max(t, ctx.currentTime + 0.001);
    var d = Math.max(o.dur, 0.03);
    var a = Math.max(0.001, o.attack || 0.005);
    var p = Math.max(0.0002, o.peak);

    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = 1;

    var node = src;
    if (o.hp) {
      var hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(Math.max(10, o.hp), t);
      hp.Q.value = Math.max(0.01, o.q || 0.7);
      node.connect(hp);
      node = hp;
    }
    if (o.lp) {
      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.max(10, o.lp), t);
      lp.Q.value = Math.max(0.01, o.q || 0.7);
      node.connect(lp);
      node = lp;
    }
    if (o.bp) {
      var f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = Math.max(0.01, o.q || 1.2);
      f.frequency.setValueAtTime(Math.max(20, o.f0 || 800), t);
      if (o.f1) {
        var midT = t + Math.max(0.01, Math.min(o.sweepDur || d * 0.5, d - 0.01));
        f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), midT);
      }
      if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + d);
      node.connect(f);
      node = f;
    }

    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(p, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.gain.setValueAtTime(0, t + d + 0.012);
    node.connect(g);
    g.connect(sfxBus);

    src.start(t, Math.random() * 0.8);
    src.stop(t + d + 0.035);
  }

  // 各音效的峰值都控制在 0.03–0.12，总时长 0.06–0.46 s。
  var SFX_LIB = {
    // 轻点：短促下滑的“哒”
    tap: function (t) {
      playTone(t, { type: 'sine', f0: 640, f1: 280, glide: 0.045, peak: 0.065, attack: 0.002, dur: 0.065 });
      noiseHit(t, { hp: 2600, peak: 0.018, attack: 0.001, dur: 0.03 });
    },

    // 气泡：音高快速上滑的“啵”
    pop: function (t) {
      playTone(t, { type: 'sine', f0: 270, f1: 820, glide: 0.055, peak: 0.100, attack: 0.004, dur: 0.095 });
      playTone(t, { type: 'triangle', f0: 540, f1: 1640, glide: 0.055, peak: 0.014, attack: 0.004, dur: 0.07 });
    },

    // 发送：两声上滑的“咻—叮”
    send: function (t) {
      playTone(t, { type: 'triangle', f0: 520, f1: 1040, glide: 0.09, peak: 0.055, attack: 0.008, dur: 0.13 });
      playTone(t + 0.06, { type: 'sine', f0: 780, f1: 1560, glide: 0.08, peak: 0.050, attack: 0.006, dur: 0.17 });
    },

    // 提示铃：880 Hz 基音 + 2×、3× 泛音的轻铃，余音 0.46 s
    ding: function (t) {
      playTone(t, { type: 'sine', f0: 880, peak: 0.068, attack: 0.002, dur: 0.46 });
      playTone(t, { type: 'sine', f0: 1760, peak: 0.026, attack: 0.002, dur: 0.30 });
      playTone(t, { type: 'sine', f0: 2637, peak: 0.011, attack: 0.002, dur: 0.18 });
    },

    // 闷响：低频下滑的“咚”
    thump: function (t) {
      playTone(t, { type: 'sine', f0: 135, f1: 48, glide: 0.14, peak: 0.108, attack: 0.004, dur: 0.20 });
      noiseHit(t, { lp: 220, peak: 0.010, attack: 0.004, dur: 0.07 });
    },

    // 掠风：带通噪声 550 → 3600 → 900 Hz 的“唰”
    swish: function (t) {
      noiseHit(t, { bp: true, f0: 550, f1: 3600, f2: 900, sweepDur: 0.12, q: 1.1, peak: 0.075, attack: 0.07, dur: 0.28 });
    },

    // 鸟鸣：两声短促上滑的“啾啾”
    chirp: function (t) {
      playTone(t, { type: 'sine', f0: 1500, f1: 2400, glide: 0.055, peak: 0.062, attack: 0.004, dur: 0.075 });
      playTone(t + 0.072, { type: 'sine', f0: 1900, f1: 2900, glide: 0.06, peak: 0.050, attack: 0.004, dur: 0.09 });
    },

    // 心跳：两下低频闷跳（“咚—咚”）
    heart: function (t) {
      playTone(t, { type: 'sine', f0: 92, f1: 54, glide: 0.10, peak: 0.108, attack: 0.008, dur: 0.14 });
      playTone(t + 0.15, { type: 'sine', f0: 84, f1: 48, glide: 0.10, peak: 0.084, attack: 0.008, dur: 0.19 });
    },

    // 金币：B5 → E6 的经典两连音，带一点高次泛音
    coin: function (t) {
      playTone(t, { type: 'triangle', f0: 988, peak: 0.060, attack: 0.002, dur: 0.13 });
      playTone(t, { type: 'sine', f0: 988, peak: 0.028, attack: 0.002, dur: 0.16 });
      playTone(t + 0.075, { type: 'triangle', f0: 1319, peak: 0.065, attack: 0.002, dur: 0.26 });
      playTone(t + 0.075, { type: 'sine', f0: 2637, peak: 0.012, attack: 0.002, dur: 0.15 });
    },

    // 星星：C6–E6–G6–C7 四连上行小铃
    star: function (t) {
      playTone(t,        { type: 'sine', f0: 1046.5, peak: 0.048, attack: 0.002, dur: 0.20 });
      playTone(t + 0.062, { type: 'sine', f0: 1318.5, peak: 0.052, attack: 0.002, dur: 0.20 });
      playTone(t + 0.124, { type: 'sine', f0: 1568.0, peak: 0.056, attack: 0.002, dur: 0.20 });
      playTone(t + 0.186, { type: 'sine', f0: 2093.0, peak: 0.060, attack: 0.002, dur: 0.22 });
      playTone(t + 0.186, { type: 'sine', f0: 4186.0, peak: 0.006, attack: 0.002, dur: 0.16 });
    },

    // 滑动：带通噪声 380 → 3200 Hz 的短促“嗖”
    swipe: function (t) {
      noiseHit(t, { bp: true, f0: 380, f1: 3200, sweepDur: 0.12, q: 1.4, peak: 0.070, attack: 0.035, dur: 0.16 });
    }
  };

  function sfx(kind) {
    init();
    if (!ctx || !graphReady) return;
    if (!Object.prototype.hasOwnProperty.call(SFX_LIB, kind)) return;   // 未知 kind 静默忽略
    if (ctx.state === 'suspended') safeResume();
    SFX_LIB[kind](ctx.currentTime + 0.015);
    sfxCount += 1;
  }

  /* ========================================================================
   * 七、对外控制：setMusic / setDuck / 调试
   * ====================================================================== */

  // 开/关背景配乐。配乐总线做 0.2 s 平滑过渡。
  // 与 setDuck 独立：最终目标 = musicOn ? (ducked ? 0.10 : 0.42) : 0。
  // 如果还没 init()（例如页面刚加载、用户尚未点第一下），这里只记住开关，
  // 等首次 init() 时再按 _musicOn / _ducked 开始排程，避免在手势前创建 AudioContext。
  function setMusic(on) {
    on = !!on;

    if (on === _musicOn) {
      if (on && ctx && graphReady && ctx.state === 'suspended') safeResume();
      return;
    }
    _musicOn = on;

    if (!ctx || !graphReady) return;

    if (on) {
      // 如果之前只是短暂关闭（预排的音符还没过完），从原来的步位无缝续上；
      // 否则（首次开启、或关闭较久）从第 0 步重新开始。
      if (nextStepTime < ctx.currentTime + 0.01) {
        stepCursor = 0;
        nextStepTime = ctx.currentTime + 0.10;
      }
      if (ctx.state === 'suspended') safeResume();
      rampMusicBus(FADE_TIME);
      schedulerTick();             // 立刻尝试排第一批；若还在 suspended，定时器接管
    } else {
      rampMusicBus(FADE_TIME);
    }
  }

  // 视频原声播放时压低配乐；关闭后恢复。只改状态并让总线平滑过渡。
  function setDuck(on) {
    on = !!on;
    if (on === _ducked) return;
    _ducked = on;
    if (ctx && graphReady) rampMusicBus(FADE_TIME);
  }

  // 只读调试信息，不创建节点、不改状态。
  function debug() {
    var gain = 0;
    if (ctx && musicBus) {
      var v = musicBus.gain.value;
      gain = (typeof v === 'number' && isFinite(v)) ? Math.round(v * 10000) / 10000 : 0;
    }
    return {
      ctxState: ctx ? ctx.state : 'none',
      steps: stepsScheduled,
      musicOn: _musicOn,
      ducked: _ducked,
      musicGain: gain,
      busTarget: musicTarget(),
      stepCursor: stepCursor,
      sfxCount: sfxCount,
      bpm: BPM,
      loopSteps: LOOP_STEPS
    };
  }

  /* ========================================================================
   * 八、导出全局 window.Sound
   * ====================================================================== */

  window.Sound = {
    init: init,
    sfx: sfx,
    setMusic: setMusic,
    setDuck: setDuck,
    _debug: debug,
    get musicOn() { return _musicOn; }
  };
})();
