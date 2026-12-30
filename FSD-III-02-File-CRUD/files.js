const fs = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

async function main() {
  const dir = await fs.mkdtemp(join(tmpdir(), 'fsd-'));
  const file = join(dir, 'notes.txt');
  try {
    await fs.writeFile(file, 'First entry');
    console.log('Created:', await fs.readFile(file, 'utf8'));
    await fs.appendFile(file, '\nSecond entry');
    console.log('Updated:', await fs.readFile(file, 'utf8'));
    await fs.unlink(file);
    console.log('Files after deletion:', await fs.readdir(dir));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
