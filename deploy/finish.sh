#!/usr/bin/env bash
set -euo pipefail
cd /opt/gexabit

if [ ! -f .env ]; then
  cp .env.example .env
  sed -i "s|^ADMIN_TOKEN=.*|ADMIN_TOKEN=$(openssl rand -hex 32)|" .env
  echo "создан .env со случайным ADMIN_TOKEN"
fi
grep -q 'change-me' .env && sed -i "s|^ADMIN_TOKEN=.*|ADMIN_TOKEN=$(openssl rand -hex 32)|" .env
grep -q '^BREVO_API_KEY=$' .env && echo "ВНИМАНИЕ: BREVO_API_KEY пуст — коды будут только в логе"

[ -f public/index.html ] && sed -i 's/Meridian/GexaBit/g; s/meridian/gexabit/g' public/index.html
node tools/fix-index.js

npm install --omit=dev
chown -R gexa:gexa /opt/gexabit
chmod 600 .env

cp deploy/gexabit.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now gexabit
sleep 2
systemctl is-active --quiet gexabit || { journalctl -u gexabit -n 40 --no-pager; exit 1; }

cp deploy/nginx.conf /etc/nginx/sites-available/gexabit
ln -sf /etc/nginx/sites-available/gexabit /etc/nginx/sites-enabled/gexabit
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw --force enable
systemctl enable --now fail2ban

certbot --nginx -d gexabit.com -d www.gexabit.com --non-interactive --agree-tos -m admin@gexabit.com --redirect
systemctl reload nginx
echo "готово: https://gexabit.com"