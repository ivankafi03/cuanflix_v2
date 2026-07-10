const { Client } = require('ssh2');
const conn = new Client();

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 20000,
  debug: console.log
};

console.log("Connecting to VPS via SSH to run system setup...");

conn.on('ready', () => {
  console.log("SSH connection established! Starting installation...");
  
  // Install PostgreSQL, Node.js 20, unzip, PM2, Nginx, and Certbot
  const commands = [
    // Update system packages
    "sudo apt-get update",
    
    // Install Node.js 20 from NodeSource
    "curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -",
    "sudo apt-get install -y nodejs unzip git curl nginx certbot python3-certbot-nginx",
    
    // Install PM2 globally (run in /tmp to avoid local package.json engine conflicts)
    "cd /tmp && sudo npm install -g pm2",
    
    // Install PostgreSQL
    "sudo apt-get install -y postgresql postgresql-contrib",
    
    // Start & Enable PostgreSQL
    "sudo systemctl start postgresql",
    "sudo systemctl enable postgresql",
    
    // Create PostgreSQL User and Database
    // We use sudo -u postgres psql to run the SQL commands
    `sudo -u postgres psql -c "CREATE USER cuanflix_user WITH PASSWORD 'cuanflix_secure_pass_2026';" || true`,
    `sudo -u postgres psql -c "ALTER USER cuanflix_user WITH SUPERUSER;" || true`,
    `sudo -u postgres psql -c "CREATE DATABASE cuanflix OWNER cuanflix_user;" || true`,
    `sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE cuanflix TO cuanflix_user;" || true`,
    
    // Restart PostgreSQL to apply settings
    "sudo systemctl restart postgresql",
    
    // Setup Nginx configuration for cuanflix.site
    `echo 'server {
        listen 80;
        server_name cuanflix.site www.cuanflix.site;

        location / {
            proxy_pass http://127.0.0.1:3001;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
        }
    }' | sudo tee /etc/nginx/sites-available/cuanflix`,
    
    // Enable Nginx config and remove default
    "sudo ln -sf /etc/nginx/sites-available/cuanflix /etc/nginx/sites-enabled/",
    "sudo rm -f /etc/nginx/sites-enabled/default",
    "sudo nginx -t",
    "sudo systemctl restart nginx",
    
    // Get SSL Certificate from Let's Encrypt Certbot
    "sudo certbot --nginx -d cuanflix.site --non-interactive --agree-tos -m ivankafipradana@gmail.com --redirect || true"
  ].join(' && ');

  conn.exec(commands, (err, stream) => {
    if (err) {
      console.error("Command execution failed:", err);
      conn.end();
      process.exit(1);
    }

    stream.on('close', (code, signal) => {
      console.log(`\nSystem setup completed with code: ${code}`);
      conn.end();
      process.exit(code);
    }).on('data', (data) => {
      process.stdout.write(data.toString());
    }).stderr.on('data', (data) => {
      process.stderr.write(data.toString());
    });
  });
}).on('error', (err) => {
  console.error("SSH Connection Error:", err);
  process.exit(1);
}).connect(config);
