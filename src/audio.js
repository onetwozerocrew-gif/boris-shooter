(function (NB) {
  'use strict';

  // Многослойный акустический синтезатор звуков через Web Audio API (сатурация, уличный реверб и живые вариации)
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
      this.pinkNoiseBuffer = null;
      this.masterGain = null;
      this.compressor = null;
      this.reverbNode = null;
      this.reverbGain = null;
      this.shaper = null;
      this.enabled = true;
      try {
        const saved = localStorage.getItem(NB.CONFIG.STORAGE_KEY + '_sound');
        if (saved === '0') this.enabled = false;
      } catch (err) {
        // localStorage может быть недоступен в приватном режиме
      }
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.88;

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 4.5;
        this.compressor.attack.value = 0.003;
        this.compressor.release.value = 0.14;

        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        this.noiseBuffer = this._createNoiseBuffer(false);
        this.pinkNoiseBuffer = this._createNoiseBuffer(true);
        this.shaper = this._createSaturationShaper(20);
        this.shaper.connect(this.masterGain);

        this._initReverb();
      } catch (err) {
        this.ctx = null;
      }
    }

    _initReverb() {
      if (!this.ctx) return;
      try {
        const rate = this.ctx.sampleRate;
        const length = Math.floor(rate * 0.24);
        const impulse = this.ctx.createBuffer(2, length, rate);
        for (let ch = 0; ch < 2; ch++) {
          const data = impulse.getChannelData(ch);
          let lp = 0;
          for (let i = 0; i < length; i++) {
            const env = Math.pow(1 - i / length, 2.8);
            const raw = (Math.random() * 2 - 1) * env;
            // Тёплое затухание отражений от стен ночного двора
            lp = lp * 0.62 + raw * 0.38;
            data[i] = lp;
          }
        }
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = impulse;
        this.reverbGain = this.ctx.createGain();
        this.reverbGain.gain.value = 0.24;
        this.reverbNode.connect(this.reverbGain);
        this.reverbGain.connect(this.masterGain);
      } catch (err) {
        this.reverbNode = null;
        this.reverbGain = null;
      }
    }

    _createSaturationShaper(drive) {
      const shaper = this.ctx.createWaveShaper();
      const samples = 1024;
      const curve = new Float32Array(samples);
      const k = drive || 18;
      for (let i = 0; i < samples; i++) {
        const x = (i * 2) / samples - 1;
        curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
      }
      shaper.curve = curve;
      shaper.oversample = '2x';
      return shaper;
    }

    _createNoiseBuffer(pink) {
      if (!this.ctx) return null;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.4);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      if (!pink) {
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        return buffer;
      }

      // Розовый шум (алгоритм Paul Kellet) для глубокого порохового удара без цифрового песка
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        const val = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.16;
        b6 = white * 0.115926;
        data[i] = Math.max(-1, Math.min(1, val));
      }
      return buffer;
    }

    setEnabled(value) {
      this.enabled = Boolean(value);
      try {
        localStorage.setItem(NB.CONFIG.STORAGE_KEY + '_sound', this.enabled ? '1' : '0');
      } catch (err) {
        // Игнорируем ограничения хранилища
      }
    }

    toggle() {
      this.setEnabled(!this.enabled);
      if (this.enabled) {
        this.init();
        this.playClick();
      }
      return this.enabled;
    }

    _canPlay() {
      if (!this.enabled) return false;
      if (!this.ctx) this.init();
      if (!this.ctx || !this.masterGain) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return true;
    }

    _jitter(val, amount) {
      const amt = amount || 0.06;
      return val * (1 + (Math.random() - 0.5) * 2 * amt);
    }

    _routeNode(node, reverbAmt, saturate) {
      const target = (saturate && this.shaper) ? this.shaper : this.masterGain;
      node.connect(target);
      if (reverbAmt > 0 && this.reverbNode) {
        const send = this.ctx.createGain();
        send.gain.value = reverbAmt;
        node.connect(send);
        send.connect(this.reverbNode);
      }
    }

    _playFilteredNoise(opts) {
      if (!this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime + (opts.delay || 0);
      const dur = Math.max(0.015, opts.duration || 0.1);
      const src = this.ctx.createBufferSource();
      const buf = opts.pink && this.pinkNoiseBuffer ? this.pinkNoiseBuffer : this.noiseBuffer;
      src.buffer = buf;

      // Случайное смещение старта по длинному буферу шума, чтобы выстрелы не повторялись
      const maxOffset = Math.max(0, buf.duration - dur - 0.02);
      const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

      const filter = this.ctx.createBiquadFilter();
      filter.type = opts.filterType || 'bandpass';
      filter.Q.value = opts.q || 1.0;
      const fStart = Math.max(30, opts.freqStart || 1000);
      const fEnd = Math.max(30, opts.freqEnd || fStart);
      filter.frequency.setValueAtTime(fStart, now);
      if (fEnd !== fStart) {
        filter.frequency.exponentialRampToValueAtTime(fEnd, now + dur);
      }

      const gain = this.ctx.createGain();
      const gStart = Math.max(0.002, opts.gain || 0.2);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gStart, now + Math.min(0.006, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      this._routeNode(gain, opts.reverb || 0, opts.saturate);

      src.start(now, offset, dur + 0.01);
      src.stop(now + dur + 0.02);
    }

    _playNoise(duration, filterType, freqStart, freqEnd, gainValue, delay) {
      this._playFilteredNoise({
        pink: filterType === 'lowpass',
        duration: duration,
        filterType: filterType,
        freqStart: freqStart,
        freqEnd: freqEnd,
        gain: gainValue,
        delay: delay
      });
    }

    _playTone(type, freqStart, freqEnd, duration, gainValue, delay, saturate, reverbAmt) {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime + (delay || 0);
      const dur = Math.max(0.015, duration || 0.1);
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
      }

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.002, gainValue), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      this._routeNode(gain, reverbAmt || 0, saturate);

      osc.start(now);
      osc.stop(now + dur + 0.01);
    }

    // ===== ЖИВЫЕ ЗВУКИ ОРУЖИЯ =====
    playShoot(kind) {
      if (!this._canPlay()) return;

      if (kind === 'shotgun') {
        // Помповый дробовик (Медведь): мощный низкий выстрел + эхо + лязг помпы
        this._playFilteredNoise({
          duration: 0.024,
          filterType: 'highpass',
          freqStart: this._jitter(3100, 0.08),
          gain: 0.28,
          saturate: true
        });
        this._playFilteredNoise({
          pink: true,
          duration: 0.34,
          filterType: 'lowpass',
          freqStart: this._jitter(2100, 0.07),
          freqEnd: 240,
          q: 0.85,
          gain: 0.48,
          reverb: 0.42,
          saturate: true
        });
        this._playTone('sine', this._jitter(128, 0.06), 30, 0.21, 0.36, 0, true, 0.16);
        this._playTone('triangle', this._jitter(86, 0.05), 26, 0.24, 0.24, 0.008, true, 0.1);
        // Металлический "чик-чак" помпы
        this._playFilteredNoise({ duration: 0.038, filterType: 'bandpass', freqStart: 1950, q: 3.4, gain: 0.11, delay: 0.19 });
        this._playFilteredNoise({ duration: 0.042, filterType: 'bandpass', freqStart: 2650, q: 3.8, gain: 0.13, delay: 0.27 });
      } else if (kind === 'smg') {
        // Автомат АК-47 (Пижон): живые меняющиеся от выстрела к выстрелу очереди
        this._playFilteredNoise({
          duration: 0.018,
          filterType: 'bandpass',
          freqStart: this._jitter(3400, 0.1),
          q: 2.0,
          gain: 0.18,
          saturate: true
        });
        this._playFilteredNoise({
          pink: true,
          duration: 0.095,
          filterType: 'bandpass',
          freqStart: this._jitter(1320, 0.09),
          freqEnd: 380,
          q: 0.9,
          gain: 0.31,
          reverb: 0.26,
          saturate: true
        });
        this._playTone('sine', this._jitter(168, 0.08), 52, 0.065, 0.2, 0, true, 0.08);
      } else if (kind === 'bow') {
        // Степной лук (Корсак): без синтезаторного писка — упругая тетива и свист стрелы
        this._playTone('sine', this._jitter(175, 0.06), 86, 0.075, 0.22, 0, false, 0.08);
        this._playFilteredNoise({
          duration: 0.03,
          filterType: 'bandpass',
          freqStart: this._jitter(920, 0.08),
          freqEnd: 460,
          q: 1.8,
          gain: 0.14
        });
        this._playFilteredNoise({
          pink: true,
          duration: 0.15,
          filterType: 'bandpass',
          freqStart: this._jitter(3600, 0.08),
          freqEnd: 920,
          q: 3.2,
          gain: 0.2,
          delay: 0.014,
          reverb: 0.18
        });
      } else if (kind === 'taser') {
        // Мощный электрошокер (Шмель): серия резких высоковольтных искр
        this._playFilteredNoise({
          duration: 0.04,
          filterType: 'highpass',
          freqStart: this._jitter(3400, 0.1),
          gain: 0.22,
          saturate: true
        });
        for (let k = 0; k < 3; k++) {
          this._playFilteredNoise({
            duration: 0.022,
            filterType: 'bandpass',
            freqStart: this._jitter(4400 - k * 550, 0.15),
            q: 2.6,
            gain: 0.17,
            delay: k * 0.028,
            reverb: 0.12
          });
        }
        this._playTone('sawtooth', this._jitter(135, 0.08), 95, 0.095, 0.1, 0, true, 0.05);
      } else {
        // Два пистолета (Гараж): хлёсткий сухой выстрел + возврат затвора
        this._playFilteredNoise({
          duration: 0.02,
          filterType: 'highpass',
          freqStart: this._jitter(2900, 0.09),
          gain: 0.24,
          saturate: true
        });
        this._playFilteredNoise({
          pink: true,
          duration: 0.13,
          filterType: 'bandpass',
          freqStart: this._jitter(1650, 0.08),
          freqEnd: 340,
          q: 0.85,
          gain: 0.34,
          reverb: 0.3,
          saturate: true
        });
        this._playTone('sine', this._jitter(185, 0.07), 54, 0.09, 0.24, 0, true, 0.1);
        this._playFilteredNoise({
          duration: 0.024,
          filterType: 'bandpass',
          freqStart: 3900,
          q: 3.5,
          gain: 0.09,
          delay: 0.038
        });
      }
    }

    playEmpty() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ duration: 0.022, filterType: 'bandpass', freqStart: 2600, q: 4, gain: 0.11 });
    }

    playReloadStart() {
      if (!this._canPlay()) return;
      // Выброс пустого магазина
      this._playFilteredNoise({ duration: 0.04, filterType: 'bandpass', freqStart: 1600, freqEnd: 900, q: 3.2, gain: 0.14 });
      this._playFilteredNoise({ duration: 0.03, filterType: 'highpass', freqStart: 2800, gain: 0.09, delay: 0.04 });
    }

    playReloadDone() {
      if (!this._canPlay()) return;
      // Вставка магазина + металлический передёрг затвора
      this._playFilteredNoise({ duration: 0.036, filterType: 'bandpass', freqStart: 1350, q: 3.0, gain: 0.16 });
      this._playFilteredNoise({ duration: 0.042, filterType: 'bandpass', freqStart: 2450, freqEnd: 3100, q: 3.5, gain: 0.18, delay: 0.065 });
    }

    playDash() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ pink: true, duration: 0.17, filterType: 'bandpass', freqStart: 1100, freqEnd: 280, q: 1.1, gain: 0.22, reverb: 0.14 });
    }

    playHit(isCrit) {
      if (!this._canPlay()) return;
      if (isCrit) {
        this._playFilteredNoise({ pink: true, duration: 0.08, filterType: 'bandpass', freqStart: 1850, freqEnd: 520, q: 1.4, gain: 0.2, saturate: true });
        this._playTone('sine', 240, 95, 0.075, 0.18, 0, true);
      } else {
        this._playFilteredNoise({ pink: true, duration: 0.055, filterType: 'lowpass', freqStart: 950, freqEnd: 260, gain: 0.16 });
        this._playTone('sine', 150, 72, 0.055, 0.12);
      }
    }

    playEnemyDown(isBoss) {
      if (!this._canPlay()) return;
      if (isBoss) {
        this._playFilteredNoise({ pink: true, duration: 0.42, filterType: 'lowpass', freqStart: 980, freqEnd: 95, gain: 0.38, reverb: 0.4, saturate: true });
        this._playTone('sine', 120, 32, 0.45, 0.32, 0, true, 0.2);
        this._playTone('triangle', 392, 587, 0.24, 0.13, 0.16, false, 0.25);
      } else {
        this._playFilteredNoise({ pink: true, duration: 0.13, filterType: 'lowpass', freqStart: 780, freqEnd: 160, gain: 0.19, reverb: 0.12 });
        this._playTone('sine', 145, 48, 0.13, 0.15, 0, true);
      }
    }

    playPunch() {
      if (!this._canPlay()) return;
      this._playTone('sine', 140, 36, 0.16, 0.34, 0, true);
      this._playFilteredNoise({ pink: true, duration: 0.13, filterType: 'lowpass', freqStart: 620, freqEnd: 110, gain: 0.28, saturate: true });
    }

    playPlayerHurt() {
      if (!this._canPlay()) return;
      this.playPunch();
      this._playTone('triangle', 195, 85, 0.18, 0.16, 0.02, true);
    }

    playPickup() {
      if (!this._canPlay()) return;
      this._playTone('sine', 523, 659, 0.08, 0.14, 0, false, 0.15);
      this._playTone('sine', 659, 880, 0.1, 0.15, 0.075, false, 0.15);
      this._playTone('sine', 880, 1175, 0.14, 0.13, 0.15, false, 0.2);
    }

    playBossWarning() {
      if (!this._canPlay()) return;
      this._playTone('sawtooth', 110, 88, 0.28, 0.16, 0, true, 0.28);
      this._playTone('sawtooth', 105, 82, 0.32, 0.18, 0.3, true, 0.3);
      this._playFilteredNoise({ pink: true, duration: 0.55, filterType: 'lowpass', freqStart: 420, freqEnd: 120, gain: 0.22, delay: 0.15, reverb: 0.3 });
    }

    playWaveStart() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 330, 440, 0.11, 0.11, 0, false, 0.15);
      this._playTone('triangle', 440, 660, 0.16, 0.11, 0.1, false, 0.2);
    }

    playLocationTransition() {
      if (!this._canPlay()) return;
      // Глубокий атмосферный переход локации: гул энергии + порыв ночного ветра
      this._playTone('sine', 92, 42, 0.85, 0.24, 0, true, 0.35);
      this._playFilteredNoise({ pink: true, duration: 0.9, filterType: 'bandpass', freqStart: 280, freqEnd: 960, q: 1.4, gain: 0.24, reverb: 0.4 });
      this._playTone('triangle', 220, 440, 0.45, 0.12, 0.45, false, 0.35);
    }

    playGameOver() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 260, 175, 0.24, 0.16, 0, false, 0.25);
      this._playTone('triangle', 195, 118, 0.28, 0.16, 0.22, false, 0.25);
      this._playTone('sine', 140, 58, 0.48, 0.22, 0.45, false, 0.3);
    }

    playClick() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ duration: 0.018, filterType: 'bandpass', freqStart: 2200, q: 3, gain: 0.08 });
      this._playTone('sine', 640, 820, 0.035, 0.06);
    }

    playUltimateReady() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 523, 659, 0.09, 0.13, 0, false, 0.18);
      this._playTone('triangle', 784, 1046, 0.15, 0.14, 0.09, false, 0.22);
    }

    playUltimatePies() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ pink: true, duration: 0.32, filterType: 'bandpass', freqStart: 700, freqEnd: 1800, gain: 0.16, reverb: 0.2 });
      this._playTone('triangle', 320, 680, 0.16, 0.14);
      this._playTone('sine', 520, 920, 0.18, 0.13, 0.1);
    }

    playPieHit() {
      if (!this._canPlay()) return;
      this._playTone('sine', 260, 85, 0.085, 0.18, 0, true);
      this._playFilteredNoise({ pink: true, duration: 0.08, filterType: 'lowpass', freqStart: 900, freqEnd: 220, gain: 0.17 });
    }

    playUltimateBmw() {
      if (!this._canPlay()) return;
      // Басовый рёв мотора BMW E60 + двойной сигнал
      this._playTone('sawtooth', 68, 175, 0.65, 0.22, 0, true, 0.28);
      this._playTone('sawtooth', 102, 235, 0.55, 0.13, 0.06, true, 0.25);
      this._playFilteredNoise({ pink: true, duration: 0.55, filterType: 'lowpass', freqStart: 620, freqEnd: 1350, gain: 0.24, reverb: 0.25 });
      this._playTone('triangle', 415, 415, 0.12, 0.09, 0.14);
      this._playTone('triangle', 523, 523, 0.12, 0.09, 0.14);
      this._playTone('triangle', 415, 415, 0.16, 0.09, 0.32);
      this._playTone('triangle', 523, 523, 0.16, 0.09, 0.32);
    }

    playCarHit() {
      if (!this._canPlay()) return;
      this._playTone('sine', 120, 38, 0.16, 0.26, 0, true);
      this._playFilteredNoise({ pink: true, duration: 0.15, filterType: 'lowpass', freqStart: 880, freqEnd: 140, gain: 0.26, saturate: true });
    }

    playUltimateScream() {
      if (!this._canPlay()) return;
      this._playTone('sawtooth', 410, 720, 0.24, 0.15, 0, true, 0.25);
      this._playFilteredNoise({ pink: true, duration: 0.32, filterType: 'bandpass', freqStart: 1500, freqEnd: 700, gain: 0.24, reverb: 0.3 });
    }

    playEnemyPop() {
      if (!this._canPlay()) return;
      this._playTone('sine', 220, 820, 0.075, 0.19);
      this._playFilteredNoise({ duration: 0.085, filterType: 'highpass', freqStart: 1400, freqEnd: 3000, gain: 0.2, delay: 0.03 });
    }

    playSpit() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ pink: true, duration: 0.14, filterType: 'bandpass', freqStart: 1300, freqEnd: 480, q: 1.6, gain: 0.2 });
      this._playTone('sine', 380, 150, 0.12, 0.13);
    }

    playAcidSplash() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ duration: 0.18, filterType: 'bandpass', freqStart: 2200, freqEnd: 850, q: 1.2, gain: 0.17, reverb: 0.15 });
    }

    playFoxSummon() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ pink: true, duration: 0.28, filterType: 'bandpass', freqStart: 900, freqEnd: 2100, gain: 0.16, reverb: 0.2 });
      this._playTone('triangle', 520, 880, 0.12, 0.13, 0.04);
      this._playTone('triangle', 660, 1080, 0.14, 0.13, 0.15);
    }

    playFoxBite() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ duration: 0.055, filterType: 'bandpass', freqStart: 1900, freqEnd: 800, q: 2.2, gain: 0.14 });
      this._playTone('triangle', 380, 160, 0.065, 0.11);
    }

    playUnlock() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 523, 659, 0.12, 0.15, 0, false, 0.18);
      this._playTone('triangle', 659, 784, 0.12, 0.15, 0.11, false, 0.18);
      this._playTone('sine', 784, 1046, 0.24, 0.18, 0.22, false, 0.24);
    }

    playDrink() {
      if (!this._canPlay()) return;
      this._playTone('sine', 240, 420, 0.1, 0.14, 0);
      this._playTone('sine', 260, 480, 0.1, 0.14, 0.13);
      this._playTone('sine', 290, 540, 0.12, 0.15, 0.26);
    }

    playTrainHorn() {
      if (!this._canPlay()) return;
      this._playTone('sawtooth', 165, 162, 0.58, 0.15, 0, true, 0.35);
      this._playTone('sawtooth', 208, 204, 0.58, 0.13, 0, true, 0.35);
      this._playTone('triangle', 248, 244, 0.52, 0.11, 0.03, false, 0.3);
      this._playFilteredNoise({ pink: true, duration: 0.38, filterType: 'bandpass', freqStart: 1100, freqEnd: 520, gain: 0.18, reverb: 0.2 });
    }

    playFireBreath() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ pink: true, duration: 0.36, filterType: 'bandpass', freqStart: 950, freqEnd: 240, q: 1.0, gain: 0.26, reverb: 0.25, saturate: true });
      this._playTone('sawtooth', 220, 88, 0.26, 0.12, 0, true);
    }

    playDrones() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 210, 460, 0.24, 0.14, 0, false, 0.18);
      this._playFilteredNoise({ duration: 0.24, filterType: 'bandpass', freqStart: 1500, freqEnd: 2400, q: 2.0, gain: 0.14 });
    }

    playDroneBlock() {
      if (!this._canPlay()) return;
      this._playFilteredNoise({ duration: 0.045, filterType: 'highpass', freqStart: 2800, gain: 0.12 });
      this._playTone('sine', 960, 580, 0.055, 0.09);
    }

    playNektoRevive() {
      if (!this._canPlay()) return;
      this._playTone('sine', 523, 1046, 0.45, 0.2, 0, false, 0.35);
      this._playTone('triangle', 659, 1318, 0.45, 0.16, 0.04, false, 0.35);
      this._playTone('sine', 140, 42, 0.44, 0.24, 0.12, true, 0.25);
      this._playFilteredNoise({ pink: true, duration: 0.38, filterType: 'lowpass', freqStart: 1200, freqEnd: 160, gain: 0.22, delay: 0.1, reverb: 0.3 });
    }
  }

  NB.sound = new SoundEngine();
})(window.NightBrawl = window.NightBrawl || {});
