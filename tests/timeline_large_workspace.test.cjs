const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('resources/NolvyaOne.server.html', 'utf8');
const start = html.indexOf('function updateTimeMachine(value) {');
const end = html.indexOf('\nfunction simulationPage()', start);
assert(start >= 0 && end > start, 'Timeline function must exist');
const source = html.slice(start, end);
const nodes = Array.from({ length: 120000 }, (_, i) => ({
  createdAt: i === 0 ? '2020-01-01T00:00:00.000Z' : 'invalid'
}));
const dates = [];
const stats = [];
const state = {
  projects: [], files: [], tasks: [], goals: [],
  relationships: [], events: [{ timestamp: 'not-a-date' }]
};
const context = {
  allEntities: () => nodes,
  AppState: state,
  $: selector => selector === '#timeDate'
    ? { set textContent(value) { dates.push(value); } }
    : { set innerHTML(value) { stats.push(value); } },
  dateText: value => value.toISOString(),
  badge: value => String(value),
  Date, Number, Math
};
vm.createContext(context);
vm.runInContext(source + '\nupdateTimeMachine(100);', context, { timeout: 15000 });
assert.equal(dates.length, 1);
assert.equal(stats.length, 1);
assert.match(dates[0], /Your world on /);
assert.match(stats[0], /projects/);
console.log('Timeline handles 120,000 entries and invalid dates without argument overflow');
