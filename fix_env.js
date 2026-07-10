const { Client } = require('ssh2');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 120000
};

const conn = new Client();
conn.on('ready', () => {
  console.log('=== Connected to VPS to strictly rewrite .env keys ===');
  
  // Script python/node di VPS untuk parsing dan rewrite .env agar rapi dan tidak merusak syntax
  const script = `node -e '
const fs = require("fs");
const file = "/root/cuanflix_v2_deploy/.env";
let content = fs.readFileSync(file, "utf8");

// Parse lines
let lines = content.split(/\\r?\\n/);
let keys = {};

lines.forEach((line, idx) => {
  let m = line.match(/^([A-Z0-9_]+)\\s*=\\s*(.*)$/);
  if (m) {
    keys[m[1]] = { val: m[2], index: idx };
  }
});

// Update or insert keys
const updates = {
  DATABASE_URL: "\\"postgresql://cuanflix_user:cuanflix_secure_pass_2026@localhost:5432/cuanflix?schema=public\\"",
  NEXT_PUBLIC_APP_URL: "\\"https://cuanflix.site\\"",
  NEXTAUTH_URL: "\\"https://cuanflix.site\\"",
  AUTH_URL: "\\"https://cuanflix.site\\"",
  AUTH_REDIRECT_PROXY_URL: "\\"https://cuanflix.site/api/auth\\"",
  AUTH_TRUST_HOST: "true"
};

Object.entries(updates).forEach(([k, v]) => {
  if (keys[k] !== undefined) {
    lines[keys[k].index] = k + "=" + v;
  } else {
    lines.push(k + "=" + v);
  }
});

fs.writeFileSync(file, lines.join("\\n"), "utf8");
console.log("✅ Server .env updated successfully!");
'`;

  conn.exec(script, (err, stream) => {
    if (err) throw err;
    stream.on('close', () => {
      console.log('=== .env write task finished ===');
      conn.end();
    })
    .on('data', (d) => process.stdout.write(d.toString()))
    .stderr.on('data', (d) => process.stderr.write(d.toString()));
  });
}).connect(config);
