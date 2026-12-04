(function (NB) {
  'use strict';

  function lerpAngle(current, target, factor) {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * Math.min(1, factor);
  }

  function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // Минимальный квадрат расстояния от точки (px, py) до отрезка (x1, y1)-(x2, y2)
  function distToSegmentSq(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 0.0001) {
      return (px - x1) * (px - x1) + (py - y1) * (py - y1);
    }
    const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
    const cx = x1 + t * vx;
    const cy = y1 + t * vy;
    return (px - cx) * (px - cx) + (py - cy) * (py - cy);
  }

  // ===== ИГРОК =====
  class Player {
    constructor(charId, x, y, upgradeLevel) {
      const baseCfg = NB.CONFIG.CHARACTERS[charId] || NB.CONFIG.CHARACTERS.andrey;
      // Копия конфига с отдельным оружием, чтобы улучшения из магазина не меняли общий баланс
      const cfg = Object.assign({}, baseCfg, { weapon: Object.assign({}, baseCfg.weapon) });
      const upg = NB.CONFIG.UPGRADES && NB.CONFIG.UPGRADES.heroes[cfg.id];
      const lvl = Math.max(0, Math.min(3, upgradeLevel || 0));
      if (upg && lvl > 0) {
        cfg.weapon[upg.stat] = upg.levels[lvl - 1];
      }
      this.upgradeLevel = lvl;
      this.id = cfg.id;
      this.cfg = cfg;
      this.x = x;
      this.y = y;
      this.radius = cfg.radius;
      this.angle = 0;
      this.lightAngle = 0;

      this.baseMaxHp = cfg.maxHp;
      this.maxHp = cfg.maxHp;
      this.hp = cfg.maxHp;
      this.damageScale = 1;

      this.ammo = cfg.weapon.magSize;
      this.reloading = false;
      this.reloadTimer = 0;
      this.fireCooldown = 0;
      this.emptySoundCooldown = 0;
      this.recoilOffset = 0;
      this.dualSide = 0;

      this.muzzleTimer = 0;
      this.muzzleX = x;
      this.muzzleY = y;

      this.walkTime = 0;
      this.isMoving = false;

      // Рывок (dash)
      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.dashDirX = 1;
      this.dashDirY = 0;
      this.invulnTimer = 0;

      // Временные усиления от бонусов
      this.buffs = {
        speed: 0,
        infiniteAmmo: 0,
        superLight: 0
      };

      // Импульс отбрасывания при получении удара
      this.knockVx = 0;
      this.knockVy = 0;

      // Эффект поджога от Пожарника
      this.burnTicks = 0;
      this.burnTickTimer = 0;
      this.burnDamage = 6;

      // Супер-способность (ульта)
      this.ultMax = cfg.ultimate.chargeMax;
      this.ultCharge = 0;
      this.ultReadyNotified = false;
      this.ultActiveTimer = 0;
      this.ultTickTimer = 0;
      this.ultPhase = 0;
    }

    applyWaveScaling(wave, healGain) {
      const sc = NB.CONFIG.PLAYER_SCALING || { hpPerWave: 0.08, damagePerWave: 0.11 };
      const w = Math.max(1, wave || 1);
      const newMaxHp = Math.round(this.baseMaxHp * (1 + (w - 1) * sc.hpPerWave));
      const hpDelta = Math.max(0, newMaxHp - this.maxHp);
      this.maxHp = newMaxHp;
      if (healGain && hpDelta > 0) {
        this.hp = Math.min(this.maxHp, this.hp + hpDelta);
      } else {
        this.hp = Math.min(this.maxHp, this.hp);
      }
      this.damageScale = 1 + (w - 1) * sc.damagePerWave;
      return hpDelta;
    }

    addUltCharge(amount, game) {
      if (this.ultActiveTimer > 0 || amount <= 0) return;
      this.ultCharge = Math.min(this.ultMax, this.ultCharge + amount);
      if (this.ultCharge >= this.ultMax && !this.ultReadyNotified) {
        this.ultReadyNotified = true;
        NB.sound.playUltimateReady();
        if (game) {
          game.spawnText(this.x, this.y - 42, this.cfg.ultimate.icon + ' СИЛА ГОТОВА!', '#fde047', 20);
        }
      }
    }

    isUltReady() {
      return this.ultCharge >= this.ultMax && this.ultActiveTimer <= 0;
    }

    tryUltimate(game) {
      if (!this.isUltReady()) return false;
      this.ultCharge = 0;
      this.ultReadyNotified = false;
      this.ultActiveTimer = this.cfg.ultimate.duration;
      this.ultTickTimer = 0;
      this.ultPhase = 0;
      game.activateUltimate(this);
      return true;
    }

    update(dt, input, arena, camera, game) {
      const dashCfg = NB.CONFIG.DASH;

      // Тикаем таймеры усилений
      if (this.buffs.speed > 0) this.buffs.speed = Math.max(0, this.buffs.speed - dt);
      if (this.buffs.infiniteAmmo > 0) this.buffs.infiniteAmmo = Math.max(0, this.buffs.infiniteAmmo - dt);
      if (this.buffs.superLight > 0) this.buffs.superLight = Math.max(0, this.buffs.superLight - dt);

      if (this.fireCooldown > 0) this.fireCooldown -= dt;
      if (this.emptySoundCooldown > 0) this.emptySoundCooldown -= dt;
      if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.muzzleTimer > 0) this.muzzleTimer = Math.max(0, this.muzzleTimer - dt);
      if (this.recoilOffset > 0) this.recoilOffset = Math.max(0, this.recoilOffset - dt * 36);

      // Перезарядка
      if (this.reloading) {
        if (this.buffs.infiniteAmmo > 0) {
          this.reloading = false;
          this.ammo = this.cfg.weapon.magSize;
        } else {
          this.reloadTimer -= dt;
          if (this.reloadTimer <= 0) {
            this.reloading = false;
            this.ammo = this.cfg.weapon.magSize;
            NB.sound.playReloadDone();
          }
        }
      }

      // Вектор движения: приоритет у виртуального джойстика, иначе WASD / стрелки
      let mx = 0;
      let my = 0;
      const stickLen = Math.hypot(input.moveX || 0, input.moveY || 0);
      if (stickLen > 0.04) {
        const clamped = Math.min(1, stickLen);
        mx = (input.moveX / stickLen) * clamped;
        my = (input.moveY / stickLen) * clamped;
      } else {
        if (input.keys.up) my -= 1;
        if (input.keys.down) my += 1;
        if (input.keys.left) mx -= 1;
        if (input.keys.right) mx += 1;
        const mLen = Math.hypot(mx, my);
        if (mLen > 0) {
          mx /= mLen;
          my /= mLen;
        }
      }

      // Прицеливание: на телефоне — сдвиг пальца на кнопке «ОГОНЬ» (360° независимо от бега), иначе поворот за левым стиком
      if (input.useTouch) {
        if (input.aimActive) {
          this.angle = lerpAngle(this.angle, input.aimAngle, dt * 34);
        } else if (stickLen > 0.04) {
          this.angle = lerpAngle(this.angle, Math.atan2(my, mx), dt * 24);
        }
      } else {
        const zoom = game.zoom || 1;
        const worldMouseX = input.mouseX / zoom + camera.x;
        const worldMouseY = input.mouseY / zoom + camera.y;
        this.angle = Math.atan2(worldMouseY - this.y, worldMouseX - this.x);
      }
      this.lightAngle = lerpAngle(this.lightAngle, this.angle, dt * (input.useTouch ? 34 : 16));

      // Эффект горения от огня Пожарника
      if (this.burnTicks > 0 && this.hp > 0) {
        if (Math.random() < 0.35) {
          game.spawnParticle(
            this.x + (Math.random() - 0.5) * 20,
            this.y + (Math.random() - 0.5) * 20,
            (Math.random() - 0.5) * 45,
            -55 - Math.random() * 55,
            3.6 + Math.random() * 2,
            Math.random() < 0.5 ? '#f97316' : '#fde047',
            0.24
          );
        }
        this.burnTickTimer -= dt;
        if (this.burnTickTimer <= 0) {
          this.burnTicks -= 1;
          this.burnTickTimer = 0.75;
          if (this.dashTimer <= 0) {
            this.hp = Math.max(0, this.hp - this.burnDamage);
            game.lastKillerKind = 'fireman';
            game.damageFlash = Math.max(game.damageFlash, 0.2);
            game.spawnText(this.x, this.y - 28, '🔥 -' + this.burnDamage, '#fb923c', 17);
          }
        }
      }

      // Небольшой пассивный дозаряд супер-силы, чтобы шкала ощущалась живой
      if (this.ultActiveTimer > 0) {
        this.ultActiveTimer = Math.max(0, this.ultActiveTimer - dt);
        game.updateActiveUltimate(this, dt);
      } else {
        this.addUltCharge(dt * (this.id === 'andrey' ? 7 : 4.5), game);
      }

      const moveMag = Math.hypot(mx, my);
      const speedBoost = this.buffs.speed > 0 ? NB.CONFIG.PICKUPS.types.speed.multiplier : 1;
      const moveSpeed = this.cfg.speed * speedBoost;

      if (this.dashTimer > 0) {
        this.dashTimer -= dt;
        const dashSpd = moveSpeed * dashCfg.speedMultiplier;
        this.x += this.dashDirX * dashSpd * dt;
        this.y += this.dashDirY * dashSpd * dt;
        this.isMoving = true;
        this.walkTime += dt * 1.8;

        if (Math.random() < 0.65) {
          game.spawnParticle(this.x, this.y, 0, 0, 10, this.cfg.accent, 0.18, 'ring');
        }
      } else {
        this.x += (mx * moveSpeed + this.knockVx) * dt;
        this.y += (my * moveSpeed + this.knockVy) * dt;
        this.isMoving = moveMag > 0.05;
        if (this.isMoving) {
          this.walkTime += dt * speedBoost * Math.max(0.5, moveMag);
        }
      }

      // Затухание импульса от удара
      const damp = Math.exp(-10 * dt);
      this.knockVx *= damp;
      this.knockVy *= damp;

      arena.resolveCircle(this);

      // Стрельба при удержании ЛКМ или отклонении правого стика
      if (input.mouseDown || input.touchFire) {
        this.tryShoot(game);
      }
    }

    tryDash(input, arena, game) {
      if (this.dashCooldown > 0 || this.dashTimer > 0) return false;

      let dx = 0;
      let dy = 0;
      const stickLen = Math.hypot(input.moveX || 0, input.moveY || 0);
      if (stickLen > 0.15) {
        dx = input.moveX / stickLen;
        dy = input.moveY / stickLen;
      } else {
        if (input.keys.up) dy -= 1;
        if (input.keys.down) dy += 1;
        if (input.keys.left) dx -= 1;
        if (input.keys.right) dx += 1;
        if (dx === 0 && dy === 0) {
          dx = Math.cos(this.angle);
          dy = Math.sin(this.angle);
        } else {
          const len = Math.hypot(dx, dy);
          dx /= len;
          dy /= len;
        }
      }

      const dashCfg = NB.CONFIG.DASH;
      this.dashDirX = dx;
      this.dashDirY = dy;
      this.dashTimer = dashCfg.duration;
      this.dashCooldown = dashCfg.cooldown;
      this.invulnTimer = Math.max(this.invulnTimer, dashCfg.invulnDuration);

      arena.addSkidMark(this.x, this.y, Math.atan2(dy, dx));
      NB.sound.playDash();

      for (let i = 0; i < 8; i++) {
        const a = Math.atan2(-dy, -dx) + (Math.random() - 0.5) * 1.1;
        const spd = 70 + Math.random() * 140;
        game.spawnParticle(this.x, this.y, Math.cos(a) * spd, Math.sin(a) * spd, 4 + Math.random() * 3, '#e2e8f0', 0.25);
      }
      return true;
    }

    startReload() {
      if (this.reloading) return;
      if (this.buffs.infiniteAmmo > 0) return;
      if (this.ammo >= this.cfg.weapon.magSize) return;
      this.reloading = true;
      this.reloadTimer = this.cfg.weapon.reloadTime;
      NB.sound.playReloadStart();
    }

    tryShoot(game) {
      if (this.fireCooldown > 0 || this.reloading) return;

      const w = this.cfg.weapon;
      const isInf = this.buffs.infiniteAmmo > 0;

      if (!isInf && this.ammo <= 0) {
        if (this.emptySoundCooldown <= 0) {
          NB.sound.playEmpty();
          this.emptySoundCooldown = 0.25;
        }
        this.startReload();
        return;
      }

      if (!isInf) {
        this.ammo -= 1;
      }

      this.fireCooldown = w.fireDelay;
      this.recoilOffset = 7.5;

      // Вычисление точки дула в зависимости от оружия
      let sideOffset = 4;
      let forwardOffset = 34;
      if (w.type === 'shotgun') {
        sideOffset = 4;
        forwardOffset = 39;
      } else if (w.type === 'smg') {
        sideOffset = 3;
        forwardOffset = 43;
      } else if (w.type === 'dual') {
        this.dualSide = this.dualSide === 0 ? 1 : 0;
        sideOffset = this.dualSide === 0 ? -15.5 : 15.5;
        forwardOffset = 32;
      }

      const cos = Math.cos(this.angle);
      const sin = Math.sin(this.angle);
      const perpX = -sin;
      const perpY = cos;

      const mx = this.x + cos * forwardOffset + perpX * sideOffset;
      const my = this.y + sin * forwardOffset + perpY * sideOffset;

      this.muzzleX = mx;
      this.muzzleY = my;
      this.muzzleTimer = (w.type === 'bow' || w.type === 'taser') ? 0 : NB.CONFIG.LIGHTING.muzzleDuration;

      // Мощный электрошокер Шмеля: мгновенный конусный разряд перед героем с микро-оглушением
      if (w.type === 'taser') {
        const range = w.range || 220;
        const halfAngle = w.coneHalfAngle || 0.46;
        if (game.taserEffects) {
          game.taserEffects.push(new TaserConeEffect(mx, my, this.angle, range, halfAngle));
        }

        let hitAny = false;
        for (let j = 0; j < game.enemies.length; j++) {
          const e = game.enemies[j];
          if (e.dead) continue;
          const edx = e.x - this.x;
          const edy = e.y - this.y;
          const dist = Math.hypot(edx, edy);
          if (dist > range + e.radius) continue;

          const angToEnemy = Math.atan2(edy, edx);
          const angPad = Math.atan2(e.radius + 6, Math.max(24, dist));
          if (Math.abs(angleDiff(angToEnemy, this.angle)) <= halfAngle + angPad) {
            const isCrit = Math.random() < w.critChance;
            const dmg = Math.round(w.damage * (this.damageScale || 1) * (isCrit ? w.critMult : 1));
            const ndx = dist > 0.01 ? edx / dist : cos;
            const ndy = dist > 0.01 ? edy / dist : sin;
            e.takeDamage(dmg, w.knockback, ndx, ndy, isCrit, game, false);
            if (!e.dead && w.stunDuration) {
              e.applyStun(w.stunDuration);
            }
            for (let k = 0; k < 5; k++) {
              const pa = Math.random() * Math.PI * 2;
              const pspd = 70 + Math.random() * 140;
              game.spawnParticle(e.x, e.y, Math.cos(pa) * pspd, Math.sin(pa) * pspd, 3, k % 2 === 0 ? '#38bdf8' : '#fde047', 0.2);
            }
            hitAny = true;
          }
        }

        for (let i = 0; i < (hitAny ? 7 : 5); i++) {
          const a = this.angle + (Math.random() - 0.5) * (halfAngle * 1.6);
          const spd = 180 + Math.random() * 240;
          game.spawnParticle(mx, my, Math.cos(a) * spd, Math.sin(a) * spd, 2.8, i % 2 === 0 ? '#38bdf8' : '#fef08a', 0.16);
        }

        game.addShake(w.screenShake);
        NB.sound.playShoot(w.sound);
        if (!isInf && this.ammo <= 0) {
          this.startReload();
        }
        return;
      }

      for (let i = 0; i < w.pellets; i++) {
        const spreadOffset = (Math.random() - 0.5) * w.spread;
        const shotAngle = this.angle + spreadOffset;
        const isCrit = Math.random() < w.critChance;
        const dmg = Math.round(w.damage * (this.damageScale || 1) * (isCrit ? w.critMult : 1));
        const speedJitter = w.pellets > 1 ? 0.9 + Math.random() * 0.2 : 1;
        const dirX = Math.cos(shotAngle);
        const dirY = Math.sin(shotAngle);
        const isArrow = w.type === 'bow';
        let pierceLeft = w.pierce || 0;
        let firstHitEnemy = null;

        // Проверка попадания в упор по отрезку от центра игрока до дула, чтобы враги вплотную гарантированно получали урон
        let closestEnemy = null;
        let closestDistSq = Infinity;
        for (let j = 0; j < game.enemies.length; j++) {
          const e = game.enemies[j];
          if (e.dead) continue;
          const hitR = e.radius + w.bulletRadius + 4;
          if (distToSegmentSq(e.x, e.y, this.x, this.y, mx, my) <= hitR * hitR) {
            const dSq = (e.x - this.x) * (e.x - this.x) + (e.y - this.y) * (e.y - this.y);
            if (dSq < closestDistSq) {
              closestDistSq = dSq;
              closestEnemy = e;
            }
          }
        }

        if (closestEnemy) {
          closestEnemy.takeDamage(dmg, w.knockback, dirX, dirY, isCrit, game, false);
          if (pierceLeft <= 0) {
            continue;
          }
          pierceLeft -= 1;
          firstHitEnemy = closestEnemy;
        }

        const proj = new Bullet(
          mx,
          my,
          dirX * w.bulletSpeed * speedJitter,
          dirY * w.bulletSpeed * speedJitter,
          dmg,
          isCrit,
          w.knockback,
          w.bulletRadius,
          isArrow ? '#34d399' : (isCrit ? '#fde047' : '#fb923c'),
          isArrow,
          pierceLeft
        );
        if (firstHitEnemy) proj.hitSet.add(firstHitEnemy);
        game.bullets.push(proj);
      }

      // Вылет гильзы в сторону (для лука гильз нет)
      if (w.shellColor) {
        const ejectAngle = this.angle + Math.PI * 0.52 + (Math.random() - 0.5) * 0.4;
        const ejectSpeed = 85 + Math.random() * 75;
        game.shells.push(new ShellCasing(
          this.x + cos * 12 + perpX * (sideOffset * 0.5),
          this.y + sin * 12 + perpY * (sideOffset * 0.5),
          Math.cos(ejectAngle) * ejectSpeed,
          Math.sin(ejectAngle) * ejectSpeed,
          w.shellColor
        ));
      }

      // Искры у дула (для лука — лёгкий поток степного ветра)
      if (w.type !== 'bow') {
        for (let i = 0; i < (w.pellets > 1 ? 7 : 3); i++) {
          const a = this.angle + (Math.random() - 0.5) * 0.85;
          const spd = 120 + Math.random() * 210;
          game.spawnParticle(mx, my, Math.cos(a) * spd, Math.sin(a) * spd, 2.5 + Math.random() * 2.5, '#fef08a', 0.14);
        }
      }

      game.addShake(w.screenShake);
      NB.sound.playShoot(w.sound);

      if (!isInf && this.ammo <= 0) {
        this.startReload();
      }
    }

    ignite(ticks, dmg) {
      this.burnTicks = Math.max(this.burnTicks, ticks || 3);
      this.burnDamage = dmg || 6;
      if (this.burnTickTimer <= 0) {
        this.burnTickTimer = 0.65;
      }
    }

    takeDamage(amount, fromX, fromY, game, killerKind, killerIsBoss) {
      if (this.invulnTimer > 0) return false;
      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = 0.52;
      if (game && killerKind) {
        game.lastKillerKind = killerKind;
        game.lastKillerIsBoss = Boolean(killerIsBoss);
      }

      const dx = this.x - fromX;
      const dy = this.y - fromY;
      const dist = Math.hypot(dx, dy) || 1;
      this.knockVx = (dx / dist) * 290;
      this.knockVy = (dy / dist) * 290;

      game.addShake(11);
      game.damageFlash = 0.42;
      NB.sound.playPlayerHurt();
      game.spawnText(this.x, this.y - 26, '-' + Math.round(amount), '#ef4444', 22);

      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 180;
        game.spawnParticle(this.x, this.y, Math.cos(a) * spd, Math.sin(a) * spd, 4 + Math.random() * 3, '#ef4444', 0.28);
      }

      return true;
    }
  }

  // ===== ПУЛЯ / СТРЕЛА ЛУКА =====
  class Bullet {
    constructor(x, y, vx, vy, damage, isCrit, knockback, radius, color, isArrow, pierce) {
      this.x = x;
      this.y = y;
      this.prevX = x;
      this.prevY = y;
      this.vx = vx;
      this.vy = vy;
      this.damage = damage;
      this.isCrit = isCrit;
      this.knockback = knockback;
      this.radius = radius;
      this.color = color;
      this.isArrow = Boolean(isArrow);
      this.pierce = pierce || 0;
      this.hitSet = new Set();
      this.life = 1.25;
      this.dead = false;
    }

    update(dt, arena, game) {
      this.prevX = this.x;
      this.prevY = this.y;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.life -= dt;
      if (this.life <= 0) {
        this.dead = true;
        return;
      }

      if (arena.hitTestPoint(this.x, this.y, this.radius)) {
        this.dead = true;
        for (let i = 0; i < 5; i++) {
          const a = Math.atan2(-this.vy, -this.vx) + (Math.random() - 0.5) * 1.6;
          const spd = 80 + Math.random() * 140;
          game.spawnParticle(this.prevX, this.prevY, Math.cos(a) * spd, Math.sin(a) * spd, 2.5, this.isArrow ? '#34d399' : '#fde047', 0.16);
        }
      }
    }

    draw(ctx) {
      ctx.save();
      if (this.isArrow) {
        const ang = Math.atan2(this.vy, this.vx);
        // Изумрудный воздушный след стрелы
        ctx.strokeStyle = this.isCrit ? 'rgba(253, 224, 71, 0.72)' : 'rgba(52, 211, 153, 0.62)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.prevX, this.prevY);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();

        ctx.translate(this.x, this.y);
        ctx.rotate(ang);

        // Древко стрелы с чёрным контуром
        ctx.strokeStyle = '#0b0d14';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();

        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();

        // Оперение
        ctx.fillStyle = this.isCrit ? '#fde047' : '#10b981';
        ctx.strokeStyle = '#0b0d14';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(-24, -5);
        ctx.lineTo(-14, -3.5);
        ctx.lineTo(-14, 3.5);
        ctx.lineTo(-24, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Наконечник
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(6, -4.5);
        ctx.lineTo(8, 0);
        ctx.lineTo(6, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
        return;
      }

      // Светящийся след пули
      ctx.strokeStyle = this.isCrit ? 'rgba(253, 224, 71, 0.85)' : 'rgba(251, 146, 60, 0.72)';
      ctx.lineWidth = this.isCrit ? this.radius * 1.9 : this.radius * 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.prevX, this.prevY);
      ctx.lineTo(this.x, this.y);
      ctx.stroke();

      // Яркое ядро пули с тёмным контуром
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0b0d14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // ===== ПРОТИВНИКИ: БОКСЁР БОРИС И ЗОМБОТЬКИН (И ИХ БОСС-ВЕРСИИ) =====
  class Enemy {
    constructor(x, y, wave, isBoss, bossEncounter, kind) {
      this.x = x;
      this.y = y;
      this.isBoss = Boolean(isBoss);
      this.kind = kind || 'boris';

      const waveDmgScale = 1 + Math.max(0, wave - 1) * 0.022;
      if (this.kind === 'fireman') {
        const fCfg = NB.CONFIG.FIREMAN;
        if (this.isBoss) {
          const enc = Math.max(1, Math.floor((wave - 28) / 28) + 1);
          this.radius = fCfg.bossRadius;
          this.maxHp = Math.round(fCfg.bossBaseHp + (enc - 1) * fCfg.bossHpPerEncounter);
          this.speed = Math.min(265, fCfg.bossBaseSpeed + (enc - 1) * 12);
          this.damage = Math.round(fCfg.bossContactDamage * (1 + (enc - 1) * 0.15));
          this.fireballDamage = Math.round(fCfg.bossFireballDamage * (1 + (enc - 1) * 0.15));
          this.scoreValue = fCfg.bossScore;
          this.fireCooldown = 1.0;
        } else {
          this.radius = fCfg.radius || 17;
          this.maxHp = Math.round(fCfg.baseHp + Math.max(0, wave - fCfg.minWave) * fCfg.hpPerWave);
          this.speed = Math.min(fCfg.maxSpeed, fCfg.baseSpeed + Math.max(0, wave - fCfg.minWave) * fCfg.speedPerWave + Math.random() * 14);
          this.damage = Math.round(fCfg.contactDamage * (1 + Math.max(0, wave - fCfg.minWave) * 0.025));
          this.fireballDamage = Math.round(fCfg.fireballDamage * (1 + Math.max(0, wave - fCfg.minWave) * 0.025));
          this.scoreValue = fCfg.score;
          this.fireCooldown = 1.3 + Math.random() * 0.8;
        }
        this.strafeFlipTimer = 1.6;
      } else if (this.kind === 'machinist') {
        const mCfg = NB.CONFIG.MACHINIST;
        if (this.isBoss) {
          const enc = Math.max(1, Math.floor((wave - 21) / 28) + 1);
          this.radius = mCfg.bossRadius;
          this.maxHp = Math.round(mCfg.bossBaseHp + (enc - 1) * mCfg.bossHpPerEncounter);
          this.speed = Math.min(120, mCfg.bossBaseSpeed + (enc - 1) * 6);
          this.damage = Math.round(mCfg.bossMeleeDamage * (1 + (enc - 1) * 0.15));
          this.trainDamage = Math.round(mCfg.bossTrainDamage * (1 + (enc - 1) * 0.12));
          this.trainSpeed = mCfg.bossTrainSpeed;
          this.scoreValue = mCfg.bossScore;
          this.trainCooldown = 2.4;
        } else {
          this.radius = mCfg.radius || 27;
          this.maxHp = Math.round(mCfg.baseHp + Math.max(0, wave - mCfg.minWave) * mCfg.hpPerWave);
          this.speed = Math.min(mCfg.maxSpeed, mCfg.baseSpeed + Math.max(0, wave - mCfg.minWave) * mCfg.speedPerWave + Math.random() * 10);
          this.damage = Math.round(mCfg.meleeDamage * (1 + Math.max(0, wave - mCfg.minWave) * 0.025));
          this.trainDamage = Math.round(mCfg.ramDamage * (1 + Math.max(0, wave - mCfg.minWave) * 0.025));
          this.trainSpeed = mCfg.ramSpeed;
          this.scoreValue = mCfg.score;
          this.trainCooldown = 2.6 + Math.random() * 1.4;
        }
        this.trainDirX = 1;
        this.trainDirY = 0;
        this.trainHitPlayer = false;
        this.smokeTimer = 0;
      } else if (this.kind === 'zombotkin') {
        const zCfg = NB.CONFIG.ZOMBOTKIN;
        this.radius = this.isBoss ? zCfg.bossRadius : zCfg.radius;
        if (this.isBoss) {
          const enc = Math.max(1, Math.floor((wave - 14) / 28) + 1);
          this.maxHp = Math.round(zCfg.bossBaseHp + (enc - 1) * zCfg.bossHpPerEncounter);
          this.speed = Math.min(190, zCfg.bossBaseSpeed + (enc - 1) * 10);
          this.damage = Math.round((zCfg.contactDamage + 4) * (1 + (enc - 1) * 0.15));
          this.spitDamage = Math.round(zCfg.bossSpitDamage * (1 + (enc - 1) * 0.15));
          this.scoreValue = zCfg.bossScore;
        } else {
          this.maxHp = Math.round(zCfg.baseHp + Math.max(0, wave - zCfg.minWave) * zCfg.hpPerWave);
          this.speed = Math.min(zCfg.maxSpeed, zCfg.baseSpeed + Math.max(0, wave - zCfg.minWave) * zCfg.speedPerWave + Math.random() * 12);
          this.damage = Math.round(zCfg.contactDamage * (1 + Math.max(0, wave - zCfg.minWave) * 0.022));
          this.spitDamage = Math.round(zCfg.spitDamage * (1 + Math.max(0, wave - zCfg.minWave) * 0.022));
          this.scoreValue = zCfg.score;
        }
        this.spitCooldown = 1.0 + Math.random() * 0.9;
        this.spitShotCount = 0;
        this.auraTickTimer = 0.5;
      } else {
        const cfg = NB.CONFIG.ENEMY;
        this.radius = this.isBoss ? cfg.bossRadius : cfg.radius;
        if (this.isBoss) {
          const enc = Math.max(1, Math.floor((wave - 7) / 28) + 1);
          this.maxHp = Math.round(cfg.bossBaseHp + (enc - 1) * cfg.bossHpPerEncounter);
          this.speed = Math.min(235, cfg.bossBaseSpeed + (enc - 1) * 12);
          this.damage = Math.round(cfg.bossDamage * (1 + (enc - 1) * 0.18));
          this.scoreValue = cfg.bossScore;
        } else {
          this.maxHp = Math.round(cfg.baseHp + (wave - 1) * cfg.hpPerWave);
          this.speed = Math.min(cfg.maxSpeed, cfg.baseSpeed + (wave - 1) * cfg.speedPerWave + Math.random() * 16);
          this.damage = Math.round((cfg.baseDamage + (wave - 1) * cfg.damagePerWave) * (wave > 7 ? waveDmgScale * 0.85 : 1));
          this.scoreValue = cfg.score;
        }
      }

      this.hp = this.maxHp;
      this.angle = 0;
      this.walkTime = Math.random() * 10;
      this.hitFlash = 0;

      this.knockVx = 0;
      this.knockVy = 0;

      // Боксёрские выпады / плевки Зомботькина
      this.state = 'chase';
      this.stateTimer = 0;
      this.lungeCooldown = 0.7 + Math.random() * 0.9;
      this.lungeDirX = 0;
      this.lungeDirY = 0;
      this.burstRemaining = 0;
      this.attackCooldown = 0;
      this.punchAnim = 0;
      this.punchSide = Math.random() < 0.5 ? 0 : 1;
      this.strafeSign = Math.random() < 0.5 ? 1 : -1;
      this.fearTimer = 0;
      this.stunTimer = 0;
      this.dead = false;
    }

    applyStun(duration) {
      if (this.dead) return;
      // Босса Товарняка невозможно оглушить во время разбега
      if (this.kind === 'machinist' && this.isBoss && this.state === 'train_charge') return;
      const dur = this.isBoss ? duration * 0.35 : duration;
      this.stunTimer = Math.max(this.stunTimer, dur);
    }

    applyFear(duration, game) {
      if (this.isBoss) return;
      const wasScared = this.fearTimer > 0;
      this.fearTimer = Math.max(this.fearTimer, duration);
      this.state = 'chase';
      if (!wasScared && game) {
        const panicWords = ['ААА!!', 'МАМА!!', 'БЕЖИМ!', '😱'];
        game.spawnText(
          this.x,
          this.y - this.radius - 10,
          panicWords[Math.floor(Math.random() * panicWords.length)],
          '#38bdf8',
          17
        );
      }
    }

    popFromScream(game) {
      if (this.dead) return;
      this.hp = 0;
      this.dead = true;
      NB.sound.playEnemyPop();
      game.spawnText(this.x, this.y - 18, 'ЧПОК!', '#fde047', 23);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + Math.random() * 0.25;
        const spd = 140 + Math.random() * 240;
        const col = i % 3 === 0 ? '#ef233c' : (i % 3 === 1 ? '#fde047' : '#38bdf8');
        game.spawnParticle(this.x, this.y, Math.cos(a) * spd, Math.sin(a) * spd, 5 + Math.random() * 4, col, 0.4);
      }
      game.onEnemyKilled(this, true);
    }

    update(dt, player, arena, game) {
      const cfg = NB.CONFIG.ENEMY;

      if (this.hitFlash > 0) this.hitFlash -= dt;
      if (this.lungeCooldown > 0) this.lungeCooldown -= dt;
      if (this.attackCooldown > 0) this.attackCooldown -= dt;
      if (this.punchAnim > 0) this.punchAnim = Math.max(0, this.punchAnim - dt * 4.2);

      // Микро-оглушение от шокера Шмеля или светового импульса Некто
      if (this.stunTimer > 0) {
        this.stunTimer = Math.max(0, this.stunTimer - dt);
        this.x += this.knockVx * dt * 0.65;
        this.y += this.knockVy * dt * 0.65;
        const dampStun = Math.exp(-9 * dt);
        this.knockVx *= dampStun;
        this.knockVy *= dampStun;
        arena.resolveCircle(this);
        if (Math.random() < 0.35) {
          game.spawnParticle(this.x + (Math.random() - 0.5) * 18, this.y - this.radius * 0.6, (Math.random() - 0.5) * 40, -30, 2.5, '#38bdf8', 0.16);
        }
        return;
      }

      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      const prevX = this.x;
      const prevY = this.y;

      // Паническое бегство от «Истошного крика» Паши
      if (this.fearTimer > 0) {
        this.fearTimer = Math.max(0, this.fearTimer - dt);
        const fleeAngle = Math.atan2(-dy, -dx);
        this.angle = lerpAngle(this.angle, fleeAngle, dt * 14);
        const fleeSpeed = this.speed * 1.28;
        this.x += (-nx * fleeSpeed + this.knockVx) * dt;
        this.y += (-ny * fleeSpeed + this.knockVy) * dt;
        this.walkTime += dt * 1.6;

        const dampFear = Math.exp(-9 * dt);
        this.knockVx *= dampFear;
        this.knockVy *= dampFear;
        arena.resolveCircle(this);
        return;
      }

      // Логика босса Пожарника (маленький, юркий, плюётся огненными шарами в конусе и поджигает арену)
      if (this.kind === 'fireman') {
        this._updateFireman(dt, player, arena, game, dx, dy, dist, nx, ny, prevX, prevY);
        return;
      }

      // Логика босса Машиниста (медленный шаг, тяжёлый удар, глоток из бутылки и заезд на поезде)
      if (this.kind === 'machinist') {
        this._updateMachinist(dt, player, arena, game, dx, dy, dist, nx, ny, prevX, prevY);
        return;
      }

      // Логика Зомботькина (держит дистанцию и плюётся жёлтой жидкостью)
      if (this.kind === 'zombotkin') {
        this._updateZombotkin(dt, player, arena, game, dx, dy, dist, nx, ny, prevX, prevY);
        return;
      }

      if (this.state === 'chase') {
        this.angle = lerpAngle(this.angle, Math.atan2(dy, dx), dt * 9);
        this.x += (nx * this.speed + this.knockVx) * dt;
        this.y += (ny * this.speed + this.knockVy) * dt;
        this.walkTime += dt;

        // Начинаем боксёрский выпад при сближении
        const triggerDist = this.isBoss ? cfg.bossLungeDist : cfg.lungeDist;
        if (dist < triggerDist && dist > this.radius + player.radius + 8 && this.lungeCooldown <= 0) {
          this.state = 'windup';
          this.stateTimer = this.isBoss ? 0.24 : cfg.lungeWindup;
          this.lungeDirX = nx;
          this.lungeDirY = ny;
          this.burstRemaining = this.isBoss ? cfg.bossDashBurst : 1;
          this.angle = Math.atan2(ny, nx);
        }
      } else if (this.state === 'windup') {
        this.stateTimer -= dt;
        // Во время замаха чуть подправляем направление к игроку
        this.lungeDirX = nx;
        this.lungeDirY = ny;
        this.angle = Math.atan2(ny, nx);
        this.x += this.knockVx * dt * 0.4;
        this.y += this.knockVy * dt * 0.4;
        if (this.stateTimer <= 0) {
          this.state = 'lunge';
          this.stateTimer = this.isBoss ? 0.24 : cfg.lungeDuration;
          this.punchSide = this.punchSide === 0 ? 1 : 0;
          this.punchAnim = 1;
          NB.sound.playDash();
        }
      } else if (this.state === 'lunge') {
        this.stateTimer -= dt;
        const lSpeed = this.isBoss ? cfg.bossLungeSpeed : cfg.lungeSpeed;
        this.x += (this.lungeDirX * lSpeed + this.knockVx * 0.25) * dt;
        this.y += (this.lungeDirY * lSpeed + this.knockVy * 0.25) * dt;
        this.walkTime += dt * 1.8;

        if (this.isBoss && Math.random() < 0.7) {
          game.spawnParticle(this.x, this.y, 0, 0, 14, '#ef4444', 0.2, 'ring');
        }

        if (this.stateTimer <= 0) {
          this.burstRemaining -= 1;
          if (this.burstRemaining > 0) {
            // Серия рывков у Босса-Бориса
            this.state = 'windup';
            this.stateTimer = 0.16;
          } else {
            this.state = 'recover';
            this.stateTimer = this.isBoss ? 0.34 : 0.24;
            this.lungeCooldown = this.isBoss ? 1.55 : cfg.lungeCooldown;
          }
        }
      } else if (this.state === 'recover') {
        this.stateTimer -= dt;
        this.x += this.knockVx * dt;
        this.y += this.knockVy * dt;
        if (this.stateTimer <= 0) {
          this.state = 'chase';
        }
      }

      const damp = Math.exp(-9 * dt);
      this.knockVx *= damp;
      this.knockVy *= damp;

      arena.resolveCircle(this);

      // Простой обход укрытий, если Борис упёрся в машину или ящик
      if (this.state === 'chase') {
        const moved = Math.hypot(this.x - prevX, this.y - prevY);
        if (moved < this.speed * dt * 0.35) {
          const tx = -ny * this.strafeSign;
          const ty = nx * this.strafeSign;
          this.x += tx * this.speed * dt * 0.85;
          this.y += ty * this.speed * dt * 0.85;
          arena.resolveCircle(this);
        }
      }

      // Ближний бой — мощный хук красной перчаткой!
      const hitDist = Math.hypot(player.x - this.x, player.y - this.y);
      const reach = this.radius + player.radius + (this.state === 'lunge' ? 14 : 7);
      if (hitDist <= reach && this.attackCooldown <= 0) {
        this.punchSide = this.punchSide === 0 ? 1 : 0;
        this.punchAnim = 1;
        this.attackCooldown = this.isBoss ? 0.62 : cfg.attackCooldown;

        if (player.takeDamage(this.damage, this.x, this.y, game, this.kind, this.isBoss)) {
          game.spawnText(
            (this.x + player.x) / 2,
            (this.y + player.y) / 2 - 18,
            this.isBoss ? 'НОКДАУН!' : 'БАМ!',
            '#facc15',
            20
          );
        }
      }
    }

    _updateFireman(dt, player, arena, game, dx, dy, dist, nx, ny, prevX, prevY) {
      const fCfg = NB.CONFIG.FIREMAN;
      if (this.fireCooldown > 0) this.fireCooldown -= dt;
      this.strafeFlipTimer -= dt;
      if (this.strafeFlipTimer <= 0) {
        this.strafeSign = -this.strafeSign;
        this.strafeFlipTimer = 1.3 + Math.random() * 1.1;
      }

      this.angle = lerpAngle(this.angle, Math.atan2(dy, dx), dt * 13);

      // Лёгкие огненные искры (у босса Пепелища также остаётся удушливый тёмный дым)
      if (Math.random() < (this.isBoss ? 0.55 : 0.25)) {
        const isSmoke = this.isBoss && Math.random() < 0.48;
        game.spawnParticle(
          this.x + (Math.random() - 0.5) * 14,
          this.y + (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 45,
          -35 - Math.random() * 45,
          isSmoke ? (6 + Math.random() * 4) : 3.2,
          isSmoke ? '#475569' : (Math.random() < 0.5 ? '#f97316' : '#fde047'),
          isSmoke ? 0.45 : 0.22
        );
      }

      const prefDist = this.isBoss ? fCfg.bossPreferredDist : fCfg.preferredDist;
      const fireRange = this.isBoss ? fCfg.bossFireRange : fCfg.fireRange;
      const spitCd = this.isBoss ? fCfg.bossSpitCooldown : fCfg.spitCooldown;

      if (this.state === 'fire_windup') {
        this.stateTimer -= dt;
        const sx = -ny * this.strafeSign * this.speed * 0.45;
        const sy = nx * this.strafeSign * this.speed * 0.45;
        this.x += (sx + this.knockVx * 0.4) * dt;
        this.y += (sy + this.knockVy * 0.4) * dt;
        this.walkTime += dt * 1.1;

        if (this.stateTimer <= 0) {
          this._fireFireballs(player, game);
          this.state = 'chase';
          this.fireCooldown = spitCd;
          this.strafeSign = -this.strafeSign;
        }
      } else {
        let mvX = 0;
        let mvY = 0;
        if (dist > prefDist + 55) {
          mvX = nx * 0.85 + (-ny * this.strafeSign) * 0.52;
          mvY = ny * 0.85 + (nx * this.strafeSign) * 0.52;
        } else if (dist < 115) {
          mvX = -nx * 0.55 + (-ny * this.strafeSign) * 0.84;
          mvY = -ny * 0.55 + (nx * this.strafeSign) * 0.84;
        } else {
          mvX = (-ny * this.strafeSign) * 0.96 + nx * 0.18;
          mvY = (nx * this.strafeSign) * 0.96 + ny * 0.18;
        }
        const mLen = Math.hypot(mvX, mvY) || 1;
        this.x += ((mvX / mLen) * this.speed + this.knockVx) * dt;
        this.y += ((mvY / mLen) * this.speed + this.knockVy) * dt;
        this.walkTime += dt * 1.55;

        if (dist <= fireRange && this.fireCooldown <= 0) {
          this.state = 'fire_windup';
          this.stateTimer = this.isBoss ? 0.36 : 0.42;
          if (this.isBoss) {
            game.spawnText(this.x, this.y - this.radius - 16, '🔥 ПЕПЕЛИЩЕ!', '#fde047', 18);
          }
        }
      }

      const damp = Math.exp(-9 * dt);
      this.knockVx *= damp;
      this.knockVy *= damp;
      arena.resolveCircle(this);

      const moved = Math.hypot(this.x - prevX, this.y - prevY);
      if (moved < this.speed * dt * 0.3) {
        this.strafeSign = -this.strafeSign;
        this.x += (-ny * this.strafeSign) * this.speed * dt * 0.9;
        this.y += (nx * this.strafeSign) * this.speed * dt * 0.9;
        arena.resolveCircle(this);
      }

      const hitDist = Math.hypot(player.x - this.x, player.y - this.y);
      if (hitDist <= this.radius + player.radius + 6 && this.attackCooldown <= 0) {
        this.attackCooldown = 0.8;
        if (player.takeDamage(this.damage, this.x, this.y, game, 'fireman', this.isBoss)) {
          player.ignite(this.isBoss ? fCfg.bossBurnTicks : 2, fCfg.bossBurnDamage);
          game.spawnText((this.x + player.x) / 2, (this.y + player.y) / 2 - 18, '🔥 ОЖОГ!', '#f97316', 20);
        }
      }
    }

    _fireFireballs(player, game) {
      const fCfg = NB.CONFIG.FIREMAN;
      const baseAngle = Math.atan2(player.y - this.y, player.x - this.x);
      const startX = this.x + Math.cos(baseAngle) * (this.radius + 6);
      const startY = this.y + Math.sin(baseAngle) * (this.radius + 6);

      NB.sound.playFireBreath();
      if (this.isBoss) game.addShake(6.5);

      const count = this.isBoss ? fCfg.bossFireballCount : (fCfg.fireballCount || 2);
      const spread = this.isBoss ? fCfg.bossFireballCone : (fCfg.fireballCone || 0.28);
      const speed = this.isBoss ? fCfg.bossFireballSpeed : (fCfg.fireballSpeed || 450);
      for (let i = 0; i < count; i++) {
        const offset = count > 1 ? ((i / (count - 1)) - 0.5) * spread : 0;
        const a = baseAngle + offset;
        game.fireballs.push(new FireballProjectile(
          startX,
          startY,
          a,
          speed,
          this.fireballDamage,
          this.isBoss ? 10 : 8,
          this.isBoss,
          this.isBoss
        ));
      }

      for (let i = 0; i < (this.isBoss ? 9 : 5); i++) {
        const a = baseAngle + (Math.random() - 0.5) * 1.1;
        const spd = 90 + Math.random() * 170;
        game.spawnParticle(startX, startY, Math.cos(a) * spd, Math.sin(a) * spd, 4, i % 2 === 0 ? '#fde047' : '#ef4444', 0.24);
      }
    }

    _updateMachinist(dt, player, arena, game, dx, dy, dist, nx, ny, prevX, prevY) {
      const mCfg = NB.CONFIG.MACHINIST;
      if (this.trainCooldown > 0) this.trainCooldown -= dt;

      if (this.state === 'chase') {
        this.angle = lerpAngle(this.angle, Math.atan2(dy, dx), dt * 6.5);
        this.x += (nx * this.speed + this.knockVx) * dt;
        this.y += (ny * this.speed + this.knockVy) * dt;
        this.walkTime += dt * 0.72;

        // Время разбега / вызова поезда!
        if (this.trainCooldown <= 0 && dist > 115 && (this.isBoss || dist < 440)) {
          this.state = 'drink';
          this.stateTimer = this.isBoss ? mCfg.bossDrinkDuration : (mCfg.ramWindup || 0.65);
          this.trainDirX = nx;
          this.trainDirY = ny;
          this.angle = Math.atan2(ny, nx);
          if (this.isBoss) {
            NB.sound.playDrink();
            game.spawnText(this.x, this.y - this.radius - 16, '🚂 РАЗГОН...', '#fb923c', 20);
          } else {
            game.spawnText(this.x, this.y - this.radius - 14, '🚂 ТУ-ТУ!', '#fb923c', 17);
          }
        }
      } else if (this.state === 'drink') {
        this.stateTimer -= dt;
        this.trainDirX = nx;
        this.trainDirY = ny;
        this.angle = lerpAngle(this.angle, Math.atan2(ny, nx), dt * 9);
        this.x += this.knockVx * dt * (this.isBoss ? 0.25 : 0.45);
        this.y += this.knockVy * dt * (this.isBoss ? 0.25 : 0.45);

        if (this.stateTimer <= 0) {
          this.state = 'train_charge';
          this.stateTimer = this.isBoss ? mCfg.bossTrainDuration : (mCfg.ramDuration || 0.72);
          this.trainHitPlayer = false;
          this.smokeTimer = 0;
          this.angle = Math.atan2(this.trainDirY, this.trainDirX);
          NB.sound.playTrainHorn();
          if (this.isBoss) {
            game.addShake(11);
            game.spawnText(this.x, this.y - this.radius - 20, '🚂 ТОВАРНЯК!!', '#fde047', 23);
          }
        }
      } else if (this.state === 'train_charge') {
        this.stateTimer -= dt;
        this.x += this.trainDirX * this.trainSpeed * dt;
        this.y += this.trainDirY * this.trainSpeed * dt;
        this.walkTime += dt * 3.5;

        // Клубы пара и искры из трубы локомотива
        this.smokeTimer -= dt;
        if (this.smokeTimer <= 0) {
          this.smokeTimer = this.isBoss ? 0.045 : 0.08;
          const backX = this.x - this.trainDirX * (this.isBoss ? 26 : 18);
          const backY = this.y - this.trainDirY * (this.isBoss ? 26 : 18);
          game.spawnParticle(
            backX + (Math.random() - 0.5) * 14,
            backY + (Math.random() - 0.5) * 14,
            -this.trainDirX * 65 + (Math.random() - 0.5) * 50,
            -this.trainDirY * 65 + (Math.random() - 0.5) * 50,
            this.isBoss ? (9 + Math.random() * 5) : 6,
            Math.random() < 0.28 ? '#fb923c' : '#cbd5e1',
            0.38
          );
        }

        // Проверяем столкновение с игроком
        if (!this.trainHitPlayer) {
          const halfLen = this.isBoss ? 54 : 30;
          const noseX = this.x + this.trainDirX * halfLen;
          const noseY = this.y + this.trainDirY * halfLen;
          const tailX = this.x - this.trainDirX * halfLen;
          const tailY = this.y - this.trainDirY * halfLen;
          const hitR = (this.isBoss ? 34 : 22) + player.radius;
          if (distToSegmentSq(player.x, player.y, tailX, tailY, noseX, noseY) <= hitR * hitR) {
            if (player.takeDamage(this.trainDamage, this.x, this.y, game, 'machinist', this.isBoss)) {
              this.trainHitPlayer = true;
              const perpX = -this.trainDirY;
              const perpY = this.trainDirX;
              const side = ((player.x - this.x) * perpX + (player.y - this.y) * perpY) >= 0 ? 1 : -1;
              const pushScale = this.isBoss ? 1 : 0.6;
              player.knockVx = (this.trainDirX * 360 + perpX * side * 340) * pushScale;
              player.knockVy = (this.trainDirY * 360 + perpY * side * 340) * pushScale;
              game.addShake(this.isBoss ? 16 : 9);
              game.spawnText(player.x, player.y - 36, this.isBoss ? '🚂 ПЕРЕЕХАЛ!' : '🚂 ТАРАН!', '#ef4444', this.isBoss ? 24 : 19);
            }
          }
        }

        // Босс Товарняк идёт напролом до стен; обычный Машинист тормозит также об препятствия
        const pad = arena.wall + (this.isBoss ? 56 : 36);
        let hitWall = this.x <= pad || this.x >= arena.width - pad || this.y <= pad || this.y >= arena.height - pad;
        if (!this.isBoss && !hitWall && arena.hitTestPoint(this.x + this.trainDirX * 18, this.y + this.trainDirY * 18, this.radius * 0.65)) {
          hitWall = true;
        }
        if (hitWall) {
          this.x = Math.max(pad, Math.min(arena.width - pad, this.x));
          this.y = Math.max(pad, Math.min(arena.height - pad, this.y));
          game.addShake(this.isBoss ? 14 : 6);
          if (this.isBoss) game.spawnText(this.x, this.y - 44, 'БАБАХ!', '#fb923c', 22);
          for (let i = 0; i < (this.isBoss ? 12 : 6); i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 80 + Math.random() * 190;
            game.spawnParticle(this.x, this.y, Math.cos(a) * spd, Math.sin(a) * spd, 5, i % 2 === 0 ? '#f97316' : '#e2e8f0', 0.35);
          }
        }

        if (this.stateTimer <= 0 || hitWall) {
          this.state = 'train_recover';
          this.stateTimer = this.isBoss ? 0.55 : 0.45;
          this.trainCooldown = this.isBoss ? mCfg.bossTrainCooldown : (mCfg.ramCooldown || 4.6);
          arena.resolveCircle(this);
        }
        return;
      } else if (this.state === 'train_recover') {
        this.stateTimer -= dt;
        this.x += this.knockVx * dt * 0.3;
        this.y += this.knockVy * dt * 0.3;
        if (this.stateTimer <= 0) {
          this.state = 'chase';
        }
      }

      const damp = Math.exp(-9 * dt);
      this.knockVx *= damp;
      this.knockVy *= damp;
      arena.resolveCircle(this);

      if (this.state === 'chase') {
        const moved = Math.hypot(this.x - prevX, this.y - prevY);
        if (moved < this.speed * dt * 0.35) {
          this.x += (-ny * this.strafeSign) * this.speed * dt * 0.9;
          this.y += (nx * this.strafeSign) * this.speed * dt * 0.9;
          arena.resolveCircle(this);
        }
      }

      const hitDist = Math.hypot(player.x - this.x, player.y - this.y);
      if (hitDist <= this.radius + player.radius + 10 && this.attackCooldown <= 0 && this.state !== 'drink') {
        this.punchSide = this.punchSide === 0 ? 1 : 0;
        this.punchAnim = 1;
        this.attackCooldown = 0.95;
        if (player.takeDamage(this.damage, this.x, this.y, game, 'machinist', this.isBoss)) {
          game.addShake(this.isBoss ? 13 : 7);
          game.spawnText(
            (this.x + player.x) / 2,
            (this.y + player.y) / 2 - 20,
            this.isBoss ? 'ТЯЖЁЛЫЙ УДАР!' : 'УДАР!',
            '#fb923c',
            this.isBoss ? 21 : 17
          );
        }
      }
    }

    _updateZombotkin(dt, player, arena, game, dx, dy, dist, nx, ny, prevX, prevY) {
      const zCfg = NB.CONFIG.ZOMBOTKIN;
      if (this.spitCooldown > 0) this.spitCooldown -= dt;

      this.angle = lerpAngle(this.angle, Math.atan2(dy, dx), dt * 8);

      if (this.state === 'spit_windup') {
        this.stateTimer -= dt;
        this.x += this.knockVx * dt * 0.4;
        this.y += this.knockVy * dt * 0.4;
        if (this.stateTimer <= 0) {
          this._fireSpit(player, game);
          this.state = 'chase';
          const sp = NB.CONFIG.ZOMBOTKIN;
        this.spitCooldown = this.isBoss ? 1.7 : sp.spitCooldown;
        }
      } else {
        // Подходит на дистанцию плевка, а вблизи слегка смещается вбок
        if (dist > zCfg.preferredDist) {
          this.x += (nx * this.speed + this.knockVx) * dt;
          this.y += (ny * this.speed + this.knockVy) * dt;
        } else {
          const sx = -ny * this.strafeSign * this.speed * 0.45;
          const sy = nx * this.strafeSign * this.speed * 0.45;
          this.x += (sx + this.knockVx) * dt;
          this.y += (sy + this.knockVy) * dt;
        }
        this.walkTime += dt;

        const maxRange = this.isBoss ? zCfg.spitRange + 120 : zCfg.spitRange;
        if (dist <= maxRange && this.spitCooldown <= 0) {
          this.state = 'spit_windup';
          this.stateTimer = this.isBoss ? 0.34 : 0.4;
        }
      }

      const damp = Math.exp(-9 * dt);
      this.knockVx *= damp;
      this.knockVy *= damp;
      arena.resolveCircle(this);

      // Обход препятствий
      if (this.state === 'chase' && dist > zCfg.preferredDist) {
        const moved = Math.hypot(this.x - prevX, this.y - prevY);
        if (moved < this.speed * dt * 0.35) {
          this.x += (-ny * this.strafeSign) * this.speed * dt * 0.85;
          this.y += (nx * this.strafeSign) * this.speed * dt * 0.85;
          arena.resolveCircle(this);
        }
      }

      // Непрерывная ядовитая аура босса «Смрад» — отравляет воздух вокруг него
      if (this.isBoss) {
        if (Math.random() < 0.38) {
          const a = Math.random() * Math.PI * 2;
          const r = 18 + Math.random() * ((zCfg.bossAuraRadius || 118) - 24);
          game.spawnParticle(
            this.x + Math.cos(a) * r,
            this.y + Math.sin(a) * r,
            (Math.random() - 0.5) * 24,
            -25 - Math.random() * 25,
            4.2,
            Math.random() < 0.5 ? '#a3e635' : '#facc15',
            0.34
          );
        }
        this.auraTickTimer -= dt;
        const auraDist = Math.hypot(player.x - this.x, player.y - this.y);
        if (auraDist <= (zCfg.bossAuraRadius || 118) + player.radius * 0.5 && this.auraTickTimer <= 0) {
          this.auraTickTimer = 0.85;
          if (player.dashTimer <= 0 && player.takeDamage(zCfg.bossAuraDamage || 9, this.x, this.y, game, 'zombotkin', true)) {
            game.spawnText(player.x, player.y - 32, '☠ СМРАД!', '#a3e635', 18);
          }
        }
      }

      // Контактный урон в упор
      const hitDist = Math.hypot(player.x - this.x, player.y - this.y);
      if (hitDist <= this.radius + player.radius + 6 && this.attackCooldown <= 0) {
        this.attackCooldown = 0.85;
        if (player.takeDamage(this.damage, this.x, this.y, game, 'zombotkin', this.isBoss)) {
          game.spawnText((this.x + player.x) / 2, (this.y + player.y) / 2 - 18, 'КУСЬ!', '#a3e635', 19);
        }
      }
    }

    _fireSpit(player, game) {
      const zCfg = NB.CONFIG.ZOMBOTKIN;
      const baseAngle = Math.atan2(player.y - this.y, player.x - this.x);
      const startX = this.x + Math.cos(baseAngle) * (this.radius + 6);
      const startY = this.y + Math.sin(baseAngle) * (this.radius + 6);

      NB.sound.playSpit();
      this.spitShotCount += 1;

      if (this.isBoss) {
        // Босс «Смрад» плюётся веером из 5 жёлтых сгустков и оставляет ядовитые лужи
        const count = 5;
        const spread = 0.72;
        const dropsPuddle = this.spitShotCount % 2 === 1;
        for (let i = 0; i < count; i++) {
          const offset = ((i / (count - 1)) - 0.5) * spread;
          const a = baseAngle + offset;
          game.spits.push(new SpitProjectile(
            startX,
            startY,
            a,
            zCfg.spitSpeed * 1.08,
            this.spitDamage,
            10,
            dropsPuddle && (i === 1 || i === 2 || i === 3),
            true
          ));
        }
      } else {
        game.spits.push(new SpitProjectile(
          startX,
          startY,
          baseAngle,
          zCfg.spitSpeed,
          this.spitDamage,
          8,
          false,
          false
        ));
      }

      for (let i = 0; i < 5; i++) {
        const a = baseAngle + (Math.random() - 0.5) * 0.9;
        const spd = 70 + Math.random() * 120;
        game.spawnParticle(startX, startY, Math.cos(a) * spd, Math.sin(a) * spd, 3.2, '#fde047', 0.2);
      }
    }

    takeDamage(dmg, knockback, dirX, dirY, isCrit, game, fromUlt) {
      // Урон всех супер-способностей по боссам снижен на 50%
      if (this.isBoss && fromUlt) {
        dmg = Math.max(1, Math.round(dmg * (NB.CONFIG.BOSS_ULT_DAMAGE_MULT || 0.5)));
      }
      this.hp -= dmg;
      this.hitFlash = 0.1;

      // Босс Товарняк абсолютно невосприимчив к отбрасыванию во время разбега поездом!
      const kbScale = this.kind === 'machinist'
        ? (this.state === 'train_charge' ? (this.isBoss ? 0 : 0.15) : (this.isBoss ? 0.2 : 0.65))
        : (this.isBoss ? 0.32 : 1.0);
      this.knockVx += dirX * knockback * kbScale;
      this.knockVy += dirY * knockback * kbScale;

      if (!fromUlt && game && game.player) {
        game.player.addUltCharge(dmg * 0.65, game);
      }

      NB.sound.playHit(isCrit);
      if (!fromUlt && game && typeof game.triggerHitmarker === 'function') {
        game.triggerHitmarker(Boolean(isCrit));
      }

      const hitWords = ['БАЦ!', 'ХРЯСЬ!', 'ТЫЩ!'];
      const label = isCrit
        ? 'КРИТ! -' + dmg
        : (Math.random() < 0.25 ? hitWords[Math.floor(Math.random() * hitWords.length)] : '-' + dmg);
      game.spawnText(
        this.x + (Math.random() - 0.5) * 20,
        this.y - this.radius - 8,
        label,
        isCrit ? '#fde047' : '#ffffff',
        isCrit ? 20 : 15
      );

      for (let i = 0; i < (isCrit ? 9 : 5); i++) {
        const a = Math.atan2(dirY, dirX) + (Math.random() - 0.5) * 1.4;
        const spd = 90 + Math.random() * 210;
        game.spawnParticle(
          this.x,
          this.y,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          isCrit ? 4.5 : 3.2,
          isCrit ? '#fde047' : '#f87171',
          0.22
        );
      }

      if (this.hp <= 0 && !this.dead) {
        this.dead = true;
        game.onEnemyKilled(this, Boolean(fromUlt));
      }
    }
  }

  // ===== ГИЛЬЗЫ =====
  class ShellCasing {
    constructor(x, y, vx, vy, color) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.color = color || '#fbbf24';
      this.angle = Math.random() * Math.PI * 2;
      this.spin = (Math.random() - 0.5) * 18;
      this.life = 0.35 + Math.random() * 0.2;
      this.dead = false;
    }

    update(dt, arena) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx *= Math.exp(-7 * dt);
      this.vy *= Math.exp(-7 * dt);
      this.angle += this.spin * dt;
      this.life -= dt;
      if (this.life <= 0) {
        this.dead = true;
        arena.addShellDecal(this.x, this.y, this.angle, this.color);
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.fillStyle = this.color;
      ctx.strokeStyle = '#0b0d14';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-3.4, -1.5, 6.8, 3);
      ctx.strokeRect(-3.4, -1.5, 6.8, 3);
      ctx.restore();
    }
  }

  // ===== ЧАСТИЦЫ И МУЛЬТЯШНЫЕ ВСПЛЫВАЮЩИЕ НАДПИСИ =====
  class Particle {
    constructor(x, y, vx, vy, size, color, life, kind) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.size = size;
      this.color = color;
      this.maxLife = life;
      this.life = life;
      this.kind = kind || 'dot';
    }

    update(dt) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx *= Math.exp(-6 * dt);
      this.vy *= Math.exp(-6 * dt);
      this.life -= dt;
    }

    draw(ctx) {
      const t = Math.max(0, this.life / this.maxLife);
      ctx.save();
      ctx.globalAlpha = t;
      if (this.kind === 'ring') {
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3 * t;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * (1.8 - t * 0.8), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#0b0d14';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * t, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  class FloatingText {
    constructor(x, y, text, color, size) {
      this.x = x;
      this.y = y;
      this.text = text;
      this.color = color || '#ffffff';
      this.size = size || 18;
      this.life = 0.72;
      this.maxLife = 0.72;
      this.vy = -48;
    }

    update(dt) {
      this.y += this.vy * dt;
      this.vy *= Math.exp(-3.5 * dt);
      this.life -= dt;
    }

    draw(ctx) {
      const t = Math.max(0, this.life / this.maxLife);
      const pop = t > 0.8 ? 1 + (1 - t) * 1.4 : 1;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 2);
      ctx.translate(this.x, this.y);
      ctx.scale(pop, pop);
      ctx.font = '900 ' + this.size + 'px "Trebuchet MS", "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#0b0d14';
      ctx.strokeText(this.text, 0, 0);
      ctx.fillStyle = this.color;
      ctx.fillText(this.text, 0, 0);
      ctx.restore();
    }
  }

  // ===== БОНУСЫ =====
  class Pickup {
    constructor(x, y, type) {
      this.x = x;
      this.y = y;
      this.type = type;
      this.meta = NB.CONFIG.PICKUPS.types[type];
      this.radius = NB.CONFIG.PICKUPS.radius;
      this.life = NB.CONFIG.PICKUPS.lifetime;
      this.seed = Math.random() * 10;
      this.dead = false;
    }

    update(dt, player, game) {
      this.life -= dt;
      if (this.life <= 0) {
        this.dead = true;
        return;
      }

      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy);

      // Лёгкое притягивание бонуса к игроку вблизи
      if (dist < 110 && dist > 1) {
        this.x += (dx / dist) * 240 * dt;
        this.y += (dy / dist) * 240 * dt;
      }

      if (dist <= this.radius + player.radius + 6) {
        this.dead = true;
        this._apply(player, game);
      }
    }

    _apply(player, game) {
      const m = this.meta;
      NB.sound.playPickup();

      if (this.type === 'medkit') {
        const before = player.hp;
        player.hp = Math.min(player.maxHp, player.hp + m.heal);
        const healed = Math.round(player.hp - before);
        game.spawnText(player.x, player.y - 30, healed > 0 ? '+' + healed + ' HP' : 'MAX HP!', m.color, 21);
      } else if (this.type === 'speed') {
        player.buffs.speed = m.duration;
        game.spawnText(player.x, player.y - 30, m.label, m.color, 20);
      } else if (this.type === 'infiniteAmmo') {
        player.buffs.infiniteAmmo = m.duration;
        player.reloading = false;
        player.ammo = player.cfg.weapon.magSize;
        game.spawnText(player.x, player.y - 30, m.label, m.color, 20);
      } else if (this.type === 'superLight') {
        player.buffs.superLight = m.duration;
        game.spawnText(player.x, player.y - 30, m.label, m.color, 20);
      }

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        game.spawnParticle(this.x, this.y, Math.cos(a) * 140, Math.sin(a) * 140, 4, m.color, 0.3);
      }
    }
  }

  // ===== СНАРЯДЫ И ОБЪЕКТЫ СУПЕР-СПОСОБНОСТЕЙ =====
  class PieProjectile {
    constructor(x, y, angle, dmgScale) {
      this.x = x;
      this.y = y;
      const spd = 560;
      this.vx = Math.cos(angle) * spd;
      this.vy = Math.sin(angle) * spd;
      this.spin = angle;
      this.radius = 16;
      this.damage = Math.round(125 * (dmgScale || 1));
      this.life = 1.25;
      this.hitSet = new Set();
      this.dead = false;
    }

    update(dt, arena, game) {
      // Лёгкое закручивание траектории для эффекта настоящего «круговорота пирожков»
      const rot = 1.35 * dt;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const nvx = this.vx * cos - this.vy * sin;
      const nvy = this.vx * sin + this.vy * cos;
      this.vx = nvx;
      this.vy = nvy;

      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.spin += dt * 15;
      this.life -= dt;

      if (this.life <= 0 || this.x < 0 || this.x > arena.width || this.y < 0 || this.y > arena.height) {
        this.dead = true;
        return;
      }

      for (let i = 0; i < game.enemies.length; i++) {
        const e = game.enemies[i];
        if (e.dead || this.hitSet.has(e)) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const hitR = e.radius + this.radius;
        if (dx * dx + dy * dy <= hitR * hitR) {
          this.hitSet.add(e);
          const spd = Math.hypot(this.vx, this.vy) || 1;
          NB.sound.playPieHit();
          e.takeDamage(this.damage, 320, this.vx / spd, this.vy / spd, false, game, true);
          for (let k = 0; k < 6; k++) {
            const a = Math.random() * Math.PI * 2;
            const s = 60 + Math.random() * 140;
            game.spawnParticle(this.x, this.y, Math.cos(a) * s, Math.sin(a) * s, 3.5, '#fbbf24', 0.25);
          }
        }
      }
    }
  }

  class BmwCar {
    constructor(startX, laneY, delay, colorIndex, dmgScale) {
      this.x = startX;
      this.y = laneY;
      this.delay = delay;
      this.speed = 1120;
      this.length = 200;
      this.width = 88;
      this.bossDamage = Math.round(240 * (dmgScale || 1));
      const palettes = [
        { body: '#12161f', roof: '#1d2433' },
        { body: '#1c2433', roof: '#273247' },
        { body: '#18181b', roof: '#27272a' }
      ];
      const pal = palettes[colorIndex % palettes.length];
      this.bodyColor = pal.body;
      this.roofColor = pal.roof;
      this.hitSet = new Set();
      this.dead = false;
    }

    update(dt, arena, game) {
      if (this.delay > 0) {
        this.delay -= dt;
        return;
      }

      this.x -= this.speed * dt;

      // Дым из двойного выхлопа и следы шин
      if (Math.random() < 0.75) {
        game.spawnParticle(
          this.x + this.length * 0.52,
          this.y + 18 + (Math.random() - 0.5) * 8,
          70 + Math.random() * 80,
          (Math.random() - 0.5) * 40,
          6 + Math.random() * 4,
          '#94a3b8',
          0.32
        );
      }
      if (Math.random() < 0.35) {
        arena.addSkidMark(this.x + 20, this.y, 0);
      }

      // Сбиваем всех Борисов на полосе движения BMW E60
      const halfL = this.length / 2 + 8;
      const halfW = this.width / 2 + 12;
      for (let i = 0; i < game.enemies.length; i++) {
        const e = game.enemies[i];
        if (e.dead || this.hitSet.has(e)) continue;
        if (Math.abs(e.x - this.x) <= halfL + e.radius && Math.abs(e.y - this.y) <= halfW + e.radius) {
          this.hitSet.add(e);
          NB.sound.playCarHit();
          game.addShake(9);
          const dmg = e.isBoss ? this.bossDamage : 9999;
          const upOrDown = e.y < this.y ? -0.55 : 0.55;
          e.takeDamage(dmg, 680, -0.85, upOrDown, true, game, true);
          game.spawnText(e.x, e.y - 26, e.isBoss ? 'ТАРАН E60!' : 'БРАТВА!', '#c084fc', 21);
        }
      }

      if (this.x < -this.length - 140) {
        this.dead = true;
      }
    }
  }

  class ScreamWave {
    constructor(x, y, dmgScale) {
      this.x = x;
      this.y = y;
      this.radius = 28;
      this.maxRadius = 430;
      this.maxLife = 0.52;
      this.life = 0.52;
      this.dmgScale = dmgScale || 1;
      this.hitSet = new Set();
      this.dead = false;
    }

    update(dt, game) {
      this.life -= dt;
      if (this.life <= 0) {
        this.dead = true;
        return;
      }
      const progress = 1 - this.life / this.maxLife;
      this.radius = 28 + (this.maxRadius - 28) * progress;

      for (let i = 0; i < game.enemies.length; i++) {
        const e = game.enemies[i];
        if (e.dead || this.hitSet.has(e)) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= this.radius + e.radius) {
          this.hitSet.add(e);
          const nx = dist > 0.1 ? dx / dist : 1;
          const ny = dist > 0.1 ? dy / dist : 0;
          const popThreshold = Math.round(60 * this.dmgScale);

          if (!e.isBoss && (dist < 225 || e.hp <= popThreshold)) {
            // Близкие или ослабленные враги лопаются от истошного крика!
            e.popFromScream(game);
          } else {
            // Остальные получают урон и в панике разбегаются прочь
            const dmg = Math.round((e.isBoss ? 48 : 42) * this.dmgScale);
            e.takeDamage(dmg, 280, nx, ny, false, game, true);
            if (!e.dead && !e.isBoss) {
              e.applyFear(2.6, game);
            }
          }
        }
      }
    }
  }

  // ===== ЖЁЛТЫЙ ПЛЕВОК ЗОМБОТЬКИНА И ТОКСИЧНАЯ ЛУЖА БОССА =====
  class SpitProjectile {
    constructor(x, y, angle, speed, damage, radius, dropsPuddle, isBossSource) {
      this.x = x;
      this.y = y;
      this.prevX = x;
      this.prevY = y;
      this.angle = angle;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.damage = damage;
      this.radius = radius || 8;
      this.dropsPuddle = Boolean(dropsPuddle);
      this.isBossSource = Boolean(isBossSource);
      this.life = 1.45;
      this.dead = false;
    }

    update(dt, player, arena, game) {
      this.prevX = this.x;
      this.prevY = this.y;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.life -= dt;

      if (Math.random() < 0.45) {
        game.spawnParticle(this.x, this.y, (Math.random() - 0.5) * 35, (Math.random() - 0.5) * 35, 3, '#facc15', 0.18);
      }

      // Столкновение с препятствием/стеной
      if (arena.hitTestPoint(this.x, this.y, this.radius * 0.7)) {
        this.dead = true;
        this._splash(this.prevX, this.prevY, game, false);
        return;
      }

      // Попадание плевка в степную лисицу корсака (-1 удар из 10)
      if (game.foxes && game.foxes.length > 0) {
        for (let i = 0; i < game.foxes.length; i++) {
          const fox = game.foxes[i];
          if (fox.dead) continue;
          const fHitR = fox.radius + this.radius;
          if (distToSegmentSq(fox.x, fox.y, this.prevX, this.prevY, this.x, this.y) <= fHitR * fHitR) {
            this.dead = true;
            fox.takeHit(this.prevX, this.prevY, game);
            this._splash(this.x, this.y, game, this.dropsPuddle);
            return;
          }
        }
      }

      // Попадание в игрока
      const hitR = player.radius + this.radius;
      if (distToSegmentSq(player.x, player.y, this.prevX, this.prevY, this.x, this.y) <= hitR * hitR) {
        this.dead = true;
        if (player.takeDamage(this.damage, this.prevX, this.prevY, game, 'zombotkin', this.isBossSource)) {
          game.spawnText(player.x, player.y - 34, 'ФУ!!', '#fde047', 19);
        }
        this._splash(this.x, this.y, game, this.dropsPuddle);
        return;
      }

      if (this.life <= 0) {
        this.dead = true;
        this._splash(this.x, this.y, game, this.dropsPuddle);
      }
    }

    _splash(x, y, game, spawnPuddle) {
      NB.sound.playAcidSplash();
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 130;
        game.spawnParticle(x, y, Math.cos(a) * spd, Math.sin(a) * spd, 3.5 + Math.random() * 2.5, i % 2 === 0 ? '#facc15' : '#a3e635', 0.28);
      }
      if (spawnPuddle && game.puddles.length < 10) {
        game.puddles.push(new ToxicPuddle(x, y));
      }
    }
  }

  class ToxicPuddle {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 56;
      this.life = 6.2;
      this.rot = Math.random() * Math.PI;
      this.seed = Math.random() * 10;
      this.dead = false;
    }

    update(dt, player, game) {
      this.life -= dt;
      if (this.life <= 0) {
        this.dead = true;
        return;
      }
      if (player.dashTimer > 0) return;
      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      if (dist <= this.radius + player.radius * 0.45) {
        if (player.takeDamage(NB.CONFIG.ZOMBOTKIN.bossPuddleDamage, this.x, this.y, game, 'zombotkin', true)) {
          NB.sound.playAcidSplash();
        }
      }
    }
  }

  // ===== ОГНЕННЫЙ ШАР И ОЧАГ ПЛАМЕНИ ВЫГОРЕВШЕГО / БОССА «ПЕПЕЛИЩЕ» =====
  class FireballProjectile {
    constructor(x, y, angle, speed, damage, radius, dropsFireZone, isBossSource) {
      this.x = x;
      this.y = y;
      this.prevX = x;
      this.prevY = y;
      this.angle = angle;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.damage = damage;
      this.radius = radius || 10;
      this.dropsFireZone = dropsFireZone !== false;
      this.isBossSource = Boolean(isBossSource);
      this.life = this.isBossSource ? 0.92 : 0.78;
      this.dead = false;
    }

    update(dt, player, arena, game) {
      this.prevX = this.x;
      this.prevY = this.y;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.life -= dt;

      if (Math.random() < 0.72) {
        game.spawnParticle(
          this.x + (Math.random() - 0.5) * 8,
          this.y + (Math.random() - 0.5) * 8,
          -this.vx * 0.14 + (Math.random() - 0.5) * 45,
          -this.vy * 0.14 + (Math.random() - 0.5) * 45,
          4 + Math.random() * 2.5,
          Math.random() < 0.45 ? '#fde047' : '#f97316',
          0.22
        );
      }

      // Столкновение с препятствием или стеной — поджигает место удара!
      if (arena.hitTestPoint(this.x, this.y, this.radius * 0.65)) {
        this.dead = true;
        this._igniteImpact(this.prevX, this.prevY, game);
        return;
      }

      // Попадание в лисицу корсака (-1 удар из 10) + поджог точки
      if (game.foxes && game.foxes.length > 0) {
        for (let i = 0; i < game.foxes.length; i++) {
          const fox = game.foxes[i];
          if (fox.dead) continue;
          const fHitR = fox.radius + this.radius;
          if (distToSegmentSq(fox.x, fox.y, this.prevX, this.prevY, this.x, this.y) <= fHitR * fHitR) {
            this.dead = true;
            fox.takeHit(this.prevX, this.prevY, game);
            this._igniteImpact(this.x, this.y, game);
            return;
          }
        }
      }

      // Попадание в игрока: прямой урон + горение + очаг огня под ногами
      const hitR = player.radius + this.radius;
      if (distToSegmentSq(player.x, player.y, this.prevX, this.prevY, this.x, this.y) <= hitR * hitR) {
        this.dead = true;
        const fCfg = NB.CONFIG.FIREMAN;
        if (player.takeDamage(this.damage, this.prevX, this.prevY, game, 'fireman', this.isBossSource)) {
          player.ignite(this.isBossSource ? fCfg.bossBurnTicks : 2, fCfg.bossBurnDamage);
          game.spawnText(player.x, player.y - 34, '🔥 ОЖОГ!', '#f97316', 20);
        }
        this._igniteImpact(this.x, this.y, game);
        return;
      }

      // На излёте шар также поджигает землю в точке приземления
      if (this.life <= 0) {
        this.dead = true;
        this._igniteImpact(this.x, this.y, game);
      }
    }

    _igniteImpact(x, y, game) {
      for (let i = 0; i < (this.dropsFireZone ? 10 : 6); i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 160;
        game.spawnParticle(x, y, Math.cos(a) * spd, Math.sin(a) * spd, 4 + Math.random() * 3, i % 2 === 0 ? '#ef4444' : '#fde047', 0.3);
      }
      if (this.dropsFireZone && game.fireZones) {
        // Не дублируем очаг слишком плотно в одной и той же точке
        for (let i = 0; i < game.fireZones.length; i++) {
          const fz = game.fireZones[i];
          if (Math.hypot(fz.x - x, fz.y - y) < 34) {
            fz.life = Math.max(fz.life, NB.CONFIG.FIREMAN.bossFireZoneDuration * 0.8);
            return;
          }
        }
        if (game.fireZones.length >= 18) {
          game.fireZones.shift();
        }
        game.fireZones.push(new FireZone(x, y));
      }
    }
  }

  class FireZone {
    constructor(x, y) {
      const fCfg = NB.CONFIG.FIREMAN;
      this.x = x;
      this.y = y;
      this.radius = fCfg.bossFireZoneRadius;
      this.life = fCfg.bossFireZoneDuration;
      this.maxLife = fCfg.bossFireZoneDuration;
      this.rot = Math.random() * Math.PI;
      this.seed = Math.random() * 10;
      this.dead = false;
    }

    update(dt, player, game) {
      this.life -= dt;
      if (this.life <= 0) {
        this.dead = true;
        return;
      }

      if (Math.random() < 0.28) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * this.radius * 0.78;
        const isSmoke = Math.random() < 0.32;
        game.spawnParticle(
          this.x + Math.cos(a) * r,
          this.y + Math.sin(a) * r,
          (Math.random() - 0.5) * 28,
          -45 - Math.random() * 45,
          isSmoke ? (5.5 + Math.random() * 3) : (3.2 + Math.random() * 2),
          isSmoke ? '#334155' : (Math.random() < 0.5 ? '#fde047' : '#f97316'),
          isSmoke ? 0.42 : 0.26
        );
      }

      if (player.dashTimer > 0) return;
      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      if (dist <= this.radius + player.radius * 0.42) {
        const fCfg = NB.CONFIG.FIREMAN;
        if (player.takeDamage(fCfg.bossFireZoneDamage, this.x, this.y, game, 'fireman', true)) {
          player.ignite(2, fCfg.bossBurnDamage);
        }
      }
    }
  }

  // ===== СТЕПНАЯ ЛИСИЦА КОРСАК (СУПЕР-СИЛА ТЁМЫ: 3 ЛИСИЦЫ, КАЖДАЯ ДЕРЖИТ 10 УДАРОВ) =====
  class CorsacFox {
    constructor(x, y, index, ultCfg, dmgScale) {
      this.x = x;
      this.y = y;
      this.radius = 15;
      this.angle = (index / 3) * Math.PI * 2;
      this.walkTime = Math.random() * 10;
      this.maxHits = (ultCfg && ultCfg.foxHits) || 10;
      this.hitsLeft = this.maxHits;
      this.speed = (ultCfg && ultCfg.foxSpeed) || 340;
      this.damage = Math.round(((ultCfg && ultCfg.foxDamage) || 38) * (dmgScale || 1));
      this.attackDelay = (ultCfg && ultCfg.foxAttackCooldown) || 0.55;
      this.invulnTimer = 0.25;
      this.hitFlash = 0;
      this.attackCooldown = 0.12;
      this.biteAnim = 0;
      this.retargetTimer = 0;
      this.target = null;
      this.orbitOffset = (index / 3) * Math.PI * 2;
      this.knockVx = 0;
      this.knockVy = 0;
      this.dead = false;
    }

    _pickRandomTarget(enemies) {
      const alive = [];
      for (let i = 0; i < enemies.length; i++) {
        if (!enemies[i].dead) alive.push(enemies[i]);
      }
      if (alive.length === 0) return null;
      return alive[Math.floor(Math.random() * alive.length)];
    }

    takeHit(fromX, fromY, game) {
      if (this.dead || this.invulnTimer > 0) return false;
      this.hitsLeft -= 1;
      this.invulnTimer = 0.45;
      this.hitFlash = 0.16;

      const dx = this.x - fromX;
      const dy = this.y - fromY;
      const dist = Math.hypot(dx, dy) || 1;
      this.knockVx = (dx / dist) * 210;
      this.knockVy = (dy / dist) * 210;

      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 120;
        game.spawnParticle(this.x, this.y, Math.cos(a) * spd, Math.sin(a) * spd, 3.2, '#f59e0b', 0.22);
      }

      if (this.hitsLeft <= 0) {
        this.dead = true;
        game.spawnText(this.x, this.y - 20, '🦊 УБЕЖАЛ!', '#fbbf24', 15);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          game.spawnParticle(this.x, this.y, Math.cos(a) * 130, Math.sin(a) * 130, 4, '#fde68a', 0.3);
        }
      }
      return true;
    }

    update(dt, player, arena, game) {
      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
      if (this.attackCooldown > 0) this.attackCooldown -= dt;
      if (this.biteAnim > 0) this.biteAnim = Math.max(0, this.biteAnim - dt * 4.5);
      if (this.retargetTimer > 0) this.retargetTimer -= dt;

      if (!this.target || this.target.dead || this.retargetTimer <= 0) {
        this.target = this._pickRandomTarget(game.enemies);
        // Периодически меняет случайную цель, создавая живую суету стаи корсаков
        this.retargetTimer = 2.6 + Math.random() * 2.2;
      }

      const prevX = this.x;
      const prevY = this.y;

      if (this.target && !this.target.dead) {
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;

        this.angle = lerpAngle(this.angle, Math.atan2(dy, dx), dt * 14);

        const stopDist = this.radius + this.target.radius + 4;
        if (dist > stopDist) {
          this.x += (nx * this.speed + this.knockVx) * dt;
          this.y += (ny * this.speed + this.knockVy) * dt;
          this.walkTime += dt;
        } else {
          this.x += this.knockVx * dt;
          this.y += this.knockVy * dt;
          this.walkTime += dt * 0.7;
        }

        // Атака укусом в прыжке
        if (dist <= stopDist + 10 && this.attackCooldown <= 0) {
          this.attackCooldown = this.attackDelay;
          this.biteAnim = 1;
          NB.sound.playFoxBite();
          this.target.takeDamage(this.damage, 165, nx, ny, false, game, true);
          if (Math.random() < 0.35) {
            game.spawnText(this.target.x, this.target.y - 24, 'КЛАЦ!', '#34d399', 15);
          }
          // После серии укусов может перескочить на другого случайного врага
          if (this.target.dead) {
            this.target = this._pickRandomTarget(game.enemies);
          }
        }

        arena.resolveCircle(this);

        // Обход препятствий
        if (dist > stopDist) {
          const moved = Math.hypot(this.x - prevX, this.y - prevY);
          if (moved < this.speed * dt * 0.3) {
            this.x += -ny * this.speed * dt * 0.9;
            this.y += nx * this.speed * dt * 0.9;
            arena.resolveCircle(this);
          }
        }
      } else {
        // Между волнами корсаки кружат вокруг Тёмы
        const oa = game.time * 2.2 + this.orbitOffset;
        const tx = player.x + Math.cos(oa) * 74;
        const ty = player.y + Math.sin(oa) * 74;
        const dx = tx - this.x;
        const dy = ty - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          this.angle = lerpAngle(this.angle, Math.atan2(dy, dx), dt * 12);
          const spd = Math.min(this.speed, dist * 4.5);
          this.x += (dx / dist) * spd * dt;
          this.y += (dy / dist) * spd * dt;
          this.walkTime += dt * 0.85;
        }
        arena.resolveCircle(this);
      }

      const damp = Math.exp(-10 * dt);
      this.knockVx *= damp;
      this.knockVy *= damp;

      // Враги при контакте наносят корсаку ровно 1 удар (из 10)
      if (this.invulnTimer <= 0) {
        for (let i = 0; i < game.enemies.length; i++) {
          const e = game.enemies[i];
          if (e.dead) continue;
          const d = Math.hypot(e.x - this.x, e.y - this.y);
          if (d <= this.radius + e.radius + 5) {
            this.takeHit(e.x, e.y, game);
            break;
          }
        }
      }
    }
  }

  // ===== КОНУСНЫЙ РАЗРЯД ШОКЕРА (ШМЕЛЬ) =====
  class TaserConeEffect {
    constructor(x, y, angle, range, halfAngle) {
      this.x = x;
      this.y = y;
      this.angle = angle;
      this.range = range || 220;
      this.halfAngle = halfAngle || 0.46;
      this.maxLife = 0.16;
      this.life = 0.16;
      this.dead = false;
      this.bolts = [];

      const count = 5;
      for (let b = 0; b < count; b++) {
        const pts = [];
        const baseA = ((b / (count - 1)) - 0.5) * (this.halfAngle * 1.7);
        const segs = 4;
        for (let s = 1; s <= segs; s++) {
          const r = (s / segs) * this.range;
          const jitterA = baseA + (Math.random() - 0.5) * 0.22;
          pts.push({
            x: Math.cos(jitterA) * r,
            y: Math.sin(jitterA) * r
          });
        }
        this.bolts.push(pts);
      }
    }

    update(dt) {
      this.life -= dt;
      if (this.life <= 0) this.dead = true;
    }
  }

  // ===== РОЙ ДРОНОВ-ШМЕЛЕЙ (БАРЬЕР ОТ СНАРЯДОВ + УРОН В БЛИЖНЕМ БОЮ) =====
  class DroneSwarm {
    constructor(player, ultCfg, dmgScale) {
      this.x = player.x;
      this.y = player.y;
      this.droneCount = (ultCfg && ultCfg.droneCount) || 6;
      this.barrierRadius = (ultCfg && ultCfg.barrierRadius) || 92;
      this.damage = Math.round(((ultCfg && ultCfg.droneDamage) || 28) * (dmgScale || 1));
      this.orbitAngle = 0;
      this.zapTimer = 0.08;
      this.dead = false;
    }

    update(dt, player, game) {
      if (!player || player.ultActiveTimer <= 0) {
        this.dead = true;
        return;
      }
      this.x = player.x;
      this.y = player.y;
      this.orbitAngle += dt * 4.4;
      this.zapTimer -= dt;

      // 1. Защитный барьер перехватывает все дальние атаки (плевки, огненные шары)
      const interceptR = this.barrierRadius + 14;
      const interceptProjectiles = function (arr) {
        for (let i = arr.length - 1; i >= 0; i--) {
          const p = arr[i];
          if (p.dead) continue;
          const d = Math.hypot(p.x - player.x, p.y - player.y);
          if (d <= interceptR + (p.radius || 8)) {
            p.dead = true;
            NB.sound.playDroneBlock();
            for (let k = 0; k < 6; k++) {
              const a = Math.random() * Math.PI * 2;
              const spd = 70 + Math.random() * 140;
              game.spawnParticle(p.x, p.y, Math.cos(a) * spd, Math.sin(a) * spd, 3, k % 2 === 0 ? '#38bdf8' : '#facc15', 0.22);
            }
            if (Math.random() < 0.4) {
              game.spawnText(p.x, p.y - 16, '🐝 БЛОК!', '#38bdf8', 15);
            }
          }
        }
      };
      interceptProjectiles(game.spits);
      interceptProjectiles(game.fireballs);

      // 2. Разряд тока по всем врагам в радиусе ближнего боя роя
      if (this.zapTimer <= 0) {
        this.zapTimer = 0.32;
        const meleeR = this.barrierRadius + 16;
        for (let i = 0; i < game.enemies.length; i++) {
          const e = game.enemies[i];
          if (e.dead) continue;
          const dx = e.x - this.x;
          const dy = e.y - this.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist <= meleeR + e.radius) {
            e.takeDamage(this.damage, 240, dx / dist, dy / dist, false, game, true);
            for (let k = 0; k < 4; k++) {
              const a = Math.random() * Math.PI * 2;
              game.spawnParticle(e.x, e.y, Math.cos(a) * 110, Math.sin(a) * 110, 3, '#facc15', 0.2);
            }
          }
        }
      }
    }
  }

  // ===== НЕКТО: ПАДЕНИЕ СВЕРХУ И СВЕТЛЫЙ ИМПУЛЬС ВТОРОГО ШАНСА =====
  class NektoDropEffect {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.dropZ = 340;
      this.dropDuration = 0.36;
      this.elapsed = 0;
      this.maxLife = 2.45;
      this.life = 2.45;
      this.waveTriggered = false;
      this.waveRadius = 28;
      this.pushedSet = new Set();
      this.dead = false;
    }

    update(dt, arena, game) {
      this.elapsed += dt;
      this.life -= dt;
      if (this.life <= 0) {
        this.dead = true;
        return;
      }

      if (this.elapsed < this.dropDuration) {
        const p = this.elapsed / this.dropDuration;
        this.dropZ = 340 * (1 - p * p);
        return;
      }

      this.dropZ = 0;
      if (!this.waveTriggered) {
        this.waveTriggered = true;
        this._triggerImpulse(arena, game);
      }
      this.waveRadius = Math.min(1350, this.waveRadius + dt * 1350);
    }

    _triggerImpulse(arena, game) {
      game.addShake(18);
      // Яркие светлые частицы вокруг места приземления Некто
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const spd = 160 + Math.random() * 260;
        game.spawnParticle(this.x, this.y, Math.cos(a) * spd, Math.sin(a) * spd, 5, i % 2 === 0 ? '#ffffff' : '#fef08a', 0.55);
      }

      // Отбрасываем всех врагов к краям карты светлым импульсом энергии
      const margin = arena.wall + 48;
      for (let i = 0; i < game.enemies.length; i++) {
        const e = game.enemies[i];
        if (e.dead || this.pushedSet.has(e)) continue;
        this.pushedSet.add(e);

        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const dist = Math.hypot(dx, dy);
        const nx = dist > 0.1 ? dx / dist : Math.cos((i / Math.max(1, game.enemies.length)) * Math.PI * 2);
        const ny = dist > 0.1 ? dy / dist : Math.sin((i / Math.max(1, game.enemies.length)) * Math.PI * 2);

        // Мгновенный сдвиг к периферии + мощный импульс и кратковременный стан на восстановление
        const edgeDist = Math.max(dist, 680);
        e.x = Math.max(margin, Math.min(arena.width - margin, this.x + nx * edgeDist));
        e.y = Math.max(margin, Math.min(arena.height - margin, this.y + ny * edgeDist));
        arena.resolveCircle(e);
        e.knockVx = nx * 720;
        e.knockVy = ny * 720;
        e.state = 'chase';
        e.applyStun(1.4);
      }
    }
  }

  NB.Entities = {
    Player: Player,
    Bullet: Bullet,
    Enemy: Enemy,
    ShellCasing: ShellCasing,
    Particle: Particle,
    FloatingText: FloatingText,
    Pickup: Pickup,
    PieProjectile: PieProjectile,
    BmwCar: BmwCar,
    ScreamWave: ScreamWave,
    SpitProjectile: SpitProjectile,
    ToxicPuddle: ToxicPuddle,
    FireballProjectile: FireballProjectile,
    FireZone: FireZone,
    CorsacFox: CorsacFox,
    TaserConeEffect: TaserConeEffect,
    DroneSwarm: DroneSwarm,
    NektoDropEffect: NektoDropEffect,
    distToSegmentSq: distToSegmentSq
  };
})(window.NightBrawl = window.NightBrawl || {});
