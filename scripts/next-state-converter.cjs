'use strict';

const fs = require('node:fs');

const COLLECTIONS = [
  'projects', 'tasks', 'goals', 'files', 'people', 'decisions',
  'ideas', 'organizations', 'documents', 'calendar',
];

const SPECIAL = ['constellations', 'relationships', 'events', 'flows', 'bills'];

function isoFromMillis(value, fallback) {
  const millis = Number.isFinite(Number(value)) ? Number(value) : fallback;
  return new Date(millis).toISOString();
}

function requireText(value, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Next state inválido: ${label} precisa ser texto.`);
  }
  return value.trim();
}

function convertNextState(input, options = {}) {
  if (!input || input.schema !== 1) {
    throw new Error('Next state inválido: schema esperado é 1.');
  }
  for (const key of ['workspaces', 'projects', 'pages', 'recents']) {
    if (!Array.isArray(input[key])) throw new Error(`Next state inválido: ${key} precisa ser lista.`);
  }
  if (input.workspaces.length < 1) throw new Error('Next state inválido: nenhum workspace.');
  const now = Date.now();
  const userName = requireText(options.userName || input.workspaces[0].name || 'Usuário', 'userName');
  const out = {
    schemaVersion: 3,
    user: { name: userName },
    settings: {
      collapsed: false,
      reducedMotion: false,
      theme: 'Dark',
      accent: 'Violet',
      density: 'Comfortable',
      language: 'pt-BR',
      highContrast: false,
    },
    projects: [], tasks: [], goals: [], files: [], people: [], decisions: [],
    ideas: [], organizations: [], documents: [], calendar: [],
    constellations: [], relationships: [], events: [], flows: [], bills: [],
    recentlyViewed: [], insightRegistry: {}, history: [],
  };
  const projectIds = new Set();
  for (const project of input.projects) {
    const id = requireText(project.id, 'projects[].id');
    if (projectIds.has(id)) throw new Error(`Next state inválido: projeto duplicado ${id}.`);
    projectIds.add(id);
    const createdAt = isoFromMillis(project.createdAt, now);
    out.projects.push({
      id,
      type: 'project',
      name: requireText(project.name, `projects[${id}].name`),
      tags: [],
      status: 'Active',
      createdAt,
      updatedAt: createdAt,
    });
  }
  const documentIds = new Set();
  for (const page of input.pages) {
    const id = requireText(page.id, 'pages[].id');
    if (documentIds.has(id) || projectIds.has(id)) throw new Error(`Next state inválido: entidade duplicada ${id}.`);
    documentIds.add(id);
    const createdAt = isoFromMillis(page.createdAt, now);
    const updatedAt = isoFromMillis(page.updatedAt, Number(new Date(createdAt)));
    out.documents.push({
      id,
      type: 'document',
      name: requireText(page.title, `pages[${id}].title`),
      tags: [],
      status: page.archived === true ? 'Archived' : 'Active',
      createdAt,
      updatedAt,
    });
  }
  out.recentlyViewed = input.recents.slice(0, 24).map(entityId => ({
    entityId: requireText(entityId, 'recents[]'),
    timestamp: new Date(now).toISOString(),
  }));
  return out;
}

function convertFile(inputPath, outputPath, options = {}) {
  const input = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  const output = convertNextState(input, options);
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2) + '\n', 'utf8');
  return output;
}

module.exports = { convertNextState, convertFile, COLLECTIONS, SPECIAL };

if (require.main === module) {
  const [, , inputPath, outputPath, userName] = process.argv;
  if (!inputPath || !outputPath) {
    console.error('Uso: node scripts/next-state-converter.cjs input.json output.json [nome]');
    process.exitCode = 2;
  } else {
    convertFile(inputPath, outputPath, { userName });
  }
}

