import { readFileSync, writeFileSync } from 'node:fs';
import { commands } from '../src/core/engine.mjs';

const directory = new URL('../compatibility/', import.meta.url);
const statuses = new Set(['discovered', 'specified', 'implemented', 'verified', 'blocked', 'incompatible', 'not_applicable']);
const sections = { alphabetical: [8, 210], symbols: [211, 237], draw: [241, 252] };
const kinds = new Set(['function', 'operator', 'statement', 'alias', 'value']);
const normalize = name => name.normalize('NFC').toLowerCase();
const catalogEntries = Object.keys(commands).map(normalize);
const ids = new Set();

function readRecords(file) {
  return readFileSync(new URL(file, directory), 'utf8').trim().split('\n').map((line, index) => {
    const entry = JSON.parse(line);
    if (!entry.id?.startsWith('cas64.') || ids.has(entry.id) || !entry.name ||
        !Number.isInteger(entry.printedPage) || entry.pdfPageIndex !== entry.printedPage + 3 ||
        !statuses.has(entry.status) || !Array.isArray(entry.dependencies) || !Array.isArray(entry.tests) ||
        (['implemented', 'verified'].includes(entry.status) && entry.tests.length === 0)) {
      throw new Error('Invalid record at ' + file + ':' + (index + 1));
    }
    ids.add(entry.id);
    return entry;
  });
}

const inventory = readRecords('cas-command-inventory.jsonl');
const overloads = readRecords('cas-solver-overloads.jsonl');
const matrixOverloads = readRecords('cas-matrix-overloads.jsonl');
const byName = new Map(inventory.map(entry => [normalize(entry.name), entry]));
if (byName.size !== inventory.length) throw new Error('The command inventory has a duplicate name.');

for (const entry of inventory) {
  const bounds = sections[entry.section];
  if (!kinds.has(entry.kind) || !bounds || entry.printedPage < bounds[0] || entry.printedPage > bounds[1] ||
      (entry.kind === 'alias' && !byName.has(normalize(entry.aliasFor ?? '')))) {
    throw new Error('Invalid source heading ' + entry.id);
  }
}
for (const entry of [...overloads, ...matrixOverloads]) {
  if (!byName.has(normalize(entry.name)) || !Array.isArray(entry.arguments) || !entry.returns || !entry.specification) {
    throw new Error('Invalid overload ' + entry.id);
  }
}

const headingCountsBySection = Object.fromEntries(Object.keys(sections).map(section =>
  [section, inventory.filter(entry => entry.section === section).length]));
const headingCountsByKind = Object.fromEntries([...kinds].map(kind =>
  [kind, inventory.filter(entry => entry.kind === kind).length]));
const report = {
  source: {
    id: 'cas-manual',
    version: '6.4',
    url: 'https://education.ti.com/-/media/21717C07E942465BAB415753181078C7'
  },
  complete: false,
  commandDenominator: null,
  overloadDenominator: null,
  notes: 'Counts are observed headings and reviewed overload records. Registry presence is a name check only.',
  headingCount: inventory.length,
  headingCountsBySection,
  headingCountsByKind,
  solverOverloadCount: overloads.length,
  matrixOverloadCount: matrixOverloads.length,
  registryNamesMappedToHeadings: catalogEntries.filter(name => byName.has(name)).sort(),
  registryNamesWithoutDirectHeadingMatch: catalogEntries.filter(name => !byName.has(name)).sort(),
  documentedFunctionsWithoutMatchingRegistryName: inventory.filter(entry => entry.kind === 'function' &&
    !catalogEntries.includes(normalize(entry.name)) &&
    !inventory.some(alias => alias.aliasFor === entry.name && catalogEntries.includes(normalize(alias.name)))).map(entry => entry.name),
  verifiedHeadingCount: inventory.filter(entry => entry.status === 'verified').length,
  verifiedSolverOverloadCount: overloads.filter(entry => entry.status === 'verified').length,
  verifiedMatrixOverloadCount: matrixOverloads.filter(entry => entry.status === 'verified').length
};
writeFileSync(new URL('cas-command-coverage.json', directory), JSON.stringify(report, null, 2) + '\n');
console.log('CAS 6.4 command audit: ' + report.headingCount + ' observed headings, ' +
  report.solverOverloadCount + ' described solver overloads, ' + report.matrixOverloadCount + ' matrix and collection overloads, ' +
  report.registryNamesMappedToHeadings.length + ' direct registry name matches.');
