'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { convertNextState } = require('../scripts/next-state-converter.cjs');

test('converts Next projects and pages without inventing unsupported data', () => {
  const result = convertNextState({
    schema: 1,
    workspaces: [{ id: 'w1', name: 'Pessoal', type: 'personal' }],
    activeWorkspaceId: 'w1',
    projects: [{ id: 'p1', workspaceId: 'w1', name: 'Projeto', createdAt: 1730000000000 }],
    pages: [{ id: 'pg1', projectId: 'p1', title: 'Página', blocks: [], createdAt: 1730000000000, updatedAt: 1730000001000 }],
    recents: ['pg1'],
    lastPageId: 'pg1',
  }, { userName: 'Ricck' });

  assert.equal(result.schemaVersion, 3);
  assert.equal(result.user.name, 'Ricck');
  assert.equal(result.projects[0].type, 'project');
  assert.equal(result.documents[0].type, 'document');
  assert.equal(result.recentlyViewed[0].entityId, 'pg1');
  assert.deepEqual(result.tasks, []);
  assert.deepEqual(result.relationships, []);
});

test('rejects malformed or duplicate Next data', () => {
  assert.throws(() => convertNextState({ schema: 2 }), /schema esperado/);
  assert.throws(() => convertNextState({
    schema: 1,
    workspaces: [{ id: 'w1' }],
    projects: [{ id: 'p1', name: 'A' }, { id: 'p1', name: 'B' }],
    pages: [], recents: [],
  }), /projeto duplicado/);
});

