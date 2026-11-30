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

    ui.onRetry = function () {
      game.startGame(game.selectedCharId);
    };

    ui.onChangeChar = function () {
      game.returnToMenu();
    };

    ui.showMenu();

    // Сохраняем ссылку для отладки в консоли при необходимости
    NB.instance = game;
  });
})(window.NightBrawl = window.NightBrawl || {});
