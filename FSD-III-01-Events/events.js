const { EventEmitter } = require('node:events');

class Session extends EventEmitter {
  greet(name) { this.emit('greet', name); }
  exit() { this.emit('exit'); }
}

class Button extends EventEmitter {
  addEventListener(type, callback) { this.on(type, callback); }
  click() { this.emit('click', { type: 'click', target: this }); }
}

const session = new Session();
session.on('greet', name => console.log('Hello, ' + name));
session.once('exit', () => console.log('Session closed'));

const button = new Button();
button.addEventListener('click', event => {
  console.log('Received', event.type);
  session.greet('Hariom');
});
button.click();
session.exit();
session.exit();

console.log('Start');
setTimeout(() => console.log('Timer'), 0);
setImmediate(() => console.log('Immediate'));
process.nextTick(() => console.log('Next tick'));
console.log('End');
