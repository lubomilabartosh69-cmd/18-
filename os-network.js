'use strict';

// Задание 3 (Продвинутый уровень): сетевые интерфейсы и информация о пользователе.
// Запуск: node os-network.js
const { GROUP, getNetworkInfo, getUserInfo, maskMac } = require('./os-lib');

const { interfaces, primary } = getNetworkInfo();

console.log('=== Сетевые интерфейсы ===');
for (const i of interfaces) {
  console.log(`Интерфейс: ${i.name}`);
  console.log(`  IPv4:      ${i.ipv4 || 'нет'}`);
  console.log(`  IPv6:      ${i.ipv6 || 'нет'}`);
  console.log(`  MAC:       ${maskMac(i.mac)}`); // MAC-адреса маскируются
  console.log(`  Внутренний: ${i.internal ? 'да' : 'нет'}`);
  console.log('');
}
console.log(`Всего интерфейсов: ${interfaces.length}`);
console.log(`Основной интерфейс: ${primary ? `${primary.name} (${primary.ipv4})` : 'не найден (нет внешнего IPv4)'}`);

const user = getUserInfo();
console.log('');
console.log('=== Информация о пользователе ===');
if (user.error) {
  console.log(`Не удалось получить данные: ${user.error}`);
} else {
  console.log(`Имя пользователя:     ${user.username}`);
  console.log(`UID:                  ${user.isUnix ? user.uid : 'н/д (Windows)'}`);
  console.log(`GID:                  ${user.isUnix ? user.gid : 'н/д (Windows)'}`);
  console.log(`Домашняя директория:  ${user.homedir}`);
  console.log(`Оболочка:             ${user.shell || 'н/д'}`);
}

// Безопасность: для группы ББМО-01-23 проверяем, что пользователь не root
console.log('');
console.log(`Группа:               ${GROUP}`);
if (user.error || user.isRoot === null) {
  console.log('Проверка root:        не поддерживается в этой ОС (Windows)');
} else if (user.isRoot) {
  console.log('Проверка root:        да');
  console.log('⚠ Предупреждение: скрипт запущен от имени root. Это небезопасно, используйте обычного пользователя.');
} else {
  console.log('Проверка root:        нет');
}
