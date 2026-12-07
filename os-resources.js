'use strict';

// Задание 2 (Средний уровень): процессор, память, средняя загрузка, адаптивный вывод.
// Запуск: node os-resources.js
const { GROUP, getCpuInfo, getMemoryInfo, getLoadAverage } = require('./os-lib');

const cpu = getCpuInfo();
const mem = getMemoryInfo();
const load = getLoadAverage();

console.log('=== Информация о процессоре ===');
console.log(`Количество логических ядер: ${cpu.cores}`);
console.log(`Модель процессора:          ${cpu.model}`);
console.log('Частота каждого ядра:');
cpu.speeds.forEach((speed, i) => {
  console.log(`  Ядро ${String(i).padStart(2, ' ')}: ${speed} МГц`);
});
if (cpu.avgSpeed === 0) {
  console.log('Средняя частота:            недоступна (система не сообщает частоту ядер)');
} else {
  console.log(`Средняя частота:            ${cpu.avgSpeed} МГц`);
}

console.log('');
console.log('=== Информация о памяти ===');
console.log(`Общий объём:   ${mem.totalGb} ГБ`);
console.log(`Свободно:      ${mem.freeGb} ГБ`);
console.log(`Использовано:  ${mem.usedGb} ГБ (${mem.usedPercent}%)`);

console.log('');
console.log('=== Средняя загрузка системы ===');
if (load.available) {
  const [m1, m5, m15] = load.values.map((v) => v.toFixed(2));
  console.log(`Массив значений: [${load.values.map((v) => v.toFixed(2)).join(', ')}]`);
  console.log(`За 1 минуту:     ${m1}`);
  console.log(`За 5 минут:      ${m5}`);
  console.log(`За 15 минут:     ${m15}`);
} else {
  console.log('Недоступно в Windows (os.loadavg() всегда возвращает [0, 0, 0])');
}

console.log('');
// Адаптивный вывод
if (GROUP === 'ББМО-01-23') console.log(`Группа: ${GROUP}`);
if (mem.freePercent < 20) {
  console.log(`⚠ Предупреждение: свободной памяти меньше 20% (свободно ${mem.freePercent}%)`);
} else {
  console.log('Память в норме');
}
