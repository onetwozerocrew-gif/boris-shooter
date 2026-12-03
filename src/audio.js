(function (NB) {
  'use strict';

  // Синтезатор звуковых эффектов через Web Audio API (без внешних аудиофайлов)
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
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
        this.noiseBuffer = this._createNoiseBuffer();
      } catch (err) {
        this.ctx = null;
      }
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

    _createNoiseBuffer() {
      if (!this.ctx) return null;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.5);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    _canPlay() {
      if (!this.enabled) return false;
      if (!this.ctx) this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return true;
    }

    _playNoise(duration, filterType, freqStart, freqEnd, gainValue, delay) {
      if (!this.noiseBuffer || !this.ctx) return;
      const now = this.ctx.currentTime + (delay || 0);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      src.start(now);
      src.stop(now + duration);
    }

    _playTone(type, freqStart, freqEnd, duration, gainValue, delay) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration);
    }

    playShoot(kind) {
      if (!this._canPlay()) return;
      if (kind === 'shotgun') {
        // Глубокий раскатистый выстрел помпового дробовика
        this._playNoise(0.24, 'lowpass', 1400, 180, 0.34);
        this._playTone('sawtooth', 165, 38, 0.19, 0.24);
        this._playTone('triangle', 95, 32, 0.22, 0.22);
      } else if (kind === 'smg') {
        // Резкий скорострельный ПП
        this._playNoise(0.075, 'bandpass', 1800, 620, 0.18);
        this._playTone('square', 340, 110, 0.06, 0.11);
      } else if (kind === 'bow') {
        // Упругий щелчок тетивы и свист стрелы
        this._playTone('triangle', 340, 120, 0.11, 0.18);
        this._playNoise(0.12, 'bandpass', 2400, 950, 0.14);
      } else if (kind === 'taser') {
        // Треск мощного электрошокера Шмеля
        this._playTone('sawtooth', 780, 220, 0.12, 0.17);
        this._playTone('square', 1240, 420, 0.09, 0.1, 0.02);
        this._playNoise(0.13, 'highpass', 2600, 1200, 0.16);
      } else {
        // Звонкий пистолет/револьвер Лёхи
        this._playNoise(0.13, 'bandpass', 1650, 320, 0.24);
        this._playTone('triangle', 290, 72, 0.11, 0.2);
      }
    }

    playEmpty() {
      if (!this._canPlay()) return;
      this._playTone('square', 820, 440, 0.04, 0.08);
    }

    playReloadStart() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 520, 310, 0.07, 0.11);
      this._playNoise(0.06, 'highpass', 2200, 1400, 0.08, 0.04);
    }

    playReloadDone() {
      if (!this._canPlay()) return;
      this._playTone('square', 480, 760, 0.06, 0.1);
      this._playTone('triangle', 760, 1080, 0.08, 0.11, 0.065);
    }

    playDash() {
      if (!this._canPlay()) return;
      this._playNoise(0.16, 'bandpass', 900, 260, 0.16);
      this._playTone('sine', 260, 560, 0.12, 0.09);
    }

    playHit(isCrit) {
      if (!this._canPlay()) return;
      if (isCrit) {
        this._playTone('sawtooth', 620, 980, 0.08, 0.14);
        this._playTone('triangle', 1180, 720, 0.1, 0.12, 0.04);
      } else {
        this._playTone('triangle', 210, 95, 0.065, 0.13);
      }
    }

    playEnemyDown(isBoss) {
      if (!this._canPlay()) return;
      if (isBoss) {
        this._playNoise(0.36, 'lowpass', 900, 110, 0.32);
        this._playTone('sawtooth', 190, 42, 0.42, 0.22);
        this._playTone('triangle', 440, 880, 0.22, 0.14, 0.14);
      } else {
        this._playTone('sawtooth', 190, 62, 0.16, 0.14);
        this._playNoise(0.11, 'lowpass', 650, 160, 0.14);
      }
    }

    playPunch() {
      if (!this._canPlay()) return;
      // Глухой боксёрский удар перчаткой
      this._playTone('sine', 150, 38, 0.18, 0.34);
      this._playNoise(0.14, 'lowpass', 540, 110, 0.26);
    }

    playPlayerHurt() {
      if (!this._canPlay()) return;
      this.playPunch();
      this._playTone('sawtooth', 240, 92, 0.2, 0.18, 0.03);
    }

    playPickup() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 523, 659, 0.08, 0.15);
      this._playTone('triangle', 659, 880, 0.1, 0.16, 0.075);
      this._playTone('sine', 880, 1175, 0.13, 0.14, 0.15);
    }

    playBossWarning() {
      if (!this._canPlay()) return;
      this._playTone('sawtooth', 140, 110, 0.25, 0.18);
      this._playTone('sawtooth', 140, 105, 0.28, 0.2, 0.28);
      this._playTone('triangle', 220, 90, 0.4, 0.18, 0.56);
    }

    playWaveStart() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 330, 440, 0.11, 0.11);
      this._playTone('triangle', 440, 660, 0.16, 0.12, 0.1);
    }

    playGameOver() {
      if (!this._canPlay()) return;
      this._playTone('sawtooth', 280, 180, 0.24, 0.16);
      this._playTone('sawtooth', 210, 125, 0.28, 0.16, 0.22);
      this._playTone('triangle', 150, 65, 0.45, 0.2, 0.45);
    }

    playClick() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 620, 820, 0.045, 0.09);
    }

    playUltimateReady() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 523, 659, 0.09, 0.14);
      this._playTone('triangle', 784, 1046, 0.14, 0.16, 0.09);
    }

    playUltimatePies() {
      if (!this._canPlay()) return;
      // Весёлый вихрь пирожков
      this._playNoise(0.32, 'bandpass', 700, 1800, 0.16);
      this._playTone('triangle', 320, 680, 0.16, 0.16);
      this._playTone('sine', 520, 920, 0.18, 0.14, 0.1);
    }

    playPieHit() {
      if (!this._canPlay()) return;
      this._playTone('sine', 290, 95, 0.09, 0.18);
      this._playNoise(0.08, 'lowpass', 900, 220, 0.16);
    }

    playUltimateBmw() {
      if (!this._canPlay()) return;
      // Басовый рёв мотора BMW E60 + двойной сигнал
      this._playTone('sawtooth', 72, 185, 0.65, 0.24);
      this._playTone('sawtooth', 108, 250, 0.55, 0.14, 0.06);
      this._playNoise(0.55, 'lowpass', 620, 1350, 0.22);
      // Сигнал братвы "бип-бип"
      this._playTone('square', 415, 415, 0.12, 0.1, 0.14);
      this._playTone('square', 523, 523, 0.12, 0.1, 0.14);
      this._playTone('square', 415, 415, 0.16, 0.1, 0.32);
      this._playTone('square', 523, 523, 0.16, 0.1, 0.32);
    }

    playCarHit() {
      if (!this._canPlay()) return;
      this._playTone('sawtooth', 135, 42, 0.16, 0.25);
      this._playNoise(0.14, 'lowpass', 820, 140, 0.24);
    }

    playUltimateScream() {
      if (!this._canPlay()) return;
      // Мощная звуковая волна истошного крика
      this._playTone('sawtooth', 420, 740, 0.24, 0.18);
      this._playTone('square', 310, 520, 0.32, 0.12, 0.04);
      this._playNoise(0.32, 'bandpass', 1500, 700, 0.24);
    }

    playEnemyPop() {
      if (!this._canPlay()) return;
      // Сочный комиксный хлопок лопнувшего Бориса
      this._playTone('sine', 240, 880, 0.075, 0.2);
      this._playNoise(0.09, 'highpass', 1400, 3200, 0.22, 0.03);
    }

    playSpit() {
      if (!this._canPlay()) return;
      // Влажный токсичный плевок Зомботькина
      this._playNoise(0.14, 'bandpass', 1400, 520, 0.2);
      this._playTone('sine', 440, 160, 0.13, 0.14);
    }

    playAcidSplash() {
      if (!this._canPlay()) return;
      this._playNoise(0.18, 'highpass', 1900, 900, 0.16);
      this._playTone('triangle', 260, 110, 0.14, 0.12);
    }

    playFoxSummon() {
      if (!this._canPlay()) return;
      // Степной зов ветра и звонкое тявканье корсаков
      this._playNoise(0.28, 'bandpass', 900, 2100, 0.16);
      this._playTone('triangle', 520, 880, 0.12, 0.15, 0.04);
      this._playTone('triangle', 660, 1080, 0.14, 0.15, 0.15);
    }

    playFoxBite() {
      if (!this._canPlay()) return;
      this._playTone('sawtooth', 480, 180, 0.075, 0.14);
      this._playNoise(0.06, 'highpass', 1600, 900, 0.1);
    }

    playUnlock() {
      if (!this._canPlay()) return;
      this._playTone('triangle', 523, 659, 0.12, 0.18);
      this._playTone('triangle', 659, 784, 0.12, 0.18, 0.11);
      this._playTone('triangle', 784, 1046, 0.24, 0.2, 0.22);
    }

    playDrink() {
      if (!this._canPlay()) return;
      // Весёлое бульк-бульк из бутылки перед запуском поезда
      this._playTone('sine', 240, 420, 0.11, 0.15, 0);
      this._playTone('sine', 260, 480, 0.11, 0.15, 0.14);
      this._playTone('sine', 290, 540, 0.13, 0.16, 0.28);
    }

    playTrainHorn() {
      if (!this._canPlay()) return;
      // Сочный аккорд гудка локомотива + выпуск пара
      this._playTone('sawtooth', 165, 162, 0.58, 0.17, 0);
      this._playTone('sawtooth', 208, 204, 0.58, 0.15, 0);
      this._playTone('triangle', 248, 244, 0.52, 0.13, 0.03);
      this._playNoise(0.38, 'bandpass', 1100, 520, 0.18);
    }

    playFireBreath() {
      if (!this._canPlay()) return;
      // Резкий огненный выдох + потрескивание пламени
      this._playNoise(0.34, 'bandpass', 950, 260, 0.24);
      this._playTone('sawtooth', 260, 95, 0.28, 0.14, 0);
      this._playTone('triangle', 520, 180, 0.18, 0.1, 0.04);
    }

    playDrones() {
      if (!this._canPlay()) return;
      // Старт роя дронов-шмелей
      this._playTone('sawtooth', 210, 460, 0.25, 0.16);
      this._playTone('triangle', 620, 940, 0.22, 0.14, 0.08);
      this._playNoise(0.24, 'bandpass', 1500, 2400, 0.13);
    }

    playDroneBlock() {
      if (!this._canPlay()) return;
      // Короткий электронный перехват снаряда барьером дронов
      this._playTone('sine', 1120, 640, 0.06, 0.11);
      this._playNoise(0.05, 'highpass', 3000, 1800, 0.09);
    }

    playNektoRevive() {
      if (!this._canPlay()) return;
      // Светлый небесный аккорд и ударная волна импульса Некто
      this._playTone('sine', 523, 1046, 0.45, 0.22);
      this._playTone('triangle', 659, 1318, 0.45, 0.18, 0.04);
      this._playTone('sine', 160, 46, 0.42, 0.24, 0.12);
      this._playNoise(0.36, 'lowpass', 1200, 180, 0.22, 0.1);
    }
  }

  NB.sound = new SoundEngine();
})(window.NightBrawl = window.NightBrawl || {});
