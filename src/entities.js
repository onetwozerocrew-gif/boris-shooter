(function (NB) {
  'use strict';

  function lerpAngle(current, target, factor) {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * Math.min(1, factor);
  }

  // ===== ИГРОК =====
  class Player {
    constructor(charId, x, y) {
      const cfg = NB.CONFIG.CHARACTERS[charId] || NB.CONFIG.CHARACTERS.andrey;
      this.id = cfg.id;
      this.cfg = cfg;
      this.x = x;
      this.y = y;
      this.radius = cfg.radius;
      this.angle = 0;
      this.lightAngle = 0;

      this.maxHp = cfg.maxHp;
      this.hp = cfg.maxHp;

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
      if (stickLen > 0.08) {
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

      // Прицеливание: правый стик на телефоне или курсор мыши на ПК
      if (input.useTouch) {
        if (input.aimActive) {
          this.angle = input.aimAngle;
        } else if (Math.hypot(mx, my) > 0.2) {
          this.angle = lerpAngle(this.angle, Math.atan2(my, mx), dt * 6);
        }
      } else {
        const zoom = game.zoom || 1;
        const worldMouseX = input.mouseX / zoom + camera.x;
        const worldMouseY = input.mouseY / zoom + camera.y;
        this.angle = Math.atan2(worldMouseY - this.y, worldMouseX - this.x);
      }
      this.lightAngle = lerpAngle(this.lightAngle, this.angle, dt * 15);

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
        sideOffset = 2;
        forwardOffset = 35;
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
      this.muzzleTimer = NB.CONFIG.LIGHTING.muzzleDuration;

      for (let i = 0; i < w.pellets; i++) {
        const spreadOffset = (Math.random() - 0.5) * w.spread;
        const shotAngle = this.angle + spreadOffset;
        const isCrit = Math.random() < w.critChance;
        const dmg = Math.round(w.damage * (isCrit ? w.critMult : 1));
        const speedJitter = w.pellets > 1 ? 0.9 + Math.random() * 0.2 : 1;

        game.bullets.push(new Bullet(
          mx,
          my,
          Math.cos(shotAngle) * w.bulletSpeed * speedJitter,
          Math.sin(shotAngle) * w.bulletSpeed * speedJitter,
          dmg,
          isCrit,
          w.knockback,
          w.bulletRadius,
          isCrit ? '#fde047' : '#fb923c'
        ));
      }

      // Вылет гильзы в сторону
      const ejectAngle = this.angle + Math.PI * 0.52 + (Math.random() - 0.5) * 0.4;
      const ejectSpeed = 85 + Math.random() * 75;
      game.shells.push(new ShellCasing(
        this.x + cos * 12 + perpX * (sideOffset * 0.5),
        this.y + sin * 12 + perpY * (sideOffset * 0.5),
        Math.cos(ejectAngle) * ejectSpeed,
        Math.sin(ejectAngle) * ejectSpeed,
        w.shellColor
      ));

      // Искры у дула
      for (let i = 0; i < (w.pellets > 1 ? 7 : 3); i++) {
        const a = this.angle + (Math.random() - 0.5) * 0.85;
        const spd = 120 + Math.random() * 210;
        game.spawnParticle(mx, my, Math.cos(a) * spd, Math.sin(a) * spd, 2.5 + Math.random() * 2.5, '#fef08a', 0.14);
      }

      game.addShake(w.screenShake);
      NB.sound.playShoot(w.sound);

      if (!isInf && this.ammo <= 0) {
        this.startReload();
      }
    }

    takeDamage(amount, fromX, fromY, game) {
      if (this.invulnTimer > 0) return false;
      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = 0.52;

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

  // ===== ПУЛЯ =====
  class Bullet {
    constructor(x, y, vx, vy, damage, isCrit, knockback, radius, color) {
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
      this.life = 1.1;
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
          game.spawnParticle(this.prevX, this.prevY, Math.cos(a) * spd, Math.sin(a) * spd, 2.5, '#fde047', 0.16);
        }
      }
    }

    draw(ctx) {
      ctx.save();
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

  // ===== ПРОТИВНИК: БОКСЁР БОРИС И БОСС-БОРИС =====
  class Enemy {
    constructor(x, y, wave, isBoss, bossEncounter) {
      const cfg = NB.CONFIG.ENEMY;
      this.x = x;
      this.y = y;
      this.isBoss = Boolean(isBoss);
      this.radius = this.isBoss ? cfg.bossRadius : cfg.radius;

      if (this.isBoss) {
        this.maxHp = Math.round(cfg.bossBaseHp + (bossEncounter - 1) * cfg.bossHpPerEncounter);
        this.speed = Math.min(230, cfg.bossBaseSpeed + (bossEncounter - 1) * 12);
        this.damage = Math.round(cfg.bossDamage + (bossEncounter - 1) * 4);
        this.scoreValue = cfg.bossScore;
      } else {
        this.maxHp = Math.round(cfg.baseHp + (wave - 1) * cfg.hpPerWave);
        this.speed = Math.min(cfg.maxSpeed, cfg.baseSpeed + (wave - 1) * cfg.speedPerWave + Math.random() * 16);
        this.damage = Math.round(cfg.baseDamage + (wave - 1) * cfg.damagePerWave);
        this.scoreValue = cfg.score;
      }

      this.hp = this.maxHp;
      this.angle = 0;
      this.walkTime = Math.random() * 10;
      this.hitFlash = 0;

      this.knockVx = 0;
      this.knockVy = 0;

      // Боксёрские выпады и серия рывков босса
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
      this.dead = false;
    }

    update(dt, player, arena, game) {
      const cfg = NB.CONFIG.ENEMY;

      if (this.hitFlash > 0) this.hitFlash -= dt;
      if (this.lungeCooldown > 0) this.lungeCooldown -= dt;
      if (this.attackCooldown > 0) this.attackCooldown -= dt;
      if (this.punchAnim > 0) this.punchAnim = Math.max(0, this.punchAnim - dt * 4.2);

      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      const prevX = this.x;
      const prevY = this.y;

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

        if (player.takeDamage(this.damage, this.x, this.y, game)) {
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

    takeDamage(dmg, knockback, dirX, dirY, isCrit, game) {
      this.hp -= dmg;
      this.hitFlash = 0.1;

      const kbScale = this.isBoss ? 0.32 : 1.0;
      this.knockVx += dirX * knockback * kbScale;
      this.knockVy += dirY * knockback * kbScale;

      NB.sound.playHit(isCrit);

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
        game.onEnemyKilled(this);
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

  NB.Entities = {
    Player: Player,
    Bullet: Bullet,
    Enemy: Enemy,
    ShellCasing: ShellCasing,
    Particle: Particle,
    FloatingText: FloatingText,
    Pickup: Pickup
  };
})(window.NightBrawl = window.NightBrawl || {});
