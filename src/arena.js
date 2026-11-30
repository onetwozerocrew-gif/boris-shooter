(function (NB) {
  'use strict';

  const OUTLINE = '#0b0d14';

  // Ночной городской двор / парковка с укрытиями и постоянными следами на асфальте
  class Arena {
    constructor() {
      const cfg = NB.CONFIG.ARENA;
      this.width = cfg.width;
      this.height = cfg.height;
      this.wall = cfg.wallThickness;

      this.obstacles = [];
      this.lamps = [];

      // Предрендер пола и отдельный слой для следов (гильзы, потёртости, следы боёв)
      this.floorCanvas = document.createElement('canvas');
      this.floorCanvas.width = this.width;
      this.floorCanvas.height = this.height;

      this.decalsCanvas = document.createElement('canvas');
      this.decalsCanvas.width = this.width;
      this.decalsCanvas.height = this.height;
      this.decalsCtx = this.decalsCanvas.getContext('2d');

      this._buildLayout();
      this._renderFloor();
    }

    resetDecals() {
      this.decalsCtx.clearRect(0, 0, this.width, this.height);
    }

    _buildLayout() {
      // Укрытия расставлены с хорошими проходами в центре, чтобы игрок не застревал
      this.obstacles = [
        // Припаркованные машины
        { type: 'car', x: 310, y: 260, w: 168, h: 86, color: '#2563eb', accent: '#60a5fa' },
        { type: 'car', x: 1580, y: 250, w: 168, h: 86, color: '#dc2626', accent: '#f87171' },
        { type: 'car', x: 320, y: 1100, w: 168, h: 86, color: '#d97706', accent: '#fbbf24' },
        { type: 'car', x: 1560, y: 1090, w: 168, h: 86, color: '#16a34a', accent: '#4ade80' },
        { type: 'car', x: 965, y: 230, w: 170, h: 86, color: '#475569', accent: '#94a3b8' },

        // Ящики и контейнеры во дворе
        { type: 'crate', x: 660, y: 520, w: 72, h: 72 },
        { type: 'crate', x: 736, y: 536, w: 56, h: 56 },
        { type: 'crate', x: 1320, y: 490, w: 74, h: 74 },
        { type: 'crate', x: 690, y: 890, w: 74, h: 74 },
        { type: 'crate', x: 1300, y: 885, w: 74, h: 74 },
        { type: 'crate', x: 1378, y: 902, w: 56, h: 56 },
        { type: 'dumpster', x: 985, y: 1125, w: 132, h: 70 },

        // Основания уличных фонарных столбов (круглые препятствия)
        { type: 'lamp', x: 560, y: 360, r: 16 },
        { type: 'lamp', x: 1520, y: 360, r: 16 },
        { type: 'lamp', x: 560, y: 1040, r: 16 },
        { type: 'lamp', x: 1520, y: 1040, r: 16 }
      ];

      this.lamps = this.obstacles
        .filter(function (o) { return o.type === 'lamp'; })
        .map(function (o, i) {
          return {
            x: o.x,
            y: o.y,
            flickerSeed: i * 1.9 + 0.5
          };
        });
    }

    _renderFloor() {
      const ctx = this.floorCanvas.getContext('2d');
      const W = this.width;
      const H = this.height;
      const wall = this.wall;

      // Базовый ночной асфальт
      ctx.fillStyle = '#252934';
      ctx.fillRect(0, 0, W, H);

      // Крупные асфальтовые плиты и зерно
      ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
      for (let i = 0; i < 650; i++) {
        const sx = (i * 197) % W;
        const sy = (i * 313) % H;
        const sz = 2 + (i % 4);
        ctx.fillRect(sx, sy, sz, sz);
      }
      ctx.fillStyle = 'rgba(0, 0, 0, 0.09)';
      for (let i = 0; i < 500; i++) {
        const sx = (i * 263 + 41) % W;
        const sy = (i * 151 + 77) % H;
        const sz = 2 + (i % 5);
        ctx.fillRect(sx, sy, sz, sz);
      }

      // Жёлто-белая парковочная разметка (верхний и нижний ряды)
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.2)';
      ctx.lineWidth = 6;
      for (let x = 220; x <= W - 220; x += 210) {
        ctx.beginPath();
        ctx.moveTo(x, wall + 40);
        ctx.lineTo(x, wall + 295);
        ctx.moveTo(x, H - wall - 40);
        ctx.lineTo(x, H - wall - 295);
        ctx.stroke();
      }

      // Центральная пунктирная полоса проезда
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.24)';
      ctx.lineWidth = 7;
      ctx.setLineDash([42, 34]);
      ctx.beginPath();
      ctx.moveTo(wall + 70, H / 2);
      ctx.lineTo(W - wall - 70, H / 2);
      ctx.stroke();
      ctx.restore();

      // Пара тёмных луж и канализационных люков
      const puddles = [
        { x: 860, y: 690, rx: 64, ry: 34, rot: 0.2 },
        { x: 1240, y: 740, rx: 52, ry: 28, rot: -0.3 },
        { x: 460, y: 720, rx: 48, ry: 26, rot: 0.1 }
      ];
      for (let i = 0; i < puddles.length; i++) {
        const pd = puddles[i];
        ctx.save();
        ctx.translate(pd.x, pd.y);
        ctx.rotate(pd.rot);
        ctx.fillStyle = '#1b2232';
        ctx.beginPath();
        ctx.ellipse(0, 0, pd.rx, pd.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Люки
      const manholes = [
        { x: 1050, y: 740 },
        { x: 1050, y: 460 }
      ];
      for (let i = 0; i < manholes.length; i++) {
        const m = manholes[i];
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 18, 0, Math.PI * 2);
        ctx.moveTo(m.x - 16, m.y);
        ctx.lineTo(m.x + 16, m.y);
        ctx.moveTo(m.x, m.y - 16);
        ctx.lineTo(m.x, m.y + 16);
        ctx.stroke();
      }

      // Трещины в асфальте
      ctx.strokeStyle = 'rgba(10, 12, 18, 0.45)';
      ctx.lineWidth = 2.2;
      const cracks = [
        [[400, 560], [435, 588], [472, 575], [510, 608]],
        [[1460, 620], [1500, 648], [1485, 690]],
        [[920, 960], [955, 935], [1005, 950]]
      ];
      for (let i = 0; i < cracks.length; i++) {
        const pts = cracks[i];
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let j = 1; j < pts.length; j++) {
          ctx.lineTo(pts[j][0], pts[j][1]);
        }
        ctx.stroke();
      }

      // Бетонный бордюр и забор по периметру арены
      ctx.fillStyle = '#3b4254';
      ctx.fillRect(0, 0, W, wall);
      ctx.fillRect(0, H - wall, W, wall);
      ctx.fillRect(0, 0, wall, H);
      ctx.fillRect(W - wall, 0, wall, H);

      // Жёлто-чёрная предупредительная полоса на бордюре
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.strokeRect(wall, wall, W - wall * 2, H - wall * 2);

      for (let x = wall; x < W - wall; x += 64) {
        ctx.fillStyle = (Math.floor(x / 64) % 2 === 0) ? '#eab308' : '#18181b';
        ctx.fillRect(x, wall - 9, 44, 9);
        ctx.fillRect(x, H - wall, 44, 9);
      }
      for (let y = wall; y < H - wall; y += 64) {
        ctx.fillStyle = (Math.floor(y / 64) % 2 === 0) ? '#eab308' : '#18181b';
        ctx.fillRect(wall - 9, y, 9, 44);
        ctx.fillRect(W - wall, y, 9, 44);
      }
    }

    // Оставить след на полу (гильза, пятно нокаута, след рывка)
    addShellDecal(x, y, angle, color) {
      const ctx = this.decalsCtx;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color || '#fbbf24';
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 1;
      ctx.fillRect(-3.2, -1.4, 6.4, 2.8);
      ctx.strokeRect(-3.2, -1.4, 6.4, 2.8);
      ctx.restore();
    }

    addKnockoutMark(x, y, isBoss) {
      const ctx = this.decalsCtx;
      ctx.save();
      ctx.translate(x, y);
      const count = isBoss ? 10 : 5;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.random() * (isBoss ? 28 : 16);
        const r = 3 + Math.random() * (isBoss ? 8 : 5);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(185, 28, 28, 0.36)' : 'rgba(15, 23, 42, 0.42)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    addSkidMark(x, y, angle) {
      const ctx = this.decalsCtx;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.fillRect(-8, -7, 14, 3);
      ctx.fillRect(-8, 4, 14, 3);
      ctx.restore();
    }

    // Выталкивание круглой сущности из препятствий и стен
    resolveCircle(entity) {
      const r = entity.radius;
      const minX = this.wall + r;
      const maxX = this.width - this.wall - r;
      const minY = this.wall + r;
      const maxY = this.height - this.wall - r;

      if (entity.x < minX) entity.x = minX;
      if (entity.x > maxX) entity.x = maxX;
      if (entity.y < minY) entity.y = minY;
      if (entity.y > maxY) entity.y = maxY;

      for (let i = 0; i < this.obstacles.length; i++) {
        const o = this.obstacles[i];
        if (o.type === 'lamp') {
          const dx = entity.x - o.x;
          const dy = entity.y - o.y;
          const dist = Math.hypot(dx, dy);
          const minDist = r + o.r;
          if (dist < minDist) {
            const nx = dist > 0.001 ? dx / dist : 1;
            const ny = dist > 0.001 ? dy / dist : 0;
            entity.x = o.x + nx * minDist;
            entity.y = o.y + ny * minDist;
          }
        } else {
          const closestX = Math.max(o.x, Math.min(entity.x, o.x + o.w));
          const closestY = Math.max(o.y, Math.min(entity.y, o.y + o.h));
          const dx = entity.x - closestX;
          const dy = entity.y - closestY;
          const distSq = dx * dx + dy * dy;

          if (distSq < r * r) {
            if (distSq > 0.0001) {
              const dist = Math.sqrt(distSq);
              const overlap = r - dist;
              entity.x += (dx / dist) * overlap;
              entity.y += (dy / dist) * overlap;
            } else {
              // Центр круга внутри прямоугольника — выталкиваем по ближайшей грани
              const leftPen = entity.x - o.x;
              const rightPen = o.x + o.w - entity.x;
              const topPen = entity.y - o.y;
              const bottomPen = o.y + o.h - entity.y;
              const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
              if (minPen === leftPen) entity.x = o.x - r;
              else if (minPen === rightPen) entity.x = o.x + o.w + r;
              else if (minPen === topPen) entity.y = o.y - r;
              else entity.y = o.y + o.h + r;
            }
          }
        }
      }
    }

    // Проверка попадания пули в препятствие или стену
    hitTestPoint(x, y, radius) {
      const r = radius || 2;
      if (x - r < this.wall || x + r > this.width - this.wall || y - r < this.wall || y + r > this.height - this.wall) {
        return true;
      }
      for (let i = 0; i < this.obstacles.length; i++) {
        const o = this.obstacles[i];
        if (o.type === 'lamp') {
          const dx = x - o.x;
          const dy = y - o.y;
          if (dx * dx + dy * dy <= (o.r + r) * (o.r + r)) return true;
        } else {
          if (x + r >= o.x && x - r <= o.x + o.w && y + r >= o.y && y - r <= o.y + o.h) {
            return true;
          }
        }
      }
      return false;
    }

    drawFloor(ctx) {
      ctx.drawImage(this.floorCanvas, 0, 0);
      ctx.drawImage(this.decalsCanvas, 0, 0);
    }

    drawObstacles(ctx) {
      const rr = NB.Sprites.drawRoundedRect;

      for (let i = 0; i < this.obstacles.length; i++) {
        const o = this.obstacles[i];

        if (o.type === 'car') {
          ctx.save();
          // Тень под машиной
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          rr(ctx, o.x + 8, o.y + 10, o.w, o.h, 16);
          ctx.fill();

          // Кузов
          ctx.fillStyle = o.color;
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 4;
          rr(ctx, o.x, o.y, o.w, o.h, 16);
          ctx.fill();
          ctx.stroke();

          // Капот / багажник блик
          ctx.fillStyle = o.accent;
          rr(ctx, o.x + 10, o.y + 8, o.w - 20, 12, 5);
          ctx.fill();

          // Лобовое и заднее стёкла
          ctx.fillStyle = '#0f172a';
          ctx.lineWidth = 2.6;
          rr(ctx, o.x + 36, o.y + 11, 28, o.h - 22, 6);
          ctx.fill();
          ctx.stroke();
          rr(ctx, o.x + o.w - 58, o.y + 11, 22, o.h - 22, 6);
          ctx.fill();
          ctx.stroke();

          // Крыша
          ctx.fillStyle = o.color;
          rr(ctx, o.x + 62, o.y + 13, o.w - 122, o.h - 26, 6);
          ctx.fill();
          ctx.stroke();

          // Фары и стоп-сигналы
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(o.x + 2, o.y + 12, 6, 15);
          ctx.fillRect(o.x + 2, o.y + o.h - 27, 6, 15);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(o.x + o.w - 8, o.y + 12, 6, 15);
          ctx.fillRect(o.x + o.w - 8, o.y + o.h - 27, 6, 15);
          ctx.restore();
        } else if (o.type === 'crate') {
          ctx.save();
          ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
          ctx.fillRect(o.x + 6, o.y + 8, o.w, o.h);

          ctx.fillStyle = '#925d2d';
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 3.5;
          rr(ctx, o.x, o.y, o.w, o.h, 6);
          ctx.fill();
          ctx.stroke();

          // Доски и диагональная рейка
          ctx.fillStyle = '#b0743b';
          ctx.fillRect(o.x + 7, o.y + 7, o.w - 14, o.h - 14);
          ctx.strokeStyle = '#6b421e';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(o.x + 8, o.y + 8);
          ctx.lineTo(o.x + o.w - 8, o.y + o.h - 8);
          ctx.moveTo(o.x + o.w - 8, o.y + 8);
          ctx.lineTo(o.x + 8, o.y + o.h - 8);
          ctx.stroke();

          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(o.x + 7, o.y + 7, o.w - 14, o.h - 14);
          ctx.restore();
        } else if (o.type === 'dumpster') {
          ctx.save();
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          rr(ctx, o.x + 7, o.y + 9, o.w, o.h, 8);
          ctx.fill();

          ctx.fillStyle = '#15803d';
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 3.8;
          rr(ctx, o.x, o.y, o.w, o.h, 8);
          ctx.fill();
          ctx.stroke();

          // Крышка контейнера
          ctx.fillStyle = '#1f2937';
          rr(ctx, o.x + 8, o.y + 8, o.w - 16, o.h - 16, 4);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = '#374151';
          ctx.lineWidth = 2.2;
          for (let rx = o.x + 24; rx < o.x + o.w - 18; rx += 20) {
            ctx.beginPath();
            ctx.moveTo(rx, o.y + 12);
            ctx.lineTo(rx, o.y + o.h - 12);
            ctx.stroke();
          }
          ctx.restore();
        } else if (o.type === 'lamp') {
          ctx.save();
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.beginPath();
          ctx.arc(o.x + 4, o.y + 5, o.r + 2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#475569';
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Верхушка фонаря
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  NB.Arena = Arena;
})(window.NightBrawl = window.NightBrawl || {});
