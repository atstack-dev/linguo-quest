import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, 'dist');
const PORT = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function isPrivateLanIp(ip) {
  if (ip.startsWith('192.168.') || ip.startsWith('10.')) return true;
  if (ip.startsWith('172.')) {
    const second = Number(ip.split('.')[1]);
    return second >= 16 && second <= 31;
  }
  return false;
}

function scoreInterface(name, ip) {
  const lower = name.toLowerCase();
  let score = 0;
  if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('wlan') || lower.includes('беспровод')) {
    score += 100;
  } else if (lower.includes('ethernet') || lower.includes('local')) {
    score += 60;
  }
  if (lower.includes('vpn') || lower.includes('radmin') || lower.includes('virtual') || lower.includes('vethernet') || lower.includes('vmware')) {
    score -= 80;
  }
  if (ip.startsWith('192.168.')) score += 40;
  else if (isPrivateLanIp(ip)) score += 30;
  return score;
}

export function getLanEndpoints(port = PORT) {
  const nets = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      if (addr.address.startsWith('169.254.')) continue; // link-local
      candidates.push({
        name,
        ip: addr.address,
        score: scoreInterface(name, addr.address),
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const endpoints = candidates.map((c, idx) => ({
    label: `${c.name} (${c.ip})`,
    url: `http://${c.ip}:${port}`,
    recommended: idx === 0,
  }));

  if (endpoints.length === 0) {
    endpoints.push({
      label: 'Локально (localhost)',
      url: `http://localhost:${port}`,
      recommended: true,
    });
  }

  return endpoints;
}

function safeResolveDist(urlPathname) {
  const cleanPath = decodeURIComponent(urlPathname.split('?')[0]);
  const rel = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const resolved = path.resolve(DIST_DIR, rel);
  if (!resolved.startsWith(DIST_DIR + path.sep) && resolved !== path.join(DIST_DIR, 'index.html')) {
    return null;
  }
  return resolved;
}

if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  console.error('Сборка dist/ не найдена. Сначала выполните: npm.cmd run build');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (reqUrl.pathname === '/api/lan-info') {
    const endpoints = getLanEndpoints(PORT);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify({ port: PORT, endpoints }));
    return;
  }

  let filePath = safeResolveDist(reqUrl.pathname);
  if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback for client routes
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const isImmutable = filePath.includes(`${path.sep}assets${path.sep}`);

  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': isImmutable ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', async () => {
  const endpoints = getLanEndpoints(PORT);
  const primary = endpoints[0];

  console.log('\n==================================================');
  console.log('  LinguoQuest запущен и готов к работе на телефоне!');
  console.log('==================================================\n');
  console.log(`  На этом ПК:      http://localhost:${PORT}`);
  for (const ep of endpoints) {
    console.log(`  ${ep.recommended ? '★ Wi-Fi / LAN:' : '  Доп. сеть:  '}   ${ep.url}  [${ep.label}]`);
  }
  console.log('\n  Отсканируйте QR-код камерой телефона (телефон и ПК должны быть в одном Wi-Fi):\n');

  try {
    const qr = await QRCode.toString(primary.url, { type: 'terminal', small: true });
    console.log(qr);
  } catch {
    console.log(`  Откройте в браузере телефона: ${primary.url}\n`);
  }

  console.log('  Установка как приложение:');
  console.log('  • Android (Chrome): меню ⋮ -> «Добавить на главный экран»');
  console.log('  • iPhone (Safari): кнопка Поделиться -> «На экран „Домой“»');
  console.log('\n  Нажмите Ctrl+C чтобы остановить сервер.\n');
});
