'use strict';

// Задание 4 (Сложный уровень): мониторинг системы в реальном времени.
// Запуск:        node os-monitor.js
// Дополнительно: node os-monitor.js --interval 1000   (интервал в мс, по умолчанию 2000)
//                node os-monitor.js --lines            (каждая строка отдельно, без перерисовки через \r)
//                node os-monitor.js --count 5          (остановиться после 5 замеров)
// Выход: Ctrl+C
const fs = require('fs');
const path = require('path');
const {
  GROUP,
  collectSnapshot,
  getMemoryInfo,
  sampleCpu,
  calcCpuLoad,
  cpuLevel,
  timestamp,
} = require('./os-lib');

const LOG_FILE = path.join(__dirname, 'monitor.log');

function argValue(name, def) {
  const i = process.argv.indexOf(name);
  if (i === -1) return def;
  const n = Number(process.argv[i + 1]);
  return Number.isFinite(n) && n > 0 ? n : def;
}
const INTERVAL_MS = argValue('--interval', 2000);
const MAX_TICKS = argValue('--count', Infinity);
const NEW_LINES = process.argv.includes('--lines') || !process.stdout.isTTY;

let warnings = 0;
let ticks = 0;
let lastLineLength = 0;
let timer = null;

// Запись аномалий в monitor.log: [YYYY-MM-DD HH:MM:SS] [ГРУППА] Предупреждение: ...
function logAnomaly(text) {
  warnings++;
  fs.appendFileSync(LOG_FILE, `[${timestamp()}] [${GROUP}] Предупреждение: ${text}\n`);
}

// 1. Первичный сбор данных: все данные из предыдущих заданий в одном объекте
const snapshot = collectSnapshot();
console.log(`Мониторинг (группа ${GROUP}). Ctrl+C для выхода.`);
console.log('');
console.log('--- Первичный сбор данных (снимок системы) ---');
console.log(JSON.stringify(snapshot, null, 2));
console.log('');

// 2. Расчёт загрузки CPU за интервал: два замера os.cpus() с паузой
let prevSample = sampleCpu();

function render(line) {
  if (NEW_LINES) {
    console.log(line);
    return;
  }
  // 3. Перерисовка в одной строке через \r (хвост предыдущей строки затираем пробелами)
  process.stdout.write(`\r${line.padEnd(lastLineLength)}`);
  lastLineLength = line.length;
}

function tick() {
  const currSample = sampleCpu();
  const cpuLoad = calcCpuLoad(prevSample, currSample);
  prevSample = currSample;
  const mem = getMemoryInfo();

  // 4. Адаптивное поведение
  const level = cpuLevel(cpuLoad);
  let mark = '';
  if (level === 'critical') {
    mark = '  ⚠⚠';
    logAnomaly(`критическая загрузка CPU: ${cpuLoad.toFixed(1)}% (порог 80%)`);
  } else if (level === 'warning') {
    mark = '  ⚠';
    logAnomaly(`высокая загрузка CPU: ${cpuLoad.toFixed(1)}% (порог 50%)`);
  }
  if (mem.freePercent < 10) {
    mark += '  ⚠ мало памяти';
    logAnomaly(`свободной памяти меньше 10%: ${mem.freePercent}% (${mem.freeGb} ГБ)`);
  }

  render(`CPU: ${cpuLoad.toFixed(1)}% | RAM: ${mem.usedPercent}% (${mem.freeGb} ГБ свободно)${mark}`);

  ticks++;
  if (ticks >= MAX_TICKS) shutdown();
}

// Корректное завершение
function shutdown() {
  if (timer) clearInterval(timer);
  timer = null;
  if (!NEW_LINES) process.stdout.write('\n');
  console.log(`Мониторинг остановлен. Предупреждений: ${warnings}`);
  process.exit(0);
}

process.on('SIGINT', () => {
  if (!NEW_LINES) process.stdout.write('^C\n');
  else console.log('^C');
  shutdown();
});
process.on('SIGTERM', shutdown);

timer = setInterval(tick, INTERVAL_MS);
