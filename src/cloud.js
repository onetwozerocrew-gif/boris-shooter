import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyC8E3ltwBcAVhDmS-2KEPT2yNMK4cEBm0w',
  authDomain: 'night-brawl-game-2026-9194e.firebaseapp.com',
  projectId: 'night-brawl-game-2026-9194e',
  storageBucket: 'night-brawl-game-2026-9194e.firebasestorage.app',
  messagingSenderId: '586310940570',
  appId: '1:586310940570:web:ff2db7eb42fccf2c18ec23'
};

const NB = (window.window ? (window.NightBrawl = window.NightBrawl || {}) : {});
const NICK_KEY = (NB.CONFIG && NB.CONFIG.NICK_KEY) || 'night_brawl_nick_v1';

let app = null;
let auth = null;
let db = null;
let ready = false;
let currentNick = '';
let authResolved = false;
let lastAuthPayload = { user: null, profile: null };
const authListeners = new Set();

try {
  currentNick = localStorage.getItem(NICK_KEY) || '';
} catch (err) {
  currentNick = '';
}

function saveNickLocally(nick) {
  currentNick = nick || '';
  try {
    if (currentNick) {
      localStorage.setItem(NICK_KEY, currentNick);
    } else {
      localStorage.removeItem(NICK_KEY);
    }
  } catch (err) {
    // Хранилище недоступно — храним ник только в памяти текущей вкладки
  }
}

function normalizeNick(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ');
}

function validateCredentials(nick, pin) {
  const cleanNick = normalizeNick(nick);
  if (!/^[a-zA-Zа-яА-ЯёЁ0-9 _-]{2,16}$/.test(cleanNick)) {
    throw new Error('Ник: 2–16 символов (буквы, цифры, пробел, _ или -)');
  }
  const cleanPin = String(pin || '').trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    throw new Error('PIN должен состоять ровно из 4 цифр');
  }
  return { cleanNick, cleanPin };
}

function nickToEmail(nick) {
  const bytes = new TextEncoder().encode(nick.toLowerCase());
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return 'u_' + hex + '@nb.game';
}

function pinToPassword(pin) {
  return 'NBpin#' + pin;
}

function clampInt(val, min, max) {
  const n = Math.round(Number(val) || 0);
  return Math.max(min, Math.min(max, n));
}

function sanitizeUpgrades(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    andrey: clampInt(src.andrey, 0, 3),
    pasha: clampInt(src.pasha, 0, 3),
    lekha: clampInt(src.lekha, 0, 3),
    tema: clampInt(src.tema, 0, 3),
    shmel: clampInt(src.shmel, 0, 3)
  };
}

function sanitizeHeroStats(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const allowed = ['andrey', 'pasha', 'lekha', 'tema', 'shmel'];
  for (let i = 0; i < allowed.length; i++) {
    const id = allowed[i];
    const st = raw[id];
    if (st && typeof st === 'object') {
      out[id] = {
        score: clampInt(st.score, 0, 10000000),
        wave: clampInt(st.wave, 0, 999)
      };
    }
  }
  return out;
}

async function readProfileDoc(uid) {
  if (!db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    console.warn('[NB Cloud] Ошибка чтения профиля:', err);
    return null;
  }
}

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  ready = true;

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      const profile = await readProfileDoc(user.uid);
      const nick = (profile && profile.nick) || currentNick || 'Игрок';
      if (profile && profile.nick) {
        saveNickLocally(profile.nick);
      }
      lastAuthPayload = {
        user: { uid: user.uid, nick },
        profile
      };
    } else {
      lastAuthPayload = { user: null, profile: null };
    }
    authResolved = true;
    authListeners.forEach((cb) => {
      try {
        cb(lastAuthPayload);
      } catch (err) {
        console.warn('[NB Cloud] Ошибка обработчика авторизации:', err);
      }
    });
  });
} catch (err) {
  console.warn('[NB Cloud] Инициализация Firebase недоступна:', err);
  ready = false;
}

const cloudApi = {
  isReady() {
    return ready;
  },

  getUser() {
    if (!auth || !auth.currentUser) return null;
    return {
      uid: auth.currentUser.uid,
      nick: currentNick || 'Игрок'
    };
  },

  onAuthChange(cb) {
    if (typeof cb !== 'function') return function () {};
    authListeners.add(cb);
    if (authResolved) {
      try {
        cb(lastAuthPayload);
      } catch (err) {
        console.warn('[NB Cloud] Ошибка колбэка auth:', err);
      }
    }
    return function () {
      authListeners.delete(cb);
    };
  },

  async signInOrRegister(nick, pin) {
    if (!ready || !auth) {
      throw new Error('Облако пока недоступно — проверь подключение к интернету');
    }
    const { cleanNick, cleanPin } = validateCredentials(nick, pin);
    const email = nickToEmail(cleanNick);
    const password = pinToPassword(cleanPin);

    let cred = null;
    let isNew = false;

    try {
      cred = await signInWithEmailAndPassword(auth, email, password);
    } catch (signInErr) {
      const code = signInErr && signInErr.code ? signInErr.code : '';
      if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
        try {
          cred = await createUserWithEmailAndPassword(auth, email, password);
          isNew = true;
        } catch (regErr) {
          const rCode = regErr && regErr.code ? regErr.code : '';
          if (rCode === 'auth/email-already-in-use') {
            throw new Error('Неверный PIN для этого ника (или ник уже занят)');
          }
          if (rCode === 'auth/too-many-requests') {
            throw new Error('Слишком много попыток — подожди немного');
          }
          if (rCode === 'auth/network-request-failed') {
            throw new Error('Нет связи с сервером Firebase');
          }
          throw new Error('Не удалось войти (' + (rCode || 'ошибка сети') + ')');
        }
      } else if (code === 'auth/wrong-password') {
        throw new Error('Неверный PIN для этого ника (или ник уже занят)');
      } else if (code === 'auth/too-many-requests') {
        throw new Error('Слишком много попыток — подожди немного');
      } else if (code === 'auth/network-request-failed') {
        throw new Error('Нет связи с сервером Firebase');
      } else {
        throw new Error('Ошибка входа (' + (code || 'неизвестная') + ')');
      }
    }

    saveNickLocally(cleanNick);
    const profile = isNew ? null : await readProfileDoc(cred.user.uid);
    const finalNick = (profile && profile.nick) || cleanNick;
    if (profile && profile.nick) {
      saveNickLocally(profile.nick);
    }

    lastAuthPayload = {
      user: { uid: cred.user.uid, nick: finalNick },
      profile
    };
    authResolved = true;

    return {
      uid: cred.user.uid,
      nick: finalNick,
      isNew,
      profile
    };
  },

  async logout() {
    saveNickLocally('');
    if (!auth) return;
    try {
      await signOut(auth);
    } catch (err) {
      console.warn('[NB Cloud] Ошибка выхода:', err);
    }
  },

  async fetchProfile() {
    if (!ready || !auth || !auth.currentUser) return null;
    return readProfileDoc(auth.currentUser.uid);
  },

  async saveProgress(payload) {
    if (!ready || !auth || !auth.currentUser || !db) return false;
    const uid = auth.currentUser.uid;
    const nick = normalizeNick((payload && payload.nick) || currentNick || 'Игрок').slice(0, 20);
    if (nick.length < 2) return false;

    const highScore = clampInt(payload && payload.highScore, 0, 10000000);
    const maxWave = clampInt(payload && payload.maxWave, 0, 999);
    const coins = clampInt(payload && payload.coins, 0, 10000000);
    const upgrades = sanitizeUpgrades(payload && payload.upgrades);
    const heroStats = sanitizeHeroStats(payload && payload.heroStats);
    const rawUnlocks = (payload && payload.unlocks) || {};
    const unlocks = {
      tema: Boolean(rawUnlocks.tema),
      maxWaveCompleted: clampInt(rawUnlocks.maxWaveCompleted, 0, 999)
    };
    const savedRun = (payload && payload.savedRun && typeof payload.savedRun === 'object')
      ? payload.savedRun
      : null;
    const season = String((payload && payload.season) || (NB.CONFIG && NB.CONFIG.SEASON) || 'v21').slice(0, 16);

    try {
      await setDoc(doc(db, 'profiles', uid), {
        nick,
        highScore,
        maxWave,
        coins,
        upgrades,
        heroStats,
        unlocks,
        savedRun,
        season,
        updatedAt: serverTimestamp()
      });

      if (highScore > 0 && !(payload && payload.skipLeaderboard)) {
        const bestHero = String((payload && payload.bestHero) || '').slice(0, 24);
        await setDoc(doc(db, 'leaderboard', uid), {
          nick,
          highScore,
          maxWave,
          bestHero,
          updatedAt: serverTimestamp()
        });
      }
      return true;
    } catch (err) {
      console.warn('[NB Cloud] Не удалось сохранить прогресс в облако:', err);
      return false;
    }
  },

  async fetchLeaderboard() {
    if (!ready || !db) {
      throw new Error('Таблица лидеров недоступна без подключения к интернету');
    }
    const q = query(collection(db, 'leaderboard'), orderBy('highScore', 'desc'), limit(20));
    const snap = await getDocs(q);
    const items = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() || {};
      items.push({
        uid: docSnap.id,
        nick: data.nick || 'Игрок',
        highScore: clampInt(data.highScore, 0, 10000000),
        maxWave: clampInt(data.maxWave, 0, 999),
        bestHero: data.bestHero || ''
      });
    });
    return items;
  }
};

NB.cloud = cloudApi;
window.dispatchEvent(new CustomEvent('nb-cloud-ready', { detail: cloudApi }));
