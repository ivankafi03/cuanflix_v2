const { Client } = require('ssh2');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const config = {
  host: '194.147.58.103',
  port: 22,
  username: 'root',
  password: 'Noufal1234',
  readyTimeout: 30000
};

const localZipPath = path.join(__dirname, 'cuanflix_v2_deploy.zip');
const remoteZipPath = '/root/cuanflix_v2_deploy.zip';
const remoteAppDir = '/root/cuanflix_v2_deploy';

console.log("=== STEP 1: Building Next.js application locally ===");
try {
  execSync('npx prisma generate && npx next build', { stdio: 'inherit' });
  console.log("Build completed successfully!");
} catch (buildErr) {
  console.error("Local build failed. Aborting deployment.");
  process.exit(1);
}

console.log("\n=== STEP 2: Compressing build files with PowerShell ===");
try {
  if (fs.existsSync(localZipPath)) {
    fs.unlinkSync(localZipPath);
  }
  
  const devDir = path.join(__dirname, '.next', 'dev');
  if (fs.existsSync(devDir)) {
    console.log("Removing .next/dev directory...");
    try {
      fs.rmSync(devDir, { recursive: true, force: true });
    } catch (e) {
      console.log("Warning: could not remove .next/dev:", e.message);
    }
  }
  
  const pathsToCompress = [
    '.next',
    'prisma',
    'public',
    'src/lib',
    'package.json',
    'package-lock.json',
    'next.config.ts',
    'tsconfig.json',
    'prisma.config.ts',
    '.env'
  ];
  
  const psCommand = `powershell -Command "Compress-Archive -Path ${pathsToCompress.map(p => `'${p}'`).join(', ')} -DestinationPath '${localZipPath}' -Force"`;
  console.log("Running compression command...");
  execSync(psCommand, { stdio: 'inherit' });
  console.log(`Archive created successfully at ${localZipPath}`);
} catch (zipErr) {
  console.error("Failed to create zip archive. Aborting deployment.", zipErr);
  process.exit(1);
}

console.log(`\n=== STEP 3: Connecting to VPS via SSH to ${config.host} ===`);
const conn = new Client();

conn.on('ready', () => {
  console.log('SSH connection established. Starting SFTP upload...');
  
  conn.sftp((err, sftp) => {
    if (err) {
      console.error('SFTP initialization failed:', err);
      conn.end();
      process.exit(1);
    }
    
    const stats = fs.statSync(localZipPath);
    const fileSize = stats.size;
    let uploadedBytes = 0;
    
    console.log(`Uploading cuanflix_v2_deploy.zip (${(fileSize / 1024 / 1024).toFixed(2)} MB)...`);
    const readStream = fs.createReadStream(localZipPath);
    const writeStream = sftp.createWriteStream(remoteZipPath);
    
    readStream.on('data', (chunk) => {
      uploadedBytes += chunk.length;
      const pct = ((uploadedBytes / fileSize) * 100).toFixed(2);
      process.stdout.write(`Upload progress: ${pct}% (${(uploadedBytes / 1024 / 1024).toFixed(2)} MB)\r`);
    });
    
    writeStream.on('close', () => {
      console.log('\nUpload complete! Executing server-side commands...');
      
      const commands = [
        `rm -rf ${remoteAppDir}`,
        `mkdir -p ${remoteAppDir}`,
        `unzip -o ${remoteZipPath} -d ${remoteAppDir}`,
        `rm -f ${remoteZipPath}`,
        `cd ${remoteAppDir}`,
        `sed -i 's|DATABASE_URL=.*|DATABASE_URL="postgresql://cuanflix_user:cuanflix_secure_pass_2026@localhost:5432/cuanflix?schema=public"|g' .env`,
        `sed -i 's|NEXTAUTH_URL=.*|NEXTAUTH_URL="https://cuanflix.site"|g' .env`,
        `sed -i 's|AUTH_URL=.*|AUTH_URL="https://cuanflix.site"|g' .env`,
        `sed -i 's|NEXT_PUBLIC_APP_URL=.*|NEXT_PUBLIC_APP_URL="https://cuanflix.site"|g' .env`,
        `npm install --omit=dev --ignore-engines`,
        `npx prisma db push`,
        `npx prisma db seed`,
        `pm2 delete cuanflix || true`,
        `pm2 start npm --name "cuanflix" --cwd "${remoteAppDir}" -- run start -- -p 3001`,
        `pm2 save`,
        `sleep 5`,
        `curl -I http://127.0.0.1:3001`
      ].join(' && ');
      
      console.log("\nRunning remote commands (Extract, Install, Migrate, Seed, PM2)...");
      conn.exec(commands, (execErr, stream) => {
        if (execErr) {
          console.error('Execution failed:', execErr);
          conn.end();
          process.exit(1);
        }
        
        stream.on('close', (code) => {
          console.log(`\nRemote deployment and seeding finished with code ${code}`);
          try {
            fs.unlinkSync(localZipPath);
            console.log("Local zip file cleaned up.");
          } catch (e) {}
          conn.end();
          process.exit(code);
        }).on('data', (data) => {
          process.stdout.write(data.toString());
        }).stderr.on('data', (data) => {
          process.stderr.write(data.toString());
        });
      });
    });
    
    writeStream.on('error', (err) => {
      console.error('\nSFTP write error:', err);
      conn.end();
      process.exit(1);
    });
    
    readStream.pipe(writeStream);
  });
}).on('error', (err) => {
  console.error('SSH connection error:', err);
  process.exit(1);
}).connect(config);
