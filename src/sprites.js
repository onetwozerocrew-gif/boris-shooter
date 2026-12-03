(function (NB) {
  'use strict';

  // Детализированные мультяшные top-down спрайты с чётким чёрным контуром (Brawl Stars / комикс)
  const OUTLINE = '#0b0d14';

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function drawShadow(ctx, rx, ry) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-2, 4, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFeet(ctx, walkPhase, moving, leftColor, rightColor, shoeLen) {
    const stride = moving ? Math.sin(walkPhase) * 9 : 0;
    const w = shoeLen || 11;

    ctx.lineWidth = 2.6;
    ctx.strokeStyle = OUTLINE;

    // Левая нога
    ctx.fillStyle = leftColor;
    drawRoundedRect(ctx, -4 + stride, -15, w, 7.5, 3.5);
    ctx.fill();
    ctx.stroke();

    // Правая нога
    ctx.fillStyle = rightColor || leftColor;
    drawRoundedRect(ctx, -4 - stride, 7.5, w, 7.5, 3.5);
    ctx.fill();
    ctx.stroke();
  }

  // ===== АНДРЕЙ: длинный чёрный дутый пуховик, серьёзное лицо, помповый дробовик =====
  function drawAndrey(ctx, p) {
    const walk = p.walkTime * 11;
    const moving = p.isMoving;
    const recoil = p.recoilOffset;

    drawShadow(ctx, 25, 22);
    drawFeet(ctx, walk, moving, '#1f2937', '#1f2937', 12);

    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;

    // Подол длинного пуховика сзади
    ctx.fillStyle = '#181a20';
    drawRoundedRect(ctx, -23, -18, 22, 36, 9);
    ctx.fill();
    ctx.stroke();

    // Дутый объёмный торс пуховика (широкие плечи "танка")
    ctx.fillStyle = '#1f232c';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 17, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Простёжка пуховика и блики, чтобы читался в темноте
    ctx.strokeStyle = '#363d4d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(10, -14);
    ctx.moveTo(-16, 0);
    ctx.lineTo(12, 0);
    ctx.moveTo(-14, 14);
    ctx.lineTo(10, 14);
    ctx.stroke();

    // Капюшон / высокий воротник сзади шеи
    ctx.fillStyle = '#14161c';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-11, 0, 8, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Руки в чёрных рукавах пуховика, держат помповый дробовик
    const gunX = 12 - recoil;
    ctx.fillStyle = '#252a35';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;

    // Левая рука (на цевье)
    drawRoundedRect(ctx, 3 - recoil * 0.6, -18, 19, 8.5, 4);
    ctx.fill();
    ctx.stroke();

    // Правая рука (на рукояти)
    drawRoundedRect(ctx, 0 - recoil * 0.4, 9.5, 16, 8.5, 4);
    ctx.fill();
    ctx.stroke();

    // Помповый дробовик (мощный и мультяшный)
    ctx.save();
    ctx.translate(gunX, 4);
    // Приклад
    ctx.fillStyle = '#7c4a26';
    drawRoundedRect(ctx, -10, -3.5, 13, 7, 2.5);
    ctx.fill();
    ctx.stroke();
    // Ствольная коробка и длинный ствол
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, 1, -4, 28, 7.5, 2.5);
    ctx.fill();
    ctx.stroke();
    // Металлический блик на стволе
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(4, -2.5, 22, 2);
    // Цевьё (помпа)
    ctx.fillStyle = '#92400e';
    drawRoundedRect(ctx, 12, -5, 10, 9.5, 2.5);
    ctx.fill();
    ctx.stroke();
    // Дуло
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(27, -3.5, 4, 6.5);
    ctx.restore();

    // Кисти рук
    ctx.fillStyle = '#f2c1a0';
    ctx.beginPath();
    ctx.arc(21 - recoil, 1, 4.3, 0, Math.PI * 2);
    ctx.arc(13 - recoil * 0.5, 9, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Голова: чуть массивная, с максимально серьёзным выражением
    ctx.fillStyle = '#f3c3a2';
    ctx.beginPath();
    ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Короткие тёмно-русые волосы (вид сверху, чёлка чуть набок)
    ctx.fillStyle = '#5c4636';
    ctx.beginPath();
    ctx.arc(-2.5, 0, 11.4, Math.PI * 0.36, Math.PI * 1.64);
    ctx.quadraticCurveTo(6, -6, 7.5, -2);
    ctx.quadraticCurveTo(5, 4, 2.5, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Блик на волосах
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(-4, -3.5, 4.5, 2.2, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Невозмутимые тяжёлые брови и серьёзный взгляд
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(7.8, -3.8, 1.5, 0, Math.PI * 2);
    ctx.arc(7.8, 3.8, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2b20';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6.2, -6.4);
    ctx.lineTo(8.8, -1.5);
    ctx.moveTo(6.2, 6.4);
    ctx.lineTo(8.8, 1.5);
    ctx.stroke();
  }

  // ===== ПАША: коричневый вязаный свитер с молнией, белая футболка, джинсы, белые кеды, ПП =====
  function drawPasha(ctx, p) {
    const walk = p.walkTime * 13;
    const moving = p.isMoving;
    const recoil = p.recoilOffset;

    drawShadow(ctx, 22, 20);
    // Яркие белые кеды с тёмно-синим отворотом джинсов
    drawFeet(ctx, walk, moving, '#f8fafc', '#f8fafc', 11.5);

    ctx.lineWidth = 2.9;
    ctx.strokeStyle = OUTLINE;

    // Вязаный коричнево-тауповый объёмный свитер
    ctx.fillStyle = '#8b7467';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 15.5, 20.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Вязаная фактура (аккуратные светлые и тёмные полоски)
    ctx.strokeStyle = '#6d594e';
    ctx.lineWidth = 1.6;
    for (let y = -13; y <= 13; y += 5) {
      ctx.beginPath();
      ctx.moveTo(-12, y);
      ctx.lineTo(10, y);
      ctx.stroke();
    }

    // Белая футболка в вырезе воротника и серебристая молния
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, -5.5);
    ctx.lineTo(16, 0);
    ctx.lineTo(11, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Колечко молнии
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(14.5, 0, 2.2, 0, Math.PI * 2);
    ctx.stroke();

    // Рукава свитера
    ctx.fillStyle = '#998072';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, 3 - recoil * 0.5, -16.5, 17, 8, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 2 - recoil * 0.5, 8.5, 16, 8, 4);
    ctx.fill();
    ctx.stroke();

    // Автомат АК-47 (деревянный приклад и цевьё, изогнутый рожок, длинный ствол с мушкой)
    ctx.save();
    ctx.translate(11 - recoil, 3);
    // Деревянный приклад
    ctx.fillStyle = '#92400e';
    drawRoundedRect(ctx, -10, -3, 12, 6, 2);
    ctx.fill();
    ctx.stroke();
    // Изогнутый чёрный магазин (рожок) чуть сбоку
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(9, 2);
    ctx.quadraticCurveTo(13, 10, 18, 12);
    ctx.lineTo(14, 14);
    ctx.quadraticCurveTo(8, 11, 5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Стальная ствольная коробка
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, 1, -3.8, 15, 7, 2);
    ctx.fill();
    ctx.stroke();
    // Деревянное цевьё
    ctx.fillStyle = '#b45309';
    drawRoundedRect(ctx, 15, -3.5, 10, 6.5, 1.8);
    ctx.fill();
    ctx.stroke();
    // Длинный ствол и газовая трубка с мушкой
    ctx.fillStyle = '#64748b';
    drawRoundedRect(ctx, 24, -2.2, 11, 4, 1.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(3, -2, 11, 1.5);
    ctx.restore();

    // Кисти рук
    ctx.fillStyle = '#f4c5a5';
    ctx.beginPath();
    ctx.arc(24 - recoil, 1, 4, 0, Math.PI * 2);
    ctx.arc(15 - recoil * 0.6, 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Голова
    ctx.fillStyle = '#f5c7a7';
    ctx.beginPath();
    ctx.arc(0, 0, 11.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Аккуратная тёмно-коричневая причёска с пробором
    ctx.fillStyle = '#33251d';
    ctx.beginPath();
    ctx.arc(-2.5, 0, 10.8, Math.PI * 0.34, Math.PI * 1.66);
    ctx.quadraticCurveTo(5, -7, 6.5, -1);
    ctx.quadraticCurveTo(4, 6, 2, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Дружелюбные глаза и лёгкая улыбка
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(7.2, -3.5, 1.45, 0, Math.PI * 2);
    ctx.arc(7.2, 3.5, 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7c4a3a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(8.3, 0, 2.5, -0.7, 0.7);
    ctx.stroke();
  }

  // ===== ЛЁХА: оверсайз тёмно-коричневый костюм в полоску, клетчатая рубашка, золотая цепь, два пистолета =====
  function drawLekha(ctx, p) {
    const walk = p.walkTime * 12;
    const moving = p.isMoving;
    const recoilL = p.dualSide === 0 ? p.recoilOffset : 0;
    const recoilR = p.dualSide === 1 ? p.recoilOffset : 0;

    drawShadow(ctx, 23, 21);
    // Чёрные классические туфли
    drawFeet(ctx, walk, moving, '#111318', '#111318', 12.5);

    ctx.lineWidth = 2.9;
    ctx.strokeStyle = OUTLINE;

    // Широкий квадратный пиджак оверсайз
    ctx.fillStyle = '#473a3b';
    drawRoundedRect(ctx, -16, -21, 28, 42, 8);
    ctx.fill();
    ctx.stroke();

    // Тонкая костюмная полоска
    ctx.strokeStyle = 'rgba(226, 212, 214, 0.28)';
    ctx.lineWidth = 1.2;
    for (let y = -16; y <= 16; y += 5.3) {
      ctx.beginPath();
      ctx.moveTo(-14, y);
      ctx.lineTo(10, y);
      ctx.stroke();
    }

    // Сине-белая клетчатая рубашка в вырезе пиджака
    ctx.fillStyle = '#dbeafe';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.lineTo(15.5, 0);
    ctx.lineTo(8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(10, -5);
    ctx.lineTo(10, 5);
    ctx.moveTo(8, 0);
    ctx.lineTo(14.5, 0);
    ctx.stroke();

    // Массивная золотая цепь на шее (ярко сверкает!)
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(6.5, 0, 7.5, -0.95, 0.95);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(7, 0, 7.2, -0.75, 0.75);
    ctx.stroke();

    // Рукава пиджака с двумя пистолетами по бокам
    ctx.fillStyle = '#4f4042';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;

    // Левая рука + пистолет
    drawRoundedRect(ctx, 2 - recoilL * 0.5, -19.5, 17, 7.5, 3.5);
    ctx.fill();
    ctx.stroke();

    // Правая рука + пистолет
    drawRoundedRect(ctx, 2 - recoilR * 0.5, 12, 17, 7.5, 3.5);
    ctx.fill();
    ctx.stroke();

    // Два хромированных пистолета
    drawPistol(ctx, 17 - recoilL, -15.8);
    drawPistol(ctx, 17 - recoilR, 15.8);

    // Кисти рук
    ctx.fillStyle = '#f4c5a8';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(19 - recoilL, -15.8, 3.8, 0, Math.PI * 2);
    ctx.arc(19 - recoilR, 15.8, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Узкая голова Лёхи
    ctx.fillStyle = '#f4c5a8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11.4, 10.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Короткая стрижка с прямой чёлкой
    ctx.fillStyle = '#6e5543';
    ctx.beginPath();
    ctx.arc(-2, 0, 10.6, Math.PI * 0.42, Math.PI * 1.58);
    ctx.lineTo(6.2, -7.2);
    ctx.lineTo(6.2, 7.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Прищуренные хитрые глаза
    ctx.fillStyle = '#111827';
    ctx.fillRect(6.8, -4.5, 2.5, 1.8);
    ctx.fillRect(6.8, 2.7, 2.5, 1.8);
  }

  function drawPistol(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.3;
    drawRoundedRect(ctx, 0, -3, 15, 6, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(2, -1.8, 10, 1.6);
    ctx.restore();
  }

  // ===== БОКСЁР БОРИС И БОСС-БОРИС: чёрная олимпийка, зелёное поло, крупные ярко-красные боксёрские перчатки =====
  function drawBoris(ctx, e, visibility) {
    const scale = e.isBoss ? 1.44 : 1.0;
    const walk = e.walkTime * (e.isBoss ? 10 : 12);
    const punch = e.punchAnim; // 0..1 выпад рукой
    const windup = e.state === 'windup' ? Math.sin(e.stateTimer * 30) * 3 : 0;

    ctx.save();
    ctx.scale(scale, scale);

    // Красная пульсирующая аура у Босса-Бориса (видна даже в темноте!)
    if (e.isBoss) {
      const pulse = 0.72 + Math.sin(e.walkTime * 6) * 0.25;
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 44);
      grad.addColorStop(0, 'rgba(239, 68, 68, ' + (0.42 * pulse) + ')');
      grad.addColorStop(0.65, 'rgba(220, 38, 38, ' + (0.22 * pulse) + ')');
      grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
    }

    // Если Борис на границе темноты — показываем только жутковатый силуэт, глаза и красные перчатки
    if (visibility < 0.28 && !e.isBoss) {
      const edgeAlpha = Math.max(0, (visibility - 0.06) / 0.22);
      if (edgeAlpha <= 0.02) {
        ctx.restore();
        return;
      }
      ctx.globalAlpha = edgeAlpha * 0.85;
      ctx.fillStyle = '#090b12';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 23, 0, 0, Math.PI * 2);
      ctx.fill();

      // Едва заметный блеск красных перчаток и глаз в полутьме
      ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.beginPath();
      ctx.ellipse(18, -14, 9, 7.5, 0, 0, Math.PI * 2);
      ctx.ellipse(18, 14, 9, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.arc(8, -3.5, 1.5, 0, Math.PI * 2);
      ctx.arc(8, 3.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Плавное проявление при входе в луч фонаря
    if (!e.isBoss && visibility < 0.65) {
      ctx.globalAlpha = 0.55 + ((visibility - 0.28) / 0.37) * 0.45;
    }

    drawShadow(ctx, 25, 23);

    // Светлые кроссовки с полосками
    drawFeet(ctx, walk, true, '#e5e7eb', '#e5e7eb', 12);

    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;

    // Широкие плечи — расстёгнутая чёрная спортивная толстовка/олимпийка
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#181b22';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 17, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Зелёное поло спереди под расстёгнутой олимпийкой
    ctx.fillStyle = e.hitFlash > 0 ? '#bbf7d0' : '#2f7a59';
    ctx.beginPath();
    ctx.moveTo(2, -10.5);
    ctx.quadraticCurveTo(15, -8, 15.5, 0);
    ctx.quadraticCurveTo(15, 8, 2, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Воротник/молния олимпийки
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(3, -11.5);
    ctx.lineTo(14, -7.5);
    ctx.moveTo(3, 11.5);
    ctx.lineTo(14, 7.5);
    ctx.stroke();

    // Анимация рук в боксёрской стойке и при ударе
    const guardBob = Math.sin(walk * 1.1) * 3.5;
    const leftPunch = e.punchSide === 0 ? Math.sin(punch * Math.PI) * 16 : 0;
    const rightPunch = e.punchSide === 1 ? Math.sin(punch * Math.PI) * 16 : 0;
    const pullback = e.state === 'windup' ? -6 : 0;

    // Чёрные рукава олимпийки
    ctx.fillStyle = e.hitFlash > 0 ? '#f8fafc' : '#222732';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    drawRoundedRect(ctx, 2 + pullback + leftPunch * 0.5, -22.5, 16, 8.5, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 2 + pullback + rightPunch * 0.5, 14, 16, 8.5, 4);
    ctx.fill();
    ctx.stroke();

    // КРУПНЫЕ ЯРКО-КРАСНЫЕ БОКСЁРСКИЕ ПЕРЧАТКИ (главная фишка Бориса!)
    drawBoxingGlove(ctx, 20 + pullback + guardBob + leftPunch + windup, -15.5, -0.18, e.isBoss);
    drawBoxingGlove(ctx, 20 + pullback - guardBob + rightPunch - windup, 15.5, 0.18, e.isBoss);

    // Голова Бориса: крепкая, короткий ёжик
    ctx.fillStyle = e.hitFlash > 0 ? '#ffe4e6' : '#efb898';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.9;
    ctx.beginPath();
    ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Очень короткая стрижка "ёжик"
    ctx.fillStyle = '#3f3f46';
    ctx.beginPath();
    ctx.arc(-2.5, 0, 11.2, Math.PI * 0.35, Math.PI * 1.65);
    ctx.quadraticCurveTo(3.5, 0, 4.5, 9.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Суровые нахмуренные брови и сосредоточенный взгляд
    ctx.fillStyle = e.isBoss ? '#ef4444' : '#111827';
    ctx.beginPath();
    ctx.arc(7.6, -3.7, e.isBoss ? 2.1 : 1.6, 0, Math.PI * 2);
    ctx.arc(7.6, 3.7, e.isBoss ? 2.1 : 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(5.8, -6.8);
    ctx.lineTo(9.2, -1.4);
    ctx.moveTo(5.8, 6.8);
    ctx.lineTo(9.2, 1.4);
    ctx.stroke();

    // Индикатор замаха перед рывком
    if (e.state === 'windup') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 28, -0.7, 0.7);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBoxingGlove(ctx, x, y, rot, isBoss) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;

    // Белая боксёрская манжета
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, -10, -5.5, 7, 11, 2);
    ctx.fill();
    ctx.stroke();

    // Объёмная ярко-красная перчатка
    ctx.fillStyle = isBoss ? '#ff1f3d' : '#ef233c';
    ctx.beginPath();
    ctx.ellipse(3.5, 0, 10.5, 8.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Выступ большого пальца
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(2, y < 0 ? 7.2 : -7.2, 4.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Сочный комиксный блик на коже перчатки
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(5, -2.8, 4.2, 2.2, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ===== БОНУСЫ НА ПОЛУ АРЕНЫ =====
  function drawPickup(ctx, item, time) {
    const bob = Math.sin(time * 5 + item.seed) * 3;
    const pulse = 1 + Math.sin(time * 7 + item.seed) * 0.08;
    const blinking = item.life < 3.5 && Math.floor(time * 10) % 2 === 0;
    if (blinking) return;

    ctx.save();
    ctx.translate(item.x, item.y + bob);
    ctx.scale(pulse, pulse);

    // Мягкое свечение
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    grad.addColorStop(0, item.meta.glow);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Подложка жетона с чёрным контуром
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = item.meta.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;

    if (item.type === 'medkit') {
      // Аптечка: яркий зелёный крест
      ctx.fillStyle = '#22c55e';
      drawRoundedRect(ctx, -4, -10, 8, 20, 2);
      ctx.fill();
      drawRoundedRect(ctx, -10, -4, 20, 8, 2);
      ctx.fill();
    } else if (item.type === 'speed') {
      // Молния ускорения
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(2, -11);
      ctx.lineTo(-8, 1);
      ctx.lineTo(-1, 1);
      ctx.lineTo(-3, 11);
      ctx.lineTo(8, -1);
      ctx.lineTo(1, -1);
      ctx.closePath();
      ctx.fill();
    } else if (item.type === 'infiniteAmmo') {
      // Символ бесконечности / золотые патроны
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-4.8, 0, 4.6, 0, Math.PI * 2);
      ctx.arc(4.8, 0, 4.6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item.type === 'superLight') {
      // Фонарик / луч солнца
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 7.5, Math.sin(a) * 7.5);
        ctx.lineTo(Math.cos(a) * 11.5, Math.sin(a) * 11.5);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // ===== ВСПЫШКА ВЫСТРЕЛА =====
  function drawMuzzleFlash(ctx, x, y, angle, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(14, -12);
    ctx.lineTo(11, -4);
    ctx.lineTo(28, 0);
    ctx.lineTo(11, 4);
    ctx.lineTo(14, 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10, -6);
    ctx.lineTo(20, 0);
    ctx.lineTo(10, 6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // ===== ТЁМА (ЖИТЕЛЬ СТЕПЕЙ): серая футболка, степной жилет, колчан со стрелами, изогнутый лук =====
  function drawTema(ctx, p) {
    const walk = p.walkTime * 12.5;
    const moving = p.isMoving;
    const drawBack = Math.min(6, p.recoilOffset * 0.75);

    drawShadow(ctx, 22, 20);
    // Степные кожаные сапоги
    drawFeet(ctx, walk, moving, '#5c3d28', '#5c3d28', 11.5);

    ctx.lineWidth = 2.8;
    ctx.strokeStyle = OUTLINE;

    // Колчан со стрелами за спиной
    ctx.save();
    ctx.translate(-14, -8);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, -6, -5, 13, 10, 3);
    ctx.fill();
    ctx.stroke();
    // Яркое оперение стрел торчит из колчана
    ctx.fillStyle = '#34d399';
    ctx.fillRect(-9, -4, 4, 2.5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-10, -1, 5, 2.5);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(-9, 2, 4, 2.5);
    ctx.restore();

    // Крепкий торс в светло-серой футболке и степном песочно-кожаном жилете
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 15.5, 20.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Степной жилет с кожаным орнаментом
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 13, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Изумрудная степная тесьма на плечах жилета
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.lineTo(6, -13);
    ctx.moveTo(-6, 15);
    ctx.lineTo(6, 13);
    ctx.stroke();

    // Руки: левая вытянута вперёд держит лук, правая натягивает тетиву
    ctx.fillStyle = '#f2c1a0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, 4, -14.5, 19, 7.5, 3.8);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 2 - drawBack * 0.7, 7, 15, 7.5, 3.8);
    ctx.fill();
    ctx.stroke();

    // Изогнутый деревянный степной лук с тетивой
    ctx.save();
    ctx.translate(18, 0);
    // Тетива
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2, -20);
    ctx.lineTo(-4 - drawBack, 0);
    ctx.lineTo(2, 20);
    ctx.stroke();

    // Плечи лука (рекурсивная степная форма)
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -20);
    ctx.quadraticCurveTo(14, -10, 10, 0);
    ctx.quadraticCurveTo(14, 10, 2, 20);
    ctx.stroke();

    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(2, -20);
    ctx.quadraticCurveTo(14, -10, 10, 0);
    ctx.quadraticCurveTo(14, 10, 2, 20);
    ctx.stroke();

    // Стрела на тетиве (пока не перезаряжается)
    if (!p.reloading && p.ammo > 0) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-4 - drawBack, 0);
      ctx.lineTo(18 - drawBack * 0.5, 0);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(22 - drawBack * 0.5, 0);
      ctx.lineTo(15 - drawBack * 0.5, -3.5);
      ctx.lineTo(15 - drawBack * 0.5, 3.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Голова Тёмы: крепкая, короткий тёмный ёжик с характерной линией лба
    ctx.fillStyle = '#f3c3a2';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 11.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Короткий ёжик
    ctx.fillStyle = '#4a3a2c';
    ctx.beginPath();
    ctx.arc(-2.5, 0, 10.9, Math.PI * 0.36, Math.PI * 1.64);
    ctx.quadraticCurveTo(3.8, -4.5, 4.5, 0);
    ctx.quadraticCurveTo(3.8, 4.5, 2.2, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Сосредоточенные глаза охотника
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(7.4, -3.6, 1.5, 0, Math.PI * 2);
    ctx.arc(7.4, 3.6, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2b20';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(5.8, -6);
    ctx.lineTo(8.6, -1.6);
    ctx.moveTo(5.8, 6);
    ctx.lineTo(8.6, 1.6);
    ctx.stroke();
  }

  // ===== СТЕПНАЯ ЛИСИЦА КОРСАК (СОЮЗНИК ТЁМЫ, 10 УДАРОВ) =====
  function drawCorsacFox(ctx, fox) {
    const run = fox.walkTime * 16;
    const wag = Math.sin(fox.walkTime * 12) * 0.25;
    const lunge = fox.biteAnim > 0 ? Math.sin(fox.biteAnim * Math.PI) * 8 : 0;

    ctx.save();
    ctx.translate(fox.x, fox.y);

    // Мигание при получении удара
    if (fox.hitFlash > 0) {
      ctx.globalAlpha = 0.72;
    }

    ctx.rotate(fox.angle);
    ctx.translate(lunge, 0);

    // Мягкая тень и лёгкий золотисто-изумрудный ореол союзника
    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;

    // Пушистый хвост корсака (песочно-рыжий с тёмным кончиком)
    ctx.save();
    ctx.translate(-12, 0);
    ctx.rotate(wag);
    ctx.fillStyle = '#e5a55d';
    ctx.beginPath();
    ctx.ellipse(-9, 0, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Тёмный кончик хвоста (фишка лисицы-корсака!)
    ctx.fillStyle = '#3f3f46';
    ctx.beginPath();
    ctx.ellipse(-16.5, 0, 4.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Шустрые лапки в беге
    const stride = Math.sin(run) * 5;
    ctx.fillStyle = '#c27d38';
    ctx.beginPath();
    ctx.ellipse(6 + stride, -9, 5, 3, 0.2, 0, Math.PI * 2);
    ctx.ellipse(6 - stride, 9, 5, 3, -0.2, 0, Math.PI * 2);
    ctx.ellipse(-7 - stride, -8.5, 5, 3, -0.2, 0, Math.PI * 2);
    ctx.ellipse(-7 + stride, 8.5, 5, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Изящное песочно-рыжее тело корсака
    ctx.fillStyle = fox.hitFlash > 0 ? '#ffffff' : '#eab36c';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Светлый песочный подшёрсток на спине
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 9, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Заострённая лисья мордочка
    ctx.fillStyle = fox.hitFlash > 0 ? '#ffffff' : '#f4be75';
    ctx.beginPath();
    ctx.moveTo(7, -8.5);
    ctx.quadraticCurveTo(18, -5.5, 22, 0);
    ctx.quadraticCurveTo(18, 5.5, 7, 8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Большие уши корсака (главная внешняя черта степной лисицы!)
    ctx.fillStyle = '#d98a3c';
    ctx.beginPath();
    ctx.moveTo(5, -7);
    ctx.lineTo(1, -15.5);
    ctx.lineTo(12, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(5, 7);
    ctx.lineTo(1, 15.5);
    ctx.lineTo(12, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Чёрный носик и хитрые глазки
    ctx.fillStyle = '#090b12';
    ctx.beginPath();
    ctx.arc(21, 0, 2.1, 0, Math.PI * 2);
    ctx.arc(13.5, -3.2, 1.5, 0, Math.PI * 2);
    ctx.arc(13.5, 3.2, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Компактная полоска оставшихся ударов (из 10) над лисицей
    const w = 32;
    const h = 4.5;
    const bx = fox.x - w / 2;
    const by = fox.y - 24;
    ctx.save();
    ctx.fillStyle = '#0b0d14';
    ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = fox.hitsLeft <= 3 ? '#f59e0b' : '#10b981';
    ctx.fillRect(bx, by, w * Math.max(0, fox.hitsLeft / fox.maxHits), h);
    ctx.restore();
  }

  // Главный метод отрисовки игрока
  function drawPlayer(ctx, player) {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Эффект при рывке (dash)
    if (player.dashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = player.cfg.accent;
      ctx.beginPath();
      ctx.arc(-player.dashDirX * 14, -player.dashDirY * 14, player.radius + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Мигание при неуязвимости после урона
    if (player.invulnTimer > 0 && player.dashTimer <= 0 && Math.floor(player.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    ctx.rotate(player.angle);

    if (player.id === 'andrey') {
      drawAndrey(ctx, player);
    } else if (player.id === 'pasha') {
      drawPasha(ctx, player);
    } else if (player.id === 'tema') {
      drawTema(ctx, player);
    } else if (player.id === 'shmel') {
      drawShmel(ctx, player);
    } else {
      drawLekha(ctx, player);
    }

    ctx.restore();

    // Вспышка выстрела поверх ствола (у лука и шокера классическая дульная вспышка не нужна)
    if (player.muzzleTimer > 0 && player.cfg.weapon.type !== 'bow' && player.cfg.weapon.type !== 'taser') {
      drawMuzzleFlash(ctx, player.muzzleX, player.muzzleY, player.angle, player.cfg.weapon.muzzleScale);
    }
  }

  // ===== ШМЕЛЬ: кремовое худи, чёрная бейсболка, мощный электрошокер =====
  function drawShmel(ctx, p) {
    const walk = p.walkTime * 12.5;
    const moving = p.isMoving;
    const recoil = p.recoilOffset;

    drawShadow(ctx, 22, 20);
    drawFeet(ctx, walk, moving, '#facc15', '#facc15', 11.5);

    ctx.lineWidth = 2.8;
    ctx.strokeStyle = OUTLINE;

    // Светлое кремовое худи с капюшоном на спине
    ctx.fillStyle = '#e7decb';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 16, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Капюшон худи сзади
    ctx.fillStyle = '#d6cbb2';
    ctx.beginPath();
    ctx.ellipse(-11, 0, 7.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Жёлто-чёрные полоски кибер-инфобеза на плечах
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-3, -17, 6, 5);
    ctx.fillRect(-3, 12, 6, 5);

    // Руки в рукавах худи
    ctx.fillStyle = '#ede5d5';
    drawRoundedRect(ctx, 2 - recoil * 0.5, -16.5, 16, 8, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 2 - recoil * 0.5, 8.5, 16, 8, 4);
    ctx.fill();
    ctx.stroke();

    // Мощный электрошокер с двумя электродами и голубой искрой
    ctx.save();
    ctx.translate(15 - recoil, 4);
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, -6, -5.5, 18, 11, 3.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.fillRect(-1, -4, 9, 8);

    // Два стальных электрода вперёд
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(12, -4.5, 8, 2.5);
    ctx.fillRect(12, 2, 8, 2.5);

    // Мини-искра между электродами
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(19, -3.5);
    ctx.lineTo(22, 0);
    ctx.lineTo(19, 3.5);
    ctx.stroke();
    ctx.restore();

    // Кисти рук
    ctx.fillStyle = '#f2c1a0';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(17 - recoil * 0.6, -12, 4, 0, Math.PI * 2);
    ctx.arc(17 - recoil * 0.6, 11, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Голова и чёрная бейсболка козырьком вперёд
    ctx.fillStyle = '#f2c1a0';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 11.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Чёрный козырёк бейсболки
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(9, 0, 7.5, 10.5, 0, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Купол чёрной бейсболки
    ctx.fillStyle = '#1f232c';
    ctx.beginPath();
    ctx.arc(-1, 0, 11.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Швы и светлая кнопка на макушке кепки
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-1, -10);
    ctx.lineTo(-1, 10);
    ctx.moveTo(-11, 0);
    ctx.lineTo(9, 0);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-1, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // ===== КОНУСНЫЙ РАЗРЯД ШОКЕРА =====
  function drawTaserCone(ctx, eff) {
    const t = Math.max(0, eff.life / eff.maxLife);
    ctx.save();
    ctx.translate(eff.x, eff.y);
    ctx.rotate(eff.angle);

    // Полупрозрачный голубой электрический конус
    const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, eff.range);
    grad.addColorStop(0, 'rgba(224, 242, 254, ' + (0.62 * t) + ')');
    grad.addColorStop(0.55, 'rgba(56, 189, 248, ' + (0.38 * t) + ')');
    grad.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, eff.range, -eff.halfAngle, eff.halfAngle);
    ctx.closePath();
    ctx.fill();

    // Границы конуса
    ctx.strokeStyle = 'rgba(125, 211, 252, ' + (0.75 * t) + ')';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, eff.range * 0.96, -eff.halfAngle, eff.halfAngle);
    ctx.stroke();

    // Ветвящиеся зигзаги молний внутри конуса
    for (let b = 0; b < eff.bolts.length; b++) {
      const bolt = eff.bolts[b];
      ctx.strokeStyle = b % 2 === 0 ? 'rgba(224, 242, 254, ' + t + ')' : 'rgba(250, 204, 21, ' + (0.9 * t) + ')';
      ctx.lineWidth = b % 2 === 0 ? 3.2 : 2.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let s = 0; s < bolt.length; s++) {
        ctx.lineTo(bolt[s].x, bolt[s].y);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  // ===== РОЙ ДРОНОВ-ШМЕЛЕЙ (СУПЕР-СИЛА ШМЕЛЯ) =====
  function drawDroneSwarm(ctx, swarm, time) {
    const t = time || 0;
    const R = swarm.barrierRadius;
    ctx.save();
    ctx.translate(swarm.x, swarm.y);

    // Энергетический защитный купол вокруг Шмеля
    const pulse = 0.8 + Math.sin(t * 14) * 0.16;
    ctx.fillStyle = 'rgba(6, 182, 212, ' + (0.09 * pulse) + ')';
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(34, 211, 238, ' + (0.7 * pulse) + ')';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 8]);
    ctx.lineDashOffset = -t * 48;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Дроны-шмели по кругу барьера
    for (let i = 0; i < swarm.droneCount; i++) {
      const a = swarm.orbitAngle + (i / swarm.droneCount) * Math.PI * 2;
      const wobble = Math.sin(t * 18 + i * 2) * 4;
      const dx = Math.cos(a) * (R + wobble);
      const dy = Math.sin(a) * (R + wobble);

      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(a + Math.PI / 2);

      // Голубое свечение пропеллеров
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-7, -6, 6, 3.2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(-7, 6, 6, 3.2, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Полосатое чёрно-жёлтое тельце дрона-шмеля
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#18181b';
      ctx.fillRect(-4, -5.5, 3, 11);
      ctx.fillRect(1, -5.5, 3, 11);

      // Светящийся голубой сенсор спереди
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(7.5, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // ===== НЕКТО: ПАДЕНИЕ СВЕРХУ И СВЕТОВОЙ ИМПУЛЬС ВТОРОГО ШАНСА =====
  function drawNektoEffect(ctx, eff, time) {
    const t = time || 0;
    ctx.save();

    // Расширяющийся импульс чистого света
    if (eff.waveTriggered) {
      const waveAlpha = Math.max(0, Math.min(1, (eff.life) / 1.4));
      const grad = ctx.createRadialGradient(eff.x, eff.y, eff.waveRadius * 0.45, eff.x, eff.y, eff.waveRadius);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.75, 'rgba(254, 240, 138, ' + (0.36 * waveAlpha) + ')');
      grad.addColorStop(0.95, 'rgba(255, 255, 255, ' + (0.78 * waveAlpha) + ')');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(eff.x, eff.y, eff.waveRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.9 * waveAlpha) + ')';
      ctx.lineWidth = 6 * waveAlpha + 2;
      ctx.beginPath();
      ctx.arc(eff.x, eff.y, eff.waveRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Сам Некто: опускается чуть правее героя в ослепительном нимбе света
    const nx = eff.x + 42;
    const ny = eff.y - 16 - eff.dropZ;
    const bodyAlpha = Math.min(1, eff.life / 0.45);
    const haloScale = 1 + Math.sin(t * 10) * 0.08;

    ctx.save();
    ctx.translate(nx, ny);
    ctx.globalAlpha = bodyAlpha;

    // Тень на земле по мере приближения
    if (eff.dropZ > 2) {
      ctx.save();
      ctx.translate(0, eff.dropZ);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 26, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Светлая бело-золотая аура вокруг Некто
    const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 56 * haloScale);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    halo.addColorStop(0.45, 'rgba(254, 240, 138, 0.52)');
    halo.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 56 * haloScale, 0, Math.PI * 2);
    ctx.fill();

    // Силуэт Некто (тёмная куртка, белая футболка, тёмные очки)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Белая футболка спереди
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(3, 0, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Голова и тёмные солнцезащитные очки
    ctx.fillStyle = '#f1bfa0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(-2, 0, 10.6, Math.PI * 0.35, Math.PI * 1.65);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#090b12';
    drawRoundedRect(ctx, 4, -8, 5, 7, 1.5);
    ctx.fill();
    drawRoundedRect(ctx, 4, 1, 5, 7, 1.5);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  // ===== ПИРОЖОК АНДРЕЯ (СУПЕР-СИЛА «КРУГОВОРОТ ПИРОЖКОВ») =====
  function drawPie(ctx, pie) {
    ctx.save();
    ctx.translate(pie.x, pie.y);
    ctx.rotate(pie.spin);

    // Лёгкий золотистый ореол вращения
    ctx.fillStyle = 'rgba(251, 191, 36, 0.26)';
    ctx.beginPath();
    ctx.arc(0, 0, pie.radius + 5, 0, Math.PI * 2);
    ctx.fill();

    // Основа румяного пирожка с заострёнными краями
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(-8, -11, 0, -10.5);
    ctx.quadraticCurveTo(8, -11, 16, 0);
    ctx.quadraticCurveTo(8, 11, 0, 10.5);
    ctx.quadraticCurveTo(-8, 11, -16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Румяная верхняя корочка
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Защип теста по центру
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.quadraticCurveTo(-5, -2.5, 0, 0);
    ctx.quadraticCurveTo(5, 2.5, 10, 0);
    ctx.stroke();

    // Блик масла
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-3, -4, 4.5, 1.8, -0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ===== BMW E60 ЛЁХИ (СУПЕР-СИЛА «ПРИЗЫВ БРАТВЫ», ВИД СВЕРХУ, ЕДЕТ СПРАВА НАЛЕВО) =====
  function drawBmwE60(ctx, car) {
    const L = car.length; // ~200
    const W = car.width;  // ~88
    const halfL = L / 2;
    const halfW = W / 2;

    ctx.save();
    ctx.translate(car.x, car.y);
    // Рисуем машину передом вправо (+X), затем разворачиваем влево (Math.PI)
    ctx.rotate(Math.PI);

    // Глубокая тень под машиной
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    drawRoundedRect(ctx, -halfL - 6, -halfW + 7, L + 6, W, 20);
    ctx.fill();

    // Корпус BMW E60 (спортивный хищный седан, глянцевый чёрный / тёмный графит)
    ctx.fillStyle = car.bodyColor || '#151922';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-halfL + 10, -halfW + 3);
    ctx.lineTo(halfL - 22, -halfW + 2);
    ctx.quadraticCurveTo(halfL + 2, -halfW + 6, halfL + 4, -halfW + 18);
    ctx.lineTo(halfL + 4, halfW - 18);
    ctx.quadraticCurveTo(halfL + 2, halfW - 6, halfL - 22, halfW - 2);
    ctx.lineTo(-halfL + 10, halfW - 3);
    ctx.quadraticCurveTo(-halfL - 2, halfW - 6, -halfL - 2, halfW - 18);
    ctx.lineTo(-halfL - 2, -halfW + 18);
    ctx.quadraticCurveTo(-halfL - 2, -halfW + 6, -halfL + 10, -halfW + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Фирменные острые выштамповки на капоте E60 (V-образные линии от «ноздрей»)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(halfL - 6, -11);
    ctx.lineTo(24, -24);
    ctx.moveTo(halfL - 6, 11);
    ctx.lineTo(24, 24);
    ctx.stroke();

    // Глянцевый блик на капоте и крыльях
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    drawRoundedRect(ctx, 28, -halfW + 10, halfL - 40, 12, 6);
    ctx.fill();

    // Фирменные двойные «ноздри» решётки радиатора с хромом
    ctx.fillStyle = '#090b10';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, halfL - 6, -15, 8, 12, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, halfL - 6, 3, 8, 12, 3);
    ctx.fill();
    ctx.stroke();

    // Эмблема BMW (бело-синий кружок на капоте)
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(halfL - 15, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Знаменитые раскосые фары E60 с «бровками» и светящимися «ангельскими глазками»
    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    // Левая фара (верх)
    ctx.beginPath();
    ctx.moveTo(halfL - 2, -halfW + 10);
    ctx.lineTo(halfL - 16, -halfW + 5);
    ctx.lineTo(halfL - 12, -halfW + 22);
    ctx.lineTo(halfL + 1, -halfW + 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Правая фара (низ)
    ctx.beginPath();
    ctx.moveTo(halfL - 2, halfW - 10);
    ctx.lineTo(halfL - 16, halfW - 5);
    ctx.lineTo(halfL - 12, halfW - 22);
    ctx.lineTo(halfL + 1, halfW - 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Оранжевые «бровки» поворотников E60
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(halfL - 16, -halfW + 6);
    ctx.lineTo(halfL - 6, -halfW + 9);
    ctx.moveTo(halfL - 16, halfW - 6);
    ctx.lineTo(halfL - 6, halfW - 9);
    ctx.stroke();

    // Тонированное лобовое и заднее стёкла
    ctx.fillStyle = '#0c1322';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, 10, -halfW + 11, 32, W - 22, 8);
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -halfL + 24, -halfW + 12, 26, W - 24, 7);
    ctx.fill();
    ctx.stroke();

    // Крыша с люком и глянцевым отблеском
    ctx.fillStyle = car.roofColor || '#1e2533';
    drawRoundedRect(ctx, -halfL + 46, -halfW + 13, 62, W - 26, 8);
    ctx.fill();
    ctx.stroke();

    // Люк на крыше
    ctx.fillStyle = '#090d16';
    drawRoundedRect(ctx, -8, -16, 22, 32, 4);
    ctx.fill();
    ctx.stroke();

    // Боковые зеркала
    ctx.fillStyle = car.bodyColor || '#151922';
    drawRoundedRect(ctx, 22, -halfW - 5, 11, 7, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 22, halfW - 2, 11, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Задние фонари E60 с яркими красными полосами (Celis)
    ctx.fillStyle = '#ef4444';
    drawRoundedRect(ctx, -halfL - 1, -halfW + 8, 9, 20, 3);
    ctx.fill();
    drawRoundedRect(ctx, -halfL - 1, halfW - 28, 9, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(-halfL, -halfW + 12, 5, 3);
    ctx.fillRect(-halfL, -halfW + 19, 5, 3);
    ctx.fillRect(-halfL, halfW - 24, 5, 3);
    ctx.fillRect(-halfL, halfW - 17, 5, 3);

    // Двойной хромированный выхлоп
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-halfL - 6, halfW - 22, 6, 4);
    ctx.fillRect(-halfL - 6, halfW - 15, 6, 4);

    ctx.restore();
  }

  // ===== ЗВУКОВАЯ ВОЛНА КРИКА ПАШИ =====
  function drawScreamWave(ctx, wave) {
    const t = Math.max(0, wave.life / wave.maxLife);
    ctx.save();
    ctx.translate(wave.x, wave.y);
    ctx.globalAlpha = t * 0.92;

    // Зигзагообразная звуковая ударная волна
    const segments = 32;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 8 * t + 2;
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const jitter = (i % 2 === 0 ? 1 : -1) * (8 * t + 2);
      const r = wave.radius + jitter;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5 * t + 1;
    ctx.beginPath();
    ctx.arc(0, 0, wave.radius * 0.92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  // ===== НОВЫЙ ВРАГ: ЗОМБОТЬКИН И БОСС-ЗОМБОТЬКИН (клетчатая рубашка, очки на седой голове, жёлтые плевки) =====
  function drawZombotkin(ctx, e, visibility) {
    const scale = e.isBoss ? 1.48 : 1.08;
    const walk = e.walkTime * (e.isBoss ? 7.5 : 9);
    const sway = Math.sin(walk) * 0.08;
    const spitCharge = e.state === 'spit_windup';

    ctx.save();
    ctx.scale(scale, scale);
    ctx.rotate(sway);

    // Токсично-жёлтая ядовитая аура Смрада (радиус поражения вокруг босса)
    if (e.isBoss) {
      const auraR = (NB.CONFIG.ZOMBOTKIN.bossAuraRadius || 118) / scale;
      const pulse = 0.72 + Math.sin(e.walkTime * 6) * 0.25;
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, auraR);
      grad.addColorStop(0, 'rgba(250, 204, 21, ' + (0.42 * pulse) + ')');
      grad.addColorStop(0.65, 'rgba(163, 230, 53, ' + (0.24 * pulse) + ')');
      grad.addColorStop(1, 'rgba(163, 230, 53, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(163, 230, 53, ' + (0.35 * pulse) + ')';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Силуэт на границе темноты — светятся ядовито-жёлтые глаза и капли жижи
    if (visibility < 0.28 && !e.isBoss) {
      const edgeAlpha = Math.max(0, (visibility - 0.06) / 0.22);
      if (edgeAlpha <= 0.02) {
        ctx.restore();
        return;
      }
      ctx.globalAlpha = edgeAlpha * 0.85;
      ctx.fillStyle = '#090b12';
      ctx.beginPath();
      ctx.ellipse(0, 0, 19, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(8.5, -3.6, 2.0, 0, Math.PI * 2);
      ctx.arc(8.5, 3.6, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (!e.isBoss && visibility < 0.65) {
      ctx.globalAlpha = 0.55 + ((visibility - 0.28) / 0.37) * 0.45;
    }

    drawShadow(ctx, 26, 24);
    // Синие джинсы / ботинки
    drawFeet(ctx, walk, true, '#1d4ed8', '#1d4ed8', 11.5);

    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;

    // Плотный округлый торс в бело-чёрно-бордовой клетчатой рубашке
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#f1f5f9';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 19.5, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Клетка рубашки внутри силуэта
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-1, 0, 18.5, 23, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.1;
    for (let x = -18; x <= 18; x += 7) {
      ctx.beginPath();
      ctx.moveTo(x, -24);
      ctx.lineTo(x, 24);
      ctx.stroke();
    }
    for (let y = -20; y <= 20; y += 7) {
      ctx.beginPath();
      ctx.moveTo(-22, y);
      ctx.lineTo(20, y);
      ctx.stroke();
    }
    // Бордовая планка пуговиц спереди по центру (фирменная деталь с фото!)
    ctx.fillStyle = '#881337';
    ctx.fillRect(6, -5.5, 13, 11);
    ctx.restore();

    // Обводка торса
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 19.5, 24, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Вытянутые вперёд зомби-руки в клетчатых рукавах
    const reach = Math.sin(walk * 1.1) * 3 + (spitCharge ? -4 : 0);
    ctx.fillStyle = e.hitFlash > 0 ? '#f8fafc' : '#cbd5e1';
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, 4 + reach, -21, 18, 8, 4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 4 - reach, 13, 18, 8, 4);
    ctx.fill();
    ctx.stroke();

    // Зеленоватые зомби-кисти
    ctx.fillStyle = e.hitFlash > 0 ? '#fef08a' : '#84a98c';
    ctx.beginPath();
    ctx.arc(23 + reach, -17, 5, 0, Math.PI * 2);
    ctx.arc(23 - reach, 17, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Голова Зомботькина (зеленовато-бледная зомби-кожа)
    ctx.fillStyle = e.hitFlash > 0 ? '#fef9c3' : '#9eb89a';
    ctx.lineWidth = 2.9;
    ctx.beginPath();
    ctx.arc(1, 0, 12.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Густые седые волосы (вид сверху)
    ctx.fillStyle = '#d4d4d8';
    ctx.beginPath();
    ctx.arc(-2.5, 0, 11.8, Math.PI * 0.34, Math.PI * 1.66);
    ctx.quadraticCurveTo(5, -6, 6, 0);
    ctx.quadraticCurveTo(5, 6, 3, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Чёрные прямоугольные очки, закинутые на волосы/лоб (узнаваемая фишка с фото!)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.strokeStyle = '#090b12';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -3, -9.5, 5.5, 8, 2);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, -3, 1.5, 5.5, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -1.5);
    ctx.lineTo(0, 1.5);
    ctx.stroke();

    // Светящиеся ядовито-жёлтые зомби-глаза и тёмные брови
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(8.5, -3.8, 2.2, 0, Math.PI * 2);
    ctx.arc(8.5, 3.8, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(9.1, -3.8, 0.9, 0, Math.PI * 2);
    ctx.arc(9.1, 3.8, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Тёмные густые брови и седые усы
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(6.6, -6.8);
    ctx.lineTo(9.8, -1.6);
    ctx.moveTo(6.6, 6.8);
    ctx.lineTo(9.8, 1.6);
    ctx.stroke();

    // Заряд ядовито-жёлтого плевка перед выстрелом
    if (spitCharge) {
      const pulse = 0.8 + Math.sin(e.stateTimer * 28) * 0.25;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(15, 0, 6.2 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // ===== ЖЁЛТЫЙ ПЛЕВОК ЗОМБОТЬКИНА =====
  function drawSpitProjectile(ctx, spit) {
    ctx.save();
    ctx.translate(spit.x, spit.y);
    ctx.rotate(spit.angle);

    // Светящийся токсично-жёлтый хвост
    ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-8, 0, spit.radius * 1.4, spit.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Основная капля с чётким чёрным контуром
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(spit.radius * 1.25, 0);
    ctx.quadraticCurveTo(0, -spit.radius, -spit.radius * 1.1, 0);
    ctx.quadraticCurveTo(0, spit.radius, spit.radius * 1.25, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Яркий блик внутри жидкости
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.ellipse(2, -2, spit.radius * 0.42, spit.radius * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ===== ЯДОВИТАЯ ЖЁЛТАЯ ЛУЖА БОССА-ЗОМБОТЬКИНА =====
  function drawToxicPuddle(ctx, puddle, time) {
    const fade = Math.min(1, puddle.life / 1.2);
    ctx.save();
    ctx.translate(puddle.x, puddle.y);
    ctx.globalAlpha = fade * 0.86;

    ctx.fillStyle = 'rgba(234, 179, 8, 0.58)';
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, puddle.radius, puddle.radius * 0.78, puddle.rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Лопающиеся пузырьки в луже
    for (let i = 0; i < 4; i++) {
      const a = puddle.seed + i * 1.6;
      const r = puddle.radius * 0.45;
      const br = 3 + Math.abs(Math.sin(time * 4 + i * 2 + puddle.seed)) * 4.5;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.7, br, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ===== МАШИНИСТ И БОСС «ТОВАРНЯК»: полосатая рубашка, бутылка и локомотив =====
  function drawMachinist(ctx, e, vis, time) {
    const t = time || 0;
    const isDrinking = e.state === 'drink';
    const isTrain = e.state === 'train_charge';

    if (!e.isBoss && vis < 0.28 && !isTrain) {
      const edgeAlpha = Math.max(0, (vis - 0.06) / 0.22);
      if (edgeAlpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = edgeAlpha * 0.85;
      ctx.fillStyle = '#090b12';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(8, -3.5, 1.8, 0, Math.PI * 2);
      ctx.arc(8, 3.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.globalAlpha = e.isBoss ? Math.max(0.84, Math.min(1, vis * 1.15)) : (vis < 0.65 ? (0.55 + ((vis - 0.28) / 0.37) * 0.45) : 1);

    // Предупреждающие рельсы вперёд, пока Машинист / Товарняк готовится к тарану
    if (isDrinking) {
      const pulse = 0.55 + Math.sin(t * 24) * 0.25;
      const trackLen = e.isBoss ? 460 : 280;
      const trackHalfW = e.isBoss ? 36 : 24;
      ctx.save();
      ctx.fillStyle = 'rgba(249, 115, 22, ' + (0.14 * pulse) + ')';
      ctx.fillRect(26, -trackHalfW, trackLen, trackHalfW * 2);

      // Шпалы
      ctx.strokeStyle = 'rgba(253, 224, 71, ' + (0.48 * pulse) + ')';
      ctx.lineWidth = 4;
      for (let rx = 44; rx < trackLen + 20; rx += 28) {
        ctx.beginPath();
        ctx.moveTo(rx, -trackHalfW + 4);
        ctx.lineTo(rx, trackHalfW - 4);
        ctx.stroke();
      }
      // Две стальные рельсы
      ctx.strokeStyle = 'rgba(251, 146, 60, ' + (0.85 * pulse) + ')';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(26, -trackHalfW + 10);
      ctx.lineTo(26 + trackLen, -trackHalfW + 10);
      ctx.moveTo(26, trackHalfW - 10);
      ctx.lineTo(26 + trackLen, trackHalfW - 10);
      ctx.stroke();
      ctx.restore();
    }

    // Оранжево-медная аура только у босса Товарняка
    if (e.isBoss) {
      ctx.fillStyle = isTrain ? 'rgba(249, 115, 22, 0.32)' : 'rgba(249, 115, 22, 0.22)';
      ctx.strokeStyle = isTrain ? 'rgba(253, 224, 71, 0.85)' : 'rgba(251, 146, 60, 0.72)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, isTrain ? 64 : 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Во время рывка под Товарняком / Машинистом появляется локомотив (у обычного — компактнее)
    if (isTrain) {
      const rumble = Math.sin(t * 48) * 1.4;
      const locoScale = e.isBoss ? 1 : 0.64;
      ctx.save();
      ctx.scale(locoScale, locoScale);
      ctx.translate(0, rumble);

      // Тень локомотива
      ctx.fillStyle = 'rgba(4, 6, 14, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-4, 6, 86, 40, 0, 0, Math.PI * 2);
      ctx.fill();

      // Боковые красные шатуны и колёса
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.8;
      for (let wx = -44; wx <= 36; wx += 26) {
        drawRoundedRect(ctx, wx - 8, -38, 16, 6, 2);
        ctx.fill();
        ctx.stroke();
        drawRoundedRect(ctx, wx - 8, 32, 16, 6, 2);
        ctx.fill();
        ctx.stroke();
      }

      // Клинообразный метельник (отвал) спереди
      ctx.fillStyle = '#b91c1c';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(86, 0);
      ctx.lineTo(58, -32);
      ctx.lineTo(52, -32);
      ctx.lineTo(52, 32);
      ctx.lineTo(58, 32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Золотые рёбра на метельнике
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(80, 0);
      ctx.lineTo(56, -16);
      ctx.moveTo(80, 0);
      ctx.lineTo(56, 16);
      ctx.stroke();

      // Основная платформа и котёл паровоза
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.2;
      drawRoundedRect(ctx, -68, -33, 124, 66, 10);
      ctx.fill();
      ctx.stroke();

      // Цилиндрический котёл спереди
      ctx.fillStyle = e.hitFlash > 0 ? '#fef08a' : '#334155';
      drawRoundedRect(ctx, -8, -24, 64, 48, 16);
      ctx.fill();
      ctx.stroke();

      // Латунные обручи на котле
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(10, -24, 5, 48);
      ctx.fillRect(34, -24, 5, 48);

      // Дымовая труба на носу котла (с огненным отсветом внутри)
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(40, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(40, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Яркий главный прожектор и два буферных фонаря спереди
      ctx.fillStyle = '#fef9c3';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(58, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(55, -22, 4.5, 0, Math.PI * 2);
      ctx.arc(55, 22, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Кабина машиниста сзади (красно-медная крыша-рамка)
      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -64, -31, 56, 62, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1f2937';
      drawRoundedRect(ctx, -56, -24, 40, 48, 6);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    // Сам Машинист / Товарняк
    ctx.save();
    if (isTrain) {
      const s = e.isBoss ? 1.12 : 0.85;
      ctx.translate(e.isBoss ? -34 : -20, 0);
      ctx.scale(s, s);
    } else {
      const s = e.isBoss ? 1.48 : 1.08;
      ctx.scale(s, s);
    }

    const walk = e.walkTime * 9.5;
    const punchSwing = e.punchAnim > 0 ? Math.sin(e.punchAnim * Math.PI) * 14 : 0;

    if (!isTrain) {
      drawShadow(ctx, 25, 23);
      drawFeet(ctx, walk, !isDrinking, '#1f2937', '#1f2937', 12.5);
    }

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;

    // Широкие плечи в тёмно-серой полосатой рубашке железнодорожника
    ctx.fillStyle = e.hitFlash > 0 ? '#fef08a' : '#374151';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 17, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Тонкие светлые полоски на рубашке (как на фото!)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-1, 0, 15.5, 21, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.lineWidth = 1.6;
    for (let sx = -14; sx <= 14; sx += 5.5) {
      ctx.beginPath();
      ctx.moveTo(sx, -24);
      ctx.lineTo(sx, 24);
      ctx.stroke();
    }
    ctx.restore();

    // Золотой значок железнодорожника на воротнике + серебряный свисток на шнурке
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(8, -10, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 9, -2.5, 6, 4.5, 1.5);
    ctx.fill();
    ctx.stroke();

    // Руки
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#4b5563';
    const leftPush = (!isDrinking && !isTrain && e.punchSide === 0) ? punchSwing : 0;
    const rightPush = (!isDrinking && !isTrain && e.punchSide === 1) ? punchSwing : 0;

    // Левая рука
    drawRoundedRect(ctx, 2 + leftPush, -22, 17, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f1bfa0';
    ctx.beginPath();
    ctx.arc(20 + leftPush, -18, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Правая рука (держит зелёную бутылку — при глотке подносит ко рту!)
    ctx.fillStyle = '#4b5563';
    if (isDrinking) {
      drawRoundedRect(ctx, 4, 4, 14, 8, 4);
      ctx.fill();
      ctx.stroke();
    } else {
      drawRoundedRect(ctx, 2 + rightPush, 14, 17, 8, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f1bfa0';
      ctx.beginPath();
      ctx.arc(20 + rightPush, 18, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Зелёная стеклянная бутылка
    ctx.save();
    if (isDrinking) {
      const tilt = Math.sin(t * 14) * 0.12;
      ctx.translate(15, 2);
      ctx.rotate(-0.35 + tilt);
    } else {
      ctx.translate(22 + rightPush, 18);
      ctx.rotate(0.45);
    }
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, -4, -3.5, 11, 7, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16a34a';
    drawRoundedRect(ctx, 6, -2, 6, 4, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(-1, -2.2, 5, 1.6);
    ctx.restore();

    // Голова Машиниста: тёплая кожа, седеющие взъерошенные волосы и лёгкая щетина
    ctx.fillStyle = e.hitFlash > 0 ? '#fef9c3' : '#f1bfa0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(1, 0, 12.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Седые с проседью волосы (вид сверху)
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(-2.5, 0, 11.7, Math.PI * 0.34, Math.PI * 1.66);
    ctx.quadraticCurveTo(4.5, -5.5, 5.2, 0);
    ctx.quadraticCurveTo(4.5, 5.5, 2.8, 9.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Тёмные прядки проседи
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(1, -6);
    ctx.moveTo(-8, 1);
    ctx.lineTo(2, 0.5);
    ctx.moveTo(-7, 6);
    ctx.lineTo(1, 5.5);
    ctx.stroke();

    // Хитрые прищуренные глаза и густые брови
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(8.2, -3.7, 1.7, 0, Math.PI * 2);
    ctx.arc(8.2, 3.7, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6.3, -6.5);
    ctx.lineTo(9.4, -1.7);
    ctx.moveTo(6.3, 6.5);
    ctx.lineTo(9.4, 1.7);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  // ===== ВЫГОРЕВШИЙ И БОСС «ПЕПЕЛИЩЕ»: шустрый, в сером поло, плюётся огнём =====
  function drawFireman(ctx, e, vis, time) {
    const t = time || 0;
    const isWindup = e.state === 'fire_windup';

    if (!e.isBoss && vis < 0.28) {
      const edgeAlpha = Math.max(0, (vis - 0.06) / 0.22);
      if (edgeAlpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = edgeAlpha * 0.85;
      ctx.fillStyle = '#090b12';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(6, -3, 1.8, 0, Math.PI * 2);
      ctx.arc(6, 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.globalAlpha = e.isBoss ? Math.max(0.86, Math.min(1, vis * 1.15)) : (vis < 0.65 ? (0.55 + ((vis - 0.28) / 0.37) * 0.45) : 1);

    // Ярко-огненная пульсирующая аура (у босса Пепелища ярче и заметнее в темноте)
    if (e.isBoss) {
      const auraPulse = 1 + Math.sin(t * 14) * 0.1;
      ctx.fillStyle = isWindup ? 'rgba(239, 68, 68, 0.34)' : 'rgba(249, 115, 22, 0.24)';
      ctx.strokeStyle = isWindup ? 'rgba(254, 240, 138, 0.92)' : 'rgba(251, 146, 60, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * auraPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Во время замаха перед залпом рисуем огненный предупреждающий конус
    if (isWindup) {
      const coneLen = 190;
      const halfCone = 0.42;
      ctx.save();
      ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.arc(10, 0, coneLen, -halfCone, halfCone);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Компактный масштаб (меньше игрового персонажа!)
    ctx.scale(0.78, 0.78);

    const walk = e.walkTime * 15;
    drawShadow(ctx, 20, 18);
    drawFeet(ctx, walk, true, '#111827', '#111827', 10.5);

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;

    // Торс в тёмно-сером поло с белой окантовкой на воротнике и рукавах
    ctx.fillStyle = e.hitFlash > 0 ? '#fef08a' : '#4b5563';
    ctx.beginPath();
    ctx.ellipse(-1, 0, 14.5, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Белая окантовка воротника поло
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(1, 0, 12.2, -1.2, 1.2);
    ctx.stroke();

    // Яркий значок огня на груди
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(6, 7, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Руки в сером поло с горящими кулаками
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#f3bfa0';
    drawRoundedRect(ctx, 4, -18, 15, 7, 3.5);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 4, 11, 15, 7, 3.5);
    ctx.fill();
    ctx.stroke();

    // Язычки пламени на руках
    const fl = 4 + Math.sin(t * 22) * 1.4;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(19, -14.5, fl, 0, Math.PI * 2);
    ctx.arc(19, 14.5, fl, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(19.5, -14.5, fl * 0.5, 0, Math.PI * 2);
    ctx.arc(19.5, 14.5, fl * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Голова Пожарника: короткая русая стрижка «ёжиком» и задорный взгляд
    ctx.fillStyle = e.hitFlash > 0 ? '#fef9c3' : '#f3c1a0';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(1, 0, 11.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Короткие светло-русые волосы
    ctx.fillStyle = '#92795e';
    ctx.beginPath();
    ctx.arc(-2.5, 0, 10.6, Math.PI * 0.38, Math.PI * 1.62);
    ctx.quadraticCurveTo(3.5, -4, 4.2, 0);
    ctx.quadraticCurveTo(3.5, 4, 2, 8.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Светящиеся огнём задорные глаза
    ctx.fillStyle = isWindup ? '#fde047' : '#111827';
    ctx.beginPath();
    ctx.arc(7.6, -3.5, 1.8, 0, Math.PI * 2);
    ctx.arc(7.6, 3.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Разгорающийся огненный шар у рта перед плевком
    if (isWindup) {
      const p = 0.8 + Math.sin(t * 32) * 0.25;
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(15, 0, 7.5 * p, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(15.5, 0, 4 * p, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ===== ОГНЕННЫЙ ШАР ПОЖАРНИКА =====
  function drawFireball(ctx, fb, time) {
    const t = time || 0;
    ctx.save();
    ctx.translate(fb.x, fb.y);
    ctx.rotate(fb.angle);

    // Огненный хвост
    ctx.fillStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-10, 0, fb.radius * 1.65, fb.radius * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    // Внешний шар пламени с чёрным комиксным контуром
    const pulse = 1 + Math.sin(t * 30 + fb.x * 0.05) * 0.1;
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, fb.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Раскалённая жёлто-белая сердцевина
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(2, 0, fb.radius * 0.54, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ===== ГОРЯЩИЙ ОЧАГ ПЛАМЕНИ НА ЗЕМЛЕ =====
  function drawFireZone(ctx, fz, time) {
    const fade = Math.min(1, fz.life / 1.1);
    const t = time || 0;
    ctx.save();
    ctx.translate(fz.x, fz.y);
    ctx.globalAlpha = fade * 0.9;

    // Обгоревшее основание с тлеющими краями
    ctx.fillStyle = 'rgba(124, 45, 18, 0.56)';
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, fz.radius, fz.radius * 0.82, fz.rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Колышущиеся языки огня внутри очага
    for (let i = 0; i < 6; i++) {
      const a = fz.seed + (i / 6) * Math.PI * 2 + Math.sin(t * 5 + i) * 0.15;
      const dist = (i % 2 === 0 ? 0.45 : 0.22) * fz.radius;
      const fx = Math.cos(a) * dist;
      const fy = Math.sin(a) * dist * 0.8;
      const h = 11 + Math.abs(Math.sin(t * 10 + i * 1.9 + fz.seed)) * 10;

      ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#f97316';
      ctx.beginPath();
      ctx.moveTo(fx - 7, fy + 4);
      ctx.quadraticCurveTo(fx, fy - h, fx + 7, fy + 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(fx - 3.5, fy + 3);
      ctx.quadraticCurveTo(fx, fy - h * 0.55, fx + 3.5, fy + 3);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  NB.Sprites = {
    drawPlayer: drawPlayer,
    drawBoris: drawBoris,
    drawZombotkin: drawZombotkin,
    drawMachinist: drawMachinist,
    drawFireman: drawFireman,
    drawFireball: drawFireball,
    drawFireZone: drawFireZone,
    drawCorsacFox: drawCorsacFox,
    drawSpitProjectile: drawSpitProjectile,
    drawToxicPuddle: drawToxicPuddle,
    drawPickup: drawPickup,
    drawMuzzleFlash: drawMuzzleFlash,
    drawPie: drawPie,
    drawBmwE60: drawBmwE60,
    drawScreamWave: drawScreamWave,
    drawTaserCone: drawTaserCone,
    drawDroneSwarm: drawDroneSwarm,
    drawNektoEffect: drawNektoEffect,
    drawRoundedRect: drawRoundedRect
  };
})(window.NightBrawl = window.NightBrawl || {});
