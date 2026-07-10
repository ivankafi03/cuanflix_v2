// fix_nginx.js
// Check all nginx configs and fix/create proper one for cuanflix.site
const { Client } = require('ssh2');
const conn = new Client();

function run(conn, cmd, label) {
  return new Promise(res => {
    if (label) console.log(`\n=== ${label} ===`);
    conn.exec(cmd, (err, stream) => {
      if (err) { console.error(err.message); return res(''); }
      stream.on('data', d => process.stdout.write(d.toString()))
            .stderr.on('data', d => process.stderr.write(d.toString()));
      stream.on('close', () => res());
    });
  });
}

const nginxConfig = `
server {
    listen 80;
    server_name cuanflix.site www.cuanflix.site;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name cuanflix.site www.cuanflix.site;

    ssl_certificate /etc/letsencrypt/live/cuanflix.site/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/cuanflix.site/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    client_max_body_size 50M;

    # Proxy all requests to Next.js
    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # Cache static assets
    location /_next/static/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Public files
    location /public/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
`;

conn.on('ready', async () => {
  console.log('SSH connected.');

  // Show all nginx site configs
  await run(conn, 'ls -la /etc/nginx/sites-enabled/', 'Nginx sites-enabled');
  await run(conn, 'ls -la /etc/nginx/sites-available/', 'Nginx sites-available');
  
  // Check if cuanflix config exists anywhere
  await run(conn, 'find /etc/nginx -name "*cuan*" 2>/dev/null', 'Existing cuanflix nginx config');
  
  // Check certbot certs
  await run(conn, 'ls /etc/letsencrypt/live/ 2>/dev/null || echo "No certs found"', 'SSL Certs');

  // Check what port is being listened on externally
  await run(conn, 'ss -tlnp | grep -E "80|443|3001"', 'Listening ports');

  conn.end();
}).on('error', err => {
  console.error('SSH error:', err.message);
  process.exit(1);
}).connect({
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 30000
});
