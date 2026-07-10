const { Client } = require('ssh2');
const conn = new Client();

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 20000
};

console.log("Connecting to VPS to install and configure PostgreSQL...");

conn.on('ready', () => {
  console.log("SSH connection established! Starting PostgreSQL installation...");
  
  const commands = [
    // Kill any lingering apt/dpkg locks if they exist
    "sudo killall apt-get apt dpkg || true",
    "sudo rm -f /var/lib/dpkg/lock-frontend",
    "sudo rm -f /var/lib/dpkg/lock",
    "sudo rm -f /var/lib/apt/lists/lock",
    
    // Reconfigure dpkg in case it was interrupted
    "sudo dpkg --configure -a",
    
    // Install PostgreSQL and contrib
    "sudo apt-get update",
    "sudo apt-get install -y postgresql postgresql-contrib",
    
    // Start and Enable PostgreSQL
    "sudo systemctl start postgresql",
    "sudo systemctl enable postgresql",
    
    // Create PostgreSQL User and Database
    `sudo -u postgres psql -c "CREATE USER cuanflix_user WITH PASSWORD 'cuanflix_secure_pass_2026';" || true`,
    `sudo -u postgres psql -c "ALTER USER cuanflix_user WITH SUPERUSER;" || true`,
    `sudo -u postgres psql -c "CREATE DATABASE cuanflix OWNER cuanflix_user;" || true`,
    `sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE cuanflix TO cuanflix_user;" || true`,
    
    // Restart to apply settings
    "sudo systemctl restart postgresql"
  ].join(' && ');

  conn.exec(commands, (err, stream) => {
    if (err) {
      console.error("PostgreSQL installation command execution failed:", err);
      conn.end();
      process.exit(1);
    }

    stream.on('close', (code, signal) => {
      console.log(`\nPostgreSQL setup finished with code: ${code}`);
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
