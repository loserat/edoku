const { spawn } = require('node:child_process');
const path = require('node:path');

// Nur ein ausdrücklich bestätigter GUI-Reset (Exit 75) startet die App erneut.
// Normale Fehler werden an Docker/den aufrufenden Prozess weitergegeben.
let child, stopping = false;
function start() {
  child = spawn(process.execPath, [path.join(__dirname, '../server.js')], { stdio: 'inherit', env: process.env });
  child.once('error', () => process.exit(1));
  child.once('exit', (code, signal) => {
    if (!stopping && code === 75) return start();
    process.exit(stopping ? 0 : (code ?? (signal ? 1 : 0)));
  });
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { stopping = true; child?.kill(signal); });
start();
