const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const serverPath = path.join(__dirname, 'local-admin-server.js');
const logPath = path.join(__dirname, 'admin-watchdog.log');
let child = null;
let starting = false;

function log(message) {
  const line = `${new Date().toISOString()} ${message}\n`;
  fs.appendFile(logPath, line, () => {});
}

function isHealthy() {
  return new Promise(resolve => {
    const request = http.get('http://127.0.0.1:43128/api/health', { timeout: 2500 }, response => {
      response.resume();
      resolve(response.statusCode === 200);
    });
    request.on('timeout', () => {
      request.destroy();
      resolve(false);
    });
    request.on('error', () => resolve(false));
  });
}

function startServer() {
  if (child || starting) return;
  starting = true;
  child = spawn(process.execPath, [serverPath], {
    cwd: __dirname,
    windowsHide: true,
    stdio: 'ignore'
  });
  log(`管理服务已启动，PID ${child.pid}`);
  child.once('error', error => {
    log(`管理服务启动失败：${error.message}`);
    child = null;
    starting = false;
  });
  child.once('exit', (code, signal) => {
    log(`管理服务退出，code=${code} signal=${signal || ''}`);
    child = null;
    starting = false;
  });
  starting = false;
}

async function monitor() {
  const healthy = await isHealthy();
  if (!healthy && !child) startServer();
}

log(`守护程序已启动，PID ${process.pid}`);
monitor();
setInterval(monitor, 5000);
