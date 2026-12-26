# Сервер (релиз 2)

Как устроен рабочий сервер psychosurf.ru. Настроен 2026-12-01 (З-3). Секретов здесь нет: пароли и токены только в `/opt/psychosurf/.env` на сервере (Р-34).

## Где

- Timeweb Cloud, Новосибирск, 1 ядро / 2 ГБ, Ubuntu 24.04. Аккаунт и оплата — Яна (Р-31), Лиза — пользователь с доступом к серверам и доменам.
- IP `186.243.218.170`, домен `psychosurf.ru` (A-запись на этот IP). `www` пока не настроен.
- Проверка: https://psychosurf.ru/api/health → `{"ok":true,"db":true}`.

## Вход

- `ssh root@186.243.218.170` — только по SSH-ключу (Mac Лизы). Вход по паролю выключен (`/etc/ssh/sshd_config.d/00-psychosurf.conf`).
- Запасной вход: веб-консоль в панели Timeweb с root-паролем (хранит Лиза).
- Файрвол `ufw`: открыты только 22, 80, 443.

## Что стоит

| Что | Где |
|---|---|
| Node.js 24 | `/usr/bin/node` |
| PostgreSQL 16, база и роль `psychosurf` | локально, пароль только в `.env` |
| Caddy (HTTPS, сертификат продлевает сам) | `/etc/caddy/Caddyfile` |
| Код (этот репозиторий) | `/opt/psychosurf/app`, системный пользователь `psychosurf` |
| Тексты советов (закрытый psychosurf-advice) | `/opt/psychosurf/advice`, ключ только на чтение `/opt/psychosurf/.ssh/advice_key` (deploy key «server») |
| Настройки и секреты | `/opt/psychosurf/.env` (root:psychosurf, 640) |
| Служба | `psychosurf.service` (systemd, автозапуск, перезапуск при сбое) |
| Бэкапы базы | каждую ночь 03:15 UTC, `/var/backups/psychosurf`, хранятся 14 дней (`/usr/local/bin/psychosurf-backup`) |

Caddy (`deploy/Caddyfile`): `/api/*` → `localhost:3000`, остальное — приложение из `/var/www/psychosurf`.

## Частые действия (на сервере под root)

Обновить всё после merge в main (сервер, приложение, тексты советов, настройки адреса):

```
bash /opt/psychosurf/app/deploy/update.sh
```

Закрытый тест: войти на сайт могут только адреса из `TESTER_EMAILS` в `.env` (через запятую; `*` — все). После правки `.env`: `systemctl restart psychosurf`.

Обновить только тексты советов после нового pool.json:

```
cd /opt/psychosurf/advice && sudo -u psychosurf env GIT_SSH_COMMAND="ssh -i /opt/psychosurf/.ssh/advice_key" git pull && systemctl restart psychosurf
```

Посмотреть, что пишет сервер: `journalctl -u psychosurf -n 50 --no-pager`

Восстановить базу из копии (осторожно, заменяет данные):

```
systemctl stop psychosurf && sudo -u postgres pg_restore --clean --if-exists -d psychosurf /var/backups/psychosurf/psychosurf-ГГГГ-ММ-ДД.dump && systemctl start psychosurf
```

Проверить почту для кодов (подставить свой адрес):

```
cd /opt/psychosurf/app/server && sudo -u psychosurf node --env-file=/opt/psychosurf/.env src/mailTest.js ТВОЯ@ПОЧТА
```

Настройки почты — в `.env`: `SMTP_USER`, `SMTP_PASS` (образец `server/.env.example`). Без них сервер работает, но вход по почте выключен.

## Ещё не сделано

- Общий предел писем с кодами (сейчас предел только на один адрес) — до публичного запуска, чтобы никто не мог разослать письма на тысячи чужих адресов.
- Бэкапы Timeweb (копия всего сервера вне его самого) — включить до тестеров, платит Яна.
- `www.psychosurf.ru`.
- Перед публичным запуском: `TESTER_EMAILS=*` и убрать `X-Robots-Tag` из `deploy/Caddyfile`.
- Тексты документов `/terms`, `/privacy`, `/consent`: сейчас заглушки в `web/public-site/`. Страница `/contacts` (цена и ИП) готова, цены те же, что в `web/src/data/plans.js`. Когда тексты утвердят — сменить `DOCS_VERSION` в `server/src/consent.js`.
- `TESTERS_FREE=1` — закрытый тест; убрать при запуске оплаты.
