// Usage: node build.js   -> writes ../*.svg
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, '..');
const jobs = {
  '00-high-level-architecture': require('./d00_high_level'),
  '01-end-to-end-architecture': require('./d01_master'),
};
const f = require('./d02_flows');
jobs['02-one-to-one-message-flow'] = f.messageFlow;
jobs['03-group-chat-fanout'] = f.group;
try {
  Object.assign(jobs, require('./d03_more'), require('./d04_rest'));
} catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
for (const [name, fn] of Object.entries(jobs)) {
  fs.writeFileSync(path.join(out, name + '.svg'), fn().svg());
  console.log('wrote', name);
}
