#!/usr/bin/env bash
# Updates psychosurf.ru to the newest code from GitHub: server, app, advice texts and web server.
# Run on the server as root:  bash /opt/psychosurf/app/deploy/update.sh
# If any step fails, it stops and says so; the site keeps the previous app files.
set -euo pipefail

APP=${APP:-/opt/psychosurf/app}
ADVICE=${ADVICE:-/opt/psychosurf/advice}
WWW=${WWW:-/var/www/psychosurf}
CADDYFILE=${CADDYFILE:-/etc/caddy/Caddyfile}
HEALTH=${HEALTH:-http://localhost:3000/api/health}
as_app() { sudo -u psychosurf -H "$@"; }

install_all() {
  echo "== 1/4 Сервер"
  (cd "$APP/server" && as_app npm ci --omit=dev --no-audit --no-fund --loglevel=error)

  echo "== 2/4 Приложение"
  (cd "$APP/web" && as_app npm ci --no-audit --no-fund --loglevel=error && as_app npm run build:site --loglevel=error)
  test -s "$APP/web/dist/index.html"

  echo "== 3/4 Запуск"
  systemctl restart psychosurf
  for _ in $(seq 1 30); do
    curl -fsS "$HEALTH" >/dev/null 2>&1 && break
    sleep 1
  done
  curl -fsS "$HEALTH" >/dev/null

  # assets/ first, then index.html, so nobody gets a page without its files.
  # Old files in assets/ stay for a month for people with the app still open.
  mkdir -p "$WWW/assets"
  cp -r "$APP/web/dist/assets/." "$WWW/assets/"
  cp -r "$APP/web/dist/." "$WWW/"
  find "$WWW/assets" -type f -mtime +30 -delete
  chmod -R a+rX "$WWW"

  echo "== 4/4 Адрес psychosurf.ru"
  if ! cmp -s "$APP/deploy/Caddyfile" "$CADDYFILE"; then
    caddy validate --adapter caddyfile --config "$APP/deploy/Caddyfile" >/dev/null 2>&1
    if [ -f "$CADDYFILE" ]; then cp "$CADDYFILE" "$CADDYFILE.before-$(date +%F-%H%M%S)"; fi
    install -m 644 "$APP/deploy/Caddyfile" "$CADDYFILE"
    systemctl reload caddy
  fi

  echo
  echo "ГОТОВО. Открой https://psychosurf.ru"
}

trap 'echo; echo "НЕ ПОЛУЧИЛОСЬ (строка $LINENO). Скопируй последние строки и пришли Claude." >&2' ERR
set -E

if [ "${1:-}" != "--pulled" ]; then
  as_app git -C "$APP" pull --ff-only --quiet
  # Texts of the advice live in a private repo, read with its own key.
  as_app env GIT_SSH_COMMAND="ssh -i /opt/psychosurf/.ssh/advice_key" git -C "$ADVICE" pull --ff-only --quiet
  exec bash "$APP/deploy/update.sh" --pulled # the script itself may have just changed
fi
install_all
