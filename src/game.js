(function (NB) {
  'use strict';

  // Основной игровой цикл, волны, камера, спавн Борисов, мультитач и рендер
  class Game {
    constructor(canvas, ui) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ui = ui;

      this.arena = new NB.Arena();
      this.lighting = new NB.LightingSystem();

      this.state = 'menu'; // 'menu' | 'playing' | 'gameover'
      this.selectedCharId = 'andrey';

      this.player = null;
      this.bullets = [];
      this.enemies = [];
      this.shells = [];
      this.particles = [];
      this.texts = [];
      this.pickups = [];
      this.pies = [];
      this.bmwCars = [];
      this.screamWaves = [];
      this.spits = [];
      this.puddles = [];
      this.fireballs = [];
      this.fireZones = [];
      this.foxes = [];
      this.taserEffects = [];
      this.droneSwarm = null;
      this.nektoEffect = null;
      this.secondChances = 0;
      this.usedMasterPanel = false;
      this.manualLocationOverride = false;
      this.lastKillerKind = 'boris';
      this.lastKillerIsBoss = false;
      this._pendingStart = null;
      this.locTransition = {
        active: false,
        timer: 0,
        fadeIn: 0.52,
        hold: 0.16,
        fadeOut: 0.78,
        targetLoc: 0,
        switched: false,
        onSwitched: null,
        accent: '#38bdf8',
        icon: '🏙️',
        chapter: 'ГЛАВА I',
        title: 'НОЧНОЙ ДВОР',
        subtitle: ''
      };

      this.camera = { x: 0, y: 0, shake: 0, shakeX: 0, shakeY: 0 };
      this.zoom = 1;
      this.damageFlash = 0;
      this.hitStopTimer = 0;

      this.wave = 1;
      this.bossEncounter = 0;
      this.enemiesToSpawn = 0;
      this.spawnTimer = 0;
      this.wavePauseTimer = 0;
      this.score = 0;
      this.kills = 0;
      this.time = 0;
      this.highScore = this._loadHighScore();

      this.isTouchDevice = this._detectTouchDevice();
      this.pausedForRotate = false;
      this.pausedForModal = false;
      this.pausedByUser = false;
      this.heroStats = this._loadHeroStats();
      this.unlocks = this._loadUnlocks();
      this.coins = this._loadCoins();
      this.upgrades = this._loadUpgrades();
      this.runCoins = 0;

      this.input = {
        keys: { up: false, down: false, left: false, right: false },
        mouseX: window.innerWidth / 2,
        mouseY: window.innerHeight / 2,
        mouseDown: false,
        useTouch: this.isTouchDevice,
        moveX: 0,
        moveY: 0,
        aimActive: false,
        aimAngle: 0,
        touchFire: false
      };

      this._touchState = {
        leftId: null,
        fireId: null,
        originX: 0,
        originY: 0,
        fireOriginX: 0,
        fireOriginY: 0,
        leftZone: document.getElementById('joy-left'),
        leftBase: document.getElementById('joy-left-base'),
        leftKnob: document.getElementById('joy-left-knob'),
        fireBtn: document.getElementById('btn-mobile-fire'),
        fireAimDot: document.getElementById('fire-aim-dot')
      };

      this.viewWidth = window.innerWidth;
      this.viewHeight = window.innerHeight;
      this._lastFrame = 0;
      this.hitmarkerTimer = 0;
      this.hitmarkerCrit = false;
      this.ambientDrops = [];
      this._boundLoop = this._loop.bind(this);

      if (this.isTouchDevice) {
        document.body.classList.add('touch-mode');
      }

      this._bindEvents();
      this._bindTouchControls();
      this.resize();
      this._initAmbientParticles();
      this.ui.updateHighScore(this.highScore);
      this.ui.updateHeroStats(this.heroStats);
      this.ui.updateUnlocks(this.unlocks);
      this.ui.updateShop(this.coins, this.upgrades);
      this.ui.updateContinueButton(this.loadSavedRun());
      this.cloudUser = null;
      this._cloudSyncTimer = null;
      this._cloudAttached = false;
      this._setupCloud();
      requestAnimationFrame(this._boundLoop);
    }

    // ===== ФОНОВЫЕ ЧАСТИЦЫ И ПЕРЕХОД ЛОКАЦИЙ =====
    _initAmbientParticles() {
      const loc = this.arena ? this.arena.locationIndex : 0;
      const baseCount = this.isTouchDevice ? 30 : 52;
      const count = loc === 0 ? baseCount : Math.round(baseCount * 0.8);
      const w = Math.max(320, this.viewWidth || window.innerWidth);
      const h = Math.max(240, this.viewHeight || window.innerHeight);
      this.ambientDrops = [];
      for (let i = 0; i < count; i++) {
        if (loc === 1) {
          // Ядовитые споры промзоны
          this.ambientDrops.push({
            kind: 'spore',
            x: Math.random() * w,
            y: Math.random() * h,
            r: 1.5 + Math.random() * 2.4,
            speed: 22 + Math.random() * 26,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.16 + Math.random() * 0.24
          });
        } else if (loc === 2) {
          // Искры ж/д депо
          this.ambientDrops.push({
            kind: 'spark',
            x: Math.random() * w,
            y: Math.random() * h,
            len: 4 + Math.random() * 7,
            speed: 75 + Math.random() * 90,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.2 + Math.random() * 0.32
          });
        } else if (loc === 3) {
          // Восходящий пепел и угли выжженного квартала
          this.ambientDrops.push({
            kind: 'ember',
            x: Math.random() * w,
            y: Math.random() * h,
            r: 1.3 + Math.random() * 2.6,
            speed: 48 + Math.random() * 68,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.24 + Math.random() * 0.36
          });
        } else {
          // Холодный ночной дождь
          this.ambientDrops.push({
            kind: 'rain',
            x: Math.random() * w,
            y: Math.random() * h,
            len: 8 + Math.random() * 10,
            speed: 310 + Math.random() * 170,
            alpha: 0.14 + Math.random() * 0.18
          });
        }
      }
    }

    _updateAmbientParticles(dt) {
      const w = Math.max(1, this.viewWidth);
      const h = Math.max(1, this.viewHeight);
      for (let i = 0; i < this.ambientDrops.length; i++) {
        const d = this.ambientDrops[i];
        if (d.kind === 'spore') {
          d.phase += dt * 1.9;
          d.x += Math.sin(d.phase) * 18 * dt;
          d.y -= d.speed * dt;
          if (d.y < -16) {
            d.y = h + 16;
            d.x = Math.random() * w;
          }
        } else if (d.kind === 'spark') {
          d.phase += dt * 3.2;
          d.x += (38 + Math.cos(d.phase) * 14) * dt;
          d.y += d.speed * dt;
          if (d.y > h + 16) {
            d.y = -16;
            d.x = Math.random() * w;
          }
          if (d.x > w + 16) d.x -= w + 32;
        } else if (d.kind === 'ember') {
          d.phase += dt * 2.5;
          d.x += Math.sin(d.phase) * 28 * dt;
          d.y -= d.speed * dt;
          if (d.y < -16) {
            d.y = h + 16;
            d.x = Math.random() * w;
          }
        } else {
          d.x -= 0.22 * d.speed * dt;
          d.y += d.speed * dt;
          if (d.y > h + 20) {
            d.y = -20;
            d.x = Math.random() * (w + 120);
          }
          if (d.x < -20) {
            d.x += w + 40;
          }
        }
      }
    }

    _drawAmbientParticles(ctx) {
      if (!this.ambientDrops.length) return;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < this.ambientDrops.length; i++) {
        const d = this.ambientDrops[i];
        if (d.kind === 'spore') {
          ctx.fillStyle = 'rgba(163, 230, 53, ' + d.alpha + ')';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (d.kind === 'spark') {
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = 'rgba(251, 146, 60, ' + d.alpha + ')';
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.45, d.y - d.len);
          ctx.stroke();
        } else if (d.kind === 'ember') {
          ctx.fillStyle = (i % 3 === 0)
            ? 'rgba(253, 224, 71, ' + d.alpha + ')'
            : 'rgba(249, 115, 22, ' + d.alpha + ')';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.lineWidth = 1.15;
          ctx.strokeStyle = 'rgba(148, 197, 255, ' + d.alpha + ')';
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.22, d.y + d.len);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _startLocationTransition(targetLoc, chapterNum, onSwitched) {
      const locs = NB.CONFIG.LOCATIONS || [];
      const count = locs.length || 4;
      const idx = ((targetLoc % count) + count) % count;
      const meta = locs[idx] || { icon: '🏙️', name: 'ЛОКАЦИЯ', chapter: 'ГЛАВА', subtitle: '', accent: '#38bdf8' };
      const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
      const chText = chapterNum
        ? ('ГЛАВА ' + (roman[chapterNum - 1] || chapterNum))
        : (meta.chapter || 'ГЛАВА');

      this.locTransition.active = true;
      this.locTransition.timer = 0;
      this.locTransition.targetLoc = idx;
      this.locTransition.switched = false;
      this.locTransition.onSwitched = typeof onSwitched === 'function' ? onSwitched : null;
      this.locTransition.accent = meta.accent || '#38bdf8';
      this.locTransition.icon = meta.icon || '🏙️';
      this.locTransition.chapter = chText;
      this.locTransition.title = meta.name || 'ЛОКАЦИЯ';
      this.locTransition.subtitle = meta.subtitle || '';

      NB.sound.playLocationTransition();
      this.addShake(6);
    }

    _updateLocationTransition(dt) {
      const tr = this.locTransition;
      if (!tr || !tr.active) return;

      tr.timer += dt;
      if (!tr.switched && tr.timer >= tr.fadeIn) {
        tr.switched = true;
        const meta = this.arena.setLocation(tr.targetLoc);
        this.puddles = [];
        this.fireZones = [];
        this.spits = [];
        this.fireballs = [];
        if (this.player) this.arena.resolveCircle(this.player);
        for (let i = 0; i < this.foxes.length; i++) {
          this.arena.resolveCircle(this.foxes[i]);
        }
        for (let i = 0; i < this.enemies.length; i++) {
          this.arena.resolveCircle(this.enemies[i]);
        }
        this._initAmbientParticles();
        this.addShake(8);
        if (this.ui && typeof this.ui.showLocationCard === 'function') {
          this.ui.showLocationCard(tr.chapter, meta);
        }
        if (tr.onSwitched) {
          const cb = tr.onSwitched;
          tr.onSwitched = null;
          cb(meta);
        }
      }

      const total = tr.fadeIn + tr.hold + tr.fadeOut;
      if (tr.timer >= total) {
        tr.active = false;
        tr.timer = 0;
      }
    }

    _drawLocationTransition(ctx, W, H) {
      const tr = this.locTransition;
      if (!tr || !tr.active) return;

      const t = tr.timer;
      const total = tr.fadeIn + tr.hold + tr.fadeOut;
      let darkAlpha = 0;
      if (t < tr.fadeIn) {
        darkAlpha = (t / tr.fadeIn) * 0.96;
      } else if (t < tr.fadeIn + tr.hold) {
        darkAlpha = 0.96;
      } else {
        const outP = Math.min(1, (t - tr.fadeIn - tr.hold) / tr.fadeOut);
        darkAlpha = 0.96 * (1 - outP * outP);
      }

      const progress = Math.min(1, t / total);
      const cx = W / 2;
      const cy = H / 2;
      const maxR = Math.hypot(cx, cy) * 1.15;

      ctx.save();
      // Вихревое затемнение тёмной энергии по краям и центру
      const grad = ctx.createRadialGradient(cx, cy, maxR * 0.05, cx, cy, maxR);
      grad.addColorStop(0, 'rgba(11, 13, 24, ' + Math.min(1, darkAlpha * 0.88).toFixed(3) + ')');
      grad.addColorStop(0.58, 'rgba(6, 7, 15, ' + Math.min(1, darkAlpha * 0.97).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(2, 3, 8, ' + darkAlpha.toFixed(3) + ')');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Расходящиеся волны энергии
      const switchDist = Math.abs(t - tr.fadeIn);
      const flashAlpha = Math.max(0, 1 - switchDist / 0.35);
      for (let i = 0; i < 3; i++) {
        const ringP = (progress * 1.35 + i * 0.16) % 1;
        const r = Math.max(12, ringP * maxR * 0.95);
        const alpha = (1 - ringP) * (0.28 + flashAlpha * 0.36);
        ctx.strokeStyle = tr.accent;
        ctx.globalAlpha = Math.max(0, Math.min(0.8, alpha));
        ctx.lineWidth = 2.5 + (1 - ringP) * 4;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Светлая вспышка в момент смены карты
      if (flashAlpha > 0.02) {
        ctx.globalAlpha = flashAlpha * 0.24;
        ctx.fillStyle = tr.accent;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }

    triggerHitmarker(isCrit) {
      this.hitmarkerTimer = isCrit ? 0.16 : 0.11;
      this.hitmarkerCrit = Boolean(isCrit);
    }

    // ===== ОБЛАЧНЫЙ ПРОФИЛЬ И СИНХРОНИЗАЦИЯ (FIREBASE) =====
    isMasterAccount() {
      if (!this.cloudUser || !this.cloudUser.nick) return false;
      const masterList = NB.CONFIG.MASTER_NICKS || ['босс'];
      return masterList.indexOf(this.cloudUser.nick.trim().toLowerCase()) !== -1;
    }

    _setupCloud() {
      const self = this;
      const attach = function (cloud) {
        if (!cloud || self._cloudAttached) return;
        self._cloudAttached = true;
        cloud.onAuthChange(function (info) {
          self.cloudUser = info && info.user ? info.user : null;
          if (info && info.user && info.profile) {
            self._applyCloudProfile(info.profile, true);
          }
          self.ui.updateProfileState(self.cloudUser, self.cloudUser ? 'Синхронизировано' : '');
          self.ui.setMasterVisible(self.isMasterAccount());
        });
      };
      if (NB.cloud) {
        attach(NB.cloud);
      } else {
        window.addEventListener('nb-cloud-ready', function (e) {
          attach((e && e.detail) || NB.cloud);
        });
      }
    }

    _collectCloudPayload() {
      let maxWave = (this.unlocks && this.unlocks.maxWaveCompleted) || 0;
      let bestHero = this.selectedCharId || 'andrey';
      let bestHeroScore = -1;
      const statsKeys = Object.keys(this.heroStats || {});
      for (let i = 0; i < statsKeys.length; i++) {
        const k = statsKeys[i];
        const st = this.heroStats[k];
        if (!st) continue;
        if ((st.wave || 0) > maxWave) maxWave = st.wave || 0;
        if ((st.score || 0) > bestHeroScore) {
          bestHeroScore = st.score || 0;
          bestHero = k;
        }
      }
      const saved = this.loadSavedRun();
      if (saved && saved.wave > maxWave) maxWave = saved.wave;
      const heroCfg = NB.CONFIG.CHARACTERS[bestHero];
      return {
        nick: (this.cloudUser && this.cloudUser.nick) || '',
        highScore: this.highScore || 0,
        maxWave: maxWave,
        coins: this.coins || 0,
        upgrades: this.upgrades || {},
        heroStats: this.heroStats || {},
        unlocks: this.unlocks || { tema: false, maxWaveCompleted: 0 },
        savedRun: saved,
        season: NB.CONFIG.SEASON || 'v21',
        bestHero: heroCfg ? heroCfg.name : bestHero,
        skipLeaderboard: Boolean(this.usedMasterPanel)
      };
    }

    _applyCloudProfile(profile, isMerge) {
      if (!profile || typeof profile !== 'object') return;
      const currentSeason = NB.CONFIG.SEASON || 'v21';
      if (profile.season !== currentSeason) {
        // Профиль из прошлого сезона: аккаунт и ник сохраняем, но старые монеты/улучшения/рекорды не переносим
        this.ui.updateHighScore(this.highScore);
        this.ui.updateHeroStats(this.heroStats);
        this.ui.updateUnlocks(this.unlocks);
        this.ui.updateShop(this.coins, this.upgrades);
        this.ui.updateContinueButton(this.loadSavedRun());
        this._scheduleCloudSync(true);
        return;
      }
      const heroes = NB.CONFIG.CHARACTER_ORDER || ['andrey', 'pasha', 'lekha', 'tema', 'shmel'];

      if (isMerge) {
        this.highScore = Math.max(this.highScore || 0, profile.highScore || 0);
        this.coins = Math.max(this.coins || 0, profile.coins || 0);

        const nextUpgrades = {};
        const pUpg = profile.upgrades || {};
        for (let i = 0; i < heroes.length; i++) {
          const h = heroes[i];
          nextUpgrades[h] = Math.max((this.upgrades && this.upgrades[h]) || 0, pUpg[h] || 0);
        }
        this.upgrades = nextUpgrades;

        const pUnl = profile.unlocks || {};
        this.unlocks = {
          tema: Boolean((this.unlocks && this.unlocks.tema) || pUnl.tema),
          maxWaveCompleted: Math.max((this.unlocks && this.unlocks.maxWaveCompleted) || 0, pUnl.maxWaveCompleted || 0)
        };

        const nextStats = {};
        const pStats = profile.heroStats || {};
        for (let i = 0; i < heroes.length; i++) {
          const h = heroes[i];
          const lSt = this.heroStats && this.heroStats[h];
          const cSt = pStats[h];
          if (lSt || cSt) {
            nextStats[h] = {
              score: Math.max((lSt && lSt.score) || 0, (cSt && cSt.score) || 0),
              wave: Math.max((lSt && lSt.wave) || 0, (cSt && cSt.wave) || 0)
            };
          }
        }
        this.heroStats = nextStats;

        const localRun = this.loadSavedRun();
        const cloudRun = profile.savedRun && typeof profile.savedRun === 'object' ? profile.savedRun : null;
        let chosenRun = localRun;
        if (!localRun && cloudRun) {
          chosenRun = cloudRun;
        } else if (localRun && cloudRun) {
          chosenRun = (cloudRun.savedAt || 0) > (localRun.savedAt || 0) ? cloudRun : localRun;
        }
        try {
          if (chosenRun) {
            localStorage.setItem(NB.CONFIG.SAVE_KEY, JSON.stringify(chosenRun));
          }
        } catch (err) {}
      } else {
        this.highScore = profile.highScore || 0;
        this.coins = profile.coins || 0;

        const nextUpgrades = {};
        const pUpg = profile.upgrades || {};
        for (let i = 0; i < heroes.length; i++) {
          const h = heroes[i];
          nextUpgrades[h] = Math.max(0, Math.min(3, Math.floor(pUpg[h] || 0)));
        }
        this.upgrades = nextUpgrades;

        const pUnl = profile.unlocks || {};
        this.unlocks = {
          tema: Boolean(pUnl.tema),
          maxWaveCompleted: Math.max(0, Math.floor(pUnl.maxWaveCompleted || 0))
        };

        this.heroStats = profile.heroStats && typeof profile.heroStats === 'object' ? profile.heroStats : {};

        const cloudRun = profile.savedRun && typeof profile.savedRun === 'object' ? profile.savedRun : null;
        try {
          if (cloudRun) {
            localStorage.setItem(NB.CONFIG.SAVE_KEY, JSON.stringify(cloudRun));
          } else {
            localStorage.removeItem(NB.CONFIG.SAVE_KEY);
          }
        } catch (err) {}
      }

      // Сохраняем объединённый профиль в локальный кэш и обновляем UI
      this._saveHighScore(this.highScore);
      this._saveCoins();
      this._saveUpgrades();
      try {
        localStorage.setItem(NB.CONFIG.STATS_KEY, JSON.stringify(this.heroStats));
        localStorage.setItem(NB.CONFIG.UNLOCK_KEY, JSON.stringify(this.unlocks));
      } catch (err) {}

      this.ui.updateHighScore(this.highScore);
      this.ui.updateHeroStats(this.heroStats);
      this.ui.updateUnlocks(this.unlocks);
      this.ui.updateShop(this.coins, this.upgrades);
      this.ui.updateContinueButton(this.loadSavedRun());
    }

    _scheduleCloudSync(immediate) {
      if (!NB.cloud || !this.cloudUser) return;
      const self = this;
      if (this._cloudSyncTimer) {
        clearTimeout(this._cloudSyncTimer);
        this._cloudSyncTimer = null;
      }
      const runSync = function () {
        self._cloudSyncTimer = null;
        if (!NB.cloud || !self.cloudUser) return;
        NB.cloud.saveProgress(self._collectCloudPayload()).then(function (ok) {
          if (self.cloudUser) {
            self.ui.updateProfileState(self.cloudUser, ok ? 'Сохранено в облако' : 'Офлайн (сохранено локально)');
          }
        });
      };
      if (immediate) {
        runSync();
      } else {
        this._cloudSyncTimer = setTimeout(runSync, 900);
      }
    }

    async loginCloud(nick, pin) {
      if (!NB.cloud || !NB.cloud.isReady()) {
        throw new Error('Облако ещё не подключилось — проверь интернет');
      }
      const res = await NB.cloud.signInOrRegister(nick, pin);
      this.cloudUser = { uid: res.uid, nick: res.nick };
      if (res.profile) {
        this._applyCloudProfile(res.profile, true);
      }
      await NB.cloud.saveProgress(this._collectCloudPayload());
      this.ui.updateProfileState(
        this.cloudUser,
        res.isNew ? 'Профиль создан и синхронизирован' : 'Прогресс синхронизирован'
      );
      this.ui.setMasterVisible(this.isMasterAccount());
      return res;
    }

    async syncCloudNow() {
      if (!NB.cloud || !this.cloudUser) return false;
      const profile = await NB.cloud.fetchProfile();
      if (profile) {
        this._applyCloudProfile(profile, false);
      } else {
        await NB.cloud.saveProgress(this._collectCloudPayload());
      }
      this.ui.updateProfileState(this.cloudUser, 'Синхронизировано');
      return true;
    }

    async logoutCloud() {
      if (NB.cloud && this.cloudUser) {
        await NB.cloud.saveProgress(this._collectCloudPayload());
        await NB.cloud.logout();
      }
      this.cloudUser = null;
      const keysToClear = [
        NB.CONFIG.STORAGE_KEY,
        NB.CONFIG.SAVE_KEY,
        NB.CONFIG.STATS_KEY,
        NB.CONFIG.UNLOCK_KEY,
        NB.CONFIG.COINS_KEY,
        NB.CONFIG.UPGRADES_KEY
      ];
      for (let i = 0; i < keysToClear.length; i++) {
        try {
          localStorage.removeItem(keysToClear[i]);
        } catch (err) {}
      }
      this.highScore = 0;
      this.coins = 0;
      this.upgrades = this._loadUpgrades();
      this.heroStats = {};
      this.unlocks = { tema: false, maxWaveCompleted: 0 };
      this.ui.updateHighScore(0);
      this.ui.updateHeroStats({});
      this.ui.updateUnlocks(this.unlocks);
      this.ui.updateShop(0, this.upgrades);
      this.ui.updateContinueButton(null);
      this.ui.updateProfileState(null, '');
      this.ui.setMasterVisible(false);
    }

    async loadLeaderboard() {
      if (!NB.cloud || !NB.cloud.isReady()) {
        throw new Error('Сервер рейтинга ещё загружается');
      }
      return NB.cloud.fetchLeaderboard();
    }

    _loadCoins() {
      try {
        const val = parseInt(localStorage.getItem(NB.CONFIG.COINS_KEY), 10);
        return Number.isFinite(val) && val > 0 ? val : 0;
      } catch (err) {
        return 0;
      }
    }

    _saveCoins() {
      try {
        localStorage.setItem(NB.CONFIG.COINS_KEY, String(this.coins));
      } catch (err) {
        // Хранилище недоступно (приватный режим) — монеты останутся только на текущую сессию
      }
    }

    _loadUpgrades() {
      const res = {};
      const heroes = NB.CONFIG.UPGRADES.heroes;
      try {
        const raw = localStorage.getItem(NB.CONFIG.UPGRADES_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        const keys = Object.keys(heroes);
        for (let i = 0; i < keys.length; i++) {
          const lvl = parsed && Number.isFinite(parsed[keys[i]]) ? parsed[keys[i]] : 0;
          res[keys[i]] = Math.max(0, Math.min(3, Math.floor(lvl)));
        }
      } catch (err) {
        Object.keys(heroes).forEach(function (k) { res[k] = 0; });
      }
      return res;
    }

    _saveUpgrades() {
      try {
        localStorage.setItem(NB.CONFIG.UPGRADES_KEY, JSON.stringify(this.upgrades));
      } catch (err) {
        // Хранилище недоступно — улучшения действуют до перезагрузки страницы
      }
    }

    // Покупка следующего уровня улучшения героя в магазине
    buyUpgrade(charId) {
      const upg = NB.CONFIG.UPGRADES.heroes[charId];
      if (!upg) return false;
      const lvl = this.upgrades[charId] || 0;
      if (lvl >= 3) return false;
      const cost = NB.CONFIG.UPGRADES.costs[lvl];
      if (this.coins < cost) return false;
      this.coins -= cost;
      this.upgrades[charId] = lvl + 1;
      this._saveCoins();
      this._saveUpgrades();
      this.ui.updateShop(this.coins, this.upgrades);
      this._scheduleCloudSync(true);
      return true;
    }

    _getCoinReward(enemy) {
      const c = NB.CONFIG.COINS;
      if (enemy.kind === 'fireman') return enemy.isBoss ? c.bossFireman : c.fireman;
      if (enemy.kind === 'machinist') return enemy.isBoss ? c.bossMachinist : c.machinist;
      if (enemy.kind === 'zombotkin') return enemy.isBoss ? c.bossZombotkin : c.zombotkin;
      return enemy.isBoss ? c.bossBoris : c.boris;
    }

    _detectTouchDevice() {
      if (window.location && window.location.search.indexOf('mobile=1') !== -1) {
        return true;
      }
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const smallTouch = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && Math.min(window.innerWidth, window.innerHeight) <= 950;
      return Boolean(coarse || smallTouch);
    }

    _enableTouchMode() {
      if (!this.isTouchDevice) {
        this.isTouchDevice = true;
        document.body.classList.add('touch-mode');
        this.resize();
      }
      this.input.useTouch = true;
    }

    _resetTouchInput() {
      this._touchState.leftId = null;
      this._touchState.fireId = null;
      this.input.moveX = 0;
      this.input.moveY = 0;
      this.input.aimActive = false;
      this.input.touchFire = false;
      if (this._touchState.leftKnob) {
        this._touchState.leftKnob.style.transform = 'translate(0px, 0px)';
      }
      if (this._touchState.leftBase) {
        this._touchState.leftBase.style.left = '';
        this._touchState.leftBase.style.top = '';
      }
      if (this._touchState.leftZone) {
        this._touchState.leftZone.classList.remove('active');
      }
      if (this._touchState.fireBtn) {
        this._touchState.fireBtn.classList.remove('firing', 'aiming');
      }
      if (this._touchState.fireAimDot) {
        this._touchState.fireAimDot.style.transform = 'translate(0px, 0px)';
      }
    }

    _checkOrientation() {
      // На мобильных игра работает только в горизонтальной ориентации
      const wasPaused = this.pausedForRotate;
      const needsRotate = this.isTouchDevice && this.viewHeight > this.viewWidth;
      this.pausedForRotate = needsRotate;
      this.ui.setRotateOverlay(needsRotate);
      if (needsRotate) {
        this._resetTouchInput();
        this.input.mouseDown = false;
      } else if (wasPaused) {
        this._lastFrame = 0;
      }
    }

    _loadHighScore() {
      try {
        const val = parseInt(localStorage.getItem(NB.CONFIG.STORAGE_KEY), 10);
        return Number.isFinite(val) && val > 0 ? val : 0;
      } catch (err) {
        return 0;
      }
    }

    _saveHighScore(val) {
      try {
        localStorage.setItem(NB.CONFIG.STORAGE_KEY, String(val));
      } catch (err) {
        // Игнорируем ограничения localStorage
      }
    }

    _loadHeroStats() {
      try {
        const raw = localStorage.getItem(NB.CONFIG.STATS_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch (err) {
        return {};
      }
    }

    _loadUnlocks() {
      const def = { tema: false, maxWaveCompleted: 0 };
      try {
        const raw = localStorage.getItem(NB.CONFIG.UNLOCK_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            def.tema = Boolean(parsed.tema);
            def.maxWaveCompleted = Number.isFinite(parsed.maxWaveCompleted) ? parsed.maxWaveCompleted : 0;
          }
        }
      } catch (err) {}

      // Если игрок уже доходил до 11-й волны раньше (до этого обновления) — Тёма открывается сразу
      const keys = Object.keys(this.heroStats || {});
      for (let i = 0; i < keys.length; i++) {
        const st = this.heroStats[keys[i]];
        if (st && st.wave > 10) {
          def.tema = true;
          def.maxWaveCompleted = Math.max(def.maxWaveCompleted, st.wave - 1);
        }
      }
      return def;
    }

    _saveUnlocks() {
      try {
        localStorage.setItem(NB.CONFIG.UNLOCK_KEY, JSON.stringify(this.unlocks));
      } catch (err) {}
      this.ui.updateUnlocks(this.unlocks);
      this._scheduleCloudSync(true);
    }

    isCharacterUnlocked(charId) {
      const cfg = NB.CONFIG.CHARACTERS[charId];
      if (!cfg || !cfg.unlockWave) return true;
      return Boolean(this.unlocks && this.unlocks[charId]);
    }

    _updateAndSaveHeroStats() {
      if (!this.player || this.usedMasterPanel) return;
      const id = this.player.id;
      const cur = this.heroStats[id] || { score: 0, wave: 0 };
      let changed = false;
      if (this.score > cur.score) {
        cur.score = this.score;
        changed = true;
      }
      if (this.wave > cur.wave) {
        cur.wave = this.wave;
        changed = true;
      }
      if (changed) {
        this.heroStats[id] = cur;
        try {
          localStorage.setItem(NB.CONFIG.STATS_KEY, JSON.stringify(this.heroStats));
        } catch (err) {}
        this.ui.updateHeroStats(this.heroStats);
      }
      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.runBrokeRecord = true;
        this._saveHighScore(this.highScore);
        this.ui.updateHighScore(this.highScore);
      }
    }

    loadSavedRun() {
      try {
        const raw = localStorage.getItem(NB.CONFIG.SAVE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || !NB.CONFIG.CHARACTERS[data.charId] || !Number.isFinite(data.wave) || data.wave < 1 || data.hp <= 0) {
          return null;
        }
        return data;
      } catch (err) {
        return null;
      }
    }

    saveCurrentRun() {
      if (this.state !== 'playing' || !this.player || this.player.hp <= 0) return;
      const payload = {
        v: 2,
        charId: this.player.id,
        wave: Math.max(1, this.wave),
        bossEncounter: this.bossEncounter,
        score: this.score,
        kills: this.kills,
        hp: Math.max(1, Math.ceil(this.player.hp)),
        ultCharge: Math.round(this.player.ultCharge),
        secondChances: Math.max(0, this.secondChances || 0),
        usedMasterPanel: Boolean(this.usedMasterPanel),
        brokeRecord: Boolean(this.runBrokeRecord),
        savedAt: Date.now()
      };
      try {
        localStorage.setItem(NB.CONFIG.SAVE_KEY, JSON.stringify(payload));
      } catch (err) {}
      this._updateAndSaveHeroStats();
      this._scheduleCloudSync(false);
    }

    clearSavedRun() {
      try {
        localStorage.removeItem(NB.CONFIG.SAVE_KEY);
      } catch (err) {}
      this.ui.updateContinueButton(null);
    }

    pauseGame(isAuto) {
      if (this.state !== 'playing' || !this.player || this.pausedByUser) return;
      this.pausedByUser = true;
      this.input.keys.up = false;
      this.input.keys.down = false;
      this.input.keys.left = false;
      this.input.keys.right = false;
      this.input.mouseDown = false;
      this._resetTouchInput();
      this.saveCurrentRun();
      this.ui.showPause({
        wave: this.wave,
        score: this.score,
        kills: this.kills,
        auto: Boolean(isAuto)
      });
    }

    resumeGame() {
      if (this.state !== 'playing' || !this.pausedByUser) return;
      this.pausedByUser = false;
      this._lastFrame = 0;
      this.ui.hidePause();
    }

    togglePause() {
      if (this.state !== 'playing') return;
      if (this.pausedByUser) this.resumeGame();
      else this.pauseGame(false);
    }

    _bindEvents() {
      const self = this;

      window.addEventListener('resize', function () {
        self.resize();
      });

      window.addEventListener('orientationchange', function () {
        setTimeout(function () { self.resize(); }, 80);
        setTimeout(function () { self.resize(); }, 320);
      });

      // Отслеживаем реальную видимую область в мобильном Safari/Chrome при появлении и скрытии адресной строки
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', function () {
          self.resize();
        });
        window.visualViewport.addEventListener('scroll', function () {
          if (self.state === 'playing') {
            window.scrollTo(0, 0);
          }
          self.resize();
        });
      }

      // Разблокировка Web Audio и включение тач-режима при первом касании
      window.addEventListener('touchstart', function () {
        self._enableTouchMode();
        NB.sound.init();
      }, { passive: true });

      window.addEventListener('keydown', function (e) {
        const code = e.code;

        if (code === 'Escape' && self.state === 'menu') {
          self.ui.closeShop();
          self.ui.closeAuthModal();
          self.ui.closeLeaderboard();
          self.ui.closeMasterModal();
          return;
        }

        if (self.state === 'story' && (code === 'Escape' || code === 'Space' || code === 'Enter')) {
          e.preventDefault();
          self.ui.advanceOrSkipStory();
          return;
        }

        if ((code === 'Escape' || code === 'KeyP') && self.state === 'playing') {
          if (self.pausedForModal) {
            self.ui.closeMasterModal();
            return;
          }
          e.preventDefault();
          self.togglePause();
          return;
        }

        if (code === 'KeyW' || code === 'ArrowUp') self.input.keys.up = true;
        if (code === 'KeyS' || code === 'ArrowDown') self.input.keys.down = true;
        if (code === 'KeyA' || code === 'ArrowLeft') self.input.keys.left = true;
        if (code === 'KeyD' || code === 'ArrowRight') self.input.keys.right = true;

        if (self.state !== 'playing' || !self.player || self.pausedForRotate || self.pausedByUser || self.pausedForModal) return;

        if (code === 'KeyR') {
          self.player.startReload();
        }
        if (code === 'KeyQ' || code === 'KeyE') {
          self.player.tryUltimate(self);
        }
        if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
          e.preventDefault();
          self.player.tryDash(self.input, self.arena, self);
        }
      });

      window.addEventListener('keyup', function (e) {
        const code = e.code;
        if (code === 'KeyW' || code === 'ArrowUp') self.input.keys.up = false;
        if (code === 'KeyS' || code === 'ArrowDown') self.input.keys.down = false;
        if (code === 'KeyA' || code === 'ArrowLeft') self.input.keys.left = false;
        if (code === 'KeyD' || code === 'ArrowRight') self.input.keys.right = false;
      });

      // Авто-пауза и сохранение прогресса при сворачивании браузера / смене вкладки / потере фокуса
      document.addEventListener('visibilitychange', function () {
        if (document.hidden && self.state === 'playing') {
          self.pauseGame(true);
        }
      });

      window.addEventListener('pagehide', function () {
        if (self.state === 'playing') {
          self.saveCurrentRun();
        }
      });

      window.addEventListener('blur', function () {
        self.input.keys.up = false;
        self.input.keys.down = false;
        self.input.keys.left = false;
        self.input.keys.right = false;
        self.input.mouseDown = false;
        self._resetTouchInput();
        if (self.state === 'playing') {
          self.pauseGame(true);
        }
      });

      this.canvas.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse') {
          self.input.useTouch = false;
          const rect = self.canvas.getBoundingClientRect();
          self.input.mouseX = e.clientX - rect.left;
          self.input.mouseY = e.clientY - rect.top;
        }
      });

      this.canvas.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse') return;
        self.input.useTouch = false;
        NB.sound.init();
        if (self.state !== 'playing' || self.pausedForRotate || self.pausedByUser || self.pausedForModal || !self.player) return;
        if (e.button === 0) {
          self.input.mouseDown = true;
        } else if (e.button === 2) {
          e.preventDefault();
          self.player.tryUltimate(self);
        }
      });

      window.addEventListener('pointerup', function (e) {
        if (e.pointerType === 'mouse' && e.button === 0) {
          self.input.mouseDown = false;
        }
      });

      this.canvas.addEventListener('contextmenu', function (e) {
        e.preventDefault();
      });
    }

    _bindTouchControls() {
      const self = this;
      const leftZone = this._touchState.leftZone;
      const leftBase = this._touchState.leftBase;
      const leftKnob = this._touchState.leftKnob;
      const fireBtn = this._touchState.fireBtn;
      const dashBtn = document.getElementById('btn-mobile-dash');
      const reloadBtn = document.getElementById('btn-mobile-reload');
      const ultBtn = document.getElementById('btn-mobile-ult');
      const mobileLayer = document.getElementById('mobile-controls');

      // Блокируем double-tap zoom и pinch-zoom на мобильных (включая iOS Safari и Telegram WebView)
      document.addEventListener('dblclick', function (e) {
        e.preventDefault();
      }, { passive: false });

      ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (evName) {
        document.addEventListener(evName, function (e) {
          e.preventDefault();
        }, { passive: false });
      });

      let lastTouchEnd = 0;
      document.addEventListener('touchend', function (e) {
        if (self.state !== 'playing' || self.pausedByUser) return;
        const now = Date.now();
        if (now - lastTouchEnd <= 320 && !e.target.closest('.btn-sound, .btn-fullscreen, .btn-pause, .ios-fs-modal, .pause-overlay')) {
          e.preventDefault();
        }
        lastTouchEnd = now;
      }, { passive: false });

      [this.canvas, mobileLayer].forEach(function (el) {
        if (!el) return;
        el.addEventListener('touchstart', function (e) {
          if (self.state === 'playing' && !self.pausedForModal && !self.pausedByUser) e.preventDefault();
        }, { passive: false });
        el.addEventListener('touchmove', function (e) {
          if (self.state === 'playing' && !self.pausedForModal && !self.pausedByUser) e.preventDefault();
        }, { passive: false });
      });

      function placeBaseAt(screenX, screenY) {
        if (!leftBase || !leftZone) return;
        const rect = leftZone.getBoundingClientRect();
        leftBase.style.left = (screenX - rect.left).toFixed(1) + 'px';
        leftBase.style.top = (screenY - rect.top).toFixed(1) + 'px';
      }

      // Плавающий следящий стик: 100% скорость при выходе за окружность + плавное подтягивание центра
      function updateLeftStick(clientX, clientY) {
        const maxRadius = self.stickMaxRadius || 40;
        const followRadius = maxRadius * 1.15;
        let ox = self._touchState.originX;
        let oy = self._touchState.originY;

        let rawDx = clientX - ox;
        let rawDy = clientY - oy;
        let dist = Math.hypot(rawDx, rawDy);

        // Если палец вышел дальше окружности, мягко подтягиваем центр стика за пальцем для мгновенного разворота
        if (dist > followRadius && dist > 0.001) {
          const excess = dist - followRadius;
          ox += (rawDx / dist) * excess;
          oy += (rawDy / dist) * excess;
          ox = Math.max(24, Math.min(self.viewWidth * 0.54, ox));
          oy = Math.max(66, Math.min(self.viewHeight - 24, oy));
          self._touchState.originX = ox;
          self._touchState.originY = oy;
          placeBaseAt(ox, oy);

          rawDx = clientX - ox;
          rawDy = clientY - oy;
          dist = Math.hypot(rawDx, rawDy);
        }

        if (dist < 2) {
          self.input.moveX = 0;
          self.input.moveY = 0;
          leftKnob.style.transform = 'translate(0px, 0px)';
          return;
        }

        // Единичный вектор направления ДО обрезки ручки — скорость за пределами круга всегда 100%!
        const ux = rawDx / dist;
        const uy = rawDy / dist;
        const mag = Math.min(1, dist / maxRadius);
        const speedFactor = mag >= 0.85 ? 1 : Math.pow(mag, 0.72);

        self.input.moveX = ux * speedFactor;
        self.input.moveY = uy * speedFactor;

        const visualDist = Math.min(dist, maxRadius);
        const invScale = 1 / (self.mobileScale || 1);
        leftKnob.style.transform =
          'translate(' + (ux * visualDist * invScale).toFixed(1) + 'px, ' + (uy * visualDist * invScale).toFixed(1) + 'px)';
      }

      if (leftZone && leftKnob) {
        leftZone.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          self._enableTouchMode();
          NB.sound.init();
          if (self._touchState.leftId !== null) return;
          self._touchState.leftId = e.pointerId;
          self._touchState.originX = Math.max(24, Math.min(self.viewWidth * 0.54, e.clientX));
          self._touchState.originY = Math.max(66, Math.min(self.viewHeight - 24, e.clientY));
          leftZone.classList.add('active');
          placeBaseAt(self._touchState.originX, self._touchState.originY);
          leftKnob.style.transform = 'translate(0px, 0px)';
          try { leftZone.setPointerCapture(e.pointerId); } catch (err) {}
          updateLeftStick(e.clientX, e.clientY);
        });

        const moveLeft = function (e) {
          if (e.pointerId !== self._touchState.leftId) return;
          e.preventDefault();
          updateLeftStick(e.clientX, e.clientY);
        };

        const endLeft = function (e) {
          if (e.pointerId !== self._touchState.leftId) return;
          self._touchState.leftId = null;
          self.input.moveX = 0;
          self.input.moveY = 0;
          leftZone.classList.remove('active');
          leftKnob.style.transform = 'translate(0px, 0px)';
          if (leftBase) {
            leftBase.style.left = '';
            leftBase.style.top = '';
          }
        };

        // Слушаем на window, чтобы палец не «терялся» при уходе за пределы левой половины экрана
        window.addEventListener('pointermove', moveLeft, { passive: false });
        window.addEventListener('pointerup', endLeft);
        window.addEventListener('pointercancel', endLeft);
      }

      // Кнопка «ОГОНЬ»: тап = выстрел по ходу бега, удержание = очередь, сдвиг пальца = свободный прицел на 360°!
      if (fireBtn) {
        const fireAimDot = this._touchState.fireAimDot;
        fireBtn.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          self._enableTouchMode();
          NB.sound.init();
          if (self._touchState.fireId !== null) return;
          self._touchState.fireId = e.pointerId;
          self._touchState.fireOriginX = e.clientX;
          self._touchState.fireOriginY = e.clientY;
          self.input.touchFire = true;
          self.input.aimActive = false;
          fireBtn.classList.add('firing');
          fireBtn.classList.remove('aiming');
          try { fireBtn.setPointerCapture(e.pointerId); } catch (err) {}
          if (self.state === 'playing' && self.player && !self.pausedForRotate && !self.pausedByUser) {
            self.player.tryShoot(self);
          }
        });

        const moveFire = function (e) {
          if (e.pointerId !== self._touchState.fireId) return;
          e.preventDefault();
          let dx = e.clientX - self._touchState.fireOriginX;
          let dy = e.clientY - self._touchState.fireOriginY;
          let dist = Math.hypot(dx, dy);

          // Мягко подтягиваем опорную точку прицела при сильном уводе пальца для быстрого разворота на 180°
          const followAimR = 52;
          if (dist > followAimR && dist > 0.001) {
            const excess = dist - followAimR;
            self._touchState.fireOriginX += (dx / dist) * excess;
            self._touchState.fireOriginY += (dy / dist) * excess;
            dx = e.clientX - self._touchState.fireOriginX;
            dy = e.clientY - self._touchState.fireOriginY;
            dist = Math.hypot(dx, dy);
          }

          if (dist >= 10) {
            const ang = Math.atan2(dy, dx);
            self.input.aimActive = true;
            self.input.aimAngle = ang;
            fireBtn.classList.add('aiming');
            if (fireAimDot) {
              const r = 34;
              fireAimDot.style.transform =
                'translate(' + (Math.cos(ang) * r).toFixed(1) + 'px, ' + (Math.sin(ang) * r).toFixed(1) + 'px)';
            }
          }
        };

        const endFire = function (e) {
          if (e.pointerId !== self._touchState.fireId) return;
          self._touchState.fireId = null;
          self.input.touchFire = false;
          self.input.aimActive = false;
          fireBtn.classList.remove('firing', 'aiming');
          if (fireAimDot) {
            fireAimDot.style.transform = 'translate(0px, 0px)';
          }
        };

        window.addEventListener('pointermove', moveFire, { passive: false });
        window.addEventListener('pointerup', endFire);
        window.addEventListener('pointercancel', endFire);
      }

      if (dashBtn) {
        dashBtn.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          self._enableTouchMode();
          NB.sound.init();
          if (self.state === 'playing' && self.player && !self.pausedForRotate) {
            self.player.tryDash(self.input, self.arena, self);
          }
        });
      }

      if (reloadBtn) {
        reloadBtn.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          self._enableTouchMode();
          NB.sound.init();
          if (self.state === 'playing' && self.player && !self.pausedForRotate) {
            self.player.startReload();
          }
        });
      }

      if (ultBtn) {
        ultBtn.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          self._enableTouchMode();
          NB.sound.init();
          if (self.state === 'playing' && self.player && !self.pausedForRotate) {
            self.player.tryUltimate(self);
          }
        });
      }
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vv = window.visualViewport;
      this.viewWidth = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
      this.viewHeight = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));

      // Синхронизируем CSS-переменные с реальной видимой областью экрана (фикс обрезания низа в iOS Safari)
      const rootStyle = document.documentElement.style;
      rootStyle.setProperty('--app-w', this.viewWidth + 'px');
      rootStyle.setProperty('--app-h', this.viewHeight + 'px');

      const menuScale = this.viewHeight < 540
        ? Math.max(0.54, Math.min(1, Math.min((this.viewHeight - 10) / 366, (this.viewWidth - 20) / 840)))
        : 1;
      const mobileScale = Math.max(0.66, Math.min(1.04, Math.min(this.viewHeight / 385, this.viewWidth / 820)));
      this.mobileScale = mobileScale;
      this.stickMaxRadius = Math.round(40 * mobileScale);
      rootStyle.setProperty('--menu-scale', menuScale.toFixed(3));
      rootStyle.setProperty('--mobile-scale', mobileScale.toFixed(3));

      this.canvas.width = Math.floor(this.viewWidth * dpr);
      this.canvas.height = Math.floor(this.viewHeight * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.lighting.resize(this.viewWidth, this.viewHeight);

      // Поднимаем камеру повыше для лучшего обзора на ПК и телефонах
      if (this.isTouchDevice || this.viewHeight < 560) {
        const z = Math.min(this.viewWidth / 1280, this.viewHeight / 720);
        this.zoom = Math.max(0.46, Math.min(0.76, z));
      } else {
        this.zoom = 0.82;
      }

      this._checkOrientation();
    }

    startGame(charId, savedRun, options) {
      NB.sound.init();
      let targetChar = (savedRun && savedRun.charId) || charId || this.selectedCharId;
      if (!this.isCharacterUnlocked(targetChar)) {
        targetChar = 'andrey';
      }
      this.selectedCharId = targetChar;

      if (!savedRun && !(options && options.skipStory)) {
        this._pendingStart = { charId: targetChar, options: options || {} };
        this.state = 'story';
        this.pausedByUser = false;
        this.pausedForModal = false;
        this.ui.showStoryIntro(NB.CONFIG.STORY_TEXT);
        return;
      }

      this._beginGameplay(targetChar, savedRun, options);
    }

    finishStoryIntro() {
      if (this.state !== 'story') return;
      const pending = this._pendingStart || { charId: this.selectedCharId, options: {} };
      this._pendingStart = null;
      this._beginGameplay(pending.charId, null, pending.options);
    }

    _beginGameplay(charId, savedRun, options) {
      this.selectedCharId = charId || this.selectedCharId;
      this.arena.resetDecals();
      this.pausedByUser = false;
      this.pausedForModal = false;
      this.manualLocationOverride = false;

      // Автоматический вход в полный экран и фиксация горизонтальной ориентации на поддерживаемых смартфонах (Android)
      if (this.isTouchDevice) {
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        if (!fsEl) {
          const rootEl = document.documentElement;
          const reqFs = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
          if (reqFs) {
            try {
              const p = reqFs.call(rootEl);
              if (p && typeof p.catch === 'function') p.catch(function () {});
            } catch (err) {}
          }
        }
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(function () {});
        }
      }

      const startWave = savedRun ? Math.max(1, savedRun.wave || 1) : ((options && options.startWave) || 1);
      const startLoc = Math.floor((startWave - 1) / (NB.CONFIG.BOSS_EVERY_N_WAVES || 7)) % 4;
      this.arena.setLocation(startLoc);

      this.player = new NB.Entities.Player(
        this.selectedCharId,
        this.arena.width / 2,
        this.arena.height / 2,
        this.upgrades[this.selectedCharId] || 0
      );
      this.arena.resolveCircle(this.player);
      this.runCoins = 0;

      this.bullets = [];
      this.enemies = [];
      this.shells = [];
      this.particles = [];
      this.texts = [];
      this.pickups = [];
      this.pies = [];
      this.bmwCars = [];
      this.screamWaves = [];
      this.spits = [];
      this.puddles = [];
      this.fireballs = [];
      this.fireZones = [];
      this.foxes = [];
      this.taserEffects = [];
      this.droneSwarm = null;
      this.nektoEffect = null;
      this.lastKillerKind = 'boris';
      this.lastKillerIsBoss = false;

      if (savedRun) {
        this.score = savedRun.score || 0;
        this.kills = savedRun.kills || 0;
        this.wave = Math.max(0, (savedRun.wave || 1) - 1);
        this.bossEncounter = Math.max(0, savedRun.bossEncounter || 0);
        this.secondChances = Math.max(0, savedRun.secondChances || 0);
        this.usedMasterPanel = Boolean(savedRun.usedMasterPanel);
        this.runBrokeRecord = Boolean(savedRun.brokeRecord);
        const bossInterval = NB.CONFIG.BOSS_EVERY_N_WAVES || 7;
        if (savedRun.wave % bossInterval === 0 && this.bossEncounter > 0) {
          this.bossEncounter -= 1;
        }
        this.player.applyWaveScaling(savedRun.wave, false);
        this.player.hp = Math.max(1, Math.min(this.player.maxHp, savedRun.hp || this.player.maxHp));
        this.player.ultCharge = Math.max(0, Math.min(this.player.ultMax, savedRun.ultCharge || 0));
        this.player.ultReadyNotified = this.player.ultCharge >= this.player.ultMax;
        this.ui.selectCharacter(this.selectedCharId);
      } else {
        this.score = 0;
        this.kills = 0;
        this.wave = Math.max(0, startWave - 1);
        this.bossEncounter = Math.floor(this.wave / (NB.CONFIG.BOSS_EVERY_N_WAVES || 7));
        this.secondChances = 0;
        this.usedMasterPanel = Boolean(options && options.fromMaster);
        this.runBrokeRecord = false;
        if (startWave > 1) {
          this.player.applyWaveScaling(startWave, true);
        }
      }

      this.damageFlash = 0;
      this.hitStopTimer = 0;
      this.camera.shake = 0;
      this.input.mouseDown = false;
      this._resetTouchInput();
      this.locTransition.active = false;
      this.locTransition.timer = 0;
      this.locTransition.switched = false;
      this.locTransition.onSwitched = null;
      this._initAmbientParticles();

      // Ставим камеру сразу на игрока с учётом текущего зума
      const worldW = this.viewWidth / this.zoom;
      const worldH = this.viewHeight / this.zoom;
      this.camera.x = this.player.x - worldW / 2;
      this.camera.y = this.player.y - worldH / 2;
      this._clampCamera();

      this.state = 'playing';
      this._lastFrame = 0;
      this.ui.showGame(this.player.cfg);
      this._startNextWave();
    }

    continueSavedRun() {
      const saved = this.loadSavedRun();
      if (saved) {
        this.startGame(saved.charId, saved);
      } else {
        this.startGame(this.selectedCharId);
      }
    }

    returnToMenu() {
      if (this.state === 'playing' && this.player && this.player.hp > 0) {
        this.saveCurrentRun();
      }
      this.state = 'menu';
      this.pausedByUser = false;
      this.input.mouseDown = false;
      this._resetTouchInput();
      this.ui.updateContinueButton(this.loadSavedRun());
      this.ui.updateShop(this.coins, this.upgrades);
      this.ui.showMenu();
      this._scheduleCloudSync(true);
    }

    _getWaveEnemyCount(wave) {
      // Плавная кривая численности волн под 4 ступени сложности (волны 1–28 и далее)
      const curve = [
        6, 8, 10, 12, 14, 16, 10,
        16, 17, 18, 19, 21, 22, 12,
        21, 22, 23, 25, 26, 27, 10,
        26, 27, 28, 30, 31, 32, 14
      ];
      if (wave >= 1 && wave <= curve.length) {
        return curve[wave - 1];
      }
      const bossInterval = NB.CONFIG.BOSS_EVERY_N_WAVES || 7;
      const baseCount = 32 + (wave - 28) * 1.4;
      if (wave % bossInterval === 0 && (Math.floor(wave / bossInterval) % 4) === 3) {
        return Math.max(10, Math.round(baseCount * 0.38));
      }
      if (wave % bossInterval === 0) {
        return Math.max(12, Math.round(baseCount * 0.5));
      }
      return Math.round(baseCount);
    }

    _startNextWave() {
      const completedWave = this.wave;
      this.wave += 1;
      const bossInterval = NB.CONFIG.BOSS_EVERY_N_WAVES || 7;

      // После каждого босса (волны 8, 15, 22, 29...) плавно переходим на новую локацию
      const chapter = Math.floor((this.wave - 1) / bossInterval) % 4;
      const chapterNum = Math.floor((this.wave - 1) / bossInterval) + 1;
      let locationChanged = false;
      if (!this.manualLocationOverride && this.arena.locationIndex !== chapter) {
        locationChanged = true;
        let newEnemyNote = '';
        if (this.wave === 8) newEnemyNote = ' · ПОЯВИЛИСЬ ЖЕЛЧЕПЛЮИ!';
        else if (this.wave === 15) newEnemyNote = ' · ПОЯВИЛИСЬ МАШИНИСТЫ!';
        else if (this.wave === 22) newEnemyNote = ' · ПОЯВИЛИСЬ ВЫГОРЕВШИЕ!';
        const waveNum = this.wave;
        this._startLocationTransition(chapter, chapterNum, (locMeta) => {
          if (waveNum % bossInterval !== 0 && this.ui) {
            this.ui.showBanner(locMeta.icon + ' ' + locMeta.name.toUpperCase() + newEnemyNote, true);
          }
        });
      }
      this.manualLocationOverride = false;

      // Пропорциональное усиление HP и урона игрока с каждой новой волной
      if (this.player) {
        const gainedHp = this.player.applyWaveScaling(this.wave, this.wave > 1);
        if (gainedHp > 0 && this.wave > 1) {
          const dmgPct = Math.round((NB.CONFIG.PLAYER_SCALING.damagePerWave || 0.05) * 100);
          this.spawnText(this.player.x, this.player.y - 36, '+' + gainedHp + ' HP · +' + dmgPct + '% УРОН', '#4ade80', 17);
        }
      }

      if (completedWave > (this.unlocks.maxWaveCompleted || 0)) {
        this.unlocks.maxWaveCompleted = completedWave;
        this._saveUnlocks();
      }

      const isBossWave = this.wave % bossInterval === 0;
      const bossCycle = isBossWave ? (Math.floor(this.wave / bossInterval) % 4) : 0;
      const isMachinistBossWave = isBossWave && bossCycle === 3;
      this.enemiesToSpawn = this._getWaveEnemyCount(this.wave);
      this.spawnTimer = isMachinistBossWave ? 1.8 : 0.45;

      // Автосохранение в начале каждой волны
      this.saveCurrentRun();

      if (isBossWave) {
        this.bossEncounter += 1;
        // Цикл каждые 7 волн: 7 — Озверевший, 14 — Смрад, 21 — Товарняк, 28 — Пепелище
        let bossKind = 'boris';
        let bannerText = '🥊 ВОЛНА ' + this.wave + ' — ОЗВЕРЕВШИЙ!';
        if (bossCycle === 2) {
          bossKind = 'zombotkin';
          bannerText = '☣ ВОЛНА ' + this.wave + ' — СМРАД!';
        } else if (bossCycle === 3) {
          bossKind = 'machinist';
          bannerText = '🚂 ВОЛНА ' + this.wave + ' — ТОВАРНЯК!';
        } else if (bossCycle === 0) {
          bossKind = 'fireman';
          bannerText = '🔥 ВОЛНА ' + this.wave + ' — ПЕПЕЛИЩЕ!';
        }
        this._spawnEnemy(true, bossKind);
        if (bossKind === 'fireman') {
          NB.sound.playFireBreath();
          NB.sound.playBossWarning();
        } else if (bossKind === 'machinist') {
          NB.sound.playTrainHorn();
        } else {
          NB.sound.playBossWarning();
        }
        this.ui.showBanner(bannerText, true);
      } else if (!locationChanged) {
        NB.sound.playWaveStart();
        this.ui.showBanner('ВОЛНА ' + this.wave, false);
      }
    }

    _spawnEnemy(isBoss, forcedKind) {
      const margin = this.arena.wall + 40;
      const W = this.arena.width;
      const H = this.arena.height;

      let sx = margin;
      let sy = margin;

      // Ищем точку по краям арены вне зоны видимости/света игрока
      for (let attempt = 0; attempt < 25; attempt++) {
        const side = Math.floor(Math.random() * 4);
        if (side === 0) {
          sx = margin + Math.random() * (W - margin * 2);
          sy = margin;
        } else if (side === 1) {
          sx = margin + Math.random() * (W - margin * 2);
          sy = H - margin;
        } else if (side === 2) {
          sx = margin;
          sy = margin + Math.random() * (H - margin * 2);
        } else {
          sx = W - margin;
          sy = margin + Math.random() * (H - margin * 2);
        }

        const distToPlayer = Math.hypot(sx - this.player.x, sy - this.player.y);
        const vis = this.lighting.getVisibility(sx, sy, this.player, this.arena.lamps, this.time);
        if (distToPlayer > 520 && vis < 0.08 && !this.arena.hitTestPoint(sx, sy, 36)) {
          break;
        }
      }

      let kind = forcedKind || 'boris';
      if (!isBoss && !forcedKind) {
        const specials = [];
        if (this.wave >= NB.CONFIG.ZOMBOTKIN.minWave) specials.push('zombotkin');
        if (this.wave >= NB.CONFIG.MACHINIST.minWave) specials.push('machinist');
        if (this.wave >= NB.CONFIG.FIREMAN.minWave) specials.push('fireman');

        if (specials.length > 0) {
          const specialChance = Math.min(0.45, 0.24 + (specials.length - 1) * 0.09);
          if (Math.random() < specialChance) {
            kind = specials[Math.floor(Math.random() * specials.length)];
          }
        }
      }

      const enemy = new NB.Entities.Enemy(sx, sy, this.wave, isBoss, this.bossEncounter, kind);
      this.enemies.push(enemy);
    }

    addShake(amount) {
      this.camera.shake = Math.min(24, Math.max(this.camera.shake, amount));
    }

    spawnParticle(x, y, vx, vy, size, color, life, kind) {
      if (this.particles.length > 260) return;
      this.particles.push(new NB.Entities.Particle(x, y, vx, vy, size, color, life, kind));
    }

    spawnText(x, y, text, color, size) {
      this.texts.push(new NB.Entities.FloatingText(x, y, text, color, size));
    }

    _pickRandomPickupType() {
      const types = NB.CONFIG.PICKUPS.types;
      const keys = Object.keys(types);
      let total = 0;
      for (let i = 0; i < keys.length; i++) {
        let w = types[keys[i]].weight;
        if (keys[i] === 'medkit' && this.player && this.player.hp < this.player.maxHp * 0.55) {
          w *= 1.9;
        }
        total += w;
      }
      let roll = Math.random() * total;
      for (let i = 0; i < keys.length; i++) {
        let w = types[keys[i]].weight;
        if (keys[i] === 'medkit' && this.player && this.player.hp < this.player.maxHp * 0.55) {
          w *= 1.9;
        }
        roll -= w;
        if (roll <= 0) return keys[i];
      }
      return 'medkit';
    }

    // ===== АКТИВАЦИЯ И ОБНОВЛЕНИЕ СУПЕР-СПОСОБНОСТЕЙ =====
    activateUltimate(player) {
      const ult = player.cfg.ultimate;
      const dmgScale = player.damageScale || 1;

      if (ult.id === 'pies') {
        NB.sound.playUltimatePies();
        this.addShake(10);
        this.ui.showBanner('🥟 КРУГОВОРОТ ПИРОЖКОВ!', false);
        // Стартовый залп пирожков по кругу
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          this.pies.push(new NB.Entities.PieProjectile(player.x, player.y, a, dmgScale));
        }
        player.ultTickTimer = 0.14;
      } else if (ult.id === 'bmw') {
        NB.sound.playUltimateBmw();
        this.addShake(14);
        this.ui.showBanner('🚘 ПРИЗЫВ БРАТВЫ — BMW E60!', false);
        // 3 BMW E60 мчатся справа-налево по трём полосам сверху вниз
        const minCenter = this.arena.wall + 340;
        const maxCenter = this.arena.height - this.arena.wall - 340;
        const baseY = Math.max(minCenter, Math.min(maxCenter, player.y));
        const lanes = [baseY - 255, baseY, baseY + 255];
        for (let i = 0; i < lanes.length; i++) {
          this.bmwCars.push(new NB.Entities.BmwCar(
            this.arena.width + 180,
            lanes[i],
            i * 0.28,
            i,
            dmgScale
          ));
        }
      } else if (ult.id === 'scream') {
        this.ui.showBanner('📢 ИСТОШНЫЙ КРИК ПАШИ!', true);
        this._emitScreamPulse(player);
        player.ultTickTimer = 0.52;
      } else if (ult.id === 'foxes') {
        NB.sound.playFoxSummon();
        this.addShake(8);
        this.ui.showBanner('🦊 СИЛА СТЕПЕЙ — 3 КОРСАКА!', false);
        // Призываем 3 свежих степных лисиц-корсаков (каждая выдерживает 10 ударов)
        this.foxes = [];
        const count = ult.foxCount || 3;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
          const fx = player.x + Math.cos(a) * 52;
          const fy = player.y + Math.sin(a) * 52;
          const fox = new NB.Entities.CorsacFox(fx, fy, i, ult, dmgScale);
          this.arena.resolveCircle(fox);
          this.foxes.push(fox);
          for (let p = 0; p < 8; p++) {
            const pa = (p / 8) * Math.PI * 2;
            this.spawnParticle(fx, fy, Math.cos(pa) * 110, Math.sin(pa) * 110, 3.5, '#34d399', 0.28);
          }
        }
      } else if (ult.id === 'drones') {
        NB.sound.playDrones();
        this.addShake(9);
        this.ui.showBanner('🐝 РОЙ ШМЕЛЕЙ — БАРЬЕР АКТИВЕН!', false);
        this.droneSwarm = new NB.Entities.DroneSwarm(player, ult, dmgScale);
      }
    }

    updateActiveUltimate(player, dt) {
      const ultId = player.cfg.ultimate.id;
      player.ultTickTimer -= dt;

      if (ultId === 'pies' && player.ultTickTimer <= 0) {
        player.ultTickTimer = 0.14;
        player.ultPhase += 0.55;
        this.pies.push(new NB.Entities.PieProjectile(player.x, player.y, player.ultPhase, player.damageScale));
        this.pies.push(new NB.Entities.PieProjectile(player.x, player.y, player.ultPhase + Math.PI, player.damageScale));
      } else if (ultId === 'scream' && player.ultTickTimer <= 0) {
        player.ultTickTimer = 0.54;
        this._emitScreamPulse(player);
      }
    }

    _emitScreamPulse(player) {
      NB.sound.playUltimateScream();
      this.addShake(8.5);
      this.screamWaves.push(new NB.Entities.ScreamWave(player.x, player.y, player.damageScale));

      // Комиксная нецензурная брань во все стороны
      const swears = ['$#@%!', 'БЛ#@!!', 'ЁПТ#!', 'Х#$%!!', 'С@#А!!', 'П#@$Ц!', 'ТВОЮ %#$!', 'НАХ#$!!'];
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 34 + Math.random() * 55;
        const word = swears[Math.floor(Math.random() * swears.length)];
        const col = i === 0 ? '#fde047' : (i === 1 ? '#ff4d6d' : '#ffffff');
        this.spawnText(player.x + Math.cos(a) * r, player.y + Math.sin(a) * r, word, col, 19);
      }
    }

    onEnemyKilled(enemy, fromUlt) {
      this.kills += 1;
      this.score += enemy.scoreValue;
      this.arena.addKnockoutMark(enemy.x, enemy.y, enemy.isBoss);
      NB.sound.playEnemyDown(enemy.isBoss);

      // Монеты за убийство сразу сохраняются (копятся между забегами)
      const coinReward = this._getCoinReward(enemy);
      this.coins += coinReward;
      this.runCoins += coinReward;
      this._saveCoins();

      if (!fromUlt && this.player) {
        const bonus = this.player.cfg.ultimate.chargePerKill * (enemy.isBoss ? 2.5 : 1);
        this.player.addUltCharge(bonus, this);
      }

      if (enemy.isBoss) {
        this.secondChances += 1;
        this.addShake(16);
        this.hitStopTimer = 0.045;
        this.spawnText(enemy.x, enemy.y - 36, 'БОСС ПОВЕРЖЕН! +' + enemy.scoreValue, '#fde047', 24);
        this.spawnText(enemy.x, enemy.y - 68, '+1 ✨ ВТОРОЙ ШАНС!', '#ffffff', 22);
        this.spawnText(enemy.x, enemy.y - 4, '+' + coinReward + ' 🪙', '#facc15', 22);
      } else {
        this.spawnText(enemy.x, enemy.y - 24, 'ПОВЕРЖЕН! +' + coinReward + '🪙', '#fb923c', 18);
      }

      const burstCount = enemy.isBoss ? 22 : 8;
      for (let i = 0; i < burstCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * (enemy.isBoss ? 300 : 190);
        const col = i % 3 === 0 ? '#ef233c' : (i % 3 === 1 ? '#fde047' : '#ffffff');
        this.spawnParticle(enemy.x, enemy.y, Math.cos(a) * spd, Math.sin(a) * spd, 4 + Math.random() * 4, col, 0.36);
      }

      if (enemy.isBoss) {
        for (let i = 0; i < NB.CONFIG.PICKUPS.bossDropCount; i++) {
          const ox = (i === 0 ? -24 : 24);
          this.pickups.push(new NB.Entities.Pickup(enemy.x + ox, enemy.y, this._pickRandomPickupType()));
        }
      } else if (Math.random() < NB.CONFIG.PICKUPS.dropChance) {
        this.pickups.push(new NB.Entities.Pickup(enemy.x, enemy.y, this._pickRandomPickupType()));
      }
    }

    _triggerGameOver() {
      this.state = 'gameover';
      this.pausedByUser = false;
      this.input.mouseDown = false;
      this._resetTouchInput();
      NB.sound.playGameOver();
      this.addShake(16);

      if (this.player) {
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 90 + Math.random() * 240;
          const col = i % 3 === 0 ? '#ef4444' : (i % 3 === 1 ? '#fde047' : '#ffffff');
          this.spawnParticle(this.player.x, this.player.y, Math.cos(a) * spd, Math.sin(a) * spd, 5 + Math.random() * 4, col, 0.42);
        }
      }

      // Забег окончен — очищаем автосейв волны и обновляем статистику героя
      this._updateAndSaveHeroStats();
      this.clearSavedRun();

      const isNewRecord = Boolean(this.runBrokeRecord && this.score > 0);

      this.ui.showGameOver({
        score: this.score,
        highScore: this.highScore,
        wave: this.wave,
        kills: this.kills,
        isNewRecord: isNewRecord,
        charCfg: this.player.cfg,
        killerKind: this.lastKillerKind,
        killerIsBoss: this.lastKillerIsBoss,
        coinsEarned: this.runCoins,
        coinsTotal: this.coins
      });
      this.ui.updateShop(this.coins, this.upgrades);
      this._scheduleCloudSync(true);
    }

    // ===== ВТОРОЙ ШАНС (НЕКТО) И МАСТЕР-ПАНЕЛЬ =====
    acceptSecondChance() {
      if (this.state !== 'revive_prompt' || !this.player || this.secondChances <= 0) return;
      this.secondChances -= 1;
      this.ui.hideRevivePrompt();
      this.state = 'playing';
      this.pausedByUser = false;
      this.pausedForModal = false;
      this._lastFrame = 0;

      // Восстанавливаем энергию героя и даруем пару секунд защиты
      this.player.hp = this.player.maxHp;
      this.player.burnTicks = 0;
      this.player.invulnTimer = 2.6;
      this.player.ammo = this.player.cfg.weapon.magSize;
      this.player.reloading = false;

      // Очищаем опасные снаряды и зоны вокруг героя перед приземлением Некто
      this.spits = [];
      this.puddles = [];
      this.fireballs = [];
      this.fireZones = [];

      this.nektoEffect = new NB.Entities.NektoDropEffect(this.player.x, this.player.y);
      NB.sound.playNektoRevive();
      this.addShake(16);
      this.ui.showBanner('✨ НЕКТО ДАРУЕТ ВТОРОЙ ШАНС!', false);
      this.saveCurrentRun();
    }

    declineSecondChance() {
      if (this.state !== 'revive_prompt') return;
      this.ui.hideRevivePrompt();
      this._triggerGameOver();
    }

    masterJumpToWave(targetWave) {
      if (!this.isMasterAccount()) return;
      const w = Math.max(1, Math.min(999, Math.floor(Number(targetWave) || 1)));
      this.usedMasterPanel = true;
      this.ui.hidePause();
      this.ui.hideRevivePrompt();
      if (this.state !== 'playing' || !this.player) {
        this._beginGameplay(this.selectedCharId, null, { skipStory: true, startWave: w, fromMaster: true });
        return;
      }

      this.state = 'playing';
      this.pausedByUser = false;
      this.pausedForModal = false;
      this.manualLocationOverride = false;
      this.bullets = [];
      this.enemies = [];
      this.spits = [];
      this.puddles = [];
      this.fireballs = [];
      this.fireZones = [];
      this.taserEffects = [];
      this.wave = w - 1;
      this.bossEncounter = Math.floor(this.wave / (NB.CONFIG.BOSS_EVERY_N_WAVES || 7));
      this.player.applyWaveScaling(w, true);
      this.player.hp = this.player.maxHp;
      this._startNextWave();
    }

    masterSetLocation(locIndex) {
      if (!this.isMasterAccount()) return;
      this.usedMasterPanel = true;
      this.manualLocationOverride = true;
      const locs = NB.CONFIG.LOCATIONS || [];
      const count = locs.length || 4;
      const idx = ((locIndex % count) + count) % count;
      if (this.state === 'playing') {
        this._startLocationTransition(idx, idx + 1);
      } else {
        const meta = this.arena.setLocation(idx);
        this._initAmbientParticles();
        this.ui.showBanner(meta.icon + ' ЛОКАЦИЯ: ' + meta.name.toUpperCase(), false);
      }
    }

    masterAction(act) {
      if (!this.isMasterAccount()) return;
      this.usedMasterPanel = true;
      if (act === 'add_coins') {
        this.coins += 500;
        this._saveCoins();
        this.ui.updateShop(this.coins, this.upgrades);
        this.ui.showBanner('🪙 +500 МОНЕТ НАЧИСЛЕНО', false);
        return;
      }
      if (this.state !== 'playing' || !this.player) return;

      if (act === 'second_chance') {
        this.secondChances += 1;
        this.spawnText(this.player.x, this.player.y - 36, '+1 ✨ ШАНС', '#fef08a', 20);
      } else if (act === 'full_ult') {
        this.player.ultCharge = this.player.ultMax;
        this.player.ultReadyNotified = true;
        NB.sound.playUltimateReady();
        this.spawnText(this.player.x, this.player.y - 36, '⚡ СИЛА 100%', '#fde047', 20);
      } else if (act === 'full_hp') {
        this.player.hp = this.player.maxHp;
        this.player.burnTicks = 0;
        this.spawnText(this.player.x, this.player.y - 36, '❤️ HP 100%', '#4ade80', 20);
      } else if (act === 'clear_wave') {
        this.enemiesToSpawn = 0;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (!e.dead) {
            e.dead = true;
            this.onEnemyKilled(e, true);
          }
        }
        this.enemies = [];
      } else if (act === 'test_revive') {
        if (this.secondChances <= 0) this.secondChances = 1;
        this.player.hp = 0;
      }
    }

    _clampCamera() {
      const worldW = this.viewWidth / this.zoom;
      const worldH = this.viewHeight / this.zoom;
      const maxX = Math.max(0, this.arena.width - worldW);
      const maxY = Math.max(0, this.arena.height - worldH);

      if (this.arena.width < worldW) {
        this.camera.x = -(worldW - this.arena.width) / 2;
      } else {
        this.camera.x = Math.max(0, Math.min(maxX, this.camera.x));
      }
      if (this.arena.height < worldH) {
        this.camera.y = -(worldH - this.arena.height) / 2;
      } else {
        this.camera.y = Math.max(0, Math.min(maxY, this.camera.y));
      }
    }

    _update(dt) {
      this.time += dt;

      if (this.state !== 'playing' || !this.player || this.pausedForRotate || this.pausedForModal || this.pausedByUser) return;

      if (this.hitmarkerTimer > 0) {
        this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - dt);
      }

      if (this.damageFlash > 0) {
        this.damageFlash = Math.max(0, this.damageFlash - dt * 1.4);
      }

      // Тряска экрана продолжает затухать даже во время короткого hitStop
      if (this.camera.shake > 0.1) {
        this.camera.shakeX = (Math.random() - 0.5) * 2 * this.camera.shake;
        this.camera.shakeY = (Math.random() - 0.5) * 2 * this.camera.shake;
        this.camera.shake *= Math.exp(-15 * dt);
      } else {
        this.camera.shake = 0;
        this.camera.shakeX = 0;
        this.camera.shakeY = 0;
      }

      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= dt;
        return;
      }

      if (this.locTransition && this.locTransition.active) {
        this._updateLocationTransition(dt);
      }

      this.player.update(dt, this.input, this.arena, this.camera, this);

      // Камера плавно следует за игроком и чуть смещается по направлению фонаря/прицела
      const worldW = this.viewWidth / this.zoom;
      const worldH = this.viewHeight / this.zoom;
      let lookX = 0;
      let lookY = 0;
      if (this.input.useTouch) {
        lookX = Math.cos(this.player.lightAngle) * 60;
        lookY = Math.sin(this.player.lightAngle) * 45;
      } else {
        lookX = ((this.input.mouseX - this.viewWidth / 2) * 0.14) / this.zoom;
        lookY = ((this.input.mouseY - this.viewHeight / 2) * 0.14) / this.zoom;
      }

      const targetCamX = this.player.x - worldW / 2 + lookX;
      const targetCamY = this.player.y - worldH / 2 + lookY;
      const camFollow = this.input.useTouch ? 12 : 8;
      this.camera.x += (targetCamX - this.camera.x) * Math.min(1, dt * camFollow);
      this.camera.y += (targetCamY - this.camera.y) * Math.min(1, dt * camFollow);
      this._clampCamera();

      // Спавн врагов текущей волны (во время боя с Товарняком спавн сильно замедлен и ограничен)
      let hasMachinistBoss = false;
      for (let i = 0; i < this.enemies.length; i++) {
        if (this.enemies[i].kind === 'machinist' && this.enemies[i].isBoss && !this.enemies[i].dead) {
          hasMachinistBoss = true;
          break;
        }
      }

      const transitionBlockingSpawn = this.locTransition && this.locTransition.active && !this.locTransition.switched;
      if (this.enemiesToSpawn > 0 && !transitionBlockingSpawn) {
        this.spawnTimer -= dt;
        const maxAlive = hasMachinistBoss ? 5 : Math.min(28, 8 + this.wave * 2);
        if (this.spawnTimer <= 0 && this.enemies.length < maxAlive) {
          this._spawnEnemy(false);
          this.enemiesToSpawn -= 1;
          const baseDelay = Math.max(0.28, 1.32 - this.wave * 0.055);
          this.spawnTimer = hasMachinistBoss ? Math.max(2.0, baseDelay * 2.6) : baseDelay;
        }
      } else if (this.enemiesToSpawn <= 0 && this.enemies.length === 0) {
        this.wavePauseTimer += dt;
        if (this.wavePauseTimer >= 1.7) {
          this.wavePauseTimer = 0;
          this._startNextWave();
        }
      }

      // Обновление пуль/стрел и попаданий по врагам (поддержка пробития насквозь для лука)
      const distSegSq = NB.Entities.distToSegmentSq;
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.update(dt, this.arena, this);
        if (!b.dead) {
          for (let j = 0; j < this.enemies.length; j++) {
            const e = this.enemies[j];
            if (e.dead || b.hitSet.has(e)) continue;
            const hitR = e.radius + b.radius + 4;
            if (distSegSq(e.x, e.y, b.prevX, b.prevY, b.x, b.y) <= hitR * hitR) {
              b.hitSet.add(e);
              const spd = Math.hypot(b.vx, b.vy) || 1;
              e.takeDamage(b.damage, b.knockback, b.vx / spd, b.vy / spd, b.isCrit, this, false);
              if (b.pierce > 0) {
                b.pierce -= 1;
              } else {
                b.dead = true;
                break;
              }
            }
          }
        }
        if (b.dead) this.bullets.splice(i, 1);
      }

      // Обновление врагов и их физическое разделение с игроком и друг с другом
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.dead) {
          this.enemies.splice(i, 1);
          continue;
        }
        e.update(dt, this.player, this.arena, this);
      }

      // Не даём врагам залезать внутрь модельки игрока (кроме момента рывка dash и тарана поездом)
      if (this.player.dashTimer <= 0) {
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (e.kind === 'machinist' && e.state === 'train_charge') continue;
          const dx = e.x - this.player.x;
          const dy = e.y - this.player.y;
          const dist = Math.hypot(dx, dy);
          const minD = this.player.radius + e.radius;
          if (dist < minD) {
            const nx = dist > 0.01 ? dx / dist : 1;
            const ny = dist > 0.01 ? dy / dist : 0;
            const overlap = minD - dist;
            e.x += nx * overlap * 0.78;
            e.y += ny * overlap * 0.78;
            this.player.x -= nx * overlap * 0.22;
            this.player.y -= ny * overlap * 0.22;
            this.arena.resolveCircle(e);
            this.arena.resolveCircle(this.player);
          }
        }
      }

      for (let i = 0; i < this.enemies.length; i++) {
        for (let j = i + 1; j < this.enemies.length; j++) {
          const a = this.enemies[i];
          const b = this.enemies[j];
          const aTrain = a.kind === 'machinist' && a.state === 'train_charge';
          const bTrain = b.kind === 'machinist' && b.state === 'train_charge';
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minD = a.radius + b.radius;
          if (dist < minD && dist > 0.01) {
            const nx = dx / dist;
            const ny = dy / dist;
            if (aTrain && !bTrain) {
              b.x += nx * (minD - dist);
              b.y += ny * (minD - dist);
            } else if (bTrain && !aTrain) {
              a.x -= nx * (minD - dist);
              a.y -= ny * (minD - dist);
            } else {
              const push = (minD - dist) * 0.5;
              a.x -= nx * push;
              a.y -= ny * push;
              b.x += nx * push;
              b.y += ny * push;
            }
          }
        }
      }

      // Обновление гильз, частиц, текстов и бонусов
      for (let i = this.shells.length - 1; i >= 0; i--) {
        this.shells[i].update(dt, this.arena);
        if (this.shells[i].dead) this.shells.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        this.particles[i].update(dt);
        if (this.particles[i].life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        this.texts[i].update(dt);
        if (this.texts[i].life <= 0) this.texts.splice(i, 1);
      }

      for (let i = this.pickups.length - 1; i >= 0; i--) {
        this.pickups[i].update(dt, this.player, this);
        if (this.pickups[i].dead) this.pickups.splice(i, 1);
      }

      // Обновление объектов супер-способностей
      for (let i = this.pies.length - 1; i >= 0; i--) {
        this.pies[i].update(dt, this.arena, this);
        if (this.pies[i].dead) this.pies.splice(i, 1);
      }

      for (let i = this.bmwCars.length - 1; i >= 0; i--) {
        this.bmwCars[i].update(dt, this.arena, this);
        if (this.bmwCars[i].dead) this.bmwCars.splice(i, 1);
      }

      for (let i = this.screamWaves.length - 1; i >= 0; i--) {
        this.screamWaves[i].update(dt, this);
        if (this.screamWaves[i].dead) this.screamWaves.splice(i, 1);
      }

      // Жёлтые плевки Зомботькина и токсичные лужи Босса-Зомботькина
      for (let i = this.spits.length - 1; i >= 0; i--) {
        this.spits[i].update(dt, this.player, this.arena, this);
        if (this.spits[i].dead) this.spits.splice(i, 1);
      }

      for (let i = this.puddles.length - 1; i >= 0; i--) {
        this.puddles[i].update(dt, this.player, this);
        if (this.puddles[i].dead) this.puddles.splice(i, 1);
      }

      // Огненные шары и горящие очаги Босса-Пожарника
      for (let i = this.fireballs.length - 1; i >= 0; i--) {
        this.fireballs[i].update(dt, this.player, this.arena, this);
        if (this.fireballs[i].dead) this.fireballs.splice(i, 1);
      }

      for (let i = this.fireZones.length - 1; i >= 0; i--) {
        this.fireZones[i].update(dt, this.player, this);
        if (this.fireZones[i].dead) this.fireZones.splice(i, 1);
      }

      // Степные лисицы корсаки (союзники Корсака)
      for (let i = this.foxes.length - 1; i >= 0; i--) {
        this.foxes[i].update(dt, this.player, this.arena, this);
        if (this.foxes[i].dead) this.foxes.splice(i, 1);
      }

      // Конусные разряды шокера, рой дронов-шмелей и анимация приземления Некто
      for (let i = this.taserEffects.length - 1; i >= 0; i--) {
        this.taserEffects[i].update(dt);
        if (this.taserEffects[i].dead) this.taserEffects.splice(i, 1);
      }

      if (this.droneSwarm) {
        this.droneSwarm.update(dt, this.player, this);
        if (this.droneSwarm.dead) this.droneSwarm = null;
      }

      if (this.nektoEffect) {
        this.nektoEffect.update(dt, this.arena, this);
        if (this.nektoEffect.dead) this.nektoEffect = null;
      }

      if (this.player.hp <= 0) {
        if (this.secondChances > 0) {
          this.state = 'revive_prompt';
          this.input.mouseDown = false;
          this._resetTouchInput();
          this.ui.showRevivePrompt(this.secondChances);
          return;
        }
        this._triggerGameOver();
        return;
      }

      let activeBoss = null;
      for (let i = 0; i < this.enemies.length; i++) {
        if (this.enemies[i].isBoss) {
          activeBoss = this.enemies[i];
          break;
        }
      }
      this.ui.updateHud(
        this.player,
        this.wave,
        this.score,
        this.enemies.length + this.enemiesToSpawn,
        activeBoss,
        this.secondChances,
        this.arena.getLocationMeta()
      );
    }

    _render() {
      const ctx = this.ctx;
      const W = this.viewWidth;
      const H = this.viewHeight;

      ctx.fillStyle = '#060812';
      ctx.fillRect(0, 0, W, H);

      if (this.state === 'menu' || !this.player) {
        this._renderMenuBackdrop(ctx, W, H);
        return;
      }

      const camDrawX = this.camera.x - this.camera.shakeX;
      const camDrawY = this.camera.y - this.camera.shakeY;

      ctx.save();
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-camDrawX, -camDrawY);

      // 1. Пол арены и следы боёв
      this.arena.drawFloor(ctx);

      // 2. Летящие гильзы и бонусы
      for (let i = 0; i < this.shells.length; i++) {
        this.shells[i].draw(ctx);
      }
      for (let i = 0; i < this.pickups.length; i++) {
        NB.Sprites.drawPickup(ctx, this.pickups[i], this.time);
      }

      const lightExtras = {
        bmwCars: this.bmwCars,
        pies: this.pies,
        screamWaves: this.screamWaves,
        spits: this.spits,
        puddles: this.puddles,
        fireballs: this.fireballs,
        fireZones: this.fireZones,
        foxes: this.foxes,
        taserEffects: this.taserEffects,
        droneSwarm: this.droneSwarm,
        nektoEffect: this.nektoEffect,
        locationMeta: this.arena.getLocationMeta()
      };

      // 2.2. Токсичные жёлтые лужи Босса-Желчеплюя и горящие очаги Босса-Пожарника
      for (let i = 0; i < this.puddles.length; i++) {
        NB.Sprites.drawToxicPuddle(ctx, this.puddles[i], this.time);
      }
      for (let i = 0; i < this.fireZones.length; i++) {
        NB.Sprites.drawFireZone(ctx, this.fireZones[i], this.time);
      }

      // 2.5. Звуковые волны крика Паши
      for (let i = 0; i < this.screamWaves.length; i++) {
        NB.Sprites.drawScreamWave(ctx, this.screamWaves[i]);
      }

      // 3. Враги: Борисы, Желчеплюи и Машинист (скрыты за пределами света; поезд Машиниста рисуем поверх препятствий)
      const chargingTrains = [];
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        const vis = this.lighting.getVisibility(e.x, e.y, this.player, this.arena.lamps, this.time, lightExtras);
        if (e.kind === 'machinist' && e.state === 'train_charge') {
          chargingTrains.push({ enemy: e, vis: vis });
          continue;
        }
        if (vis > 0.05 || e.isBoss) {
          ctx.save();
          ctx.translate(e.x, e.y);
          ctx.rotate(e.angle);
          if (e.kind === 'fireman') {
            NB.Sprites.drawFireman(ctx, e, vis, this.time);
          } else if (e.kind === 'machinist') {
            NB.Sprites.drawMachinist(ctx, e, vis, this.time);
          } else if (e.kind === 'zombotkin') {
            NB.Sprites.drawZombotkin(ctx, e, vis);
          } else {
            NB.Sprites.drawBoris(ctx, e, vis);
          }
          ctx.restore();

          if (!e.isBoss && e.hp < e.maxHp && vis > 0.3) {
            this._drawMiniHpBar(ctx, e.x, e.y - e.radius - 13, 38, e.hp / e.maxHp);
          }
        }
      }

      // 3.5. Степные лисицы корсаки (союзники Тёмы)
      for (let i = 0; i < this.foxes.length; i++) {
        NB.Sprites.drawCorsacFox(ctx, this.foxes[i]);
      }

      // 4. Игрок и компактная полоска перезарядки прямо над ним
      NB.Sprites.drawPlayer(ctx, this.player);
      if (this.player.reloading) {
        const reloadRatio = 1 - Math.max(0, this.player.reloadTimer / this.player.cfg.weapon.reloadTime);
        const rw = 40;
        const rh = 5;
        const rx = this.player.x - rw / 2;
        const ry = this.player.y - this.player.radius - 16;
        ctx.save();
        ctx.fillStyle = '#0b0d14';
        ctx.fillRect(rx - 1.5, ry - 1.5, rw + 3, rh + 3);
        ctx.fillStyle = '#334155';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(rx, ry, rw * Math.max(0, Math.min(1, reloadRatio)), rh);
        ctx.restore();
      }

      // 5. Препятствия (машины, ящики, столбы)
      this.arena.drawObstacles(ctx);

      // 5.2. Несущийся поезд Машиниста поверх препятствий
      for (let i = 0; i < chargingTrains.length; i++) {
        const item = chargingTrains[i];
        ctx.save();
        ctx.translate(item.enemy.x, item.enemy.y);
        ctx.rotate(item.enemy.angle);
        NB.Sprites.drawMachinist(ctx, item.enemy, item.vis, this.time);
        ctx.restore();
      }

      // 5.5. Пирожки, плевки, огненные шары, BMW E60, конус шокера, рой дронов и Некто
      for (let i = 0; i < this.pies.length; i++) {
        NB.Sprites.drawPie(ctx, this.pies[i]);
      }
      for (let i = 0; i < this.taserEffects.length; i++) {
        NB.Sprites.drawTaserCone(ctx, this.taserEffects[i]);
      }
      if (this.droneSwarm && !this.droneSwarm.dead) {
        NB.Sprites.drawDroneSwarm(ctx, this.droneSwarm, this.time);
      }
      for (let i = 0; i < this.spits.length; i++) {
        NB.Sprites.drawSpitProjectile(ctx, this.spits[i]);
      }
      for (let i = 0; i < this.fireballs.length; i++) {
        NB.Sprites.drawFireball(ctx, this.fireballs[i], this.time);
      }
      for (let i = 0; i < this.bmwCars.length; i++) {
        if (this.bmwCars[i].delay <= 0) {
          NB.Sprites.drawBmwE60(ctx, this.bmwCars[i]);
        }
      }
      if (this.nektoEffect && !this.nektoEffect.dead) {
        NB.Sprites.drawNektoEffect(ctx, this.nektoEffect, this.time);
      }

      // 6. Пули и частицы
      for (let i = 0; i < this.bullets.length; i++) {
        this.bullets[i].draw(ctx);
      }
      for (let i = 0; i < this.particles.length; i++) {
        this.particles[i].draw(ctx);
      }

      ctx.restore();

      // 7. Слой темноты и динамический свет фонаря с учётом зума и фар BMW
      this.lighting.render(
        ctx,
        { x: camDrawX, y: camDrawY },
        this.player,
        this.enemies,
        this.pickups,
        this.arena.lamps,
        this.time,
        this.zoom,
        lightExtras
      );

      // 7.5. Фоновые капли ночного дождя и маркер босса за краем экрана
      this._drawAmbientParticles(ctx);

      let offscreenBoss = null;
      for (let i = 0; i < this.enemies.length; i++) {
        if (this.enemies[i].isBoss && !this.enemies[i].dead) {
          offscreenBoss = this.enemies[i];
          break;
        }
      }
      if (offscreenBoss) {
        const bsx = (offscreenBoss.x - camDrawX) * this.zoom;
        const bsy = (offscreenBoss.y - camDrawY) * this.zoom;
        if (bsx < 24 || bsx > W - 24 || bsy < 24 || bsy > H - 24) {
          this._drawBossIndicator(ctx, bsx, bsy, W, H, offscreenBoss.kind);
        }
      }

      // 8. Комиксные надписи попаданий/критов поверх темноты
      ctx.save();
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-camDrawX, -camDrawY);
      for (let i = 0; i < this.texts.length; i++) {
        this.texts[i].draw(ctx);
      }
      ctx.restore();

      // 9. Красная виньетка при получении урона или низком HP (<= 30%)
      const hpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
      const lowHpPulse = (this.state === 'playing' && hpRatio > 0 && hpRatio <= 0.3)
        ? (0.18 + Math.sin(this.time * 7) * 0.08)
        : 0;
      const vignetteAlpha = Math.max(this.damageFlash * 0.85, lowHpPulse);
      if (vignetteAlpha > 0.01) {
        const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        grad.addColorStop(1, 'rgba(239, 68, 68, ' + vignetteAlpha.toFixed(3) + ')');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // 10. Прицел у курсора мыши (на тач-устройствах и на паузе скрыт)
      if (this.state === 'playing' && !this.input.useTouch && !this.pausedByUser) {
        this._drawCrosshair(ctx);
      }

      // 11. Визуальный эффект перехода между локациями
      if (this.locTransition && this.locTransition.active) {
        this._drawLocationTransition(ctx, W, H);
      }
    }

    _drawMiniHpBar(ctx, x, y, w, ratio) {
      const h = 6;
      ctx.save();
      ctx.fillStyle = '#0b0d14';
      ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - w / 2, y, w, h);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, ratio)), h);
      ctx.restore();
    }

    _drawBossIndicator(ctx, sx, sy, W, H, bossKind) {
      const cx = W / 2;
      const cy = H / 2;
      const dx = sx - cx;
      const dy = sy - cy;
      const ang = Math.atan2(dy, dx);
      const pad = 34;
      const halfW = Math.max(20, cx - pad);
      const halfH = Math.max(20, cy - pad);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const tx = Math.abs(cos) > 0.001 ? halfW / Math.abs(cos) : 1e9;
      const ty = Math.abs(sin) > 0.001 ? halfH / Math.abs(sin) : 1e9;
      const t = Math.min(tx, ty);
      const ix = cx + cos * t;
      const iy = cy + sin * t;

      let fill = '#ef4444';
      if (bossKind === 'zombotkin') fill = '#facc15';
      else if (bossKind === 'machinist') fill = '#f97316';
      else if (bossKind === 'fireman') fill = '#ff4d6d';

      const pulse = 1 + Math.sin(this.time * 9) * 0.12;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#0b0d14';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-9, -9);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawCrosshair(ctx) {
      const mx = this.input.mouseX;
      const my = this.input.mouseY;
      const p = this.player;

      ctx.save();
      ctx.translate(mx, my);

      if (p.reloading) {
        const progress = 1 - p.reloadTimer / p.cfg.weapon.reloadTime;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.stroke();
      } else {
        const r = 10 + p.recoilOffset * 0.8;
        ctx.strokeStyle = '#0b0d14';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = p.buffs.infiniteAmmo > 0 ? '#facc15' : '#f8fafc';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.moveTo(-r - 5, 0);
        ctx.lineTo(-r + 3, 0);
        ctx.moveTo(r - 3, 0);
        ctx.lineTo(r + 5, 0);
        ctx.moveTo(0, -r - 5);
        ctx.lineTo(0, -r + 3);
        ctx.moveTo(0, r - 3);
        ctx.lineTo(0, r + 5);
        ctx.stroke();

        ctx.fillStyle = p.cfg.accent;
        ctx.beginPath();
        ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Хитмаркер на прицеле при попадании по врагу
      if (this.hitmarkerTimer > 0) {
        const dur = this.hitmarkerCrit ? 0.16 : 0.11;
        const alpha = Math.min(1, this.hitmarkerTimer / dur);
        const inner = this.hitmarkerCrit ? 6 : 5;
        const outer = this.hitmarkerCrit ? 15 : 12;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = this.hitmarkerCrit ? '#fde047' : '#ffffff';
        ctx.lineWidth = this.hitmarkerCrit ? 3 : 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-outer, -outer);
        ctx.lineTo(-inner, -inner);
        ctx.moveTo(inner, inner);
        ctx.lineTo(outer, outer);
        ctx.moveTo(outer, -outer);
        ctx.lineTo(inner, -inner);
        ctx.moveTo(-inner, inner);
        ctx.lineTo(-outer, outer);
        ctx.stroke();
      }

      ctx.restore();
    }

    _renderMenuBackdrop(ctx, W, H) {
      const cx = this.arena.width / 2 - W / 2;
      const cy = this.arena.height / 2 - H / 2;

      ctx.save();
      ctx.translate(-cx, -cy);
      this.arena.drawFloor(ctx);
      this.arena.drawObstacles(ctx);
      ctx.restore();

      ctx.fillStyle = 'rgba(4, 7, 18, 0.84)';
      ctx.fillRect(0, 0, W, H);

      const sx = W * 0.5 + Math.cos(this.time * 0.45) * W * 0.24;
      const sy = H * 0.5 + Math.sin(this.time * 0.6) * H * 0.16;
      const grad = ctx.createRadialGradient(sx, sy, 20, sx, sy, Math.max(W, H) * 0.45);
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.14)');
      grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.06)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      this._drawAmbientParticles(ctx);
    }

    _loop(timestamp) {
      if (!this._lastFrame) this._lastFrame = timestamp;
      const dt = Math.min(0.05, Math.max(0.001, (timestamp - this._lastFrame) / 1000));
      this._lastFrame = timestamp;

      if (!this.pausedByUser && !this.pausedForRotate) {
        this._updateAmbientParticles(dt);
      }
      this._update(dt);
      this._render();

      requestAnimationFrame(this._boundLoop);
    }
  }

  NB.Game = Game;
})(window.NightBrawl = window.NightBrawl || {});
