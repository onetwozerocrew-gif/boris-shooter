(function (NB) {
  'use strict';

  // Управление экранами (меню выбора героя, игровой HUD, Game Over) и вводом UI
  class UIController {
    constructor() {
      this.selectedCharId = 'andrey';
      this.onStart = null;
      this.onContinue = null;
      this.onRetry = null;
      this.onChangeChar = null;
      this.onPause = null;
      this.onResume = null;
      this._bannerTimer = null;
      this._heroStats = {};
      this._unlocks = { tema: false, maxWaveCompleted: 0 };
      this._coins = 0;
      this._upgrades = {};
      this.onBuyUpgrade = null;
      this._cloudUser = null;
      this.onLogin = null;
      this.onSyncCloud = null;
      this.onLogout = null;
      this.onLoadLeaderboard = null;
      this.onStoryDone = null;
      this.onReviveAccept = null;
      this.onReviveDecline = null;
      this.onMasterWave = null;
      this.onMasterLocation = null;
      this.onMasterAction = null;
      this._storyTimer = null;
      this._storyFullText = '';
      this._storyIdx = 0;
      this._storyDoneTyping = false;

      this.el = {
        menuScreen: document.getElementById('menu-screen'),
        hud: document.getElementById('hud'),
        pauseScreen: document.getElementById('pause-screen'),
        gameOverScreen: document.getElementById('gameover-screen'),
        charCards: document.getElementById('character-cards'),
        heroDescToast: document.getElementById('hero-desc-toast'),
        btnPlay: document.getElementById('btn-play'),
        btnContinue: document.getElementById('btn-continue'),
        menuHighScore: document.getElementById('menu-highscore'),
        appVersion: document.getElementById('app-version'),
        menuCoins: document.getElementById('menu-coins'),
        btnShop: document.getElementById('btn-shop'),
        shopScreen: document.getElementById('shop-screen'),
        shopCoins: document.getElementById('shop-coins'),
        shopList: document.getElementById('shop-list'),
        btnShopClose: document.getElementById('btn-shop-close'),
        goCoins: document.getElementById('go-coins'),

        btnProfile: document.getElementById('btn-profile'),
        btnLeaderboard: document.getElementById('btn-leaderboard'),
        authScreen: document.getElementById('auth-screen'),
        authForm: document.getElementById('auth-form'),
        authNick: document.getElementById('auth-nick'),
        authPin: document.getElementById('auth-pin'),
        authError: document.getElementById('auth-error'),
        btnAuthSubmit: document.getElementById('btn-auth-submit'),
        btnAuthClose: document.getElementById('btn-auth-close'),
        profileView: document.getElementById('profile-view'),
        profileNickLabel: document.getElementById('profile-nick-label'),
        profileSyncStatus: document.getElementById('profile-sync-status'),
        profileError: document.getElementById('profile-error'),
        btnCloudSync: document.getElementById('btn-cloud-sync'),
        btnCloudLogout: document.getElementById('btn-cloud-logout'),
        btnProfileClose: document.getElementById('btn-profile-close'),

        leaderboardScreen: document.getElementById('leaderboard-screen'),
        leaderboardList: document.getElementById('leaderboard-list'),
        btnLbRefresh: document.getElementById('btn-lb-refresh'),
        btnLbClose: document.getElementById('btn-lb-close'),

        btnPause: document.getElementById('btn-pause'),
        pauseSub: document.getElementById('pause-sub'),
        pauseWave: document.getElementById('pause-wave'),
        pauseScore: document.getElementById('pause-score'),
        pauseKills: document.getElementById('pause-kills'),
        btnResume: document.getElementById('btn-resume'),
        btnPauseRestart: document.getElementById('btn-pause-restart'),
        btnPauseMenu: document.getElementById('btn-pause-menu'),

        hudAvatar: document.getElementById('hud-avatar'),
        hudName: document.getElementById('hud-name'),
        hudWeapon: document.getElementById('hud-weapon'),
        hpFill: document.getElementById('hp-fill'),
        hpText: document.getElementById('hp-text'),
        ammoText: document.getElementById('ammo-text'),
        reloadBarWrap: document.getElementById('reload-bar-wrap'),
        reloadFill: document.getElementById('reload-fill'),
        dashFill: document.getElementById('dash-fill'),
        dashText: document.getElementById('dash-text'),
        ultFill: document.getElementById('ult-fill'),
        ultText: document.getElementById('ult-text'),
        buffsBar: document.getElementById('buffs-bar'),

        waveNum: document.getElementById('wave-num'),
        enemiesLeft: document.getElementById('enemies-left'),
        scoreNum: document.getElementById('score-num'),
        hudLocation: document.getElementById('hud-location'),
        secondChancePill: document.getElementById('second-chance-pill'),
        secondChancesNum: document.getElementById('second-chances-num'),

        btnMasterMenu: document.getElementById('btn-master-menu'),
        btnMasterPause: document.getElementById('btn-master-pause'),
        masterScreen: document.getElementById('master-screen'),
        btnMasterClose: document.getElementById('btn-master-close'),
        masterWaveInput: document.getElementById('master-wave-input'),
        btnMasterWaveGo: document.getElementById('btn-master-wave-go'),
        locationBanner: document.getElementById('location-banner'),
        locChapter: document.getElementById('loc-chapter'),
        locTitle: document.getElementById('loc-title'),
        locSub: document.getElementById('loc-sub'),

        storyScreen: document.getElementById('story-screen'),
        storyCard: document.getElementById('story-card'),
        storyTypedText: document.getElementById('story-typed-text'),
        storyCursor: document.getElementById('story-cursor'),
        btnStoryAction: document.getElementById('btn-story-action'),

        reviveScreen: document.getElementById('revive-screen'),
        reviveCount: document.getElementById('revive-count'),
        btnReviveAccept: document.getElementById('btn-revive-accept'),
        btnReviveDecline: document.getElementById('btn-revive-decline'),

        bossBar: document.getElementById('boss-bar'),
        bossTitle: document.getElementById('boss-title'),
        bossFill: document.getElementById('boss-fill'),
        bossHpText: document.getElementById('boss-hp-text'),
        bossAvatar: document.getElementById('boss-avatar'),

        waveBanner: document.getElementById('wave-banner'),
        rotateOverlay: document.getElementById('rotate-overlay'),
        mobileDashBtn: document.getElementById('btn-mobile-dash'),
        mobileDashLabel: document.getElementById('mobile-dash-label'),
        mobileReloadBtn: document.getElementById('btn-mobile-reload'),
        mobileUltBtn: document.getElementById('btn-mobile-ult'),
        mobileUltIcon: document.getElementById('mobile-ult-icon'),
        mobileUltLabel: document.getElementById('mobile-ult-label'),

        soundButtons: document.querySelectorAll('.btn-sound'),
        fullscreenButtons: document.querySelectorAll('.btn-fullscreen'),
        iosFsModal: document.getElementById('ios-fs-modal'),
        iosFsCloseBtn: document.getElementById('btn-ios-fs-close'),

        goScore: document.getElementById('go-score'),
        goBest: document.getElementById('go-best'),
        goWave: document.getElementById('go-wave'),
        goKills: document.getElementById('go-kills'),
        goRecordBadge: document.getElementById('go-record-badge'),
        goBorisAvatar: document.getElementById('go-boris-avatar'),
        goSub: document.getElementById('go-sub'),
        btnRetry: document.getElementById('btn-retry'),
        btnChangeChar: document.getElementById('btn-change-char')
      };

      this._renderCharacterCards();
      this._bindButtons();
      this._syncSoundButtons();
      if (this.el.appVersion && NB.CONFIG.VERSION) {
        this.el.appVersion.textContent = NB.CONFIG.VERSION;
      }

      if (this.el.bossAvatar) {
        this.el.bossAvatar.src = NB.CONFIG.ENEMY.portrait;
      }
      if (this.el.goBorisAvatar) {
        this.el.goBorisAvatar.src = NB.CONFIG.ENEMY.portrait;
      }
    }

    _isUnlocked(cfg) {
      if (!cfg || !cfg.unlockWave) return true;
      return Boolean(this._unlocks && this._unlocks[cfg.id]);
    }

    _renderCharacterCards() {
      const container = this.el.charCards;
      container.innerHTML = '';
      const order = NB.CONFIG.CHARACTER_ORDER;

      for (let i = 0; i < order.length; i++) {
        const cfg = NB.CONFIG.CHARACTERS[order[i]];
        const unlocked = this._isUnlocked(cfg);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'char-card' +
          (unlocked && cfg.id === this.selectedCharId ? ' selected' : '') +
          (!unlocked ? ' locked' : '');
        card.dataset.charId = cfg.id;
        card.style.setProperty('--accent', cfg.accent);
        card.style.setProperty('--secondary', cfg.secondary);

        const best = this._heroStats && this._heroStats[cfg.id];
        const bestHtml = unlocked && best && best.score > 0
          ? '<div class="card-best">🏆 Лучший: ' + best.score + ' (В' + best.wave + ')</div>'
          : '';

        const lockBanner = !unlocked
          ? '<div class="card-lock-msg">🔒 Пройди ' + cfg.unlockWave + '-ю волну (' + Math.min(cfg.unlockWave, this._unlocks.maxWaveCompleted || 0) + '/' + cfg.unlockWave + ')</div>'
          : '';

        const ultLabel = cfg.ultimate.name.toLowerCase().indexOf('сила') === 0
          ? cfg.ultimate.icon + ' ' + cfg.ultimate.name
          : cfg.ultimate.icon + ' Сила: ' + cfg.ultimate.name;

        const upgLevel = (this._upgrades && this._upgrades[cfg.id]) || 0;
        const upgBadge = upgLevel > 0
          ? '<div class="card-upg-badge" title="Уровень улучшения">' + '★'.repeat(upgLevel) + '</div>'
          : '';

        card.innerHTML =
          '<div class="card-role">' + (unlocked ? cfg.role : '🔒 ЗАКРЫТ') + '</div>' +
          '<div class="card-portrait-wrap">' +
            '<img class="card-portrait" src="' + cfg.portrait + '" alt="' + cfg.name + '" />' +
            upgBadge +
          '</div>' +
          '<h2 class="card-name">' + cfg.name + '</h2>' +
          '<div class="card-weapon">' + cfg.weaponName + '</div>' +
          '<div class="card-ult">' + ultLabel + '</div>' +
          lockBanner +
          bestHtml +
          '<p class="card-tagline">' + cfg.tagline + '</p>' +
          '<div class="card-stats">' +
            this._statRow('Здоровье', cfg.stats.hp, '#22c55e') +
            this._statRow('Скорость', cfg.stats.speed, '#38bdf8') +
            this._statRow('Урон', cfg.stats.damage, '#f97316') +
            this._statRow('Скорострел.', cfg.stats.fireRate, '#facc15') +
          '</div>';

        const self = this;
        card.addEventListener('click', function () {
          NB.sound.init();
          if (!unlocked) {
            NB.sound.playEmpty();
            card.classList.remove('shake-lock');
            void card.offsetWidth;
            card.classList.add('shake-lock');
            self.showHeroDescToast(cfg, false);
            return;
          }
          self.selectCharacter(cfg.id);
          NB.sound.playClick();
          self.showHeroDescToast(cfg, true);
        });

        container.appendChild(card);
      }
    }

    _statRow(label, value, color) {
      return (
        '<div class="stat-row">' +
          '<span class="stat-label">' + label + '</span>' +
          '<div class="stat-track">' +
            '<div class="stat-fill" style="width:' + value + '%;background:' + color + '"></div>' +
          '</div>' +
        '</div>'
      );
    }

    selectCharacter(charId) {
      this.selectedCharId = charId;
      const cards = this.el.charCards.querySelectorAll('.char-card');
      for (let i = 0; i < cards.length; i++) {
        cards[i].classList.toggle('selected', cards[i].dataset.charId === charId);
      }
    }

    _bindButtons() {
      const self = this;

      this.el.btnPlay.addEventListener('click', function () {
        NB.sound.init();
        NB.sound.playClick();
        self.hideHeroDescToast();
        if (self.onStart) self.onStart(self.selectedCharId);
      });

      if (this.el.heroDescToast) {
        this.el.heroDescToast.addEventListener('click', function () {
          self.hideHeroDescToast();
        });
      }

      if (this.el.btnShop) {
        this.el.btnShop.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          self.hideHeroDescToast();
          self.openShop();
        });
      }

      if (this.el.btnShopClose) {
        this.el.btnShopClose.addEventListener('click', function () {
          NB.sound.playClick();
          self.closeShop();
        });
      }

      if (this.el.shopScreen) {
        this.el.shopScreen.addEventListener('click', function (e) {
          if (e.target === self.el.shopScreen) self.closeShop();
        });
      }

      // Облачный профиль (вход Ник + PIN, синхронизация, выход)
      if (this.el.btnProfile) {
        this.el.btnProfile.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          self.hideHeroDescToast();
          self.openAuthModal();
        });
      }
      if (this.el.btnAuthClose) {
        this.el.btnAuthClose.addEventListener('click', function () {
          NB.sound.playClick();
          self.closeAuthModal();
        });
      }
      if (this.el.btnProfileClose) {
        this.el.btnProfileClose.addEventListener('click', function () {
          NB.sound.playClick();
          self.closeAuthModal();
        });
      }
      if (this.el.authScreen) {
        this.el.authScreen.addEventListener('click', function (e) {
          if (e.target === self.el.authScreen) self.closeAuthModal();
        });
      }
      if (this.el.authForm) {
        this.el.authForm.addEventListener('submit', function (e) {
          e.preventDefault();
          self._handleAuthSubmit();
        });
      }
      if (this.el.btnCloudSync) {
        this.el.btnCloudSync.addEventListener('click', function () {
          NB.sound.playClick();
          self._handleCloudSync();
        });
      }
      if (this.el.btnCloudLogout) {
        this.el.btnCloudLogout.addEventListener('click', function () {
          NB.sound.playClick();
          self._handleCloudLogout();
        });
      }

      // Таблица лидеров
      if (this.el.btnLeaderboard) {
        this.el.btnLeaderboard.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          self.hideHeroDescToast();
          self.openLeaderboard();
        });
      }
      if (this.el.btnLbRefresh) {
        this.el.btnLbRefresh.addEventListener('click', function () {
          NB.sound.playClick();
          self._refreshLeaderboard();
        });
      }
      if (this.el.btnLbClose) {
        this.el.btnLbClose.addEventListener('click', function () {
          NB.sound.playClick();
          self.closeLeaderboard();
        });
      }
      if (this.el.leaderboardScreen) {
        this.el.leaderboardScreen.addEventListener('click', function (e) {
          if (e.target === self.el.leaderboardScreen) self.closeLeaderboard();
        });
      }

      if (this.el.btnContinue) {
        this.el.btnContinue.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          if (self.onContinue) self.onContinue();
        });
      }

      if (this.el.btnPause) {
        this.el.btnPause.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          if (self.onPause) self.onPause();
        });
      }

      if (this.el.btnResume) {
        this.el.btnResume.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          if (self.onResume) self.onResume();
        });
      }

      if (this.el.btnPauseRestart) {
        this.el.btnPauseRestart.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          if (self.onRetry) self.onRetry();
        });
      }

      if (this.el.btnPauseMenu) {
        this.el.btnPauseMenu.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          if (self.onChangeChar) self.onChangeChar();
        });
      }

      this.el.btnRetry.addEventListener('click', function () {
        NB.sound.init();
        NB.sound.playClick();
        if (self.onRetry) self.onRetry();
      });

      this.el.btnChangeChar.addEventListener('click', function () {
        NB.sound.init();
        NB.sound.playClick();
        if (self.onChangeChar) self.onChangeChar();
      });

      // История (печатный текст)
      if (this.el.btnStoryAction) {
        this.el.btnStoryAction.addEventListener('click', function (e) {
          e.stopPropagation();
          NB.sound.init();
          NB.sound.playClick();
          self.advanceOrSkipStory();
        });
      }
      if (this.el.storyCard) {
        this.el.storyCard.addEventListener('click', function () {
          if (!self._storyDoneTyping) {
            self._finishStoryTyping();
          }
        });
      }

      // Окно Второго шанса от Некто
      if (this.el.btnReviveAccept) {
        this.el.btnReviveAccept.addEventListener('click', function () {
          NB.sound.init();
          if (self.onReviveAccept) self.onReviveAccept();
        });
      }
      if (this.el.btnReviveDecline) {
        this.el.btnReviveDecline.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          if (self.onReviveDecline) self.onReviveDecline();
        });
      }

      // Мастер-панель тестирования (доступна только для ника «Босс» в меню и паузе)
      [this.el.btnMasterMenu, this.el.btnMasterPause].forEach(function (btn) {
        if (!btn) return;
        btn.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          self.hideHeroDescToast();
          self.openMasterModal();
        });
      });
      if (this.el.btnMasterClose) {
        this.el.btnMasterClose.addEventListener('click', function () {
          NB.sound.playClick();
          self.closeMasterModal();
        });
      }
      if (this.el.masterScreen) {
        this.el.masterScreen.addEventListener('click', function (e) {
          if (e.target === self.el.masterScreen) self.closeMasterModal();
        });
        const waveBtns = this.el.masterScreen.querySelectorAll('[data-master-wave]');
        for (let i = 0; i < waveBtns.length; i++) {
          waveBtns[i].addEventListener('click', function () {
            const w = parseInt(this.dataset.masterWave, 10) || 1;
            NB.sound.playClick();
            self.closeMasterModal();
            if (self.onMasterWave) self.onMasterWave(w);
          });
        }
        const locBtns = this.el.masterScreen.querySelectorAll('[data-master-loc]');
        for (let i = 0; i < locBtns.length; i++) {
          locBtns[i].addEventListener('click', function () {
            const loc = parseInt(this.dataset.masterLoc, 10) || 0;
            NB.sound.playClick();
            self.closeMasterModal();
            if (self.onMasterLocation) self.onMasterLocation(loc);
          });
        }
        const actBtns = this.el.masterScreen.querySelectorAll('[data-master-act]');
        for (let i = 0; i < actBtns.length; i++) {
          actBtns[i].addEventListener('click', function () {
            const act = this.dataset.masterAct || '';
            NB.sound.playClick();
            if (act === 'test_revive') self.closeMasterModal();
            if (self.onMasterAction) self.onMasterAction(act);
          });
        }
      }
      if (this.el.btnMasterWaveGo) {
        this.el.btnMasterWaveGo.addEventListener('click', function () {
          const val = parseInt(self.el.masterWaveInput && self.el.masterWaveInput.value, 10);
          const w = Number.isFinite(val) ? Math.max(1, Math.min(999, val)) : 1;
          NB.sound.playClick();
          self.closeMasterModal();
          if (self.onMasterWave) self.onMasterWave(w);
        });
      }

      for (let i = 0; i < this.el.soundButtons.length; i++) {
        this.el.soundButtons[i].addEventListener('click', function () {
          NB.sound.toggle();
          self._syncSoundButtons();
        });
      }

      // Кнопка полного экрана: на Android/ПК — Fullscreen API, на iPhone Safari — подсказка «На экран Домой»
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const isStandalone = Boolean(
        window.navigator.standalone ||
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches)
      );
      const fsSupported = Boolean(
        document.fullscreenEnabled ||
        document.webkitFullscreenEnabled
      );

      const closeIosModal = function () {
        if (self.el.iosFsModal) self.el.iosFsModal.classList.add('hidden');
        if (NB.instance) NB.instance.pausedForModal = false;
      };
      if (this.el.iosFsCloseBtn) {
        this.el.iosFsCloseBtn.addEventListener('click', function () {
          NB.sound.playClick();
          closeIosModal();
        });
      }
      if (this.el.iosFsModal) {
        this.el.iosFsModal.addEventListener('click', function (e) {
          if (e.target === self.el.iosFsModal) closeIosModal();
        });
      }

      for (let i = 0; i < this.el.fullscreenButtons.length; i++) {
        const btn = this.el.fullscreenButtons[i];
        if (isStandalone || (!fsSupported && !isIOS)) {
          btn.classList.add('hidden');
          continue;
        }
        btn.addEventListener('click', function () {
          NB.sound.init();
          NB.sound.playClick();
          if (isIOS && !fsSupported) {
            if (self.el.iosFsModal) {
              self.el.iosFsModal.classList.remove('hidden');
              if (NB.instance) NB.instance.pausedForModal = true;
            }
            return;
          }
          const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
          if (!fsEl) {
            const root = document.documentElement;
            const req = root.requestFullscreen || root.webkitRequestFullscreen;
            if (req) {
              try {
                const p = req.call(root);
                if (p && typeof p.catch === 'function') p.catch(function () {});
              } catch (err) {}
            }
          } else {
            const ex = document.exitFullscreen || document.webkitExitFullscreen;
            if (ex) {
              try {
                const p = ex.call(document);
                if (p && typeof p.catch === 'function') p.catch(function () {});
              } catch (err) {}
            }
          }
        });
      }
    }

    _syncSoundButtons() {
      const on = NB.sound.enabled;
      for (let i = 0; i < this.el.soundButtons.length; i++) {
        const btn = this.el.soundButtons[i];
        btn.textContent = on ? '🔊 Звук: ВКЛ' : '🔇 Звук: ВЫКЛ';
        btn.classList.toggle('muted', !on);
      }
    }

    updateHighScore(val) {
      if (this.el.menuHighScore) {
        this.el.menuHighScore.textContent = String(val);
      }
    }

    updateHeroStats(statsByChar) {
      this._heroStats = statsByChar || {};
      this._renderCharacterCards();
    }

    // ===== МАГАЗИН УЛУЧШЕНИЙ =====
    updateShop(coins, upgrades) {
      this._coins = coins || 0;
      this._upgrades = upgrades || {};
      if (this.el.menuCoins) this.el.menuCoins.textContent = String(this._coins);
      if (this.el.shopCoins) this.el.shopCoins.textContent = String(this._coins);
      this._renderCharacterCards();
      if (this.el.shopScreen && !this.el.shopScreen.classList.contains('hidden')) {
        this._renderShop();
      }
    }

    openShop() {
      if (!this.el.shopScreen) return;
      this._renderShop();
      this.el.shopScreen.classList.remove('hidden');
    }

    closeShop() {
      if (this.el.shopScreen) this.el.shopScreen.classList.add('hidden');
    }

    _escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    // ===== ОБЛАЧНЫЙ ПРОФИЛЬ И ТАБЛИЦА ЛИДЕРОВ =====
    updateProfileState(user, statusText) {
      this._cloudUser = user || null;
      if (this.el.btnProfile) {
        if (this._cloudUser) {
          this.el.btnProfile.textContent = '☁️ ' + this._cloudUser.nick;
          this.el.btnProfile.classList.add('logged-in');
        } else {
          this.el.btnProfile.textContent = '👤 Войти';
          this.el.btnProfile.classList.remove('logged-in');
        }
      }
      if (this.el.profileNickLabel && this._cloudUser) {
        this.el.profileNickLabel.textContent = '☁️ ' + this._cloudUser.nick;
      }
      if (this.el.profileSyncStatus && typeof statusText === 'string' && statusText) {
        this.el.profileSyncStatus.textContent = statusText;
      }
      if (this.el.authScreen && !this.el.authScreen.classList.contains('hidden')) {
        this._syncAuthModalMode();
      }
    }

    _syncAuthModalMode() {
      const loggedIn = Boolean(this._cloudUser);
      if (this.el.authForm) this.el.authForm.classList.toggle('hidden', loggedIn);
      if (this.el.profileView) this.el.profileView.classList.toggle('hidden', !loggedIn);
      if (this.el.authError) this.el.authError.classList.add('hidden');
      if (this.el.profileError) this.el.profileError.classList.add('hidden');
    }

    openAuthModal() {
      if (!this.el.authScreen) return;
      this._syncAuthModalMode();
      this.el.authScreen.classList.remove('hidden');
      if (!this._cloudUser && this.el.authNick) {
        this.el.authNick.focus();
      }
    }

    closeAuthModal() {
      if (this.el.authScreen) this.el.authScreen.classList.add('hidden');
    }

    async _handleAuthSubmit() {
      if (!this.onLogin) return;
      const nick = this.el.authNick ? this.el.authNick.value : '';
      const pin = this.el.authPin ? this.el.authPin.value : '';
      const errEl = this.el.authError;
      const btn = this.el.btnAuthSubmit;
      if (errEl) errEl.classList.add('hidden');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'ПОДКЛЮЧЕНИЕ...';
      }
      try {
        await this.onLogin(nick, pin);
        NB.sound.playUnlock();
        if (this.el.authPin) this.el.authPin.value = '';
        this._syncAuthModalMode();
      } catch (err) {
        NB.sound.playEmpty();
        if (errEl) {
          errEl.textContent = (err && err.message) || 'Не удалось войти в профиль';
          errEl.classList.remove('hidden');
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'ВОЙТИ / СОЗДАТЬ';
        }
      }
    }

    async _handleCloudSync() {
      if (!this.onSyncCloud) return;
      const btn = this.el.btnCloudSync;
      const errEl = this.el.profileError;
      if (errEl) errEl.classList.add('hidden');
      if (btn) btn.disabled = true;
      if (this.el.profileSyncStatus) this.el.profileSyncStatus.textContent = 'Синхронизация...';
      try {
        await this.onSyncCloud();
        NB.sound.playUnlock();
      } catch (err) {
        NB.sound.playEmpty();
        if (errEl) {
          errEl.textContent = (err && err.message) || 'Ошибка синхронизации';
          errEl.classList.remove('hidden');
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    async _handleCloudLogout() {
      if (!this.onLogout) return;
      const btn = this.el.btnCloudLogout;
      if (btn) btn.disabled = true;
      try {
        await this.onLogout();
        this.closeAuthModal();
      } catch (err) {
        if (this.el.profileError) {
          this.el.profileError.textContent = (err && err.message) || 'Не удалось выйти';
          this.el.profileError.classList.remove('hidden');
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    openLeaderboard() {
      if (!this.el.leaderboardScreen) return;
      this.el.leaderboardScreen.classList.remove('hidden');
      this._refreshLeaderboard();
    }

    closeLeaderboard() {
      if (this.el.leaderboardScreen) this.el.leaderboardScreen.classList.add('hidden');
    }

    async _refreshLeaderboard() {
      const list = this.el.leaderboardList;
      if (!list) return;
      list.innerHTML = '<div class="lb-empty">Загрузка рейтинга...</div>';
      if (!this.onLoadLeaderboard) return;
      try {
        const rows = await this.onLoadLeaderboard();
        if (!rows || rows.length === 0) {
          list.innerHTML = '<div class="lb-empty">Пока нет рекордов — сыграй первый бой!</div>';
          return;
        }
        const myUid = this._cloudUser ? this._cloudUser.uid : '';
        let html = '';
        for (let i = 0; i < rows.length; i++) {
          const r = rows[i];
          const rank = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : '#' + (i + 1)));
          const isMe = myUid && r.uid === myUid;
          const heroText = r.bestHero ? ' · ' + this._escapeHtml(r.bestHero) : '';
          html +=
            '<div class="lb-row' + (isMe ? ' me' : '') + '">' +
              '<span class="lb-rank">' + rank + '</span>' +
              '<span class="lb-name">' + this._escapeHtml(r.nick) + '</span>' +
              '<span class="lb-meta">В' + r.maxWave + heroText + '</span>' +
              '<span class="lb-score">' + r.highScore + '</span>' +
            '</div>';
        }
        list.innerHTML = html;
      } catch (err) {
        list.innerHTML = '<div class="lb-empty">' + this._escapeHtml((err && err.message) || 'Ошибка загрузки рейтинга') + '</div>';
      }
    }

    _formatUpgradeValue(upg, value) {
      if (upg.format === 'percent') return Math.round(value * 100) + '%';
      if (upg.format === 'seconds') return value.toFixed(2) + ' с';
      if (upg.format === 'px') return Math.round(value) + ' px';
      return String(value);
    }

    _renderShop() {
      const list = this.el.shopList;
      if (!list) return;
      list.innerHTML = '';
      const upCfg = NB.CONFIG.UPGRADES;
      const order = NB.CONFIG.CHARACTER_ORDER;
      const self = this;

      for (let i = 0; i < order.length; i++) {
        const cfg = NB.CONFIG.CHARACTERS[order[i]];
        const upg = upCfg.heroes[cfg.id];
        if (!upg) continue;

        const lvl = this._upgrades[cfg.id] || 0;
        const isMax = lvl >= 3;
        const unlocked = this._isUnlocked(cfg);
        const cost = isMax ? 0 : upCfg.costs[lvl];
        const canBuy = unlocked && !isMax && this._coins >= cost;

        const curVal = lvl > 0 ? upg.levels[lvl - 1] : cfg.weapon[upg.stat];
        const valueHtml = isMax
          ? '<b>' + this._formatUpgradeValue(upg, curVal) + '</b>'
          : this._formatUpgradeValue(upg, curVal) + ' → <b>' + this._formatUpgradeValue(upg, upg.levels[lvl]) + '</b>';

        let pips = '';
        for (let p = 0; p < 3; p++) {
          pips += '<span class="shop-pip' + (p < lvl ? ' on' : '') + '"></span>';
        }

        let btnText = '🪙 ' + cost;
        if (isMax) btnText = 'МАКС';
        else if (!unlocked) btnText = '🔒';

        const row = document.createElement('div');
        row.className = 'shop-row' + (isMax ? ' maxed' : '');
        row.style.setProperty('--accent', cfg.accent);
        row.innerHTML =
          '<img class="shop-portrait" src="' + cfg.portrait + '" alt="' + cfg.name + '" />' +
          '<div class="shop-info">' +
            '<div class="shop-name">' + cfg.name + ' <span class="shop-pips">' + pips + '</span></div>' +
            '<div class="shop-upg">' + upg.label + ': ' + valueHtml + '</div>' +
          '</div>';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'comic-btn shop-buy' + (canBuy ? ' success' : ' dark');
        btn.textContent = btnText;
        btn.disabled = !canBuy;
        btn.addEventListener('click', function () {
          if (!canBuy || !self.onBuyUpgrade) return;
          const ok = self.onBuyUpgrade(cfg.id);
          if (ok) {
            NB.sound.playUnlock();
          } else {
            NB.sound.playEmpty();
          }
        });
        row.appendChild(btn);
        list.appendChild(row);
      }
    }

    updateUnlocks(unlocks) {
      this._unlocks = unlocks || { tema: false, maxWaveCompleted: 0 };
      const curCfg = NB.CONFIG.CHARACTERS[this.selectedCharId];
      if (curCfg && !this._isUnlocked(curCfg)) {
        this.selectedCharId = 'andrey';
      }
      this._renderCharacterCards();
    }

    updateContinueButton(savedRun) {
      if (!this.el.btnContinue) return;
      if (savedRun && NB.CONFIG.CHARACTERS[savedRun.charId]) {
        const charName = NB.CONFIG.CHARACTERS[savedRun.charId].name;
        this.el.btnContinue.textContent = '▶ ПРОДОЛЖИТЬ (' + charName + ' · В' + savedRun.wave + ')';
        this.el.btnContinue.classList.remove('hidden');
      } else {
        this.el.btnContinue.classList.add('hidden');
      }
    }

    showPause(info) {
      document.body.classList.add('paused');
      if (this.el.pauseScreen) this.el.pauseScreen.classList.remove('hidden');
      if (this.el.pauseWave) this.el.pauseWave.textContent = String(info.wave);
      if (this.el.pauseScore) this.el.pauseScore.textContent = String(info.score);
      if (this.el.pauseKills) this.el.pauseKills.textContent = String(info.kills);
      if (this.el.pauseSub) {
        this.el.pauseSub.textContent = info.auto
          ? 'Авто-пауза (окно было свёрнуто) · Прогресс сохранён'
          : 'Прогресс волны сохранён автоматически';
      }
    }

    hidePause() {
      document.body.classList.remove('paused');
      if (this.el.pauseScreen) this.el.pauseScreen.classList.add('hidden');
    }

    setRotateOverlay(visible) {
      if (this.el.rotateOverlay) {
        this.el.rotateOverlay.classList.toggle('hidden', !visible);
      }
    }

    showMenu() {
      document.body.classList.remove('in-game', 'paused');
      this.el.menuScreen.classList.remove('hidden');
      this.el.hud.classList.add('hidden');
      if (this.el.pauseScreen) this.el.pauseScreen.classList.add('hidden');
      if (this.el.storyScreen) this.el.storyScreen.classList.add('hidden');
      if (this.el.reviveScreen) this.el.reviveScreen.classList.add('hidden');
      if (this.el.masterScreen) this.el.masterScreen.classList.add('hidden');
      this.el.gameOverScreen.classList.add('hidden');
      this.el.bossBar.classList.add('hidden');
    }

    // ===== МАСТЕР-ПАНЕЛЬ, ИСТОРИЯ И ВТОРОЙ ШАНС =====
    setMasterVisible(visible) {
      const show = Boolean(visible);
      [this.el.btnMasterMenu, this.el.btnMasterPause].forEach(function (btn) {
        if (btn) btn.classList.toggle('hidden', !show);
      });
      if (!show) this.closeMasterModal();
    }

    showLocationCard(chapterNum, locMeta) {
      const el = this.el.locationBanner;
      if (!el || !locMeta) return;
      const romans = ['I', 'II', 'III', 'IV'];
      const chRoman = romans[((chapterNum - 1) % 4 + 4) % 4] || String(chapterNum);
      if (this.el.locChapter) this.el.locChapter.textContent = 'ГЛАВА ' + chRoman;
      if (this.el.locTitle) this.el.locTitle.textContent = (locMeta.icon || '🏙️') + ' ' + String(locMeta.name || '').toUpperCase();
      if (this.el.locSub) this.el.locSub.textContent = locMeta.subtitle || '';
      el.style.setProperty('--loc-accent', locMeta.accent || '#fde047');
      el.classList.remove('hidden', 'show');
      void el.offsetWidth;
      el.classList.add('show');
      if (this._locBannerTimer) clearTimeout(this._locBannerTimer);
      this._locBannerTimer = setTimeout(function () {
        el.classList.remove('show');
        el.classList.add('hidden');
      }, 2800);
    }

    openMasterModal() {
      if (!this.el.masterScreen) return;
      this.el.masterScreen.classList.remove('hidden');
      if (NB.instance && NB.instance.state === 'playing') {
        NB.instance.pausedForModal = true;
      }
    }

    closeMasterModal() {
      if (this.el.masterScreen) this.el.masterScreen.classList.add('hidden');
      if (NB.instance) NB.instance.pausedForModal = false;
    }

    showStoryIntro(text) {
      if (!this.el.storyScreen || !this.el.storyTypedText) {
        if (this.onStoryDone) this.onStoryDone();
        return;
      }
      this.hideHeroDescToast();
      this.el.menuScreen.classList.add('hidden');
      this.el.storyScreen.classList.remove('hidden');

      if (this._storyTimer) clearInterval(this._storyTimer);
      this._storyFullText = String(text || '');
      this._storyIdx = 0;
      this._storyDoneTyping = false;
      this.el.storyTypedText.textContent = '';
      if (this.el.storyCursor) this.el.storyCursor.style.display = 'inline-block';
      if (this.el.btnStoryAction) this.el.btnStoryAction.textContent = 'ПРОПУСТИТЬ';

      const self = this;
      this._storyTimer = setInterval(function () {
        if (self._storyIdx >= self._storyFullText.length) {
          self._finishStoryTyping();
          return;
        }
        // Печатаем по 2 символа за шаг (каждые 32 мс), чтобы читалось бодро и не затягивалось
        self._storyIdx = Math.min(self._storyFullText.length, self._storyIdx + 2);
        self.el.storyTypedText.textContent = self._storyFullText.slice(0, self._storyIdx);
        if (self._storyIdx >= self._storyFullText.length) {
          self._finishStoryTyping();
        }
      }, 32);
    }

    _finishStoryTyping() {
      if (this._storyTimer) {
        clearInterval(this._storyTimer);
        this._storyTimer = null;
      }
      this._storyIdx = this._storyFullText.length;
      this._storyDoneTyping = true;
      if (this.el.storyTypedText) this.el.storyTypedText.textContent = this._storyFullText;
      if (this.el.storyCursor) this.el.storyCursor.style.display = 'none';
      if (this.el.btnStoryAction) this.el.btnStoryAction.textContent = 'В БОЙ!';
    }

    advanceOrSkipStory() {
      if (!this._storyDoneTyping) {
        this._finishStoryTyping();
        return;
      }
      this.hideStoryIntro();
      if (this.onStoryDone) this.onStoryDone();
    }

    hideStoryIntro() {
      if (this._storyTimer) {
        clearInterval(this._storyTimer);
        this._storyTimer = null;
      }
      if (this.el.storyScreen) this.el.storyScreen.classList.add('hidden');
    }

    showRevivePrompt(chancesLeft) {
      if (!this.el.reviveScreen) return;
      if (this.el.reviveCount) {
        this.el.reviveCount.textContent = 'Доступно вторых шансов: ' + Math.max(0, chancesLeft || 0);
      }
      this.el.reviveScreen.classList.remove('hidden');
    }

    hideRevivePrompt() {
      if (this.el.reviveScreen) this.el.reviveScreen.classList.add('hidden');
    }

    showHeroDescToast(cfg, unlocked) {
      const toast = this.el.heroDescToast;
      if (!toast) return;
      // Показываем всплывающую плашку описания на компактных/мобильных экранах, где текст в карточке скрыт
      if (window.innerHeight > 540 && !document.body.classList.contains('touch-mode')) return;

      toast.style.setProperty('--accent', cfg.accent);
      const lockNote = !unlocked
        ? ' · 🔒 Откроется после ' + cfg.unlockWave + '-й волны'
        : '';
      toast.innerHTML =
        '<strong class="toast-hero-name">' + cfg.name + ' (' + cfg.weaponName + '):</strong> ' +
        '<span>' + cfg.tagline + lockNote + '</span>';
      toast.classList.remove('hidden');

      if (this._toastTimer) clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(function () {
        toast.classList.add('hidden');
      }, 3800);
    }

    hideHeroDescToast() {
      if (this._toastTimer) clearTimeout(this._toastTimer);
      if (this.el.heroDescToast) this.el.heroDescToast.classList.add('hidden');
    }

    showGame(charCfg) {
      this.hideHeroDescToast();
      document.body.classList.add('in-game');
      document.body.classList.remove('paused');
      this.el.menuScreen.classList.add('hidden');
      if (this.el.pauseScreen) this.el.pauseScreen.classList.add('hidden');
      this.el.gameOverScreen.classList.add('hidden');
      this.el.hud.classList.remove('hidden');

      this.el.hudAvatar.src = charCfg.portrait;
      this.el.hudAvatar.style.borderColor = charCfg.accent;
      this.el.hudName.textContent = charCfg.name;
      this.el.hudWeapon.textContent = charCfg.weaponName;
      if (this.el.mobileUltIcon && charCfg.ultimate) {
        this.el.mobileUltIcon.textContent = charCfg.ultimate.icon;
      }
    }

    showGameOver(summary) {
      document.body.classList.remove('in-game');
      this.el.hud.classList.add('hidden');
      this.el.bossBar.classList.add('hidden');
      this.el.gameOverScreen.classList.remove('hidden');

      this.el.goScore.textContent = String(summary.score);
      this.el.goBest.textContent = String(summary.highScore);
      this.el.goWave.textContent = String(summary.wave);
      this.el.goKills.textContent = String(summary.kills);
      this.el.goRecordBadge.classList.toggle('hidden', !summary.isNewRecord);
      if (this.el.goCoins) {
        this.el.goCoins.textContent = '+' + (summary.coinsEarned || 0) + ' 🪙 за забег · всего ' + (summary.coinsTotal || 0);
      }

      const isFireman = summary.killerKind === 'fireman';
      const isMachinist = summary.killerKind === 'machinist';
      const isZombotkin = summary.killerKind === 'zombotkin';
      const killerIsBoss = Boolean(summary.killerIsBoss);
      if (this.el.goBorisAvatar) {
        this.el.goBorisAvatar.src = isFireman
          ? NB.CONFIG.FIREMAN.portrait
          : (isMachinist
            ? NB.CONFIG.MACHINIST.portrait
            : (isZombotkin ? NB.CONFIG.ZOMBOTKIN.portrait : NB.CONFIG.ENEMY.portrait));
      }
      if (this.el.goSub) {
        if (isFireman) {
          this.el.goSub.textContent = killerIsBoss
            ? 'Пепелище превратил твой квартал в мёртвую пустыню'
            : 'Выгоревший спалил тебя дотла';
        } else if (isMachinist) {
          this.el.goSub.textContent = killerIsBoss
            ? 'Товарняк смёл тебя с рельсов без шансов'
            : 'Машинист протаранил тебя на полном ходу';
        } else if (isZombotkin) {
          this.el.goSub.textContent = killerIsBoss
            ? 'Смрад отравил всё вокруг тебя ядом'
            : 'Желчеплюй растворил тебя в кислоте';
        } else {
          this.el.goSub.textContent = killerIsBoss
            ? 'Озверевший разорвал тебя в приступе чистой ярости'
            : 'Сорвавшийся выместил на тебе всю накопившуюся злость';
        }
      }
      this.updateHighScore(summary.highScore);
    }

    showBanner(text, isBoss) {
      const banner = this.el.waveBanner;
      banner.textContent = text;
      banner.classList.remove('hidden', 'boss');
      if (isBoss) banner.classList.add('boss');
      // Перезапуск CSS-анимации
      void banner.offsetWidth;
      banner.classList.add('show');

      if (this._bannerTimer) clearTimeout(this._bannerTimer);
      this._bannerTimer = setTimeout(function () {
        banner.classList.remove('show');
        banner.classList.add('hidden');
      }, isBoss ? 3000 : 2100);
    }

    updateHud(player, wave, score, enemiesLeft, activeBoss, secondChances, locationMeta) {
      // Здоровье
      const hpRatio = Math.max(0, Math.min(1, player.hp / player.maxHp));
      this.el.hpFill.style.width = (hpRatio * 100).toFixed(1) + '%';
      this.el.hpFill.classList.toggle('low', hpRatio < 0.32);
      this.el.hpText.textContent = Math.ceil(player.hp) + ' / ' + player.maxHp;

      // Патроны и перезарядка
      if (player.buffs.infiniteAmmo > 0) {
        this.el.ammoText.textContent = '∞';
        this.el.ammoText.classList.add('infinite');
        this.el.reloadBarWrap.classList.add('hidden');
      } else if (player.reloading) {
        this.el.ammoText.textContent = 'ПЕРЕЗАРЯДКА';
        this.el.ammoText.classList.remove('infinite');
        this.el.reloadBarWrap.classList.remove('hidden');
        const p = 1 - player.reloadTimer / player.cfg.weapon.reloadTime;
        this.el.reloadFill.style.width = Math.max(0, Math.min(100, p * 100)).toFixed(1) + '%';
      } else {
        this.el.ammoText.textContent = player.ammo + ' / ' + player.cfg.weapon.magSize;
        this.el.ammoText.classList.remove('infinite');
        this.el.reloadBarWrap.classList.add('hidden');
      }

      // Индикатор рывка (dash)
      const dashReady = player.dashCooldown <= 0;
      const dashRatio = dashReady ? 1 : 1 - player.dashCooldown / NB.CONFIG.DASH.cooldown;
      this.el.dashFill.style.width = Math.max(0, Math.min(100, dashRatio * 100)).toFixed(1) + '%';
      this.el.dashFill.classList.toggle('ready', dashReady);
      this.el.dashText.textContent = dashReady ? 'РЫВОК ГОТОВ [ПРОБЕЛ]' : 'РЫВОК ' + player.dashCooldown.toFixed(1) + 'с';

      // Мобильные кнопки рывка и перезарядки
      if (this.el.mobileDashBtn && this.el.mobileDashLabel) {
        this.el.mobileDashBtn.classList.toggle('ready', dashReady);
        this.el.mobileDashLabel.textContent = dashReady ? 'РЫВОК' : player.dashCooldown.toFixed(1) + 'с';
      }
      if (this.el.mobileReloadBtn) {
        this.el.mobileReloadBtn.classList.toggle('reloading', player.reloading);
      }

      // Супер-способность (шкала в HUD и мобильная кнопка СУПЕР)
      const ultCfg = player.cfg.ultimate;
      const ultActive = player.ultActiveTimer > 0;
      const ultReady = player.isUltReady();
      const ultPct = ultActive
        ? Math.round((player.ultActiveTimer / ultCfg.duration) * 100)
        : Math.min(100, Math.floor((player.ultCharge / player.ultMax) * 100));

      if (this.el.ultFill && this.el.ultText) {
        this.el.ultFill.style.width = ultPct + '%';
        this.el.ultFill.classList.toggle('ready', ultReady);
        this.el.ultFill.classList.toggle('active', ultActive);
        if (ultActive) {
          this.el.ultText.textContent = ultCfg.icon + ' ' + ultCfg.shortName + ' ' + player.ultActiveTimer.toFixed(1) + 'с';
        } else if (ultReady) {
          this.el.ultText.textContent = ultCfg.icon + ' ' + ultCfg.shortName + ' ГОТОВА [ПКМ]!';
        } else {
          this.el.ultText.textContent = ultCfg.icon + ' СИЛА [ПКМ]: ' + ultPct + '%';
        }
      }

      if (this.el.mobileUltBtn && this.el.mobileUltLabel) {
        this.el.mobileUltBtn.classList.toggle('ready', ultReady);
        this.el.mobileUltBtn.classList.toggle('active', ultActive);
        if (ultActive) {
          this.el.mobileUltLabel.textContent = player.ultActiveTimer.toFixed(1) + 'с';
        } else if (ultReady) {
          this.el.mobileUltLabel.textContent = 'СИЛА!';
        } else {
          this.el.mobileUltLabel.textContent = ultPct + '%';
        }
      }

      // Волна, локация, счёт и Вторые шансы
      this.el.waveNum.textContent = String(wave);
      this.el.enemiesLeft.textContent = String(enemiesLeft);
      this.el.scoreNum.textContent = String(score);
      if (this.el.hudLocation && locationMeta) {
        this.el.hudLocation.textContent = (locationMeta.icon || '🏙️') + ' ' + locationMeta.name;
      }
      const sc = Math.max(0, secondChances || 0);
      if (this.el.secondChancesNum) {
        this.el.secondChancesNum.textContent = '✨ ' + sc;
      }
      if (this.el.secondChancePill) {
        this.el.secondChancePill.classList.toggle('has-chance', sc > 0);
      }

      // Активные временные бонусы
      let buffsHtml = '';
      if (player.buffs.speed > 0) {
        buffsHtml += '<span class="buff-pill speed">⚡ Ускорение ' + player.buffs.speed.toFixed(1) + 'с</span>';
      }
      if (player.buffs.infiniteAmmo > 0) {
        buffsHtml += '<span class="buff-pill ammo">∞ Патроны ' + player.buffs.infiniteAmmo.toFixed(1) + 'с</span>';
      }
      if (player.buffs.superLight > 0) {
        buffsHtml += '<span class="buff-pill light">🔦 Прожектор ' + player.buffs.superLight.toFixed(1) + 'с</span>';
      }
      if (this._lastBuffsHtml !== buffsHtml) {
        this.el.buffsBar.innerHTML = buffsHtml;
        this._lastBuffsHtml = buffsHtml;
      }

      // Полоска Босса (Борис, Желчеплюй, Машинист или Пожарник)
      if (activeBoss) {
        const isFiremanBoss = activeBoss.kind === 'fireman';
        const isMachinistBoss = activeBoss.kind === 'machinist';
        const isZBoss = activeBoss.kind === 'zombotkin';
        this.el.bossBar.classList.remove('hidden');
        this.el.bossBar.classList.toggle('zombotkin', isZBoss);
        this.el.bossBar.classList.toggle('machinist', isMachinistBoss);
        this.el.bossBar.classList.toggle('fireman', isFiremanBoss);
        if (this.el.bossTitle) {
          this.el.bossTitle.textContent = isFiremanBoss
            ? '🔥 ПЕПЕЛИЩЕ'
            : (isMachinistBoss
              ? '🚂 ТОВАРНЯК'
              : (isZBoss ? '☣ СМРАД' : '🥊 ОЗВЕРЕВШИЙ'));
        }
        if (this.el.bossAvatar) {
          const targetSrc = isFiremanBoss
            ? NB.CONFIG.FIREMAN.portrait
            : (isMachinistBoss
              ? NB.CONFIG.MACHINIST.portrait
              : (isZBoss ? NB.CONFIG.ZOMBOTKIN.portrait : NB.CONFIG.ENEMY.portrait));
          if (this._lastBossAvatar !== targetSrc) {
            this.el.bossAvatar.src = targetSrc;
            this._lastBossAvatar = targetSrc;
          }
        }
        const br = Math.max(0, Math.min(1, activeBoss.hp / activeBoss.maxHp));
        this.el.bossFill.style.width = (br * 100).toFixed(1) + '%';
        this.el.bossHpText.textContent = Math.ceil(activeBoss.hp) + ' / ' + activeBoss.maxHp;
      } else {
        this.el.bossBar.classList.add('hidden');
      }
    }
  }

  NB.UIController = UIController;
})(window.NightBrawl = window.NightBrawl || {});
