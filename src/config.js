(function (NB) {
  'use strict';

  // Глобальные параметры игры и баланс персонажей
  NB.CONFIG = {
    VERSION: 'v2.1',
    SEASON: 'v21',
    // Новые ключи локального хранилища для чистого старта сезона v2.1
    STORAGE_KEY: 'dark_city_highscore_v21',
    SAVE_KEY: 'dark_city_run_save_v21',
    STATS_KEY: 'dark_city_stats_v21',
    UNLOCK_KEY: 'dark_city_unlocks_v21',
    SOUND_KEY: 'night_brawl_sound_enabled_v1',
    COINS_KEY: 'dark_city_coins_v21',
    UPGRADES_KEY: 'dark_city_upgrades_v21',
    NICK_KEY: 'night_brawl_nick_v1',
    MASTER_NICKS: ['босс'],
    BOSS_EVERY_N_WAVES: 7,
    BOSS_ULT_DAMAGE_MULT: 0.5,

    STORY_TEXT: 'В городе происходят загадочные события — неизвестная энергия подавляет волю людей, раскрывая их самые тёмные и сокрытые уголки сознания. По счастливой случайности или по чьему-то замыслу наши герои оказываются в самом центре происходящего хаоса, обладая иммунитетом к подавляющей волю энергии. Им предстоит разобраться, что именно является источником зла, и спасти город от полного уничтожения.',

    NEKTO: {
      name: 'Некто',
      portrait: 'assets/portraits/nekto.jpg?v=21'
    },

    LOCATIONS: [
      { id: 'yard', name: 'Ночной двор', icon: '🏙️', chapter: 'ГЛАВА I', subtitle: 'Впереди: Сорвавшиеся и Озверевший', accent: '#38bdf8', lampTint: 'rgba(254, 240, 138, 0.14)' },
      { id: 'industrial', name: 'Промзона', icon: '🏭', chapter: 'ГЛАВА II', subtitle: 'Впереди: Желчеплюи и Смрад', accent: '#a3e635', lampTint: 'rgba(163, 230, 53, 0.16)' },
      { id: 'depot', name: 'Ж/Д депо', icon: '🚂', chapter: 'ГЛАВА III', subtitle: 'Впереди: Машинисты и Товарняк', accent: '#fb923c', lampTint: 'rgba(251, 146, 60, 0.16)' },
      { id: 'scorched', name: 'Выжженный квартал', icon: '🔥', chapter: 'ГЛАВА IV', subtitle: 'Впереди: Выгоревшие и Пепелище', accent: '#ef4444', lampTint: 'rgba(239, 68, 68, 0.18)' }
    ],

    // Монеты за убийство врагов (копятся между забегами)
    COINS: {
      boris: 1,
      zombotkin: 2,
      machinist: 3,
      fireman: 3,
      bossBoris: 15,
      bossZombotkin: 25,
      bossMachinist: 40,
      bossFireman: 60
    },

    // Магазин улучшений: по одному улучшению оружия на героя, 3 уровня
    UPGRADES: {
      costs: [150, 400, 900],
      heroes: {
        andrey: { stat: 'pellets', label: 'Дробин за выстрел', levels: [7, 8, 9], format: 'int' },
        pasha: { stat: 'magSize', label: 'Патронов в магазине', levels: [34, 36, 38], format: 'int' },
        lekha: { stat: 'critChance', label: 'Шанс крита', levels: [0.36, 0.38, 0.40], format: 'percent' },
        tema: { stat: 'fireDelay', label: 'Задержка выстрела', levels: [0.34, 0.32, 0.30], format: 'seconds' },
        shmel: { stat: 'range', label: 'Радиус шокера', levels: [260, 300, 340], format: 'px' }
      }
    },

    ARENA: {
      width: 2100,
      height: 1480,
      wallThickness: 44
    },

    LIGHTING: {
      darknessAlpha: 0.94,
      coneLength: 560,
      coneHalfAngle: 0.44,
      boostConeLength: 820,
      boostConeHalfAngle: 0.64,
      playerHaloRadius: 158,
      boostHaloRadius: 230,
      muzzleRadius: 250,
      muzzleDuration: 0.085
    },

    DASH: {
      duration: 0.16,
      speedMultiplier: 3.1,
      cooldown: 1.55,
      invulnDuration: 0.22
    },

    // Небольшой плавный прирост характеристик героев с каждой волной
    PLAYER_SCALING: {
      hpPerWave: 0.035,
      damagePerWave: 0.045
    },

    CHARACTERS: {
      andrey: {
        id: 'andrey',
        name: 'Медведь',
        role: 'Танк',
        weaponName: 'Помповый дробовик',
        portrait: 'assets/portraits/andrey.jpg',
        accent: '#38bdf8',
        secondary: '#0284c7',
        tagline: 'Каменное лицо, голодный взгляд и сокрушительный залп дробью',
        stats: {
          hp: 96,
          speed: 60,
          damage: 92,
          fireRate: 44
        },
        maxHp: 155,
        speed: 238,
        radius: 23,
        weapon: {
          type: 'shotgun',
          pellets: 6,
          spread: 0.34,
          damage: 23,
          fireDelay: 0.66,
          reloadTime: 1.5,
          magSize: 6,
          bulletSpeed: 840,
          bulletRadius: 4.5,
          knockback: 350,
          critChance: 0.12,
          critMult: 1.55,
          screenShake: 9.5,
          muzzleScale: 1.35,
          shellColor: '#ef4444',
          sound: 'shotgun'
        },
        ultimate: {
          id: 'pies',
          name: 'Круговорот пирожков',
          shortName: 'ПИРОЖКИ',
          icon: '🥟',
          chargeMax: 442,
          chargePerKill: 46,
          duration: 3.6,
          color: '#f59e0b'
        }
      },

      pasha: {
        id: 'pasha',
        name: 'Пижон',
        role: 'Штурмовик',
        weaponName: 'Автомат',
        portrait: 'assets/portraits/pasha.jpg?v=9',
        accent: '#f59e0b',
        secondary: '#d97706',
        tagline: 'Тёмная энергия бьёт по подавленным комплексам, зависти и нереализованным амбициям, но он слишком уверен, что лучше всех',
        stats: {
          hp: 78,
          speed: 95,
          damage: 54,
          fireRate: 96
        },
        maxHp: 122,
        speed: 308,
        radius: 21,
        weapon: {
          type: 'smg',
          pellets: 1,
          spread: 0.085,
          damage: 21,
          fireDelay: 0.092,
          reloadTime: 1.22,
          magSize: 32,
          bulletSpeed: 980,
          bulletRadius: 3.8,
          knockback: 95,
          critChance: 0.14,
          critMult: 1.55,
          screenShake: 3.1,
          muzzleScale: 0.85,
          shellColor: '#fbbf24',
          sound: 'smg'
        },
        ultimate: {
          id: 'scream',
          name: 'Истошный крик',
          shortName: 'КРИК',
          icon: '📢',
          chargeMax: 780,
          chargePerKill: 42,
          duration: 3.6,
          color: '#ef4444'
        }
      },

      lekha: {
        id: 'lekha',
        name: 'Гараж',
        role: 'Стрелок',
        weaponName: 'Два пистолета',
        portrait: 'assets/portraits/lekha.jpg',
        accent: '#c084fc',
        secondary: '#9333ea',
        tagline: 'Тёмная энергия ломает одиночек, но против его простых понятий и плеча друзей она оказалась бессильна',
        stats: {
          hp: 78,
          speed: 78,
          damage: 86,
          fireRate: 68
        },
        maxHp: 122,
        speed: 272,
        radius: 21,
        weapon: {
          type: 'dual',
          pellets: 1,
          spread: 0.032,
          damage: 43,
          fireDelay: 0.23,
          reloadTime: 1.32,
          magSize: 14,
          bulletSpeed: 1080,
          bulletRadius: 4.5,
          knockback: 175,
          critChance: 0.34,
          critMult: 1.9,
          screenShake: 5.5,
          muzzleScale: 1.05,
          shellColor: '#fde047',
          sound: 'pistol'
        },
        ultimate: {
          id: 'bmw',
          name: 'Призыв братвы',
          shortName: 'БРАТВА',
          icon: '🚘',
          chargeMax: 780,
          chargePerKill: 42,
          duration: 3.5,
          color: '#c084fc'
        }
      },

      tema: {
        id: 'tema',
        name: 'Корсак',
        role: 'Охотник',
        weaponName: 'Степной лук',
        portrait: 'assets/portraits/tema.jpg',
        accent: '#10b981',
        secondary: '#059669',
        tagline: 'Хладнокровный и неуловимый, как степной хищник, Корсак не поддаётся чужой воле и бьёт врага раньше, чем тот успевает его заметить',
        stats: {
          hp: 84,
          speed: 86,
          damage: 94,
          fireRate: 58
        },
        maxHp: 130,
        speed: 288,
        radius: 21,
        weapon: {
          type: 'bow',
          pellets: 1,
          spread: 0.015,
          damage: 58,
          fireDelay: 0.36,
          reloadTime: 1.25,
          magSize: 12,
          bulletSpeed: 1220,
          bulletRadius: 5,
          pierce: 1,
          knockback: 210,
          critChance: 0.28,
          critMult: 1.8,
          screenShake: 4.2,
          muzzleScale: 0.45,
          shellColor: null,
          sound: 'bow'
        },
        ultimate: {
          id: 'foxes',
          name: 'Сила степей',
          shortName: 'КОРСАКИ',
          icon: '🦊',
          chargeMax: 728,
          chargePerKill: 44,
          duration: 0.6,
          foxCount: 3,
          foxHits: 10,
          foxSpeed: 340,
          foxDamage: 38,
          foxAttackCooldown: 0.55,
          color: '#10b981'
        }
      },

      shmel: {
        id: 'shmel',
        name: 'Шмель',
        role: 'Инфобез',
        weaponName: 'Мощный шокер',
        portrait: 'assets/portraits/shmel.jpg?v=20',
        accent: '#facc15',
        secondary: '#06b6d4',
        tagline: 'Эксперт по инфобезу. Его разум оказался единственной системой в городе, которую неизвестная энергия так и не смогла взломать',
        stats: {
          hp: 82,
          speed: 84,
          damage: 80,
          fireRate: 76
        },
        maxHp: 128,
        speed: 282,
        radius: 21,
        weapon: {
          type: 'taser',
          range: 220,
          coneHalfAngle: 0.46,
          pellets: 1,
          spread: 0,
          damage: 42,
          fireDelay: 0.34,
          reloadTime: 1.25,
          magSize: 16,
          bulletSpeed: 0,
          bulletRadius: 0,
          knockback: 155,
          stunDuration: 0.28,
          critChance: 0.16,
          critMult: 1.6,
          screenShake: 4.5,
          muzzleScale: 1.0,
          shellColor: null,
          sound: 'taser'
        },
        ultimate: {
          id: 'drones',
          name: 'Рой шмелей',
          shortName: 'ДРОНЫ',
          icon: '🐝',
          chargeMax: 740,
          chargePerKill: 44,
          duration: 6.0,
          droneCount: 6,
          barrierRadius: 92,
          droneDamage: 28,
          color: '#facc15'
        }
      }
    },

    CHARACTER_ORDER: ['andrey', 'pasha', 'lekha', 'tema', 'shmel'],

    ENEMY: {
      name: 'Сорвавшийся',
      bossName: 'ОЗВЕРЕВШИЙ',
      lore: 'Житель города со спортивным прошлым. Постоянные пробки, толпы людей и сумасшедший темп жизни в мегаполисе накапливают в нём много скрытой и подавленной агрессии',
      bossLore: 'Следующая стадия Сорвавшегося, когда от человека не осталось вообще ничего, кроме чистой ярости',
      portrait: 'assets/portraits/boris.jpg',
      baseHp: 65,
      hpPerWave: 13,
      baseSpeed: 132,
      speedPerWave: 6,
      maxSpeed: 235,
      baseDamage: 10,
      damagePerWave: 0.45,
      radius: 23,
      lungeDist: 145,
      lungeWindup: 0.28,
      lungeDuration: 0.23,
      lungeSpeed: 390,
      lungeCooldown: 1.85,
      attackRange: 44,
      attackCooldown: 0.76,
      score: 100,

      // Босс 1 (лёгкий, но живучий — не умирает с пары выстрелов)
      bossEveryNWaves: 7,
      bossRadius: 34,
      bossBaseHp: 1650,
      bossHpPerEncounter: 750,
      bossBaseSpeed: 150,
      bossDamage: 18,
      bossLungeDist: 225,
      bossLungeSpeed: 460,
      bossDashBurst: 2,
      bossScore: 800
    },

    ZOMBOTKIN: {
      name: 'Желчеплюй',
      bossName: 'СМРАД',
      lore: 'Когда город накрыла волна неизвестной энергии, ему даже не пришлось сопротивляться — воли у него давно не осталось. Неизвестная энергия просто вскрыла всё, что он так старательно топил на дне стакана',
      bossLore: 'Одного его присутствия хватает, чтобы воздух стал ядовитым — он не просто плюётся желчью, он отравляет всё вокруг себя',
      portrait: 'assets/portraits/zombotkin.jpg',
      minWave: 8,
      spawnChance: 0.26,
      baseHp: 140,
      hpPerWave: 24,
      baseSpeed: 106,
      speedPerWave: 5,
      maxSpeed: 190,
      contactDamage: 14,
      spitDamage: 16,
      spitSpeed: 440,
      spitRange: 470,
      preferredDist: 235,
      spitCooldown: 2.15,
      radius: 26,
      score: 180,

      // Босс 2 (средний)
      bossRadius: 38,
      bossBaseHp: 3200,
      bossHpPerEncounter: 1400,
      bossBaseSpeed: 124,
      bossSpitDamage: 22,
      bossPuddleDamage: 12,
      bossAuraRadius: 126,
      bossAuraDamage: 11,
      bossScore: 1250
    },

    MACHINIST: {
      name: 'Машинист',
      bossName: 'ТОВАРНЯК',
      lore: 'Сломленный несбывшейся мечтой, он вообразил себя поездом и таранит всё на своём пути, не сбавляя хода',
      bossLore: 'Массивный и живучий гигант. Медленно набирает ход, но его невозможно сбить с пути или оглушить во время разбега',
      portrait: 'assets/portraits/machinist.jpg?v=21',
      minWave: 15,
      spawnChance: 0.22,
      baseHp: 210,
      hpPerWave: 32,
      baseSpeed: 102,
      speedPerWave: 4.5,
      maxSpeed: 162,
      radius: 27,
      meleeDamage: 22,
      ramSpeed: 345,
      ramDamage: 36,
      ramDuration: 0.72,
      ramWindup: 0.62,
      ramCooldown: 4.2,
      score: 260,

      // Босс 3 (тяжёлый)
      bossWaveInterval: 21,
      bossRadius: 40,
      bossBaseHp: 5400,
      bossHpPerEncounter: 2400,
      bossBaseSpeed: 88,
      bossMeleeDamage: 48,
      bossTrainDamage: 115,
      bossTrainSpeed: 420,
      bossDrinkDuration: 0.98,
      bossTrainDuration: 1.72,
      bossTrainCooldown: 4.8,
      bossScore: 2200
    },

    FIREMAN: {
      name: 'Выгоревший',
      bossName: 'ПЕПЕЛИЩЕ',
      lore: 'Он отдал работе всю жизнь, оставшись без семьи и без побед, пока внутри не осталась лишь выжженная пустота',
      bossLore: 'Пепелище не просто несёт огонь — он превращает в мёртвую пустыню каждый квартал, оставляя за собой только горящую землю и удушливый дым',
      portrait: 'assets/portraits/fireman.jpg?v=11',
      minWave: 22,
      spawnChance: 0.24,
      baseHp: 195,
      hpPerWave: 30,
      baseSpeed: 175,
      speedPerWave: 4.5,
      maxSpeed: 228,
      radius: 17,
      contactDamage: 17,
      fireballDamage: 20,
      fireballSpeed: 470,
      fireballCount: 2,
      fireballCone: 0.30,
      fireRange: 420,
      preferredDist: 215,
      spitCooldown: 2.35,
      score: 300,

      // Босс 4 (очень тяжёлый)
      bossWaveInterval: 28,
      bossRadius: 17,
      bossBaseHp: 8200,
      bossHpPerEncounter: 3600,
      bossBaseSpeed: 225,
      bossContactDamage: 24,
      bossFireballDamage: 28,
      bossFireballSpeed: 540,
      bossFireballCount: 6,
      bossFireballCone: 0.88,
      bossFireRange: 510,
      bossPreferredDist: 205,
      bossSpitCooldown: 1.95,
      bossFireZoneDamage: 15,
      bossFireZoneRadius: 48,
      bossFireZoneDuration: 6.0,
      bossBurnDamage: 8,
      bossBurnTicks: 3,
      bossScore: 2800
    },

    PICKUPS: {
      dropChance: 0.22,
      bossDropCount: 2,
      lifetime: 16,
      radius: 17,
      types: {
        medkit: {
          id: 'medkit',
          label: '+45 HP',
          title: 'Аптечка',
          color: '#22c55e',
          glow: 'rgba(34, 197, 94, 0.45)',
          heal: 45,
          weight: 34
        },
        speed: {
          id: 'speed',
          label: 'УСКОРЕНИЕ!',
          title: 'Энергетик',
          color: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.45)',
          duration: 8.5,
          multiplier: 1.38,
          weight: 24
        },
        infiniteAmmo: {
          id: 'infiniteAmmo',
          label: 'БЕСКОНЕЧНЫЕ ПАТРОНЫ!',
          title: 'Бескон. патроны',
          color: '#f59e0b',
          glow: 'rgba(245, 158, 11, 0.45)',
          duration: 7.5,
          weight: 22
        },
        superLight: {
          id: 'superLight',
          label: 'МОЩНЫЙ ФОНАРЬ!',
          title: 'Прожектор',
          color: '#fef08a',
          glow: 'rgba(254, 240, 138, 0.5)',
          duration: 10,
          weight: 20
        }
      }
    }
  };
})(window.NightBrawl = window.NightBrawl || {});
