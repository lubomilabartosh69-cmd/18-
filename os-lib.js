'use strict';

// Общий модуль лабораторной работы №18: функции сбора данных через встроенный модуль os.
// Внешних зависимостей нет.
const os = require('os');

const GROUP = 'ББМО-01-23';
const BYTES_IN_GB = 1024 ** 3;

const gb = (bytes) => (bytes / BYTES_IN_GB).toFixed(2);
const pad = (n) => String(n).padStart(2, '0');

// 12312 -> "3 ч 25 мин 12 сек"
function formatUptime(totalSeconds) {
  const s = Math.floor(totalSeconds);
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const parts = [];
  if (days > 0) parts.push(`${days} д`);
  parts.push(`${hours} ч`, `${minutes} мин`, `${seconds} сек`);
  return parts.join(' ');
}

// Дата и время в формате YYYY-MM-DD HH:MM:SS (локальное время)
function timestamp(date = new Date()) {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

// ---------- Задание 1: платформа ----------

function platformMessage(platform) {
  switch (platform) {
    case 'win32':
      return 'Вы работаете в Windows';
    case 'linux':
      return 'Вы работаете в Linux';
    case 'darwin':
      return 'Вы работаете в macOS';
    default:
      return 'Неизвестная платформа';
  }
}

function getPlatformInfo() {
  return {
    platform: os.platform(),
    type: os.type(),
    arch: os.arch(),
    release: os.release(),
    hostname: os.hostname(),
    uptimeSeconds: os.uptime(),
  };
}

// ---------- Задание 2: процессор, память, загрузка ----------

function getCpuInfo() {
  const cpus = os.cpus();
  const speeds = cpus.map((c) => c.speed);
  const avgSpeed = speeds.length ? Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length) : 0;
  return {
    cores: cpus.length,
    model: cpus.length ? cpus[0].model.trim() : 'неизвестно',
    speeds, // частота каждого ядра, МГц
    avgSpeed, // 0, если система не сообщает частоту (например, ARM, контейнеры)
  };
}

function getMemoryInfo() {
  const total = os.totalmem();
  const free = os.freemem();
  const used = total - free;
  return {
    totalBytes: total,
    freeBytes: free,
    usedBytes: used,
    totalGb: gb(total),
    freeGb: gb(free),
    usedGb: gb(used),
    usedPercent: Number(((used / total) * 100).toFixed(1)),
    freePercent: Number(((free / total) * 100).toFixed(1)),
  };
}

// На Windows os.loadavg() всегда возвращает [0, 0, 0] — метрика недоступна
function getLoadAverage() {
  const available = os.platform() !== 'win32';
  return { values: os.loadavg(), available };
}

// ---------- Задание 3: сеть и пользователь ----------

// AA:BB:CC:DD:EE:FF -> AA:BB:CC:**:**:**
function maskMac(mac) {
  if (!mac) return 'нет';
  const parts = mac.toUpperCase().split(':');
  if (parts.length !== 6) return mac;
  return [...parts.slice(0, 3), '**', '**', '**'].join(':');
}

// В Node 18.0–18.3 поле family было числом (4/6), позже стало строкой
const isIPv4 = (a) => a.family === 'IPv4' || a.family === 4;
const isIPv6 = (a) => a.family === 'IPv6' || a.family === 6;

function getNetworkInfo() {
  const raw = os.networkInterfaces();
  const interfaces = Object.entries(raw).map(([name, addrs]) => {
    const list = addrs || [];
    const v4 = list.find(isIPv4);
    const v6 = list.find(isIPv6);
    const withMac = list.find((a) => a.mac && a.mac !== '00:00:00:00:00:00');
    return {
      name,
      ipv4: v4 ? v4.address : null,
      ipv6: v6 ? v6.address : null,
      mac: withMac ? withMac.mac : (list[0] && list[0].mac) || null,
      internal: list.length > 0 && list.every((a) => a.internal),
    };
  });

  // "Основной" интерфейс — первый внешний (не internal) с IPv4-адресом
  const primary = interfaces.find((i) => !i.internal && i.ipv4) || null;
  return { interfaces, primary };
}

function getUserInfo() {
  let info;
  try {
    info = os.userInfo();
  } catch (e) {
    return { error: e.message };
  }
  const isUnix = info.uid >= 0; // на Windows uid и gid равны -1
  return {
    username: info.username,
    uid: isUnix ? info.uid : null,
    gid: isUnix ? info.gid : null,
    homedir: info.homedir,
    shell: info.shell, // на Windows равно null
    isUnix,
    isRoot: isUnix ? info.uid === 0 : null, // на Windows определить root нельзя
  };
}

// ---------- Задание 4: снимок и загрузка CPU ----------

// Полный снимок системы: данные заданий 1-3 + метка времени и группа
function collectSnapshot() {
  const network = getNetworkInfo();
  return {
    timestamp: timestamp(),
    group: GROUP,
    system: getPlatformInfo(),
    cpu: getCpuInfo(),
    memory: getMemoryInfo(),
    loadAverage: getLoadAverage(),
    network: {
      interfaces: network.interfaces.map((i) => ({ ...i, mac: maskMac(i.mac) })), // MAC маскируются
      primary: network.primary ? network.primary.name : null,
    },
    user: getUserInfo(),
  };
}

// Суммарные счётчики времени всех ядер (os.cpus()[i].times)
function sampleCpu() {
  let idle = 0;
  let total = 0;
  for (const cpu of os.cpus()) {
    for (const value of Object.values(cpu.times)) total += value;
    idle += cpu.times.idle;
  }
  return { idle, total };
}

// Загрузка CPU за интервал между двумя замерами, %
// total_diff = разница общего времени, busy_diff = total_diff - idle_diff
// загрузка = busy_diff / total_diff * 100
function calcCpuLoad(prev, curr) {
  const totalDiff = curr.total - prev.total;
  const idleDiff = curr.idle - prev.idle;
  if (totalDiff <= 0) return 0;
  const busyDiff = totalDiff - idleDiff;
  return Math.min(100, Math.max(0, (busyDiff / totalDiff) * 100));
}

// Уровень загрузки: > 80% критично, > 50% предупреждение, иначе норма
function cpuLevel(load) {
  if (load > 80) return 'critical';
  if (load > 50) return 'warning';
  return 'normal';
}

module.exports = {
  GROUP,
  gb,
  formatUptime,
  timestamp,
  platformMessage,
  getPlatformInfo,
  getCpuInfo,
  getMemoryInfo,
  getLoadAverage,
  maskMac,
  getNetworkInfo,
  getUserInfo,
  collectSnapshot,
  sampleCpu,
  calcCpuLoad,
  cpuLevel,
};
