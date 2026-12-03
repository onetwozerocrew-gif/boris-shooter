(function (NB) {
  'use strict';

  function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // Система густой темноты и динамического освещения (конус фонарика + круг света + вспышки выстрелов)
  class LightingSystem {
    constructor() {
      this.canvas = document.createElement('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.width = 1;
      this.height = 1;
    }

    resize(w, h) {
      if (this.width !== w || this.height !== h) {
        this.width = Math.max(1, Math.floor(w));
        this.height = Math.max(1, Math.floor(h));
        this.canvas.width = this.width;
        this.canvas.height = this.height;
      }
    }

    // Оценка освещённости точки в мире (0..1), чтобы враги в темноте оставались скрытыми
    getVisibility(x, y, player, lamps, time, extras) {
      const cfg = NB.CONFIG.LIGHTING;
      const boosted = player.buffs.superLight > 0;
      const haloR = boosted ? cfg.boostHaloRadius : cfg.playerHaloRadius;
      const coneLen = boosted ? cfg.boostConeLength : cfg.coneLength;
      const halfAngle = boosted ? cfg.boostConeHalfAngle : cfg.coneHalfAngle;

      const dx = x - player.x;
      const dy = y - player.y;
      const dist = Math.hypot(dx, dy);

      let vis = 0;

      // 1. Ближний круг света вокруг игрока
      if (dist < haloR) {
        vis = Math.max(vis, 1 - Math.pow(dist / haloR, 1.55));
      }

      // 2. Конус фонарика
      if (dist < coneLen) {
        const ang = Math.atan2(dy, dx);
        const diff = Math.abs(angleDiff(ang, player.lightAngle));
        const softEdge = halfAngle + 0.16;
        if (diff < softEdge) {
          const distFactor = 1 - Math.pow(dist / coneLen, 1.4);
          const angFactor = diff <= halfAngle ? 1 : 1 - (diff - halfAngle) / 0.16;
          vis = Math.max(vis, distFactor * angFactor);
        }
      }

      // 3. Вспышка выстрела освещает область вокруг ствола
      if (player.muzzleTimer > 0) {
        const md = Math.hypot(x - player.muzzleX, y - player.muzzleY);
        const mRatio = player.muzzleTimer / cfg.muzzleDuration;
        if (md < cfg.muzzleRadius) {
          vis = Math.max(vis, (1 - md / cfg.muzzleRadius) * mRatio * 1.15);
        }
      }

      // 4. Слабое мерцающее пятно у уличных столбов
      if (lamps) {
        for (let i = 0; i < lamps.length; i++) {
          const l = lamps[i];
          const ld = Math.hypot(x - l.x, y - l.y);
          if (ld < 95) {
            const flick = 0.45 + Math.sin(time * 5 + l.flickerSeed) * 0.15;
            vis = Math.max(vis, (1 - ld / 95) * flick);
          }
        }
      }

      // 5. Свет от супер-способностей (фары BMW E60, волны крика и пирожки)
      if (extras) {
        const cars = extras.bmwCars || [];
        for (let i = 0; i < cars.length; i++) {
          const c = cars[i];
          const cd = Math.hypot(x - c.x, y - c.y);
          if (cd < 160) vis = Math.max(vis, 0.9);
          // Свет фар вперёд (влево от BMW)
          if (x < c.x && c.x - x < 440 && Math.abs(y - c.y) < 120) {
            vis = Math.max(vis, 0.95);
          }
        }
        const waves = extras.screamWaves || [];
        for (let i = 0; i < waves.length; i++) {
          const sw = waves[i];
          const sd = Math.hypot(x - sw.x, y - sw.y);
          if (sd < sw.radius + 70) vis = Math.max(vis, 0.9);
        }
        const foxes = extras.foxes || [];
        for (let i = 0; i < foxes.length; i++) {
          const fx = foxes[i];
          const fd = Math.hypot(x - fx.x, y - fx.y);
          if (fd < 110) vis = Math.max(vis, 0.78);
        }
        const fireZones = extras.fireZones || [];
        for (let i = 0; i < fireZones.length; i++) {
          const fz = fireZones[i];
          const fzd = Math.hypot(x - fz.x, y - fz.y);
          if (fzd < fz.radius + 75) vis = Math.max(vis, 0.85);
        }
        if (extras.droneSwarm && !extras.droneSwarm.dead) {
          const ds = extras.droneSwarm;
          const dsd = Math.hypot(x - ds.x, y - ds.y);
          if (dsd < ds.barrierRadius + 95) vis = Math.max(vis, 0.88);
        }
        const taserEffects = extras.taserEffects || [];
        for (let i = 0; i < taserEffects.length; i++) {
          const te = taserEffects[i];
          const td = Math.hypot(x - te.x, y - te.y);
          if (td < te.range + 60) vis = Math.max(vis, 0.9);
        }
        if (extras.nektoEffect && !extras.nektoEffect.dead) {
          const ne = extras.nektoEffect;
          const nd = Math.hypot(x - ne.x, y - ne.y);
          if (nd < Math.max(240, ne.waveRadius + 120)) vis = 1;
        }
      }

      return Math.min(1, Math.max(0, vis));
    }

    render(mainCtx, camera, player, enemies, pickups, lamps, time, zoom, extras) {
      const cfg = NB.CONFIG.LIGHTING;
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const z = zoom || 1;
      const bmwCars = (extras && extras.bmwCars) || [];
      const pies = (extras && extras.pies) || [];
      const screamWaves = (extras && extras.screamWaves) || [];
      const spits = (extras && extras.spits) || [];
      const puddles = (extras && extras.puddles) || [];
      const fireballs = (extras && extras.fireballs) || [];
      const fireZones = (extras && extras.fireZones) || [];
      const foxes = (extras && extras.foxes) || [];
      const taserEffects = (extras && extras.taserEffects) || [];
      const droneSwarm = (extras && extras.droneSwarm) || null;
      const nektoEffect = (extras && extras.nektoEffect) || null;
      const locationMeta = (extras && extras.locationMeta) || null;

      const px = (player.x - camera.x) * z;
      const py = (player.y - camera.y) * z;
      const boosted = player.buffs.superLight > 0;
      const coneLen = (boosted ? cfg.boostConeLength : cfg.coneLength) * z;
      const halfAngle = boosted ? cfg.boostConeHalfAngle : cfg.coneHalfAngle;
      const haloR = (boosted ? cfg.boostHaloRadius : cfg.playerHaloRadius) * z;

      // Заливаем слой густой ночной темнотой
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(4, 7, 16, ' + cfg.darknessAlpha + ')';
      ctx.fillRect(0, 0, W, H);

      // Прорезаем свет в слое темноты
      ctx.globalCompositeOperation = 'destination-out';

      // 1. Мягкий круг света вокруг игрока
      const haloGrad = ctx.createRadialGradient(px, py, 16 * z, px, py, haloR);
      haloGrad.addColorStop(0, 'rgba(0,0,0,0.96)');
      haloGrad.addColorStop(0.55, 'rgba(0,0,0,0.68)');
      haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(px, py, haloR, 0, Math.PI * 2);
      ctx.fill();

      // 2. Конус фонарика (внешний мягкий + внутренний яркий)
      this._cutCone(ctx, px, py, player.lightAngle, coneLen, halfAngle + 0.14, 0.78, z);
      this._cutCone(ctx, px, py, player.lightAngle, coneLen * 0.94, halfAngle * 0.86, 0.98, z);

      // 3. Вспышка выстрела у ствола
      if (player.muzzleTimer > 0) {
        const mx = (player.muzzleX - camera.x) * z;
        const my = (player.muzzleY - camera.y) * z;
        const intensity = Math.min(1, player.muzzleTimer / cfg.muzzleDuration);
        const rad = cfg.muzzleRadius * (0.7 + 0.3 * intensity) * z;
        const mGrad = ctx.createRadialGradient(mx, my, 8 * z, mx, my, rad);
        mGrad.addColorStop(0, 'rgba(0,0,0,' + (0.98 * intensity) + ')');
        mGrad.addColorStop(0.5, 'rgba(0,0,0,' + (0.58 * intensity) + ')');
        mGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.arc(mx, my, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Слабое тусклое свечение у уличных фонарей
      const lampR = 105 * z;
      for (let i = 0; i < lamps.length; i++) {
        const l = lamps[i];
        const lx = (l.x - camera.x) * z;
        const ly = (l.y - camera.y) * z;
        if (lx < -lampR - 20 || lx > W + lampR + 20 || ly < -lampR - 20 || ly > H + lampR + 20) continue;
        const flicker = 0.4 + Math.sin(time * 7 + l.flickerSeed) * 0.08 + (Math.sin(time * 23 + l.flickerSeed) > 0.94 ? -0.18 : 0);
        const lGrad = ctx.createRadialGradient(lx, ly, 4 * z, lx, ly, lampR);
        lGrad.addColorStop(0, 'rgba(0,0,0,' + Math.max(0.1, flicker) + ')');
        lGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lGrad;
        ctx.beginPath();
        ctx.arc(lx, ly, lampR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Небольшое свечение вокруг бонусов и красной ауры Босса-Бориса
      const pickupR = 54 * z;
      for (let i = 0; i < pickups.length; i++) {
        const p = pickups[i];
        const ix = (p.x - camera.x) * z;
        const iy = (p.y - camera.y) * z;
        const pGrad = ctx.createRadialGradient(ix, iy, 2 * z, ix, iy, pickupR);
        pGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
        pGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(ix, iy, pickupR, 0, Math.PI * 2);
        ctx.fill();
      }

      const bossR = 118 * z;
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.isBoss) continue;
        const bx = (e.x - camera.x) * z;
        const by = (e.y - camera.y) * z;
        const rad = e.kind === 'machinist' && e.state === 'train_charge' ? 165 * z : bossR;
        const bGrad = ctx.createRadialGradient(bx, by, 10 * z, bx, by, rad);
        bGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
        bGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        ctx.fill();

        // Мощный прожектор паровоза Машиниста во время заезда!
        if (e.kind === 'machinist' && e.state === 'train_charge') {
          const hx = (e.x + Math.cos(e.angle) * 56 - camera.x) * z;
          const hy = (e.y + Math.sin(e.angle) * 56 - camera.y) * z;
          this._cutCone(ctx, hx, hy, e.angle, 430 * z, 0.34, 0.96, z);
        }
      }

      // 6. Фары BMW E60, сияние пирожков и звуковых волн
      for (let i = 0; i < bmwCars.length; i++) {
        const car = bmwCars[i];
        const fx = (car.x - car.length * 0.48 - camera.x) * z;
        const fyTop = (car.y - car.width * 0.28 - camera.y) * z;
        const fyBot = (car.y + car.width * 0.28 - camera.y) * z;
        const cx = (car.x - camera.x) * z;
        const cy = (car.y - camera.y) * z;

        // Подсветка самого кузова BMW
        const bodyGrad = ctx.createRadialGradient(cx, cy, 12 * z, cx, cy, 145 * z);
        bodyGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
        bodyGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 145 * z, 0, Math.PI * 2);
        ctx.fill();

        // Два ярких луча «ангельских глазок» влево
        this._cutCone(ctx, fx, fyTop, Math.PI, 420 * z, 0.25, 0.96, z);
        this._cutCone(ctx, fx, fyBot, Math.PI, 420 * z, 0.25, 0.96, z);
      }

      for (let i = 0; i < pies.length; i++) {
        const pie = pies[i];
        const pxPie = (pie.x - camera.x) * z;
        const pyPie = (pie.y - camera.y) * z;
        const pieGrad = ctx.createRadialGradient(pxPie, pyPie, 4 * z, pxPie, pyPie, 58 * z);
        pieGrad.addColorStop(0, 'rgba(0,0,0,0.75)');
        pieGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pieGrad;
        ctx.beginPath();
        ctx.arc(pxPie, pyPie, 58 * z, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < screamWaves.length; i++) {
        const sw = screamWaves[i];
        const sx = (sw.x - camera.x) * z;
        const sy = (sw.y - camera.y) * z;
        const sr = Math.max(20, (sw.radius + 70) * z);
        const sGrad = ctx.createRadialGradient(sx, sy, Math.max(4, (sw.radius - 40) * z), sx, sy, sr);
        sGrad.addColorStop(0, 'rgba(0,0,0,0.85)');
        sGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < spits.length; i++) {
        const sp = spits[i];
        const sx = (sp.x - camera.x) * z;
        const sy = (sp.y - camera.y) * z;
        const sGrad = ctx.createRadialGradient(sx, sy, 2 * z, sx, sy, 52 * z);
        sGrad.addColorStop(0, 'rgba(0,0,0,0.82)');
        sGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, 52 * z, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < puddles.length; i++) {
        const pd = puddles[i];
        const pxP = (pd.x - camera.x) * z;
        const pyP = (pd.y - camera.y) * z;
        const pr = (pd.radius + 36) * z;
        const pGrad = ctx.createRadialGradient(pxP, pyP, 6 * z, pxP, pyP, pr);
        pGrad.addColorStop(0, 'rgba(0,0,0,0.72)');
        pGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(pxP, pyP, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Огненные шары и горящие очаги пламени ярко освещают темноту!
      for (let i = 0; i < fireballs.length; i++) {
        const fb = fireballs[i];
        const fxB = (fb.x - camera.x) * z;
        const fyB = (fb.y - camera.y) * z;
        const frB = 78 * z;
        const fbGrad = ctx.createRadialGradient(fxB, fyB, 4 * z, fxB, fyB, frB);
        fbGrad.addColorStop(0, 'rgba(0,0,0,0.92)');
        fbGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fbGrad;
        ctx.beginPath();
        ctx.arc(fxB, fyB, frB, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < fireZones.length; i++) {
        const fz = fireZones[i];
        const fxZ = (fz.x - camera.x) * z;
        const fyZ = (fz.y - camera.y) * z;
        const flick = 0.88 + Math.sin(time * 11 + fz.seed) * 0.1;
        const frZ = (fz.radius + 62) * flick * z;
        const fzGrad = ctx.createRadialGradient(fxZ, fyZ, 8 * z, fxZ, fyZ, frZ);
        fzGrad.addColorStop(0, 'rgba(0,0,0,0.9)');
        fzGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fzGrad;
        ctx.beginPath();
        ctx.arc(fxZ, fyZ, frZ, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < foxes.length; i++) {
        const fx = foxes[i];
        const fxX = (fx.x - camera.x) * z;
        const fxY = (fx.y - camera.y) * z;
        const fr = 88 * z;
        const fGrad = ctx.createRadialGradient(fxX, fxY, 6 * z, fxX, fxY, fr);
        fGrad.addColorStop(0, 'rgba(0,0,0,0.82)');
        fGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(fxX, fxY, fr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Свет от конуса шокера, роя дронов-шмелей и светлого импульса Некто
      for (let i = 0; i < taserEffects.length; i++) {
        const te = taserEffects[i];
        const tx = (te.x - camera.x) * z;
        const ty = (te.y - camera.y) * z;
        this._cutCone(ctx, tx, ty, te.angle, te.range * 1.15 * z, te.halfAngle + 0.14, 0.94, z);
      }

      if (droneSwarm && !droneSwarm.dead) {
        const dx = (droneSwarm.x - camera.x) * z;
        const dy = (droneSwarm.y - camera.y) * z;
        const dr = (droneSwarm.barrierRadius + 85) * z;
        const dGrad = ctx.createRadialGradient(dx, dy, 12 * z, dx, dy, dr);
        dGrad.addColorStop(0, 'rgba(0,0,0,0.92)');
        dGrad.addColorStop(0.65, 'rgba(0,0,0,0.68)');
        dGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = dGrad;
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }

      if (nektoEffect && !nektoEffect.dead) {
        const nx = (nektoEffect.x - camera.x) * z;
        const ny = (nektoEffect.y - camera.y) * z;
        const nr = Math.max(200, nektoEffect.waveRadius + 160) * z;
        const nGrad = ctx.createRadialGradient(nx, ny, 20 * z, nx, ny, nr);
        nGrad.addColorStop(0, 'rgba(0,0,0,1)');
        nGrad.addColorStop(0.72, 'rgba(0,0,0,0.88)');
        nGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = nGrad;
        ctx.beginPath();
        ctx.arc(nx, ny, nr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Накладываем маску темноты на основной холст
      mainCtx.save();
      mainCtx.drawImage(this.canvas, 0, 0);

      // Тёплая дымка самого луча фонарика и оранжевый отблеск выстрела
      mainCtx.globalCompositeOperation = 'screen';

      // Яркие бело-голубые конусы фар BMW E60 поверх темноты
      for (let i = 0; i < bmwCars.length; i++) {
        const car = bmwCars[i];
        const fx = (car.x - car.length * 0.48 - camera.x) * z;
        const fy = (car.y - camera.y) * z;
        const headLen = 400 * z;
        const hGrad = mainCtx.createRadialGradient(fx, fy, 10 * z, fx, fy, headLen);
        hGrad.addColorStop(0, 'rgba(224, 242, 254, 0.42)');
        hGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
        hGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        mainCtx.fillStyle = hGrad;
        mainCtx.beginPath();
        mainCtx.moveTo(fx, fy);
        mainCtx.arc(fx, fy, headLen, Math.PI - 0.34, Math.PI + 0.34);
        mainCtx.closePath();
        mainCtx.fill();
      }

      const beamGrad = mainCtx.createRadialGradient(px, py, 10 * z, px, py, coneLen);
      beamGrad.addColorStop(0, boosted ? 'rgba(254, 249, 195, 0.24)' : 'rgba(255, 246, 200, 0.16)');
      beamGrad.addColorStop(0.65, boosted ? 'rgba(250, 204, 21, 0.1)' : 'rgba(253, 224, 71, 0.06)');
      beamGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');

      mainCtx.fillStyle = beamGrad;
      mainCtx.beginPath();
      mainCtx.moveTo(px, py);
      mainCtx.arc(px, py, coneLen, player.lightAngle - halfAngle, player.lightAngle + halfAngle);
      mainCtx.closePath();
      mainCtx.fill();

      if (player.muzzleTimer > 0) {
        const mx = (player.muzzleX - camera.x) * z;
        const my = (player.muzzleY - camera.y) * z;
        const intensity = Math.min(1, player.muzzleTimer / cfg.muzzleDuration);
        const fGrad = mainCtx.createRadialGradient(mx, my, 4 * z, mx, my, 170 * z);
        fGrad.addColorStop(0, 'rgba(251, 146, 60, ' + (0.42 * intensity) + ')');
        fGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
        mainCtx.fillStyle = fGrad;
        mainCtx.beginPath();
        mainCtx.arc(mx, my, 170 * z, 0, Math.PI * 2);
        mainCtx.fill();
      }

      // Зловещее свечение Босса поверх темноты (красное у Бориса, жёлтое у Желчеплюя, оранжевое у Машиниста)
      const bossGlowR = 112 * z;
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.isBoss) continue;
        const bx = (e.x - camera.x) * z;
        const by = (e.y - camera.y) * z;
        const pulse = 0.28 + Math.sin(time * 7) * 0.1;
        const rGrad = mainCtx.createRadialGradient(bx, by, 8 * z, bx, by, bossGlowR);
        if (e.kind === 'fireman') {
          rGrad.addColorStop(0, 'rgba(239, 68, 68, ' + (pulse * 1.25) + ')');
          rGrad.addColorStop(0.5, 'rgba(249, 115, 22, ' + (pulse * 0.7) + ')');
          rGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        } else if (e.kind === 'machinist') {
          rGrad.addColorStop(0, 'rgba(249, 115, 22, ' + (pulse * 1.15) + ')');
          rGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        } else if (e.kind === 'zombotkin') {
          rGrad.addColorStop(0, 'rgba(250, 204, 21, ' + (pulse * 1.1) + ')');
          rGrad.addColorStop(1, 'rgba(163, 230, 53, 0)');
        } else {
          rGrad.addColorStop(0, 'rgba(239, 68, 68, ' + pulse + ')');
          rGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        }
        mainCtx.fillStyle = rGrad;
        mainCtx.beginPath();
        mainCtx.arc(bx, by, bossGlowR, 0, Math.PI * 2);
        mainCtx.fill();

        // Тёплый луч прожектора поезда поверх темноты
        if (e.kind === 'machinist' && e.state === 'train_charge') {
          const hx = (e.x + Math.cos(e.angle) * 56 - camera.x) * z;
          const hy = (e.y + Math.sin(e.angle) * 56 - camera.y) * z;
          const headLen = 420 * z;
          const tGrad = mainCtx.createRadialGradient(hx, hy, 8 * z, hx, hy, headLen);
          tGrad.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
          tGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.18)');
          tGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
          mainCtx.fillStyle = tGrad;
          mainCtx.beginPath();
          mainCtx.moveTo(hx, hy);
          mainCtx.arc(hx, hy, headLen, e.angle - 0.34, e.angle + 0.34);
          mainCtx.closePath();
          mainCtx.fill();
        }
      }

      // Светящиеся жёлтые плевки Желчеплюя и пламя Пожарника поверх темноты
      for (let i = 0; i < spits.length; i++) {
        const sp = spits[i];
        const sx = (sp.x - camera.x) * z;
        const sy = (sp.y - camera.y) * z;
        const gGrad = mainCtx.createRadialGradient(sx, sy, 2 * z, sx, sy, 42 * z);
        gGrad.addColorStop(0, 'rgba(250, 204, 21, 0.35)');
        gGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        mainCtx.fillStyle = gGrad;
        mainCtx.beginPath();
        mainCtx.arc(sx, sy, 42 * z, 0, Math.PI * 2);
        mainCtx.fill();
      }

      for (let i = 0; i < fireballs.length; i++) {
        const fb = fireballs[i];
        const fx = (fb.x - camera.x) * z;
        const fy = (fb.y - camera.y) * z;
        const fGrad = mainCtx.createRadialGradient(fx, fy, 3 * z, fx, fy, 64 * z);
        fGrad.addColorStop(0, 'rgba(254, 240, 138, 0.5)');
        fGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.25)');
        fGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        mainCtx.fillStyle = fGrad;
        mainCtx.beginPath();
        mainCtx.arc(fx, fy, 64 * z, 0, Math.PI * 2);
        mainCtx.fill();
      }

      for (let i = 0; i < fireZones.length; i++) {
        const fz = fireZones[i];
        const fx = (fz.x - camera.x) * z;
        const fy = (fz.y - camera.y) * z;
        const rad = (fz.radius + 54) * z;
        const zGrad = mainCtx.createRadialGradient(fx, fy, 6 * z, fx, fy, rad);
        zGrad.addColorStop(0, 'rgba(249, 115, 22, 0.36)');
        zGrad.addColorStop(0.6, 'rgba(239, 68, 68, 0.14)');
        zGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        mainCtx.fillStyle = zGrad;
        mainCtx.beginPath();
        mainCtx.arc(fx, fy, rad, 0, Math.PI * 2);
        mainCtx.fill();
      }

      // Мягкая цветовая дымка уличных фонарей текущей локации
      if (locationMeta && locationMeta.lampTint) {
        const tintR = 120 * z;
        for (let i = 0; i < lamps.length; i++) {
          const l = lamps[i];
          const lx = (l.x - camera.x) * z;
          const ly = (l.y - camera.y) * z;
          if (lx < -tintR || lx > W + tintR || ly < -tintR || ly > H + tintR) continue;
          const lg = mainCtx.createRadialGradient(lx, ly, 4 * z, lx, ly, tintR);
          lg.addColorStop(0, locationMeta.lampTint);
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          mainCtx.fillStyle = lg;
          mainCtx.beginPath();
          mainCtx.arc(lx, ly, tintR, 0, Math.PI * 2);
          mainCtx.fill();
        }
      }

      // Яркое голубое свечение разряда шокера и дронов-шмелей
      for (let i = 0; i < taserEffects.length; i++) {
        const te = taserEffects[i];
        const tx = (te.x - camera.x) * z;
        const ty = (te.y - camera.y) * z;
        const a = Math.max(0, te.life / te.maxLife);
        const tg = mainCtx.createRadialGradient(tx, ty, 6 * z, tx, ty, te.range * z);
        tg.addColorStop(0, 'rgba(56, 189, 248, ' + (0.42 * a) + ')');
        tg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        mainCtx.fillStyle = tg;
        mainCtx.beginPath();
        mainCtx.moveTo(tx, ty);
        mainCtx.arc(tx, ty, te.range * z, te.angle - te.halfAngle, te.angle + te.halfAngle);
        mainCtx.closePath();
        mainCtx.fill();
      }

      if (droneSwarm && !droneSwarm.dead) {
        const dx = (droneSwarm.x - camera.x) * z;
        const dy = (droneSwarm.y - camera.y) * z;
        const dg = mainCtx.createRadialGradient(dx, dy, 12 * z, dx, dy, (droneSwarm.barrierRadius + 40) * z);
        dg.addColorStop(0, 'rgba(250, 204, 21, 0.14)');
        dg.addColorStop(0.7, 'rgba(34, 211, 238, 0.22)');
        dg.addColorStop(1, 'rgba(34, 211, 238, 0)');
        mainCtx.fillStyle = dg;
        mainCtx.beginPath();
        mainCtx.arc(dx, dy, (droneSwarm.barrierRadius + 40) * z, 0, Math.PI * 2);
        mainCtx.fill();
      }

      if (nektoEffect && !nektoEffect.dead) {
        const nx = (nektoEffect.x - camera.x) * z;
        const ny = (nektoEffect.y - camera.y) * z;
        const fade = Math.min(1, nektoEffect.life / 0.6);
        const nr = Math.max(180, nektoEffect.waveRadius + 70) * z;
        const ng = mainCtx.createRadialGradient(nx, ny, 10 * z, nx, ny, nr);
        ng.addColorStop(0, 'rgba(255, 255, 255, ' + (0.55 * fade) + ')');
        ng.addColorStop(0.45, 'rgba(254, 240, 138, ' + (0.28 * fade) + ')');
        ng.addColorStop(1, 'rgba(254, 240, 138, 0)');
        mainCtx.fillStyle = ng;
        mainCtx.beginPath();
        mainCtx.arc(nx, ny, nr, 0, Math.PI * 2);
        mainCtx.fill();
      }

      mainCtx.restore();
    }

    _cutCone(ctx, x, y, angle, length, halfAngle, alpha, z) {
      const grad = ctx.createRadialGradient(x, y, 10 * z, x, y, length);
      grad.addColorStop(0, 'rgba(0,0,0,' + alpha + ')');
      grad.addColorStop(0.65, 'rgba(0,0,0,' + (alpha * 0.85) + ')');
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, length, angle - halfAngle, angle + halfAngle);
      ctx.closePath();
      ctx.fill();
    }
  }

  NB.LightingSystem = LightingSystem;
})(window.NightBrawl = window.NightBrawl || {});
