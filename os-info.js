'use strict';

// Задание 1 (Базовый уровень): базовая информация о платформе и архитектуре.
// Запуск: node os-info.js
const { GROUP, getPlatformInfo, formatUptime, platformMessage } = require('./os-lib');

const info = getPlatformInfo();

console.log(`=== Информация о системе (группа ${GROUP}) ===`);
console.log(`Платформа:      ${info.platform}`); // os.platform()
console.log(`Тип ОС:         ${info.type}`); // os.type()
console.log(`Архитектура:    ${info.arch}`); // os.arch()
console.log(`Версия ОС:      ${info.release}`); // os.release()
console.log(`Имя хоста:      ${info.hostname}`); // os.hostname()
console.log(`Время работы:   ${formatUptime(info.uptimeSeconds)} (${Math.floor(info.uptimeSeconds)} сек)`); // os.uptime()
console.log('');
console.log(platformMessage(info.platform));
