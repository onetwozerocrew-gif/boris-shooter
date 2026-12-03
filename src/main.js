(function (NB) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;

    const ui = new NB.UIController();
    const game = new NB.Game(canvas, ui);

    ui.onStart = function (charId) {
      game.startGame(charId);
    };

    ui.onContinue = function () {
      game.continueSavedRun();
    };

    ui.onRetry = function () {
      game.startGame(game.selectedCharId, null, { skipStory: true });
    };

    ui.onStoryDone = function () {
      game.finishStoryIntro();
    };

    ui.onReviveAccept = function () {
      game.acceptSecondChance();
    };

    ui.onReviveDecline = function () {
      game.declineSecondChance();
    };

    ui.onMasterWave = function (wave) {
      game.masterJumpToWave(wave);
    };

    ui.onMasterLocation = function (locIndex) {
      game.masterSetLocation(locIndex);
    };

    ui.onMasterAction = function (act) {
      game.masterAction(act);
    };

    ui.onChangeChar = function () {
      game.returnToMenu();
    };

    ui.onPause = function () {
      game.togglePause();
    };

    ui.onResume = function () {
      game.resumeGame();
    };

    ui.onBuyUpgrade = function (charId) {
      return game.buyUpgrade(charId);
    };

    ui.onLogin = function (nick, pin) {
      return game.loginCloud(nick, pin);
    };

    ui.onSyncCloud = function () {
      return game.syncCloudNow();
    };

    ui.onLogout = function () {
      return game.logoutCloud();
    };

    ui.onLoadLeaderboard = function () {
      return game.loadLeaderboard();
    };

    ui.showMenu();

    // Сохраняем ссылку для отладки в консоли при необходимости
    NB.instance = game;
  });
})(window.NightBrawl = window.NightBrawl || {});
