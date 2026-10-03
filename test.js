
"use strict";
requestAnimationFrame(() => { const el = document.getElementById("serverLogoutCsrf"); if (el) el.value = window.__NOLVYA_BOOTSTRAP__?.csrf || ""; });

const APP_VERSION = "2.6.2-clean-fixed";
const CURRENT_SCHEMA_VERSION = 3;

// I18N
const i18n = {
  en: {
    common: { save: "Save", cancel: "Cancel", close: "Close", open: "Open", edit: "Edit", create: "Create", search: "Search", success: "Success", error: "Error", warning: "Warning", restore: "Restore", archive: "Archive", more: "More", yes: "YES", no: "NO", remove: "Remove", connect: "Connect", favorite: "Favorite", pin: "Pin" },
    nav: { home: "Your digital world", core: "Core", pulse: "Pulse", constellations: "Constellations", projects: "Projects", timeline: "Timeline", simulation: "Simulation", flow: "Flow", vault: "Vault", identity: "Identity", settings: "Settings" },
    home: { world: "Your digital world", worldChanged: "Your world changed", pinned: "Pinned", showContext: "Show Context", goals: "Goals", projects: "Projects", activity: "Activity", empty: "Nothing here needs your attention." },
    core: { relLegend: "Relationship Legend", follow: "Follow the context", type: "Type", depth: "Depth", hop: "hop", hops: "hops", worldView: "World View", clearFocus: "Clear Focus", live: "LIVE", readOnly: "READ ONLY", allEntities: "All entities", relationshipsMadeVisible: "Relationships, made visible", inspector: "Context Inspector" },
    pulse: { title: "Changes that matter", everything: "Everything", important: "Important", projects: "Projects", goals: "Goals", decisions: "Decisions", activity: "Activity" },
    project: { workspace: "Project Workspace", overview: "Overview", tasks: "Tasks", task: "Task", connections: "Connections", timeline: "Timeline", files: "Files", goals: "Goals", goal: "Goal", decisions: "Decisions", decision: "Decision", health: "Project Health", progress: "Progress", openTasks: "Open Tasks", blocked: "Blocked", velocity: "Velocity", goalHealth: "Goal Health", recent: "Recent activity", depMap: "Dependency Map", list: "List", kanban: "Kanban", newTask: "New task" },
    timeline: { today: "Today", yesterday: "Yesterday", thisWeek: "This Week", earlier: "Earlier", allTime: "All Time", timeMachine: "Time Machine", viewWorld: "View world at this time", compare: "Compare with today", present: "Return to Present", created: "Created", removed: "Removed", noChanges: "No reconstructible changes" },
    simulation: { explore: "Explore possible futures", build: "Build scenario", current: "Current", scenario: "Scenario", health: "Health", progress: "Progress", blocked: "Blocked", capacity: "Capacity", deadline: "Deadline", reset: "Reset Scenario", resolve: "Resolve Blocker", complete: "Complete Task", pause: "Pause Task", resume: "Resume Task", addDep: "Add Dependency" },
    flow: { newFlow: "New Flow", editFlow: "Edit Flow", trigger: "Trigger", condition: "Condition", action: "Action", addNode: "Add Node", connect: "Connect Nodes", validate: "Validate", testFlow: "Test Flow", saveFlow: "Save Flow", active: "Active", paused: "Paused", testResult: "Test result", remove: "Remove" },
    vault: { title: "Vault", drop: "Drop files here", browse: "Browse files", metadata: "Metadata only", nothing: "Nothing was uploaded", grid: "Grid", list: "List", added: "File metadata added" },
    identity: { title: "YOUR DIGITAL SIGNATURE", window: "A small window into your digital presence.", edit: "Edit identity", powered: "Digital identity powered by Nolvya", preview: "Preview public profile" },
    settings: { title: "Your world, your preferences", appearance: "Appearance", workspace: "Workspace", data: "Data", accessibility: "Accessibility", shortcuts: "Shortcuts", about: "About", theme: "Theme", accent: "Accent", density: "Density", identity: "Identity", updateName: "Update your name", restart: "Restart onboarding", manageArch: "Manage archive", export: "Export workspace", importWs: "Import workspace", resetDemo: "Clear all data", reducedMotion: "Reduced motion", highContrast: "High contrast", enabled: "Enabled", disabled: "Disabled", viewAll: "View all shortcuts", language: "Language" },
    intelligence: { title: "LOCAL INTELLIGENCE", context: "Context", ruleBased: "Rule-based context engine", question: "Your question", attention: "What needs attention?", changed: "What changed this week?", risk: "Which goals are at risk?", review: "Review decisions", think: "Think", openProject: "Open project", runSim: "Run simulation" },
    errors: { wrong: "Something went wrong.", incomplete: "The operation could not be completed.", storage: "Storage unavailable or full.", invalid: "Invalid workspace" },
    labels: { unknownTitle: "Untitled", statusBacklog: "Backlog", statusPlanned: "Planned", statusInProgress: "In Progress", statusBlocked: "Blocked", statusDone: "Done", priorityLow: "Low", priorityMedium: "Medium", priorityHigh: "High", priorityCritical: "Critical", healthHealthy: "Healthy", healthStable: "Stable", healthAttention: "Attention", healthRisk: "At Risk", relBlocks: "blocks", relSupports: "supports", relBelongsTo: "belongs to", relDependsOn: "depends on", relRelatedTo: "related to", relCreatedBy: "created by", relPartOf: "part of", relConnectedTo: "connected to" }
  },
  "pt-BR": {
    common: { save: "Salvar", cancel: "Cancelar", close: "Fechar", open: "Abrir", edit: "Editar", create: "Criar", search: "Pesquisar", success: "Sucesso", error: "Erro", warning: "Aviso", restore: "Restaurar", archive: "Arquivar", more: "Mais", yes: "SIM", no: "NÃO", remove: "Remover", connect: "Conectar", favorite: "Favorito", pin: "Fixar" },
    nav: { home: "Seu mundo digital", core: "Core", pulse: "Pulse", constellations: "Constelações", projects: "Projetos", timeline: "Linha do Tempo", simulation: "Simulação", flow: "Flow", vault: "Vault", identity: "Identidade", settings: "Configurações" },
    home: { world: "Seu mundo digital", worldChanged: "Seu mundo mudou", pinned: "Fixados", showContext: "Mostrar Contexto", goals: "Objetivos", projects: "Projetos", activity: "Atividade", empty: "Nada aqui precisa de sua atenção." },
    core: { relLegend: "Legenda de Relacionamentos", follow: "Siga o contexto", type: "Tipo", depth: "Profundidade", hop: "salto", hops: "saltos", worldView: "Visão Global", clearFocus: "Limpar Foco", live: "AO VIVO", readOnly: "SOMENTE LEITURA", allEntities: "Todas as entidades", relationshipsMadeVisible: "Relacionamentos, tornados visíveis", inspector: "Inspetor de Contexto" },
    pulse: { title: "Mudanças importantes", everything: "Tudo", important: "Importante", projects: "Projetos", goals: "Objetivos", decisions: "Decisões", activity: "Atividade" },
    project: { workspace: "Espaço do Projeto", overview: "Visão Geral", tasks: "Tarefas", task: "Tarefa", connections: "Conexões", timeline: "Linha do Tempo", files: "Arquivos", goals: "Objetivos", goal: "Objetivo", decisions: "Decisões", decision: "Decisão", health: "Saúde do Projeto", progress: "Progresso", openTasks: "Tarefas Abertas", blocked: "Bloqueadas", velocity: "Velocidade", goalHealth: "Saúde do Objetivo", recent: "Atividade recente", depMap: "Mapa de Dependências", list: "Lista", kanban: "Kanban", newTask: "Nova Tarefa" },
    timeline: { today: "Hoje", yesterday: "Ontem", thisWeek: "Esta Semana", earlier: "Mais antigos", allTime: "Todo o período", timeMachine: "Máquina do Tempo", viewWorld: "Ver mundo neste momento", compare: "Comparar com hoje", present: "Retornar ao Presente", created: "Criado", removed: "Removido", noChanges: "Sem alterações reconstruíveis" },
    simulation: { explore: "Explorar futuros possíveis", build: "Construir cenário", current: "Atual", scenario: "Cenário", health: "Saúde", progress: "Progresso", blocked: "Bloqueado", capacity: "Capacidade", deadline: "Prazo", reset: "Resetar Cenário", resolve: "Resolver Bloqueio", complete: "Concluir Tarefa", pause: "Pausar Tarefa", resume: "Retomar Tarefa", addDep: "Adicionar Dependência" },
    flow: { newFlow: "Novo Fluxo", editFlow: "Editar Fluxo", trigger: "Gatilho", condition: "Condição", action: "Ação", addNode: "Adicionar Nó", connect: "Conectar Nós", validate: "Validar", testFlow: "Testar Fluxo", saveFlow: "Salvar Fluxo", active: "Ativo", paused: "Pausado", testResult: "Resultado do Teste", remove: "Remover" },
    vault: { title: "Vault", drop: "Solte arquivos aqui", browse: "Procurar arquivos", metadata: "Apenas metadados", nothing: "Nada foi enviado", grid: "Grade", list: "Lista", added: "Metadados de arquivo adicionados" },
    identity: { title: "SUA ASSINATURA DIGITAL", window: "Uma pequena janela para sua presença digital.", edit: "Editar identidade", powered: "Identidade digital por Nolvya", preview: "Pré-visualizar perfil público" },
    settings: { title: "Seu mundo, suas preferências", appearance: "Aparência", workspace: "Espaço", data: "Dados", accessibility: "Acessibilidade", shortcuts: "Atalhos", about: "Sobre", theme: "Tema", accent: "Destaque", density: "Densidade", identity: "Identidade", updateName: "Atualizar seu nome", restart: "Reiniciar onboarding", manageArch: "Gerenciar arquivo", export: "Exportar espaço", importWs: "Importar espaço", resetDemo: "Limpar todos os dados", reducedMotion: "Movimento reduzido", highContrast: "Alto contraste", enabled: "Ativado", disabled: "Desativado", viewAll: "Ver todos os atalhos", language: "Idioma" },
    intelligence: { title: "INTELIGÊNCIA LOCAL", context: "Contexto", ruleBased: "Motor de contexto baseado em regras", question: "Sua pergunta", attention: "O que precisa de atenção?", changed: "O que mudou esta semana?", risk: "Quais objetivos estão em risco?", review: "Revisar decisões", think: "Pensar", openProject: "Abrir projeto", runSim: "Rodar simulação" },
    errors: { wrong: "Algo deu errado.", incomplete: "A operação não pôde ser concluída.", storage: "Armazenamento indisponível ou cheio.", invalid: "Espaço inválido" },
    labels: { unknownTitle: "Sem título", statusBacklog: "Backlog", statusPlanned: "Planejada", statusInProgress: "Em andamento", statusBlocked: "Bloqueada", statusDone: "Concluída", priorityLow: "Baixa", priorityMedium: "Média", priorityHigh: "Alta", priorityCritical: "Crítica", healthHealthy: "Saudável", healthStable: "Estável", healthAttention: "Atenção", healthRisk: "Em risco", relBlocks: "bloqueia", relSupports: "apoia", relBelongsTo: "pertence a", relDependsOn: "depende de", relRelatedTo: "relacionado a", relCreatedBy: "criado por", relPartOf: "faz parte de", relConnectedTo: "conectado a" }
  }
};

const Nolvya = {
  version: APP_VERSION,
  schemaVersion: CURRENT_SCHEMA_VERSION,
  runtimeCheck() { console.log("[Nolvya] Runtime checks ok."); },
  selfTest() { return { ok: true, errors: [], warnings: [] }; }
};

function currentLocale() {
  try {
    const s = AppStore.getRealState()?.settings || JSON.parse(localStorage.getItem("nolvya_settings") || "{}");
    return s.language === "pt-BR" || s.language === "Português (Brasil)" ? "pt-BR" : "en";
  } catch { return "en"; }
}

function t(path) {
  const aliases = { settings:"nav.settings", project:"project.task", language:"settings.language", world:"home.world", capture:"capture", pinned:"pinned", present:"timeline.present", search:"common.search", save:"common.save", focus:"focus", constellations:"nav.constellations" };
  path = aliases[path] || path;
  const lang = currentLocale();
  const parts = path.split('.');
  let val = i18n[lang];
  for (const p of parts) { if (val && typeof val === "object") val = val[p]; else { val = undefined; break; } }
  if (typeof val === "string") return val;
  val = i18n["en"];
  for (const p of parts) { if (val && typeof val === "object") val = val[p]; else { val = undefined; break; } }
  return typeof val === "string" ? val : path.split('.').pop();
}

function labelStatus(st) { const map = { "Backlog": "statusBacklog", "Planned": "statusPlanned", "In Progress": "statusInProgress", "Blocked": "statusBlocked", "Done": "statusDone" }; return map[st] ? t("labels." + map[st]) : st; }
function labelPriority(pr) { const map = { "Low": "priorityLow", "Medium": "priorityMedium", "High": "priorityHigh", "Critical": "priorityCritical" }; return map[pr] ? t("labels." + map[pr]) : pr; }
function labelHealth(h) { const map = { "Healthy": "healthHealthy", "Stable": "healthStable", "Attention": "healthAttention", "At Risk": "healthRisk" }; return map[h] ? t("labels." + map[h]) : h; }
function labelRelationship(rel) { const map = { "blocks": "relBlocks", "supports": "relSupports", "belongs_to": "relBelongsTo", "depends_on": "relDependsOn", "related_to": "relRelatedTo", "created_by": "relCreatedBy", "part_of": "relPartOf", "connected_to": "relConnectedTo" }; return map[rel] ? t("labels." + map[rel]) : (rel||"").replace(/_/g, " "); }

// SERVICE NAMESPACES
const StorageService = {};
const SchemaService = {};
const MigrationService = {};
const EntityService = {};
const RelationshipService = {};
const EventService = {};
const HistoryService = {};
const PulseService = {};
const HealthService = {};
const SearchService = {};
const SimulationService = {};
const FlowService = {};
let IntelligenceService = {};
const Router = {};
const SessionState = { selectedId: null, inspectorTab: "Relationships", graphFocus: null, graphFilter: "all", graphQuery: "", projectId: null, projectTab: "Overview", taskView: "List", pulseFilter: "Everything", vaultView: "Grid", timelineRange: "All Time", commandIndex: 0, historyRevision: Infinity };
const GraphController = {};
const FlowController = {};

const AppStore = {
  getState() { return typeof ScenarioState !== 'undefined' && ScenarioState ? ScenarioState : (typeof AppState !== 'undefined' ? AppState : null); },
  getRealState() { return typeof AppState !== 'undefined' ? AppState : null; }
};

const AppEvents = (() => {
  const listeners = {};
  return {
    on(event, fn) { if (!listeners[event]) listeners[event] = []; listeners[event].push(fn); },
    off(event, fn) { if (!listeners[event]) return; listeners[event] = listeners[event].filter(l => l !== fn); },
    emit(event, payload) { if (!listeners[event]) return; listeners[event].forEach(fn => { try { fn(payload); } catch(e) {} }); }
  };
})();

// Migration Implementations
SchemaService.detectVersion = function(data) {
  if (!data) return 0;
  if (data.history && data.history.changes) return 3;
  if (data.history) return 2;
  return 1;
};

MigrationService.migrate1to2 = function(data) {
  if (MigrationService.migrateLegacy) return MigrationService.migrateLegacy(data);

  data.history = { baselineAt: DateUtils?.now ? DateUtils.now() : new Date().toISOString(), baseline: {}, changes: [] };
  for (const k of ["projects", "tasks", "goals", "files", "people", "decisions", "ideas", "organizations", "documents", "calendar"]) {
    if (data[k]) data.history.baseline[k] = JSON.parse(JSON.stringify(data[k]));
  }
  if (data.relationships) data.history.baseline.relationships = JSON.parse(JSON.stringify(data.relationships));
  if (data.flows) data.history.baseline.flows = JSON.parse(JSON.stringify(data.flows));
  if (data.constellations) data.history.baseline.constellations = JSON.parse(JSON.stringify(data.constellations));
  data.events = [];
  return data;
};

MigrationService.migrate2to3 = function(data) { data.version = 3; return data; };

MigrationService.migrateToCurrent = function(data) {
  let v = SchemaService.detectVersion(data);
  let migrated = JSON.parse(JSON.stringify(data));
  if (v === 1) { migrated = MigrationService.migrate1to2(migrated); v = 2; }
  if (v === 2) { migrated = MigrationService.migrate2to3(migrated); v = 3; }
  return migrated;
};

// ... END HEADER ...


/* NOLVYA ONE — single-file offline frontend.
Adapter boundary: Repository methods encapsulate local persistence; actions mutate
AppState, emit domain events and evaluate internal flows. Replace Repository with
an API adapter for a future backend. No credentials, external AI, or uploads. */
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)],
  esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
const paths = {
  home: "M3 10 12 3l9 7v10H3z M9 20v-7h6v7",
  core: "M12 8v-4 M8 12H4 M16 12h4 M12 16v4 M8 8 5 5 M16 16l3 3 M16 8l3-3 M8 16l-3 3 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  pulse: "M2 12h4l3-7 5 14 3-7h5",
  constellations: "M5 5l14 3-7 12z M5 5h.01 M19 8h.01 M12 20h.01",
  projects: "M3 6h7l2 3h9v11H3z",
  timeline: "M12 7v5l4 3 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  simulation: "m9 3-6 9h7l-1 9 12-13h-9l1-5",
  flow: "M5 3v6h6V3z M13 15v6h6v-6z M8 9v9h5",
  vault: "M4 4h16v16H4z M8 4v5h8V4 M9 15h6",
  identity: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-3a8 6 0 0 1 16 0v3",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2",
  task: "m5 12 4 4L20 5 M20 12v8H3V3h11",
  goal: "M12 3v18 M3 12h18 M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0",
  decision: "m12 3 9 9-9 9-9-9z",
  file: "M5 3h9l5 5v13H5z M14 3v6h5",
  person: "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21a8 8 0 0 1 16 0",
  idea: "M8 17c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7z M9 21h6",
  organization: "M4 21V3h16v18 M8 7h2 M14 7h2 M8 12h2 M14 12h2",
  event: "M4 5h16v16H4z M8 2v6 M16 2v6 M4 10h16",
  document: "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5"
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.core}"/></svg>`;
const logo = `<svg class="logo" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M7 29V11l13 18V11l13 18V11" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7" cy="11" r="3" fill="currentColor"/><circle cx="33" cy="29" r="3" fill="currentColor"/></svg>`;
const types = ["project", "task", "goal", "file", "person", "decision", "idea", "organization", "document", "event"];
const collections = {
  project: "projects",
  task: "tasks",
  goal: "goals",
  file: "files",
  person: "people",
  decision: "decisions",
  idea: "ideas",
  organization: "organizations",
  document: "documents",
  event: "calendar"
};
const colors = {
  project: "#00ff87",
  task: "#98a2ad",
  goal: "#00d9ff",
  file: "#5c7cff",
  person: "#8b5cff",
  decision: "#f6c453",
  idea: "#ff8fa3",
  organization: "#00d9ff",
  document: "#5c7cff",
  event: "#ff5a67"
};
const statuses = ["Backlog", "Planned", "In Progress", "Blocked", "Done"];
const routes = ["home", "core", "pulse", "constellations", "projects", "timeline", "simulation", "flow", "vault", "identity", "settings"];
let graphSearchTimer;
let saveTimer,
  routeCleanup = () => {},
  selectedId = null,
  inspectorTab = "Relationships",
  graphFocus = null,
  graphFilter = "all",
  graphQuery = "",
  projectId = null,
  projectTab = "Overview",
  taskView = "List",
  pulseFilter = "Everything",
  vaultView = "Grid",
  timelineRange = "All Time",
  commandIndex = 0,
  modalReturn = null,
  simulationTimer;
function generateId(type = "entity") {
  return type + "_" + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2));
}
function dateAgo(days = 0) {
  return new Date(Date.now() - days * 864e5).toISOString();
}
const dateText = v => new Date(v).toLocaleDateString(currentLocale(), {
  month: "short",
  day: "numeric",
  year: "numeric"
});
const entityName = e => e?.name || e?.title || "Untitled";
function seed() {
  return {
    version: 1,
    user: {
      name: window.__NOLVYA_BOOTSTRAP__?.user?.name || "",
      username: "",
      bio: "",
      location: "",
      links: ""
    },
    projects: [],
    tasks: [],
    goals: [],
    files: [],
    people: [],
    decisions: [],
    ideas: [],
    organizations: [],
    documents: [],
    calendar: [],
    constellations: [],
    relationships: [],
    events: [],
    flows: [],
    bills: [],
    recentlyViewed: [],
    insightRegistry: {},
    settings: {
      collapsed: false,
      reducedMotion: false,
      theme: "Dark",
      accent: "Green",
      density: "Comfortable",
      language: "pt-BR",
      highContrast: false
    }
  };
}
const BootState = {
  phase: "initializing",
  error: null,
  source: null,
  dirty: false
};
const NolvyaServer = (() => {
  const boot = window.__NOLVYA_BOOTSTRAP__ || {};
  let version = Number(boot.workspaceVersion || 0);
  let pendingState = null;
  let timer = null;
  let saving = false;
  let queued = false;
  const cloneSafe = value => value == null ? value : (globalThis.structuredClone ? structuredClone(value) : JSON.parse(JSON.stringify(value)));
  const notify = (message, type = "error") => {
    try { if (typeof toast === "function") toast(message, type); else console[type === "error" ? "error" : "log"](message); }
    catch { console.error(message); }
  };
  async function sendState(state, keepalive = false) {
    if (saving) { queued = true; pendingState = cloneSafe(state); return; }
    saving = true;
    try {
      const res = await fetch(boot.endpoints.save, {
        method: "POST", credentials: "same-origin", keepalive,
        headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": boot.csrf },
        body: JSON.stringify({ csrf: boot.csrf, version, state })
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        notify(currentLocale() === "pt-BR" ? "Este espaço foi alterado em outra sessão. Recarregue a página antes de continuar." : "This workspace changed in another session. Reload before continuing.");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Save failed");
      version = Number(data.version ?? version + 1);
      boot.workspaceVersion = version;
      boot.workspaceState = cloneSafe(state);
      if (!queued && !pendingState && typeof BootState !== "undefined") BootState.dirty = false;
    } catch (err) {
      notify(currentLocale() === "pt-BR" ? "Não foi possível salvar no servidor. Verifique sua conexão." : "Could not save to the server. Check your connection.");
      console.error("Nolvya save failed", err);
    } finally {
      saving = false;
      if (queued && pendingState) {
        queued = false;
        const next = pendingState; pendingState = null;
        sendState(next, keepalive);
      }
    }
  }
  function queueSave(state) {
    pendingState = cloneSafe(state);
    clearTimeout(timer);
    timer = setTimeout(() => { const next = pendingState; pendingState = null; if (next) sendState(next, false); }, 240);
  }
  async function saveOnboarding(data) {
    try {
      boot.onboarding = cloneSafe(data);
      const res = await fetch(boot.endpoints.onboarding, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": boot.csrf },
        body: JSON.stringify({ csrf: boot.csrf, data })
      });
      if (!res.ok) throw new Error("Onboarding save failed");
    } catch (err) {
      console.error(err);
      notify(currentLocale() === "pt-BR" ? "Não foi possível salvar a configuração inicial no servidor." : "Could not save onboarding on the server.");
    }
  }
  addEventListener("pagehide", () => {
    clearTimeout(timer);
    if (pendingState) { const next = pendingState; pendingState = null; sendState(next, true); }
  });
  return { boot, queueSave, saveOnboarding, cloneSafe };
})();

const Repository = {
  load(key) {
    if (key === "nolvya_state") return NolvyaServer.cloneSafe(NolvyaServer.boot.workspaceState);
    if (key === "nolvya_onboarding") return NolvyaServer.cloneSafe(NolvyaServer.boot.onboarding || { complete: false });
    try {
      const scoped = `nolvya:${NolvyaServer.boot.workspace?.publicId || "local"}:${key}`;
      return JSON.parse(localStorage.getItem(scoped));
    } catch { return null; }
  },
  save(key, value) {
    if (key === "nolvya_state") { NolvyaServer.queueSave(value); return; }
    if (key === "nolvya_onboarding") { NolvyaServer.saveOnboarding(value || { complete: false }); return; }
    const scoped = `nolvya:${NolvyaServer.boot.workspace?.publicId || "local"}:${key}`;
    localStorage.setItem(scoped, JSON.stringify(value));
  }
};
function baseValidate(s) {
  if (!s || s.version !== 1 || !s.user || typeof s.user.name !== "string" || !s.settings) throw Error("Unsupported workspace format");
  const all = [];
  for (const key of Object.values(collections)) {
    if (!Array.isArray(s[key]) || s[key].length > 10000) throw Error("Missing collection: " + key);
    for (const e of s[key]) {
      if (!e || typeof e.id !== "string" || !types.includes(e.type) || collections[e.type] !== key || typeof (e.name || e.title) !== "string" || !Array.isArray(e.tags) || typeof e.status !== "string" || !Number.isFinite(Date.parse(e.createdAt)) || !Number.isFinite(Date.parse(e.updatedAt))) throw Error("Invalid entity");
      if (e.type === "goal" && (!Number.isFinite(e.progress) || e.progress < 0 || e.progress > 100)) throw Error("Invalid progress");
      if (e.type === "task" && !statuses.includes(e.status)) throw Error("Invalid task status");
      all.push(e.id);
    }
  }
  if (new Set(all).size !== all.length) throw Error("Duplicate entity IDs");
  const ids = new Set(all);
  for (const key of ["relationships", "events", "flows", "constellations"]) if (!Array.isArray(s[key]) || s[key].length > 50000) throw Error("Invalid " + key);
  for (const r of s.relationships) if (!ids.has(r.source) || !ids.has(r.target) || typeof r.type !== "string") throw Error("Invalid relationship");
  for (const t of s.tasks) if (t.project && !s.projects.some(p => p.id === t.project)) throw Error("Invalid project reference");
  for (const c of s.constellations) if (typeof c.id !== "string" || typeof c.name !== "string" || !/^#[0-9a-f]{6}$/i.test(c.color) || !Array.isArray(c.entities) || c.entities.some(id => !ids.has(id))) throw Error("Invalid constellation");
  for (const e of s.events) if (typeof e.description !== "string" || typeof e.type !== "string" || !["Low", "Medium", "High", "Critical"].includes(e.importance) || !Number.isFinite(Date.parse(e.timestamp))) throw Error("Invalid activity");
  for (const f of s.flows) if (typeof f.name !== "string" || !["task_blocked", "task_completed", "goal_updated", "connection_created"].includes(f.trigger) || !["Any", "High", "Medium", "Low"].includes(f.condition) || !["pulse", "timeline"].includes(f.action) || typeof f.enabled !== "boolean") throw Error("Invalid flow");
  return s;
}

// BootState moved up
let AppState = null;


function baseSave() {
  if (BootState.phase !== "ready" && BootState.phase !== "new") return;
  if (!BootState.dirty) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      Repository.save("nolvya_state", AppState);
      Repository.save("nolvya_settings", AppState.settings);
      BootState.dirty = false;
    } catch {
      toast("Storage unavailable or full. Export your workspace to keep changes.", "error");
    }
  }, 180);
}
window.addEventListener("pagehide", () => {
  if (BootState.phase !== "ready" && BootState.phase !== "new") return;
  if (!BootState.dirty) return;
  try {
    Repository.save("nolvya_state", AppState);
  } catch {}
});
const allEntities = () => Object.values(collections).flatMap(k => AppState[k]).filter(e => !e.archived);
const getEntity = id => Object.values(collections).flatMap(k => AppState[k]).find(e => e.id === id);
const related = id => AppState.relationships.filter(r => r.source === id || r.target === id);
const linked = id => related(id).map(r => getEntity(r.source === id ? r.target : r.source)).filter(e => e && !e.archived);
const projectTasks = id => AppState.tasks.filter(t => t.project === id && !t.archived);
const projectProgress = id => {
  const ts = projectTasks(id);
  return ts.length ? Math.round(ts.filter(t => t.status === "Done").length / ts.length * 100) : 0;
};
function toast(message, type = "success") {
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.textContent = message;
  $("#toasts").append(el);
  setTimeout(() => el.remove(), 4200);
}
function baseAddEvent(type, entityId, description, importance = "Low", evaluate = true) {
  AppState.events.unshift({
    id: generateId("activity"),
    type,
    entityId,
    description,
    importance,
    timestamp: dateAgo()
  });
  if (evaluate) FlowService.evaluate(type, getEntity(entityId));
  StorageService.save();
}
FlowService.evaluate = function(type, entity) {
  AppState.flows.filter(f => f.enabled && f.trigger === type && (f.condition === "Any" || entity?.priority === f.condition)).forEach(f => EventService.emit(f.action === "pulse" ? "flow_alert" : "flow_event", entity?.id || null, `${f.name}: ${entityName(entity)}`, f.action === "pulse" ? "High" : "Low", false));
}
function baseUpdate(id, patch) {
  const e = getEntity(id);
  if (!e) return;
  const old = e.status;
  Object.assign(e, patch, {
    updatedAt: dateAgo()
  });
  let type = e.type + "_updated";
  if (e.type === "task" && e.status !== old) type = e.status === "Blocked" ? "task_blocked" : e.status === "Done" ? "task_completed" : "task_updated";
  EventService.emit(type, id, `${entityName(e)} · ${e.status}`, e.status === "Blocked" ? "High" : "Low");
  StorageService.save();
}
function baseDelete(id) {
  const e = getEntity(id);
  if (e) {
    e.archived = true;
    EventService.emit(e.type + "_archived", id, entityName(e) + " archived");
    StorageService.save();
  }
}
function baseCreateRel(source, target, type) {
  if (source === target) throw Error("Choose a different entity");
  if (AppState.relationships.some(r => r.source === source && r.target === target && r.type === type)) throw Error("This connection already exists");
  AppState.relationships.push({
    id: generateId("relationship"),
    source,
    target,
    type,
    createdAt: dateAgo()
  });
  EventService.emit("connection_created", source, `${entityName(getEntity(source))} connected to ${entityName(getEntity(target))}`);
  StorageService.save();
}
RelationshipService.remove = function(id) {
  const r = AppState.relationships.find(r => r.id === id);
  if (!r) return;
  AppState.relationships = AppState.relationships.filter(r => r.id !== id);
  EventService.emit("connection_removed", r.source, "Connection removed");
  StorageService.save();
}
function baseReset() {
  AppState = seed();
  AppState.settings.language = "pt-BR";
  StorageService.save();
  closeInspector();
  render();
  toast("Espaço de trabalho limpo.");
}
Router.navigate = function(route) {
  closeInspector();
  if (location.hash === "#/" + route) render();else location.hash = "/" + route;
}
Router.currentRoute = function() {
  return location.hash.replace("#/", "").split("?")[0] || "home";
}
function baseShell() {
  document.body.classList.toggle("collapsed", !!AppState.settings.collapsed);
  document.body.classList.toggle("reduce-motion", !!AppState.settings.reducedMotion);
  $("#sidebar").innerHTML = `<a class="brand row" href="#/home" aria-label="Nolvya home">${logo}<div>NOLVYA<small class="muted"> ONE</small></div></a><nav class="nav" aria-label="Main navigation">${routes.slice(0, 9).map(r => navLink(r)).join("")}<hr><a href="#" data-action="search">${icon("core")}<span>Search <small>⌘ K</small></span></a><hr>${routes.slice(9).map(r => navLink(r)).join("")}</nav><button class="collapse quiet" data-action="collapse" aria-label="Toggle sidebar">↔</button><a class="user row" href="#/identity"><span class="avatar">${esc((AppState.user.name || "NU").slice(0, 2).toUpperCase())}</span><div>${esc(AppState.user.name)}<br><small>Personal workspace</small></div></a>`;
  $("#bottomNav").innerHTML = routes.filter(r => ["home", "core", "pulse", "projects"].includes(r)).map(navLink).join("") + `<button data-action="more">${icon("settings")}<span>More</span></button>`;
  $("#breadcrumb").textContent = Router.currentRoute() === "home" ? "Your world" : Router.currentRoute().replace(/^./, x => x.toUpperCase());
}
function navLink(r) {
  return `<a href="#/${r}" class="${Router.currentRoute() === r ? "active" : ""}" ${Router.currentRoute() === r ? 'aria-current="page"' : ""}>${icon(r)}<span>${r[0].toUpperCase() + r.slice(1)}</span></a>`;
}
const button = (label, action, cls = "", id = "") => `<button class="${cls}" data-action="${action}" ${id ? `data-id="${esc(id)}"` : ""}>${label}</button>`;
const head = (eyebrow, title, sub = "", actions = "") => `<div class="page-head"><div><div class="eyebrow" style="margin-bottom:10px">${eyebrow}</div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="row wrap">${actions}</div></div>`;
const badge = s => `<span class="badge ${esc(s)}">${esc(s)}</span>`;
function render() {
  clearTimeout(graphSearchTimer);
  routeCleanup();
  routeCleanup = () => {};
  clearTimeout(simulationTimer);
  renderShell();
  const r = Router.currentRoute();
  const fn = {
    home: homePage,
    core: corePage,
    pulse: pulsePage,
    constellations: constellationsPage,
    projects: projectsPage,
    timeline: timelinePage,
    simulation: simulationPage,
    flow: flowPage,
    vault: vaultPage,
    identity: identityPage,
    settings: settingsPage
  }[r] || homePage;
  $("#main").innerHTML = fn();
  if (r === "home") initGraph("worldGraph", {
    overview: true
  });
  if (r === "core") initGraph("coreGraph", {
    focus: graphFocus,
    filter: graphFilter,
    query: graphQuery
  });
  if (r === "projects" && projectId && projectTab === "Connections") initGraph("projectGraph", {
    focus: projectId
  });
  if (r === "timeline") updateTimeMachine(100);
  if (r === "vault") initDropzone();
  if (r === "projects" && taskView === "Kanban") initKanban();
}
function baseGraphMarkup(id, large = false) {
  return `<div class="graph-shell ${large ? "large" : ""}" id="${id}"><div class="graph-label"><span class="eyebrow">NOLVYA CORE</span><div class="meta">Everything has a connection.</div></div><svg role="img" aria-label="Interactive entity graph. Tab to entities and press Enter to inspect." viewBox="0 0 900 550"></svg><div class="graph-tools">${button("+", "zoom-in", "", id)}${button("−", "zoom-out", "", id)}${button("Fit", "graph-fit", "", id)}</div><div class="graph-note">DRAG TO EXPLORE · DOUBLE CLICK TO FOCUS</div></div>`;
}
function homePage() {
  let hour = new Date().getHours(),
    greeting = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const today = AppState.events.filter(e => new Date(e.timestamp).toDateString() === new Date().toDateString()).length;
  return head("YOUR PERSONAL UNIVERSE", `Good ${greeting}, ${esc(AppState.user.name)}.`) + `<div class="hero-line"><span class="signal"></span><span class="muted">Your world changed in <span style="color:white">${today} places</span> today.</span></div><div class="world-layout"><div>${graphMarkup("worldGraph")}<div class="world-meta"><span><strong>${AppState.projects.filter(e => !e.archived).length}</strong> Projects</span><span><strong>${AppState.goals.filter(e => !e.archived).length}</strong> Goals</span><span><strong>${AppState.relationships.length}</strong> Connections</span><span><strong>${allEntities().length}</strong> Entities</span></div></div><aside class="pulse-rail"><div class="row between"><span class="eyebrow">YOUR PULSE</span><a href="#/pulse" class="green meta">View all</a></div>${PulseService.getPulse().slice(0, 3).map(p => `<article><div class="row between"><span class="meta">${esc(p.label)}</span><span class="badge ${p.importance.toLowerCase()}">${p.importance}</span></div><h3>${esc(p.text)}</h3>${button("Show context", "focus", "quiet", p.id)}</article>`).join("")}<div><span class="eyebrow">A LITTLE MORE CONNECTED</span><p style="font-size:13px;margin-top:12px">Give your next idea a place in your world.</p>${button("+ Create an entity", "create", "quiet")}</div></aside></div><div class="row between" style="margin:30px 0 14px"><span class="eyebrow">YOUR CONSTELLATIONS</span><a href="#/constellations" class="meta">Explore all</a></div><div class="const-grid">${AppState.constellations.map(c => `<button class="panel row between" data-action="const-open" data-id="${esc(c.id)}"><span class="row">${icon(c.icon)}${esc(c.name)}</span><small>${c.entities.length} entities</small></button>`).join("")}</div>`;
}
function corePage() {
  return head("CONNECTED CONTEXT", "Nolvya Core", graphFocus ? `Focused on ${esc(entityName(getEntity(graphFocus)))}` : "A living map of your world.", button("+ Connect", "connect", "", graphFocus || "project_0") + button("+ Entity", "create", "primary")) + `<div class="row wrap" style="margin-bottom:18px"><label style="margin:0;flex:1;max-width:290px"><span class="sr">Find a node</span><input id="graphSearch" placeholder="Search your universe…" value="${esc(graphQuery)}"></label><label style="margin:0">Entity type<select id="graphType"><option value="all">All entities</option>${types.map(t => `<option ${graphFilter === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>${graphFocus ? button("Clear focus", "clear-focus") : ""}<span class="spacer"></span><span class="meta">${allEntities().length} entities · ${AppState.relationships.length} relationships</span></div>${graphMarkup("coreGraph", true)}`;
}
const graphInstances = new Map();
function initGraph(id, {
  overview = false,
  focus = null,
  filter = "all",
  query = ""
} = {}) {
  const shell = document.getElementById(id);
  if (!shell) return;
  const svg = $("svg", shell);
  let nodes = allEntities();
  if (overview) nodes = nodes.filter(e => ["project", "goal", "person", "decision", "organization"].includes(e.type)).slice(0, 18);
  if (focus) {
    const ids = new Set([focus, ...linked(focus).map(e => e.id)]);
    nodes = nodes.filter(e => ids.has(e.id));
  }
  if (filter !== "all") nodes = nodes.filter(e => e.type === filter);
  if (query) nodes = nodes.filter(e => entityName(e).toLowerCase().includes(query.toLowerCase()));
  let center = nodes.find(e => e.id === (focus || "project_0")) || nodes[0];
  const n = nodes.length;
  const pos = new Map();
  nodes.forEach((e, i) => {
    if (e === center) pos.set(e.id, {
      x: 450,
      y: 270
    });else {
      let a = i / Math.max(n - 1, 1) * Math.PI * 2 - 0.9;
      let radius = overview ? 170 + i % 3 * 27 : 150 + i % 3 * 38;
      pos.set(e.id, {
        x: 450 + Math.cos(a) * radius * 1.38,
        y: 270 + Math.sin(a) * radius * 0.9
      });
    }
  });
  let transform = {
    x: 0,
    y: 0,
    k: 1
  };
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  svg.replaceChildren(group);
  const edges = AppState.relationships.filter(r => pos.has(r.source) && pos.has(r.target));
  group.innerHTML = edges.map(r => `<line class="graph-edge ${r.type === "blocks" ? "strong" : ""}" data-edge="${esc(r.id)}"/>`).join("") + nodes.map(e => `<g class="graph-node" data-node="${esc(e.id)}" role="button" tabindex="0" aria-label="${esc(entityName(e))}, ${e.type}"><circle class="node-ring" r="${e === center ? 44 : e.type === "project" ? 26 : 17}" fill="#0c1413" stroke="${colors[e.type]}" stroke-opacity="${e === center ? ".8" : ".4"}"/><circle r="${e === center ? 56 : e.type === "project" ? 34 : 22}" fill="none" stroke="${colors[e.type]}" stroke-opacity=".06"/><svg x="-10" y="-10" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${colors[e.type]}" stroke-width="1.4"><path d="${paths[e.type] || paths.projects}"/></svg><text text-anchor="middle" y="${e === center ? 75 : e.type === "project" ? 48 : 38}" fill="${e === center ? "#f5f7f9" : "#b2bdb9"}" font-size="${e === center ? 15 : 12}" font-family="system-ui">${esc(entityName(e).length > 24 ? entityName(e).slice(0, 22) + "…" : entityName(e))}</text>${e === center ? '<text text-anchor="middle" y="94" fill="#647c70" font-size="10" letter-spacing="2">CONNECTED CONTEXT</text>' : ""}</g>`).join("");
  if (!n) group.innerHTML = '<text x="450" y="260" text-anchor="middle" fill="#98a2ad">No matching entities</text>';
  function paint() {
    group.setAttribute("transform", `translate(${transform.x} ${transform.y}) scale(${transform.k})`);
    $$("[data-node]", group).forEach(el => {
      const p = pos.get(el.dataset.node);
      el.setAttribute("transform", `translate(${p.x} ${p.y})`);
    });
    $$("[data-edge]", group).forEach(el => {
      const r = edges.find(x => x.id === el.dataset.edge),
        a = pos.get(r.source),
        b = pos.get(r.target);
      for (const [k, v] of Object.entries({
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y
      })) el.setAttribute(k, v);
    });
  }
  paint();
  const controller = new AbortController();
  const on = (type, fn) => svg.addEventListener(type, fn, {
    signal: controller.signal,
    passive: false
  });
  const point = ev => {
    const p = svg.createSVGPoint();
    p.x = ev.clientX;
    p.y = ev.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  };
  let drag = null,
    moved = false,
    pointers = new Map(),
    pinchDist = 0,
    lastTap = {
      id: null,
      time: 0
    };
  on("pointerdown", e => {
    if (e.cancelable) e.preventDefault();
    const p = point(e);
    pointers.set(e.pointerId, p);
    svg.setPointerCapture(e.pointerId);
    if (pointers.size === 2) {
      const v = [...pointers.values()];
      pinchDist = Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y);
      drag = null;
      return;
    }
    drag = {
      id: e.target.closest("[data-node]")?.dataset.node,
      x: p.x,
      y: p.y
    };
    moved = false;
  });
  on("pointermove", e => {
    if (!pointers.has(e.pointerId)) return;
    const p = point(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) {
      const v = [...pointers.values()],
        d = Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y);
      if (pinchDist) {
        zoom(d / pinchDist);
        moved = true;
      }
      pinchDist = d;
      return;
    }
    if (!drag) return;
    const dx = p.x - drag.x,
      dy = p.y - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
    if (drag.id) {
      const node = pos.get(drag.id);
      node.x += dx / transform.k;
      node.y += dy / transform.k;
    } else {
      transform.x += dx;
      transform.y += dy;
    }
    drag.x = p.x;
    drag.y = p.y;
    paint();
  });
  on("pointerup", e => {
    pointers.delete(e.pointerId);
    if (drag?.id && !moved) {
      if (lastTap.id === drag.id && Date.now() - lastTap.time < 320) focusEntity(drag.id);else openInspector(drag.id);
      lastTap = {
        id: drag.id,
        time: Date.now()
      };
    }
    drag = null;
    pinchDist = 0;
  });
  on("pointercancel", e => {
    pointers.delete(e.pointerId);
    drag = null;
  });
  on("wheel", e => {
    e.preventDefault();
    zoom(e.deltaY > 0 ? 0.9 : 1.1);
  });
  on("keydown", e => {
    const id = e.target.closest("[data-node]")?.dataset.node;
    if (id && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      openInspector(id);
    }
  });
  on("contextmenu", e => {
    const id = e.target.closest("[data-node]")?.dataset.node;
    if (id) {
      e.preventDefault();
      contextMenu(e, id);
    }
  });
  function zoom(f) {
    const old = transform.k;
    transform.k = Math.max(0.35, Math.min(3, old * f));
    transform.x = 450 - (450 - transform.x) * transform.k / old;
    transform.y = 275 - (275 - transform.y) * transform.k / old;
    paint();
  }
  graphInstances.set(id, {
    zoom,
    fit() {
      transform = {
        x: 0,
        y: 0,
        k: 1
      };
      paint();
    }
  });
  const previous = routeCleanup;
  routeCleanup = () => {
    previous();
    controller.abort();
    graphInstances.delete(id);
  };
}
function focusEntity(id) {
  graphFocus = id;
  graphFilter = "all";
  graphQuery = "";
  Router.navigate("core");
}
function insight(e) {
  if (!e) return "";
  if (e.type === "project") {
    const blocked = projectTasks(e.id).filter(t => t.status === "Blocked");
    if (blocked.length) return `${blocked.length} blocked ${blocked.length === 1 ? "task may" : "tasks may"} delay this project. Resolve ${blocked.map(entityName).join(" and ")} before the next milestone.`;
    const days = Math.floor((Date.now() - Date.parse(e.updatedAt)) / 864e5);
    return days > 7 ? `No meaningful activity detected in the last ${days} days. Revisit the next action.` : `${projectProgress(e.id)}% of tasks are complete. ${projectTasks(e.id).filter(t => t.status !== "Done").length} tasks remain in this project.`;
  }
  if (e.type === "goal") return linked(e.id).some(x => x.type === "project") ? `${e.progress}% progress. ${linked(e.id).filter(x => x.type === "project").length} connected projects support this goal.` : "This goal currently has no connected project.";
  if (e.type === "task" && e.status === "Blocked") return "This task is blocked. Review its dependencies and record the decision needed to continue.";
  return `${related(e.id).length} connections provide context for ${entityName(e)}. ${related(e.id).length ? "Review the relationships to find the next useful action." : "Connect a project, person or goal to give this entity more context."}`;
}
function openInspector(id) {
  const e = getEntity(id);
  if (!e) return;
  selectedId = id;
  const rel = related(id);
  $("#panels").innerHTML = `<aside class="inspector" aria-label="Context inspector"><div class="row between"><span class="eyebrow">CONTEXT INSPECTOR</span>${button("×", "close-inspector", "quiet")}</div><div style="margin-top:22px;color:${colors[e.type]}">${icon(e.type)} <span class="eyebrow">${esc(e.type)}</span></div><h2>${esc(entityName(e))}</h2><p>${esc(e.description || e.context || "Add a description to build more context.")}</p><div class="row wrap actions">${button("Open", "open", "", id)}${button("Focus", "focus", "", id)}${button("✦ Think", "think", "", id)}${button("Edit", "edit", "", id)}${button("Connect", "connect", "", id)}</div><div class="field row between"><small>Status</small>${badge(labelStatus(e.status))}</div><div class="field"><small>Created / Updated</small>${dateText(e.createdAt)} / ${dateText(e.updatedAt)}</div>${e.type === "project" ? `<div class="field"><small>Progress</small>${projectProgress(id)}%<div class="progress"><i style="width:${projectProgress(id)}%"></i></div></div>` : ""}${e.type === "goal" ? `<div class="field"><small>Progress</small>${e.progress}% · Target ${esc(e.targetDate || "Not set")}</div>` : ""}${e.type === "decision" ? `<div class="field"><small>Decision</small>${esc(e.decision)}</div><div class="field"><small>Reason</small>${esc(e.reason)}</div><div class="field"><small>Impact</small>${esc(e.impact)}</div>` : ""}<div class="field"><small>Tags</small>${e.tags?.map(badge).join(" ") || "No tags"}</div><div class="tabs">${["Relationships", "Activity", "AI Insights"].map(t => `<button data-action="inspector-tab" data-tab="${t}" class="${inspectorTab === t ? "selected" : ""}">${t}</button>`).join("")}</div><div>${inspectorTab === "Relationships" ? rel.map(r => {
    const other = getEntity(r.source === id ? r.target : r.source);
    return `<div class="row"><button class="relation" data-action="inspect" data-id="${esc(other?.id)}"><small>${esc(labelRelationship(r.type))}</small><br>${esc(entityName(other))}${other?.archived ? " · archived" : ""}</button><button class="quiet" data-action="unlink" data-id="${esc(r.id)}" aria-label="Remove relationship">×</button></div>`;
  }).join("") || "<p>No relationships yet.</p>" : inspectorTab === "Activity" ? AppState.events.filter(x => x.entityId === id).slice(0, 12).map(x => `<div class="field"><small>${dateText(x.timestamp)}</small>${esc(x.description)}</div>`).join("") || "<p>No recorded activity.</p>" : `<p>${esc(insight(e))}</p><small>Local rule-based insight · no external AI</small>`}</div><div style="margin-top:30px">${button("Archive entity", "archive", "danger", id)}</div></aside>`;
  let startY;
  const panel = $(".inspector");
  panel.addEventListener("touchstart", e => {
    if (e.target === panel) startY = e.touches[0].clientY;
  }, {
    passive: true
  });
  panel.addEventListener("touchend", e => {
    if (startY && e.changedTouches[0].clientY - startY > 100) closeInspector();
    startY = null;
  }, {
    passive: true
  });
}
function closeInspector() {
  selectedId = null;
  $("#panels").innerHTML = "";
}
function basePulse() {
  const blocked = AppState.tasks.filter(t => !t.archived && t.status === "Blocked");
  let result = blocked.map(t => ({
    id: t.id,
    label: "DEPENDENCY DETECTED",
    text: `“${entityName(t)}” is blocking ${entityName(getEntity(t.project))}.`,
    importance: t.priority === "High" ? "Critical" : "High",
    category: "Projects",
    time: t.updatedAt
  }));
  AppState.goals.filter(g => !g.archived && !linked(g.id).some(e => e.type === "project")).forEach(g => result.push({
    id: g.id,
    label: "CONTEXT GAP",
    text: `${entityName(g)} has no supporting project.`,
    importance: "Medium",
    category: "Goals",
    time: g.updatedAt
  }));
  AppState.decisions.filter(d => !d.archived && d.status === "Active" && Date.now() - Date.parse(d.updatedAt) > 14 * 864e5).forEach(d => result.push({
    id: d.id,
    label: "REVISIT A DECISION",
    text: `${entityName(d)} has not been revisited for ${Math.floor((Date.now() - Date.parse(d.updatedAt)) / 864e5)} days.`,
    importance: "Medium",
    category: "Decisions",
    time: d.updatedAt
  }));
  result.push(...AppState.events.slice(0, 35).map(e => ({
    id: e.entityId,
    label: e.type.replaceAll("_", " ").toUpperCase(),
    text: e.description,
    importance: e.importance || "Low",
    category: e.type.startsWith("goal") ? "Goals" : e.type.startsWith("decision") ? "Decisions" : e.type.startsWith("project") ? "Projects" : "Activity",
    time: e.timestamp
  })));
  return result;
}
function pulsePage() {
  const pulses = PulseService.getPulse().filter(p => pulseFilter === "Everything" || pulseFilter === "Important" && ["High", "Critical"].includes(p.importance) || p.category === pulseFilter);
  return head("THE SIGNAL, NOT THE NOISE", "Pulse", "Changes that matter.") + `<div class="tabs">${["Everything", "Important", "Projects", "Goals", "Decisions", "Activity"].map(f => `<button data-action="pulse-filter" data-value="${f}" class="${f === pulseFilter ? "selected" : ""}">${f}</button>`).join("")}</div>${pulses.map(p => `<article class="pulse-item"><div class="type-icon">${icon("pulse")}</div><div><div class="row wrap"><span class="eyebrow">${p.label}</span>${badge(p.importance.toLowerCase())}<small>${dateText(p.time)}</small></div><h3>${esc(p.text)}</h3><span class="meta">${esc(entityName(getEntity(p.id)))}</span></div>${p.id ? button("Show context", "focus", "", p.id) : ""}</article>`).join("") || `<div class="empty">${t("home.empty")}</div>`}`;
}
function orbit(c) {
  return `<svg viewBox="0 0 400 250" aria-hidden="true"><ellipse cx="200" cy="125" rx="135" ry="76" fill="none" stroke="${c.color}" stroke-opacity=".15" transform="rotate(-20 200 125)"/><ellipse cx="200" cy="125" rx="97" ry="97" fill="none" stroke="${c.color}" stroke-opacity=".08"/><circle cx="200" cy="125" r="25" fill="${c.color}" fill-opacity=".06" stroke="${c.color}" stroke-opacity=".6"/>${c.entities.slice(0, 9).map((id, i) => {
    let a = i * 2.4,
      x = 200 + Math.cos(a) * 125,
      y = 125 + Math.sin(a) * 74;
    return `<line x1="200" y1="125" x2="${x}" y2="${y}" stroke="${c.color}" stroke-opacity=".18"/><circle cx="${x}" cy="${y}" r="${i % 2 ? 5 : 8}" fill="#111b18" stroke="${c.color}" stroke-opacity=".65"/>`;
  }).join("")}<text x="200" y="131" fill="${c.color}" text-anchor="middle" font-size="20">✧</text></svg>`;
}
function constellationsPage() {
  return head("CONTEXT, IN ORBIT", "Constellations", "Different parts of your life. One connected universe.", button("+ New constellation", "new-const", "primary")) + `<div class="const-grid">${AppState.constellations.map(c => `<button class="panel const-card" data-action="const-open" data-id="${esc(c.id)}"><div class="orbital">${orbit(c)}</div><div class="details"><span class="eyebrow" style="color:${c.color}">${c.entities.length} CONNECTED ENTITIES</span><h2 style="margin:10px 0">${esc(c.name)}</h2><p>${esc(c.description)}</p></div></button>`).join("")}</div>`;
}
function openConstellation(id) {
  const c = AppState.constellations.find(c => c.id === id);
  if (!c) return;
  const ents = c.entities.map(getEntity).filter(e => e && !e.archived);
  const progress = ents.filter(e => e.type === "project").map(e => projectProgress(e.id));
  modal(esc(c.name), `<p>${esc(c.description)}</p><div class="orbital">${orbit(c)}</div><div class="row wrap">${badge(ents.length + " entities")}${badge(AppState.relationships.filter(r => c.entities.includes(r.source) && c.entities.includes(r.target)).length + " connections")}${badge((progress.length ? Math.round(progress.reduce((a, b) => a + b, 0) / progress.length) : 0) + "% project progress")}</div><div class="stack" style="margin-top:20px">${ents.map(e => button(icon(e.type) + " " + esc(entityName(e)), "const-inspect", "", e.id)).join("")}</div><h3 style="margin-top:20px">Recent activity</h3>${AppState.events.filter(e => c.entities.includes(e.entityId)).slice(0, 4).map(e => `<p class="meta" style="margin-top:10px">${dateText(e.timestamp)} · ${esc(e.description)}</p>`).join("")}`, button("Edit constellation", "edit-const", "", id));
}
function baseProjectsPage() {
  const p = getEntity(projectId);
  if (p && !p.archived) {
    const ts = projectTasks(p.id),
      completed = ts.filter(t => t.status === "Done").length,
      blocked = ts.filter(t => t.status === "Blocked").length;
    return head("PROJECT WORKSPACE", esc(p.name), esc(p.description), button("All projects", "all-projects") + button("Edit", "edit", "", p.id)) + `<div class="tabs">${["Overview", "Tasks", "Connections", "Timeline", "Files", "Goals", "Decisions"].map(t => `<button data-action="project-tab" data-value="${t}" class="${projectTab === t ? "selected" : ""}">${t}</button>`).join("")}</div>${projectTab === "Overview" ? `<div class="metrics"><div><small>Project health</small><strong style="font-size:22px;color:${blocked ? "var(--yellow)" : "var(--green)"}">${blocked ? "Needs attention" : "On track"}</strong></div><div><small>Progress</small><strong>${projectProgress(p.id)}%</strong></div><div><small>Open tasks</small><strong>${ts.length - completed}</strong></div><div><small>Blocked</small><strong>${blocked}</strong></div><div><small>Completed / 7 days</small><strong>${AppState.events.filter(e => e.type === "task_completed" && ts.some(t => t.id === e.entityId) && Date.now() - Date.parse(e.timestamp) < 7 * 864e5).length}</strong></div></div><div class="scenario-grid"><section><h2>Next in this project</h2>${taskList(ts.filter(t => t.status !== "Done").slice(0, 5))}</section><section class="panel"><span class="eyebrow green">✦ CONTEXTUAL INSIGHT</span><p style="margin:18px 0">${esc(insight(p))}</p><h3>Connected goals</h3>${linked(p.id).filter(e => e.type === "goal").map(entityRow).join("") || "<p>No connected goals.</p>"}<div class="field"><small>Members</small><p>${(p.members || []).map(id => entityName(getEntity(id))).map(esc).join(", ") || "No members selected"}</p></div><small>Deadline ${esc(p.deadline || "Not set")}</small></section></div>` : projectTab === "Tasks" ? `<div class="row between"><div class="tabs">${["List", "Kanban"].map(v => `<button data-action="task-view" data-value="${v}" class="${taskView === v ? "selected" : ""}">${v}</button>`).join("")}</div>${button("+ New task", "new-task", "primary")}</div>${taskView === "List" ? taskList(ts) : kanban(ts)}` : projectTab === "Connections" ? graphMarkup("projectGraph", true) : projectTab === "Timeline" ? timelineEvents(AppState.events.filter(e => e.entityId === p.id || ts.some(t => t.id === e.entityId))) : projectTab === "Files" ? `<div class="vault-grid">${AppState.files.filter(f => f.project === p.id && !f.archived).map(fileCard).join("")}</div>` : `<div class="row between"><h2>${projectTab}</h2>${button("+ Add " + (projectTab === "Goals" ? "goal" : "decision"), projectTab === "Goals" ? "new-goal" : "new-decision")}</div>${linked(p.id).filter(e => e.type === (projectTab === "Goals" ? "goal" : "decision")).map(entityRow).join("") || '<div class="empty">Connect an entity to this project.</div>'}`}`;
  }
  return head("IDEAS INTO MOTION", "Projects", "Every project has a world around it.", button("+ New project", "new-project", "primary")) + `<div class="tabs">${button("Projects", "project-list", "selected")}${button("All tasks", "all-tasks")}${button("Goals", "all-goals")}${button("Decision log", "all-decisions")}</div>${AppState.projects.filter(p => !p.archived).map(p => `<div class="project-row" data-action="project-open" data-id="${esc(p.id)}" role="button" tabindex="0"><span class="project-icon">${icon("projects")}</span><div><h3>${esc(p.name)}</h3><small>${projectTasks(p.id).length} tasks · ${related(p.id).length} connections</small></div><span>${badge(labelStatus(p.status))}</span><div class="project-progress"><small>${projectProgress(p.id)}% complete</small><div class="progress"><i style="width:${projectProgress(p.id)}%"></i></div></div><small class="deadline">${esc(p.deadline?.slice(5) || "No date")}</small></div>`).join("")}`;
}
function taskList(ts) {
  return ts.map(t => `<div class="task-row"><button class="quiet" data-action="toggle-task" data-id="${esc(t.id)}" aria-label="${t.status === "Done" ? "Reopen" : "Complete"} ${esc(entityName(t))}">${t.status === "Done" ? '<span class="green">✓</span>' : "○"}</button><button class="title quiet" style="text-align:left" data-action="inspect" data-id="${esc(t.id)}">${esc(entityName(t))}<small style="display:block">${esc(t.dueDate || "No due date")}</small></button>${badge(t.priority)}<select data-task-status="${esc(t.id)}" aria-label="Status of ${esc(entityName(t))}">${statuses.map(s => `<option ${t.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>`).join("") || '<div class="empty">No tasks here yet.</div>';
}
function kanban(ts) {
  return `<div class="kanban">${statuses.map(s => `<section class="column" data-drop-status="${s}"><h3>${s} · ${ts.filter(t => t.status === s).length}</h3>${ts.filter(t => t.status === s).map(t => `<article class="task-card" draggable="true" data-task="${esc(t.id)}"><button class="quiet" style="padding:0;text-align:left" data-action="inspect" data-id="${esc(t.id)}"><h3>${esc(entityName(t))}</h3></button>${badge(t.priority)}<label style="margin:8px 0 0"><span class="meta">Move to</span><select data-task-status="${esc(t.id)}">${statuses.map(v => `<option ${v === s ? "selected" : ""}>${v}</option>`).join("")}</select></label></article>`).join("")}</section>`).join("")}</div>`;
}
function initKanban() {
  const controller = new AbortController();
  $$("[draggable]").forEach(el => el.addEventListener("dragstart", e => {
    e.dataTransfer.setData("text/nolvya-task", el.dataset.task);
    e.dataTransfer.effectAllowed = "move";
  }, {
    signal: controller.signal
  }));
  $$("[data-drop-status]").forEach(el => {
    el.addEventListener("dragover", e => {
      e.preventDefault();
      el.classList.add("drop-over");
    }, {
      signal: controller.signal
    });
    el.addEventListener("dragleave", () => el.classList.remove("drop-over"), {
      signal: controller.signal
    });
    el.addEventListener("drop", e => {
      e.preventDefault();
      const id = e.dataTransfer.getData("text/nolvya-task");
      if (getEntity(id)?.type === "task") {
        EntityService.update(id, {
          status: el.dataset.dropStatus
        });
        render();
        toast("Task moved");
      }
    }, {
      signal: controller.signal
    });
  });
  const prev = routeCleanup;
  routeCleanup = () => {
    prev();
    controller.abort();
  };
}
function entityRow(e) {
  return `<button class="task-row quiet" style="width:100%;text-align:left" data-action="inspect" data-id="${esc(e.id)}">${icon(e.type)}<span class="title">${esc(entityName(e))}${e.type === "goal" ? `<div class="progress"><i style="width:${e.progress}%"></i></div>` : ""}<small>${esc(e.type === "goal" ? e.progress + "% · Target " + e.targetDate : e.reason || e.description)}</small></span>${badge(labelStatus(e.status))}</button>`;
}
function baseTimelineEvents(events) {
  return events.map(e => `<div class="event"><time>${dateText(e.timestamp)}<br>${new Date(e.timestamp).toLocaleTimeString(currentLocale(), {
    hour: "2-digit",
    minute: "2-digit"
  })}</time><span class="dot"></span><div><h3>${esc(e.description)}</h3><button class="quiet meta" data-action="inspect" data-id="${esc(e.entityId || "")}">${esc(entityName(getEntity(e.entityId)))}</button></div></div>`).join("") || '<div class="empty">No activity in this period.</div>';
}
function timelinePage() {
  const days = {
    Today: 1,
    "7 Days": 7,
    "30 Days": 30,
    Year: 365,
    "All Time": Infinity
  }[timelineRange];
  const events = AppState.events.filter(e => timelineRange === "Today" ? new Date(e.timestamp).toDateString() === new Date().toDateString() : Date.now() - Date.parse(e.timestamp) < days * 864e5);
  return head("YOUR WORLD, OVER TIME", "Timeline", "Every change leaves a connection.") + `<section class="panel"><div class="row between wrap"><div><span class="eyebrow green">TIME MACHINE</span><h2 id="timeDate" style="margin:8px 0"></h2><small>Historical reconstruction from local entity creation dates and recorded events.</small></div>${icon("timeline")}</div><label style="margin:20px 0">Explore your history<input type="range" id="timeSlider" min="0" max="100" value="100"></label><div id="timeStats" class="row wrap"></div></section><div class="tabs">${["Today", "7 Days", "30 Days", "Year", "All Time"].map(v => `<button data-action="timeline-range" data-value="${v}" class="${timelineRange === v ? "selected" : ""}">${v}</button>`).join("")}</div>${timelineEvents(events)}`;
}
function updateTimeMachine(value) {
  const times = [...allEntities().map(e => Date.parse(e.createdAt)), ...AppState.events.map(e => Date.parse(e.timestamp))];
  const min = Math.min(...times, Date.now()) - 864e5,
    date = new Date(min + (Date.now() - min) * value / 100);
  $("#timeDate").textContent = "Your world on " + dateText(date);
  $("#timeStats").innerHTML = ["projects", "files", "tasks", "goals"].map(k => badge(`${AppState[k].filter(e => Date.parse(e.createdAt) <= date).length} ${k}`)).join("") + badge(`${AppState.relationships.filter(r => Date.parse(r.createdAt) <= date).length} connections`);
}
function simulationPage() {
  return head("A SPACE FOR WHAT IF", "Simulation", "Explore possible futures.") + `<div style="max-width:850px"><form id="simulationForm"><label>What do you want to simulate?<input id="scenario" name="scenario" required maxlength="300" placeholder="Launch Nolvya in December…"></label><div class="row wrap"><label style="flex:1">Project<select name="project">${AppState.projects.filter(p => !p.archived).map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select></label><label>Horizon (days)<input name="days" type="number" min="1" max="365" value="30" required></label></div><div class="tabs">${["Launch project in December", "Complete goal in 30 days", "Increase project velocity", "Reduce blocked tasks"].map(v => `<button type="button" data-action="scenario-preset" data-value="${v}">${v}</button>`).join("")}</div><button class="primary" type="submit">✦ Explore scenario</button></form><p class="meta" style="margin-top:16px">Scenario analysis based on current demo data. Rule-based illustration, not a prediction.</p><div id="simulationResult"></div></div>`;
}
SimulationService.simulate = function(form) {
  const data = new FormData(form),
    id = data.get("project"),
    days = +data.get("days"),
    ts = projectTasks(id),
    blocked = ts.filter(t => t.status === "Blocked"),
    remaining = ts.filter(t => t.status !== "Done"),
    start = projectProgress(id);
  $("#simulationResult").innerHTML = '<div class="loading" role="status" aria-label="Building scenario" style="margin-top:30px"></div>';
  simulationTimer = setTimeout(() => {
    const el = $("#simulationResult");
    if (!el) return;
    const capacity = Math.floor(days / 7),
      projected = ts.length ? Math.min(100, Math.round((ts.filter(t => t.status === "Done").length + Math.min(capacity, remaining.length - blocked.length)) / ts.length * 100)) : 0;
    el.innerHTML = `<section class="simulation-result"><span class="eyebrow green">SCENARIO READY</span><h2 style="margin:12px 0 24px">${esc(data.get("scenario"))}</h2><div class="metrics"><div><small>Current progress</small><strong>${start}%</strong></div><div><small>Illustrated progress</small><strong>${projected}%</strong></div><div><small>Blocked tasks</small><strong>${blocked.length}</strong></div></div><p class="meta">Assumption: one unblocked task completed per 7 days; blocked tasks stay blocked. Horizon: ${days} days. This is a transparent planning illustration, not launch probability.</p><div class="flow-chain"><div class="flow-node"><small>DEPENDENCIES</small>${remaining.length} open tasks</div><span class="flow-wire"></span><div class="flow-node" style="border-color:${blocked.length ? "#f6c45366" : "#00ff8730"}"><small>BOTTLENECK</small>${blocked.length ? esc(blocked.map(entityName).join(", ")) : "No blocked tasks"}</div><span class="flow-wire"></span><div class="flow-node"><small>OUTCOME</small>${esc(entityName(getEntity(id)))} · ${projected}%</div></div><div class="scenario-grid"><div class="panel"><h3>Risks & required actions</h3>${blocked.map(t => `<div class="simulation-line">${icon("task")}${button(esc(entityName(t)), "inspect", "quiet", t.id)}</div>`).join("") || "<p>No recorded blockers. Confirm scope and capacity.</p>"}</div><div class="panel"><h3>Suggested adjustments</h3><p style="margin-top:14px">${blocked.length ? "Resolve dependencies before adding new scope. Assign an owner to each blocking decision." : "Review remaining tasks and connect missing dependencies."} Revisit this scenario as your workspace changes.</p></div></div></section>`;
  }, 650);
}
function baseFlowPage() {
  return head("LET CONTEXT DO THE WORK", "Flow", "Small automations. Meaningful connections.", button("+ Create flow", "new-flow", "primary")) + AppState.flows.map(f => `<section class="panel" style="margin-bottom:20px"><div class="row between wrap"><h2>${esc(f.name)}</h2><div class="row">${badge(f.enabled ? "Active" : "Paused")}${button(f.enabled ? "Pause" : "Activate", "toggle-flow", "", f.id)}${button("Edit", "edit-flow", "", f.id)}</div></div><div class="flow-chain"><div class="flow-node"><small>WHEN · TRIGGER</small>${esc(f.trigger.replaceAll("_", " "))}</div><span class="flow-wire"></span><div class="flow-node"><small>IF · CONDITION</small>${f.condition === "Any" ? "Any priority" : "Priority is " + esc(f.condition)}</div><span class="flow-wire"></span><div class="flow-node"><small>THEN · ACTION</small>Create ${f.action === "pulse" ? "Pulse alert" : "Timeline event"}</div></div><small>Runs on matching changes inside this workspace. No external services.</small></section>`).join("");
}
function fileCard(f) {
  return `<button class="panel file-card" style="text-align:left" data-action="inspect" data-id="${esc(f.id)}"><div class="file-icon">${esc(f.fileType || "FILE")}</div><h3>${esc(f.name)}</h3><small>${Math.round(f.size / 1024)} KB · ${dateText(f.date || f.createdAt)}</small><div style="margin-top:10px">${badge(entityName(getEntity(f.project)))}</div></button>`;
}
function vaultPage() {
  const fs = AppState.files.filter(f => !f.archived);
  return head("A PLACE FOR EVERY REFERENCE", "Vault", `${fs.length} connected file records.`, button("+ Add record", "new-file", "primary")) + `<div class="dropzone" id="dropzone"><label style="margin:0;cursor:pointer">Drop files here or <span class="green">browse files</span><input id="filePicker" type="file" multiple style="max-width:300px;margin:10px auto"></label><small>Metadata only. Files stay on your device; no upload or file content storage.</small></div><div class="tabs">${["Grid", "List"].map(v => `<button data-action="vault-view" data-value="${v}" class="${vaultView === v ? "selected" : ""}">${v}</button>`).join("")}</div>${vaultView === "Grid" ? `<div class="vault-grid">${fs.map(fileCard).join("")}</div>` : fs.map(entityRow).join("")}`;
}
function addFiles(files) {
  [...files].slice(0, 100).forEach(f => {
    const ext = f.name.split(".").pop().toLowerCase(),
      fileType = {
        pdf: "PDF",
        png: "Image",
        jpg: "Image",
        svg: "Image",
        webp: "Image",
        xlsx: "Spreadsheet",
        csv: "Spreadsheet",
        js: "Code",
        html: "Code",
        json: "Code",
        zip: "Archive"
      }[ext] || "Document";
    const e = {
      id: generateId("file"),
      type: "file",
      name: f.name,
      fileType,
      size: f.size,
      project: "",
      date: dateAgo(),
      description: "Local file metadata. Content is not stored or uploaded.",
      status: "Active",
      tags: [],
      createdAt: dateAgo(),
      updatedAt: dateAgo()
    };
    AppState.files.push(e);
    EventService.emit("file_added", e.id, e.name + " added to Vault");
  });
  StorageService.save();
  render();
  toast("File metadata added. Nothing was uploaded.");
}
function initDropzone() {
  const zone = $("#dropzone");
  const controller = new AbortController();
  zone.addEventListener("dragover", e => {
    e.preventDefault();
    zone.classList.add("drop-over");
  }, {
    signal: controller.signal
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("drop-over"), {
    signal: controller.signal
  });
  zone.addEventListener("drop", e => {
    e.preventDefault();
    addFiles(e.dataTransfer.files);
  }, {
    signal: controller.signal
  });
  routeCleanup = () => controller.abort();
}
function identityPage() {
  const u = AppState.user;
  return head("YOUR DIGITAL SIGNATURE", "Identity", "A small window into your connected world.", button("Edit identity", "edit-profile")) + `<div class="identity-card"><div class="row between">${logo}<span class="eyebrow">NOLVYA IDENTITY</span></div><div class="avatar" style="margin-top:40px">${esc((u.name || "NU").slice(0, 2).toUpperCase())}</div><span class="green mono">@${esc(u.username)}</span><h1>${esc(u.name)}</h1><p>${esc(u.bio)}</p>${u.location ? `<p style="margin-top:12px">${esc(u.location)}</p>` : ""}<div class="metrics"><div><strong>${AppState.projects.filter(p => !p.archived).length}</strong><small>${t("pulse.projects")}</small></div><div><strong>${AppState.relationships.length}</strong><small>${t("project.connections")}</small></div><div><strong>${AppState.constellations.length}</strong><small>Constellations</small></div></div><p class="meta">Digital identity powered by Nolvya.</p><div class="row between wrap" style="margin-top:24px"><span class="meta">nolvya.com.br/@${esc(u.username)}</span>${button("Preview public profile", "preview-profile")}</div></div>`;
}
function settingsPage() {
  return head("MAKE YOURSELF AT HOME", "Settings", "Your workspace, your preferences.") + `<div style="max-width:820px"><div class="settings-row"><div><h3>Reduce motion</h3><p>Keep transitions quiet. System motion preferences are always respected.</p></div><button data-action="motion" aria-pressed="${!!AppState.settings.reducedMotion}">${AppState.settings.reducedMotion ? "Enabled" : "Disabled"}</button></div><div class="settings-row"><div><h3>${t("settings.export")}</h3><p>Download your entities, connections, activity and preferences as JSON.</p></div>${button("Export JSON", "export")}</div><div class="settings-row"><div><h3>${t("settings.importWs")}</h3><p>Validate a Nolvya export before replacing this workspace.</p></div><label style="margin:0">Choose JSON<input id="importPicker" type="file" accept="application/json,.json"></label></div><div class="settings-row"><div><h3>Onboarding</h3><p>Revisit your first constellation. Existing entities are preserved.</p></div>${button("Restart onboarding", "restart-onboarding")}</div><div class="settings-row"><div><h3>Demo workspace</h3><p>Restore the original sample entities and remove your local changes.</p></div>${button("Clear all data", "reset", "danger")}</div><div class="settings-row"><div><h3>Archived entities</h3><p>${Object.values(collections).flatMap(k => AppState[k]).filter(e => e.archived).length} archived. Restore them to your world.</p></div>${button("Manage archive", "archive-manager")}</div><p class="meta" style="margin-top:30px">Nolvya One · Frontend edition 1.0<br>Data is stored in this browser. Intelligence and simulations use local rules. No authentication, remote storage or external integrations are active.</p></div>`;
}
function modal(title, body, actions = "") {
  modalReturn = document.activeElement;
  $("#modalRoot").innerHTML = `<div class="overlay"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><header class="modal-head row between"><h2 id="modalTitle">${title}</h2>${button("×", "close-modal", "quiet")}</header><div class="modal-body">${body}</div>${actions ? `<footer class="modal-foot">${actions}</footer>` : ""}</section></div>`;
  requestAnimationFrame(() => $(".modal input,.modal button,.modal select")?.focus());
}
function closeModal() {
  const ret = modalReturn;
  $("#modalRoot").innerHTML = "";
  if (ret?.isConnected) ret.focus();
}
const field = (name, label, value = "", type = "text", extra = "") => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const selectField = (name, label, opts, value) => `<label>${label}<select name="${name}">${opts.map(o => {
  const v = typeof o === "string" ? o : o.value,
    l = typeof o === "string" ? o : o.label;
  return `<option value="${esc(v)}" ${value === v ? "selected" : ""}>${esc(l)}</option>`;
}).join("")}</select></label>`;
function editEntity(type = "project", id = null) {
  const e = getEntity(id) || {},
    isNew = !e.id;
  modal((isNew ? "Create " : "Edit ") + type, `<form id="entityForm" data-type="${type}" data-id="${esc(id || "")}"><div class="form-grid"><div class="full">${field("name", "Name", entityName(e) === "Untitled" ? "" : entityName(e), "text", 'required maxlength="150"')}</div><label class="full">Description<textarea name="description" maxlength="3000">${esc(e.description || "")}</textarea></label>${selectField("status", "Status", type === "task" ? statuses : type === "decision" ? ["Active", "Revisited", "Deprecated"] : ["Active", "Planned", "In Progress", "Done"], e.status || "Active")}${selectField("priority", "Priority", ["Low", "Medium", "High"], e.priority || "Medium")}${field("tags", "Tags (comma separated)", e.tags?.join(", ") || "")}${["task", "file", "goal", "decision"].includes(type) ? selectField("project", "Connected project", [{
    value: "",
    label: "No project"
  }, ...AppState.projects.filter(p => !p.archived).map(p => ({
    value: p.id,
    label: p.name
  }))], e.project || projectId || "") : ""}${type === "project" ? field("deadline", "Deadline", e.deadline || "", "date") + selectField("member", "Add member", [{
    value: "",
    label: "No additional member"
  }, ...AppState.people.map(p => ({
    value: p.id,
    label: p.name
  }))], "") : ""}${type === "task" ? field("dueDate", "Due date", e.dueDate || "", "date") : ""}${type === "goal" ? field("targetDate", "Target date", e.targetDate || "", "date") + field("progress", "Progress (%)", e.progress || 0, "number", 'min="0" max="100" required') : ""}${type === "file" ? selectField("fileType", "File type", ["PDF", "Document", "Image", "Spreadsheet", "Code", "Archive"], e.fileType || "Document") + field("size", "Size (bytes)", e.size || 0, "number", 'min="0" max="1000000000000"') : ""}${type === "decision" ? field("context", "Context", e.context || "") + field("decision", "Decision", e.decision || "") + field("reason", "Reason", e.reason || "") + field("impact", "Impact", e.impact || "") + field("date", "Decision date", e.date?.slice(0, 10) || new Date().toISOString().slice(0, 10), "date") : ""}${type === "event" ? field("date", "Event date", e.date || "", "date") : ""}</div></form>`, `<button type="submit" form="entityForm" class="primary">${isNew ? "Create entity" : "Save changes"}</button>`);
}
function connectModal(id) {
  if (!getEntity(id)) return;
  modal("Connect to…", `<form id="connectForm" data-source="${esc(id)}"><p style="margin-bottom:18px">${esc(entityName(getEntity(id)))}</p>${selectField("target", "Entity", allEntities().filter(e => e.id !== id).map(e => ({
    value: e.id,
    label: e.type + " · " + entityName(e)
  })), "")}${selectField("type", "Relationship", ["belongs_to", "depends_on", "related_to", "blocks", "supports", "created_by", "connected_to", "part_of"], "related_to")}</form>`, `<button form="connectForm" type="submit" class="primary">Create connection</button>`);
}
function editConst(id) {
  const c = AppState.constellations.find(c => c.id === id) || {};
  modal(c.id ? "Edit constellation" : "New constellation", `<form id="constForm" data-id="${esc(id || "")}">${field("name", "Name", c.name || "", "text", 'required maxlength="100"')}${field("description", "Description", c.description || "")}${selectField("icon", "Symbol", ["core", "idea", "goal", "projects", "organization"], c.icon || "core")}${field("color", "Accent color", c.color || "#00ff87", "color")}<label>Entities</label><div style="max-height:230px;overflow:auto">${allEntities().map(e => `<label><input type="checkbox" name="entities" value="${esc(e.id)}" ${c.entities?.includes(e.id) ? "checked" : ""}>${esc(entityName(e))} <small>${e.type}</small></label>`).join("")}</div></form>`, `<button class="primary" form="constForm" type="submit">Save constellation</button>`);
}
function editFlow(id) {
  const f = AppState.flows.find(f => f.id === id) || {};
  modal(f.id ? "Edit flow" : "Connect a new flow", `<form id="flowForm" data-id="${esc(id || "")}">${field("name", "Flow name", f.name || "", "text", 'required maxlength="100"')}<div class="flow-chain" style="flex-direction:column"><div class="flow-node" style="width:100%">${selectField("trigger", "WHEN · Trigger", ["task_blocked", "task_completed", "goal_updated", "connection_created"], f.trigger || "task_blocked")}</div><span class="flow-wire" style="width:1px;height:20px;min-width:1px"></span><div class="flow-node" style="width:100%">${selectField("condition", "IF · Priority", ["Any", "High", "Medium", "Low"], f.condition || "Any")}</div><span class="flow-wire" style="width:1px;height:20px;min-width:1px"></span><div class="flow-node" style="width:100%">${selectField("action", "THEN · Action", [{
    value: "pulse",
    label: "Create Pulse alert"
  }, {
    value: "timeline",
    label: "Create Timeline event"
  }], f.action || "pulse")}</div></div><small>Saving connects Trigger → Condition → Action. Enabled flows run on future matching changes.</small></form>`, `<button class="primary" type="submit" form="flowForm">Connect & save flow</button>`);
}
function baseSearchModal() {
  modal("Command center", `<label>Search your world<input id="commandInput" placeholder="Search entities, constellations or commands…" autocomplete="off"></label><div id="commandResults" class="search-results" role="listbox" aria-label="Search results"></div><div class="meta" style="margin-top:15px">↑ ↓ navigate · Enter open · Esc close</div>`);
  commandIndex = 0;
  renderSearch("");
  requestAnimationFrame(() => $("#commandInput")?.focus());
}
function renderSearch(q) {
  const term = q.trim().toLowerCase();
  const commands = [...routes.map(r => ({
    name: "Open " + r,
    action: "route",
    id: r,
    group: "Pages"
  })), ...["project", "task", "goal", "decision", "person", "idea", "file"].map(t => ({
    name: "Create " + t,
    action: "create-type",
    id: t,
    group: "Commands"
  })), {
    name: "New constellation",
    action: "new-const",
    id: "",
    group: "Commands"
  }, {
    name: "Run simulation",
    action: "route",
    id: "simulation",
    group: "Commands"
  }, ...allEntities().map(e => ({
    name: entityName(e),
    action: "search-open",
    id: e.id,
    group: e.type
  })), ...AppState.constellations.map(c => ({
    name: c.name,
    action: "search-const",
    id: c.id,
    group: "Constellations"
  }))].filter(c => c.name.toLowerCase().includes(term));
  commandIndex = Math.max(0, Math.min(commandIndex, commands.length - 1));
  let last = "";
  $("#commandResults").innerHTML = commands.slice(0, 70).map((c, i) => {
    let group = c.group !== last ? `<div class="eyebrow" style="padding:12px 10px 5px">${esc(c.group)}</div>` : "";
    last = c.group;
    const ix = c.name.toLowerCase().indexOf(term),
      label = term ? esc(c.name.slice(0, ix)) + "<mark>" + esc(c.name.slice(ix, ix + term.length)) + "</mark>" + esc(c.name.slice(ix + term.length)) : esc(c.name);
    return group + `<button id="result-${i}" role="option" aria-selected="${i === commandIndex}" class="search-result ${i === commandIndex ? "current" : ""}" data-action="${c.action}" data-id="${esc(c.id)}">${icon(c.group === "Pages" ? c.id : c.group)}<span>${label}</span></button>`;
  }).join("") || '<div class="empty">No matching context.</div>';
  $("#commandInput").setAttribute("aria-activedescendant", "result-" + commandIndex);
}
function aiPanel() {
  modal("✦ Nolvya Intelligence", `<p>Ask your world.</p><small>Answers are generated from local rules and your workspace data.</small><form id="aiForm" style="margin-top:20px"><label>Your question<input id="aiQuestion" name="question" placeholder="What needs my attention?" required maxlength="500"></label><button class="primary">Think</button></form><div class="tabs">${["What needs my attention?", "What is blocking Nolvya?", "Show neglected projects.", "What changed this week?", "Which goals are at risk?"].map(q => `<button data-action="ai-suggestion" data-value="${q}">${q}</button>`).join("")}</div><div id="aiAnswer" aria-live="polite"></div>`);
}
function answerAI(q) {
  const str = q.toLowerCase();
  let entities = [],
    text = "";
  if (/block|bloque|attention|aten/.test(str)) {
    entities = AppState.tasks.filter(t => t.status === "Blocked" && !t.archived);
    text = `${entities.length} blocked tasks need attention. Review the dependencies and make the connected decisions.`;
  } else if (/neglect|parad|inativ/.test(str)) {
    entities = AppState.projects.filter(p => !p.archived && Date.now() - Date.parse(p.updatedAt) > 7 * 864e5);
    text = entities.length ? `${entities.length} projects have no updates in the last 7 days.` : "All active projects were updated within the last 7 days.";
  } else if (/goal|meta/.test(str)) {
    entities = AppState.goals.filter(g => !g.archived);
    text = `${entities.length} active goals. ${entities.filter(g => !linked(g.id).some(e => e.type === "project")).length} have no supporting project. Progress is tracked locally.`;
  } else if (/today|week|change|hoje|semana|mud/.test(str)) {
    const days = /today|hoje/.test(str) ? 1 : 7,
      ev = AppState.events.filter(e => Date.now() - Date.parse(e.timestamp) < days * 864e5);
    text = `${ev.length} recorded changes in the last ${days} days. ${ev.slice(0, 4).map(e => e.description).join(". ")}.`;
    entities = [...new Set(ev.map(e => e.entityId))].map(getEntity).filter(Boolean).slice(0, 5);
  } else if (/project|projeto/.test(str)) {
    entities = AppState.projects.filter(p => !p.archived);
    text = `Your ${entities.length} projects connect to ${AppState.tasks.filter(t => !t.archived).length} tasks. Select a project to explore its context.`;
  } else {
    text = "I can inspect blocked tasks, projects, goals, neglected projects and recent activity. Try “What is blocking Nolvya?”";
  }
  $("#aiAnswer").innerHTML = `<section class="panel" style="margin-top:20px"><span class="eyebrow green">LOCAL CONTEXT</span><p style="margin:15px 0">${esc(text)}</p>${entities.slice(0, 8).map(entityRow).join("")}</section>`;
}
function contextMenu(e, id) {
  $(".context-menu")?.remove();
  const div = document.createElement("div");
  div.className = "context-menu";
  div.style.left = Math.min(e.clientX, innerWidth - 170) + "px";
  div.style.top = Math.min(e.clientY, innerHeight - 210) + "px";
  div.innerHTML = [["Open", "open"], ["Focus", "focus"], ["Connect", "connect"], ["Rename", "edit"]].map(([name, a]) => button(name, a, "", id)).join("");
  document.body.append(div);
}
let interests = new Set(["Projects", "Ideas"]),
  onboardingName = "";
function welcome() {
  const pt = currentLocale() === "pt-BR";
  $("#welcomeRoot").innerHTML = `<section class="welcome"><div>${logo}<h1>NOLVYA</h1><p>${pt ? "Um lugar. Tudo conectado." : "One place. Everything connected."}</p>${button(pt ? "ENTRAR NO SEU UNIVERSO" : "ENTER YOUR WORLD", "onboard-start")}<small class="muted">${pt ? "SEU UNIVERSO COMEÇA AQUI" : "YOUR UNIVERSE STARTS HERE"}</small></div></section>`;
}
function onboarding(step = 1) {
  $("#welcomeRoot").innerHTML = "";
  const pt = currentLocale() === "pt-BR";
  const interestLabels = { Projects: pt ? "Projetos" : "Projects", Work: pt ? "Trabalho" : "Work", Personal: pt ? "Pessoal" : "Personal", Studies: pt ? "Estudos" : "Studies", Ideas: pt ? "Ideias" : "Ideas", Files: pt ? "Arquivos" : "Files", Goals: pt ? "Objetivos" : "Goals", Business: pt ? "Negócios" : "Business" };
  if (step === 1) {
    modal(pt ? "O que você quer que a Nolvya entenda?" : "What do you want Nolvya to understand?", `<p style="margin-bottom:20px">${pt ? "Escolha as partes do seu mundo que deseja conectar." : "Choose the parts of your world you want to connect."}</p><div class="choices">${["Projects", "Work", "Personal", "Studies", "Ideas", "Files", "Goals", "Business"].map(x => `<button data-action="interest" data-value="${x}" class="${interests.has(x) ? "selected" : ""}" aria-pressed="${interests.has(x)}">${icon(x === "Ideas" ? "idea" : x === "Goals" ? "goal" : "core")} ${interestLabels[x]}</button>`).join("")}</div>`, button(pt ? "Continuar" : "Continue", "onboard-name", "primary"));
  } else if (step === 2) {
    modal(pt ? "Como devemos chamar você?" : "What should we call you?", `<form id="onboardNameForm">${field("name", pt ? "Seu nome" : "Your name", AppState.user.name || "", "text", 'maxlength="60" autocomplete="name" required autofocus')}</form>`, `<button type="button" data-action="onboard-name-submit" class="primary">${pt ? "Continuar" : "Continue"}</button>`);
    requestAnimationFrame(() => $("#onboardNameForm input[name='name']")?.focus());
  } else {
    modal(pt ? "Seu espaço está pronto." : "Your workspace is ready.", `<div class="orbital">${orbit({ color: "#00ff87", entities: [...interests] })}</div><h2>${esc(onboardingName || (pt ? "Seu universo" : "Your world"))}</h2><p style="margin-top:12px">${[...interests].map(x => esc(interestLabels[x] || x)).join(" · ")}</p><p class="meta" style="margin-top:16px">${pt ? "Comece criando seus próprios projetos, tarefas, contas, metas e conexões. Nenhum dado de demonstração foi inserido." : "Start by creating your own projects, tasks, bills, goals and connections. No demo data was inserted."}</p>`, button(pt ? "Entrar no espaço" : "Enter workspace", "onboard-finish", "primary"));
  }
}
function submitOnboardingName() {
  const input = $("#onboardNameForm input[name='name']");
  const name = String(input?.value || "").trim();
  if (!name) {
    input?.focus();
    toast(currentLocale() === "pt-BR" ? "Digite seu nome para continuar." : "Enter your name to continue.", "error");
    return false;
  }
  onboardingName = name.slice(0, 60);
  onboarding(3);
  return true;
}
function exportWorkspace() {
  download("nolvya-workspace.json", JSON.stringify(AppState, null, 2), "application/json");
  toast("Workspace exported");
}
function download(name, content, type) {
  const blob = new Blob([content], {
      type
    }),
    url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
async function baseImport(file) {
  try {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) throw Error("Workspace file must be under 10 MB");
    const candidate = SchemaService.validate(JSON.parse(await file.text()));
    modal("Replace this workspace?", `<p>This valid export contains ${Object.values(collections).reduce((n, k) => n + candidate[k].length, 0)} entities and ${candidate.relationships.length} relationships. Current local changes will be replaced.</p>`, button("Cancel", "close-modal") + button("Import workspace", "confirm-import", "primary"));
    $("#modalRoot").querySelector('[data-action="confirm-import"]').addEventListener("click", () => {
      AppState = candidate;
      StorageService.save();
      closeModal();
      closeInspector();
      projectId = null;
      render();
      toast("Workspace imported");
    }, {
      once: true
    });
  } catch (e) {
    toast("Could not import workspace: " + e.message, "error");
  }
}
document.addEventListener("click", e => {
  if (!e.target.closest(".context-menu")) $(".context-menu")?.remove();
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const a = el.dataset.action,
    id = el.dataset.id,
    v = el.dataset.value;
  if (el.tagName === "A") e.preventDefault();
  try {
    switch (a) {
      case "close-modal":
        closeModal();
        break;
      case "close-inspector":
        closeInspector();
        break;
      case "collapse":
        AppState.settings.collapsed = !AppState.settings.collapsed;
        StorageService.save();
        renderShell();
        break;
      case "search":
        searchModal();
        break;
      case "route":
        closeModal();
        Router.navigate(id);
        break;
      case "more":
        modal("Your workspace", `<div class="stack">${routes.map(r => button(icon(r) + " " + r[0].toUpperCase() + r.slice(1), "route", "", r)).join("")}</div>`);
        break;
      case "create":
        {
          const pt=currentLocale()==="pt-BR";
          const typeLabels={project:"Projeto",task:"Tarefa",goal:"Objetivo",file:"Arquivo",person:"Pessoa",decision:"Decisão",idea:"Ideia",organization:"Organização",document:"Documento",event:"Evento"};
          modal(pt?"Adicionar ao seu mundo":"Add to your world", `<div class="choices">${types.map(t => button(icon(t) + " " + (pt ? typeLabels[t] : t[0].toUpperCase()+t.slice(1)), "create-type", "", t)).join("")}</div>`);
        }
        break;
      case "create-type":
        editEntity(id);
        break;
      case "new-project":
        editEntity("project");
        break;
      case "new-task":
        editEntity("task");
        break;
      case "new-goal":
        editEntity("goal");
        break;
      case "new-decision":
        editEntity("decision");
        break;
      case "new-file":
        editEntity("file");
        break;
      case "edit":
        editEntity(getEntity(id)?.type, id);
        break;
      case "inspect":
        if ($("#modalRoot").children.length) closeModal();
        openInspector(id);
        break;
      case "search-open":
      case "const-inspect":
        closeModal();
        openInspector(id);
        break;
      case "open":
        {
          const entity = getEntity(id);
          if (entity?.type === "project") {
            projectId = id;
            projectTab = "Overview";
            Router.navigate("projects");
          } else if (entity) {
            editEntity(entity.type, id);
          }
        }
        break;
      case "focus":
        closeModal();
        focusEntity(id);
        break;
      case "clear-focus":
        graphFocus = null;
        render();
        break;
      case "connect":
        connectModal(id);
        break;
      case "unlink":
        RelationshipService.remove(id);
        if (selectedId) openInspector(selectedId);
        render();
        toast("Connection removed");
        break;
      case "think":
        inspectorTab = "AI Insights";
        openInspector(id);
        break;
      case "inspector-tab":
        inspectorTab = el.dataset.tab;
        openInspector(selectedId);
        break;
      case "archive":
        modal("Archive this entity?", `<p>${esc(entityName(getEntity(id)))} will leave active views. Its history and connections will be preserved. You can restore it in Settings.</p>`, button("Cancel", "close-modal") + button("Archive", "confirm-archive", "danger", id));
        break;
      case "confirm-archive":
        EntityService.archive(id);
        closeModal();
        closeInspector();
        render();
        toast("Entity archived");
        break;
      case "archive-manager":
        modal("Archived entities", Object.values(collections).flatMap(k => AppState[k]).filter(e => e.archived).map(e => `<div class="row between" style="margin-bottom:14px">${esc(entityName(e))}${button("Restore", "restore", "", e.id)}</div>`).join("") || "<p>Your archive is empty.</p>");
        break;
      case "restore":
        EntityService.update(id, {
          archived: false
        });
        closeModal();
        render();
        toast("Entity restored");
        break;
      case "project-open":
        projectId = id;
        projectTab = "Overview";
        render();
        break;
      case "all-projects":
      case "project-list":
        projectId = null;
        render();
        break;
      case "project-tab":
        projectTab = v;
        render();
        break;
      case "task-view":
        taskView = v;
        render();
        break;
      case "toggle-task":
        EntityService.update(id, {
          status: getEntity(id).status === "Done" ? "Planned" : "Done"
        });
        render();
        break;
      case "all-tasks":
        modal("All tasks", taskList(AppState.tasks.filter(t => !t.archived)), button("+ Create task", "new-task", "primary"));
        break;
      case "all-goals":
      case "all-decisions":
        {
          let goal = a === "all-goals";
          modal(goal ? "Goals" : "Decision log", AppState[goal ? "goals" : "decisions"].filter(e => !e.archived).map(entityRow).join(""), button("+ Create " + (goal ? "goal" : "decision"), goal ? "new-goal" : "new-decision", "primary"));
        }
        break;
      case "pulse-filter":
        pulseFilter = v;
        render();
        break;
      case "new-const":
        editConst();
        break;
      case "edit-const":
        editConst(id);
        break;
      case "const-open":
      case "search-const":
        openConstellation(id);
        break;
      case "timeline-range":
        timelineRange = v;
        render();
        break;
      case "scenario-preset":
        $("#scenario").value = v;
        $("#scenario").focus();
        break;
      case "new-flow":
        editFlow();
        break;
      case "edit-flow":
        editFlow(id);
        break;
      case "toggle-flow":
        {
          let f = AppState.flows.find(f => f.id === id);
          f.enabled = !f.enabled;
          EventService.emit("flow_updated", null, f.name + (f.enabled ? " activated" : " paused"));
          render();
          break;
        }
      case "vault-view":
        vaultView = v;
        render();
        break;
      case "edit-profile":
        {
          const u = AppState.user;
          modal("Edit your identity", `<form id="profileForm">${field("name", "Display name", u.name, "text", 'required maxlength="60"')}${field("username", "Username", u.username, "text", 'required pattern="[A-Za-z0-9_]{1,30}" maxlength="30"')}${field("bio", "Bio", u.bio, "text", 'maxlength="300"')}${field("location", "Location (optional)", u.location || "")}${field("links", "Link (optional)", u.links || "", "url")}</form>`, `<button class="primary" form="profileForm">Save identity</button>`);
          break;
        }
      case "preview-profile":
        modal("Public profile preview", `<div class="identity-card" style="margin:0"><span class="green">@${esc(AppState.user.username)}</span><h1>${esc(AppState.user.name)}</h1><p>${esc(AppState.user.bio)}</p>${AppState.user.links ? `<p style="margin-top:16px">${esc(AppState.user.links)}</p>` : ""}<p class="meta" style="margin-top:24px">nolvya.com.br/@${esc(AppState.user.username)}</p></div><p class="meta" style="margin-top:16px">Local preview only. This profile has not been published.</p>`);
        break;
      case "motion":
        AppState.settings.reducedMotion = !AppState.settings.reducedMotion;
        StorageService.save();
        render();
        break;
      case "export":
        exportWorkspace();
        break;
      case "reset":
        modal(currentLocale() === "pt-BR" ? "Limpar todos os dados?" : "Clear all data?", `<p>${currentLocale() === "pt-BR" ? "Isso remove projetos, tarefas, metas, contas, relacionamentos, histórico, arquivos, decisões e demais dados locais. Exporte antes se quiser manter uma cópia." : "This removes projects, tasks, goals, bills, relationships, history, files, decisions and all other local workspace data. Export first if you want to keep a copy."}</p>`, button(t("common.cancel"), "close-modal") + button(currentLocale() === "pt-BR" ? "Limpar workspace" : "Clear workspace", "confirm-reset", "danger"));
        break;
      case "confirm-reset":
        closeModal();
        projectId = null;
        resetState();
        break;
      case "restart-onboarding":
        Repository.save("nolvya_onboarding", { complete: false });
        onboarding(1);
        break;
      case "onboard-start":
        onboarding(1);
        break;
      case "interest":
        interests.has(v) ? interests.delete(v) : interests.add(v);
        el.classList.toggle("selected", interests.has(v));
        el.setAttribute("aria-pressed", interests.has(v));
        break;
      case "onboard-name":
        onboarding(2);
        break;
      case "onboard-name-submit":
        submitOnboardingName();
        break;
      case "onboard-finish":
        {
          AppState.user.name = (onboardingName || "").trim();
          if (!AppState.user.name) { onboarding(2); break; }
          if (!AppState.user.username) {
            AppState.user.username = AppState.user.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "usuario";
          }
          const map = { Projects: "project", Work: "organization", Personal: "person", Studies: "document", Ideas: "idea", Files: "file", Goals: "goal", Business: "organization" };
          const ids = allEntities().filter(e => [...interests].some(i => map[i] === e.type)).slice(0, 12).map(e => e.id);
          const existing = AppState.constellations.find(c => c.onboarding);
          if (ids.length) {
            if (existing) { existing.name = AppState.user.name + " — universo"; existing.entities = ids; }
            else AppState.constellations.push({ id: generateId("constellation"), name: AppState.user.name + " — universo", description: "Primeira constelação conectada.", icon: "core", color: "#00ff87", entities: ids, onboarding: true });
          } else if (existing) {
            AppState.constellations = AppState.constellations.filter(c => c.id !== existing.id);
          }
          try { Repository.save("nolvya_onboarding", { complete: true, interests: [...interests] }); }
          catch { toast(currentLocale() === "pt-BR" ? "Não foi possível salvar a configuração inicial neste navegador." : "Onboarding could not be saved in this browser.", "error"); }
          StorageService.save();
          closeModal();
          render();
          break;
        }
      case "ai":
        aiPanel();
        break;
      case "ai-suggestion":
        $("#aiQuestion").value = v;
        answerAI(v);
        break;
      case "zoom-in":
        graphInstances.get(id)?.zoom(1.2);
        break;
      case "zoom-out":
        graphInstances.get(id)?.zoom(0.8);
        break;
      case "graph-fit":
        graphInstances.get(id)?.fit();
        break;
    }
  } catch (err) {
    toast(err.message || "This action could not be completed.", "error");
  }
});
document.addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target,
    d = new FormData(form),
    val = Object.fromEntries(d);
  try {
    switch (form.id) {
      case "entityForm":
        {
          const type = form.dataset.type,
            id = form.dataset.id;
          const patch = {
            ...val,
            name: val.name.trim(),
            tags: val.tags.split(",").map(s => s.trim()).filter(Boolean)
          };
          if (!patch.name) throw Error("Please enter a name");
          if (type === "task" || type === "decision") patch.title = patch.name;
          if (type === "goal") patch.progress = +val.progress;
          if (type === "file") patch.size = +val.size;
          const project = patch.project;
          delete patch.member;
          if (type === "project") {
            const members = getEntity(id)?.members || [];
            patch.members = val.member ? [...new Set([...members, val.member])] : members;
          }
          let entity;
          if (id) {
            entity = getEntity(id);
            const oldProject = entity.project;
            EntityService.update(id, patch);
            if (oldProject && oldProject !== project) {
              AppState.relationships = AppState.relationships.filter(r => !(r.source === id && r.target === oldProject && r.type === "belongs_to"));
            }
          } else {
            entity = {
              id: generateId(type),
              type,
              createdAt: dateAgo(),
              updatedAt: dateAgo(),
              ...patch
            };
            AppState[collections[type]].push(entity);
            EventService.emit(type + "_created", entity.id, entityName(entity) + " created");
          }
          if (project && !AppState.relationships.some(r => r.source === entity.id && r.target === project)) RelationshipService.create(entity.id, project, type === "task" ? "belongs_to" : "related_to");
          StorageService.save();
          closeModal();
          render();
          if (selectedId === entity.id) openInspector(entity.id);
          toast(id ? "Entity updated" : "Entity created");
          break;
        }
      case "connectForm":
        RelationshipService.create(form.dataset.source, val.target, val.type);
        closeModal();
        render();
        if (selectedId) openInspector(selectedId);
        toast("Connection created");
        break;
      case "constForm":
        {
          const existing = AppState.constellations.find(c => c.id === form.dataset.id);
          const patch = {
            name: val.name.trim(),
            description: val.description,
            icon: val.icon,
            color: val.color,
            entities: d.getAll("entities")
          };
          if (!patch.name) throw Error("Please enter a name");
          if (existing) Object.assign(existing, patch);else AppState.constellations.push({
            id: generateId("constellation"),
            ...patch
          });
          EventService.emit("constellation_updated", patch.entities[0] || null, patch.name + " constellation saved");
          StorageService.save();
          closeModal();
          render();
          toast("Constellation saved");
          break;
        }
      case "flowForm":
        {
          const f = AppState.flows.find(f => f.id === form.dataset.id);
          if (f) Object.assign(f, val);else AppState.flows.push({
            id: generateId("flow"),
            enabled: true,
            ...val
          });
          EventService.emit("flow_created", null, val.name + " flow connected");
          StorageService.save();
          closeModal();
          render();
          toast("Flow connected and saved");
          break;
        }
      case "profileForm":
        if (val.links && !/^https?:\/\//i.test(val.links)) throw Error("Use an https:// or http:// link");
        AppState.user = val;
        StorageService.save();
        closeModal();
        render();
        toast("Identity updated");
        break;
      case "onboardNameForm":
        submitOnboardingName();
        break;
      case "simulationForm":
        SimulationService.simulate(form);
        break;
      case "aiForm":
        answerAI(val.question);
        break;
    }
  } catch (err) {
    toast(err.message, "error");
  }
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset.taskStatus) {
    EntityService.update(el.dataset.taskStatus, {
      status: el.value
    });
    if (!$("#modalRoot").children.length) render();
    if (selectedId) openInspector(selectedId);
    toast("Task updated");
  }
  if (el.id === "graphType") {
    graphFilter = el.value;
    render();
  }
  if (el.id === "filePicker") addFiles(el.files);
  if (el.id === "importPicker") importWorkspace(el.files[0]);
});
document.addEventListener("input", e => {
  if (e.target.id === "commandInput") {
    commandIndex = 0;
    renderSearch(e.target.value);
  }
  if (e.target.id === "timeSlider") updateTimeMachine(+e.target.value);
  if (e.target.id === "graphSearch") {
    graphQuery = e.target.value;
    clearTimeout(graphSearchTimer);
    graphSearchTimer = setTimeout(() => {
      if (Router.currentRoute() !== "core") return;
      routeCleanup();
      routeCleanup = () => {};
      initGraph("coreGraph", {
        focus: graphFocus,
        filter: graphFilter,
        query: graphQuery
      });
    }, 140);
  }
});
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    searchModal();
    return;
  }
  if (e.key === "Escape") {
    if ($("#modalRoot").children.length) closeModal();else closeInspector();
    $(".context-menu")?.remove();
    return;
  }
  if (e.target.id === "commandInput" && ["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) {
    e.preventDefault();
    const els = $(".search-result");
    if (e.key === "Enter") {
      els[commandIndex]?.click();
      return;
    }
    commandIndex = (commandIndex + (e.key === "ArrowDown" ? 1 : -1) + els.length) % Math.max(els.length, 1);
    els.forEach((el, i) => {
      el.classList.toggle("current", i === commandIndex);
      el.setAttribute("aria-selected", i === commandIndex);
    });
    els[commandIndex]?.scrollIntoView({
      block: "nearest"
    });
    return;
  }
  const modalEl = $(".modal");
  if (modalEl && e.key === "Tab") {
    const elements = $$('button,input,select,textarea,a[href],[tabindex="0"]', modalEl).filter(el => !el.disabled && el.offsetParent !== null);
    const first = elements[0],
      last = elements.at(-1);
    if (e.shiftKey && (document.activeElement === first || !modalEl.contains(document.activeElement))) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }
  if (["Enter", " "].includes(e.key) && e.target.matches('[role="button"][data-action]')) {
    e.preventDefault();
    e.target.click();
  }
});
document.addEventListener("selectstart", e => {
  if (e.target.closest?.('.const-card,.orbital,.graph-shell,.flow-canvas,[draggable="true"]')) {
    e.preventDefault();
  }
});
window.addEventListener("hashchange", () => {
  closeInspector();
  if (!routeInfo().id) contextPath = [];
  render();
  window.scrollTo(0, 0);
});
window.addEventListener("error", () => toast("Something went wrong. Your workspace data is still available.", "error"));
window.addEventListener("unhandledrejection", () => toast("The operation could not be completed. Please try again.", "error"));
/* PHASE 2 — Experience & Intelligence. Backwards-compatible extension of v1.
Live state never swaps with HistoricalState or ScenarioState. History starts at
the migration baseline: legacy activity without before/after is not replayable. */
const clone = x => JSON.parse(JSON.stringify(x));
let HistoricalState = null,
  historicalAt = null,
  historyRevision = 0,
  ScenarioState = null,
  scenarioBase = null,
  scenarioProject = null,
  scenarioCapacity = 1,
  scenarioDays = 30,
  scenarioTitle = "",
  coreDepth = 1,
  homeLayer = "World",
  worldMode = true,
  contextPath = [],
  focusSession = null,
  flowDraft = null,
  flowEditorCleanup = () => {},
  flowConnectFrom = null;
const domainKeys = [...Object.values(collections), "relationships", "constellations", "flows"];
const domain = s => Object.fromEntries(domainKeys.map(k => [k, clone(s[k])]));
let committedDomain;
MigrationService.migrateLegacy = function(s) {
  s.schemaVersion = 2;
  s.recentlyViewed = Array.isArray(s.recentlyViewed) ? s.recentlyViewed : [];
  s.insightRegistry = s.insightRegistry || {};
  s.settings = {
    theme: "Dark",
    accent: "Green",
    density: "Comfortable",
    language: "pt-BR",
    highContrast: false,
    ...s.settings
  };
  s.flows.forEach(f => {
    if (!f.graph) f.graph = flowTemplate(f);
  });
  if (!s.history) {
    s.history = {
      baselineAt: dateAgo(),
      baseline: domain(s),
      changes: []
    };
  }
  return s;
}
SchemaService.validate = function(s) {
  baseValidate(s);
  if (s.history) {
    if (!Number.isFinite(Date.parse(s.history.baselineAt)) || !s.history.baseline || !Array.isArray(s.history.changes) || s.history.changes.length > 50000) throw Error("Invalid history");
    for (const k of domainKeys) if (!Array.isArray(s.history.baseline[k])) throw Error("Invalid history baseline");
    let seq = 0;
    for (const h of s.history.changes) {
      if (!Number.isFinite(Date.parse(h.timestamp)) || !Number.isInteger(h.sequence) || h.sequence <= seq || !domainKeys.includes(h.collection) || typeof h.entityId !== "string" || typeof h.eventType !== "string" || !h.after && !h.before) throw Error("Invalid history change");
      seq = h.sequence;
      for (const record of [h.before, h.after]) if (record) {
        if (!record || typeof record !== "object" || Array.isArray(record) || record.id !== h.entityId) throw Error("Invalid historical record");
        if (Object.values(collections).includes(h.collection)) {
          if (!types.includes(record.type) || collections[record.type] !== h.collection || typeof (record.name || record.title) !== "string" || !Array.isArray(record.tags) || typeof record.status !== "string" || !Number.isFinite(Date.parse(record.createdAt)) || !Number.isFinite(Date.parse(record.updatedAt))) throw Error("Invalid historical entity");
          if (record.type === "goal" && (!Number.isFinite(record.progress) || record.progress < 0 || record.progress > 100)) throw Error("Invalid historical progress");
          if (record.type === "task" && !statuses.includes(record.status)) throw Error("Invalid historical task");
        }
        if (h.collection === "relationships" && (typeof record.source !== "string" || typeof record.target !== "string" || typeof record.type !== "string")) throw Error("Invalid historical relationship");
        if (h.collection === "constellations" && (typeof record.name !== "string" || !Array.isArray(record.entities) || !/^#[0-9a-f]{6}$/i.test(record.color))) throw Error("Invalid historical constellation");
        if (h.collection === "flows" && record.graph && validateFlow(record.graph).length) throw Error("Invalid historical flow");
      }
    }
    const test = {
      ...s,
      ...clone(s.history.baseline),
      history: undefined
    };
    baseValidate(test);
    for (const h of s.history.changes) {
      const bucket = test[h.collection],
        ix = bucket.findIndex(e => e.id === h.entityId);
      if (h.after) {
        if (h.after.id !== h.entityId) throw Error("History identity mismatch");
        if (ix < 0) bucket.push(clone(h.after));else bucket[ix] = clone(h.after);
      } else if (ix >= 0) bucket.splice(ix, 1);
    }
    baseValidate(test);
    if (JSON.stringify(domain(test)) !== JSON.stringify(domain(s))) throw Error("History does not match workspace");
  }
  if (s.recentlyViewed && !Array.isArray(s.recentlyViewed)) throw Error("Invalid recent history");
  for (const f of s.flows) if (f.graph) {
    const errors = validateFlow(f.graph);
    if (errors.length) throw Error("Invalid flow: " + errors[0]);
  }
  return s;
}
HistoryService.record = function(reason = "workspace_changed") {
  if (!AppState.history) return;
  const now = domain(AppState);
  if (!committedDomain) {
    committedDomain = now;
    return;
  }
  let sequence = AppState.history.changes.at(-1)?.sequence || 0;
  const timestamp = dateAgo();
  for (const collection of domainKeys) {
    const before = new Map(committedDomain[collection].map(x => [x.id, x])),
      after = new Map(now[collection].map(x => [x.id, x]));
    for (const id of new Set([...before.keys(), ...after.keys()])) {
      const a = before.get(id) || null,
        b = after.get(id) || null;
      if (JSON.stringify(a) !== JSON.stringify(b)) AppState.history.changes.push({
        id: generateId("history"),
        sequence: ++sequence,
        timestamp,
        eventType: reason,
        collection,
        entityId: id,
        before: clone(a),
        after: clone(b)
      });
    }
  }
  committedDomain = now;
}
StorageService.save = function() {
  if (BootState.phase !== "ready" && BootState.phase !== "new") return;
  BootState.dirty = true;
  HistoryService.record();
  baseSave();
}
HistoryService.reconstruct = function(revision) {
  const h = AppState.history,
    out = {
      ...clone(AppState),
      ...clone(h.baseline)
    };
  for (const change of h.changes.slice(0, revision)) {
    const bucket = out[change.collection],
      ix = bucket.findIndex(x => x.id === change.entityId);
    if (change.after) {
      if (ix < 0) bucket.push(clone(change.after));else bucket[ix] = clone(change.after);
    } else if (ix >= 0) bucket.splice(ix, 1);
  }
  const time = revision ? h.changes[revision - 1]?.timestamp : h.baselineAt;
  out.events = out.events.filter(e => Date.parse(e.timestamp) <= Date.parse(time));
  return out;
}
const viewState = () => HistoricalState || AppState;
const entitiesOf = s => Object.values(collections).flatMap(k => s[k]).filter(e => !e.archived);
const entityOf = (s, id) => Object.values(collections).flatMap(k => s[k]).find(e => e.id === id) || s.constellations.find(c => c.id === id);
const relationsOf = (s, id) => s.relationships.filter(r => r.source === id || r.target === id);
const linksOf = (s, id) => relationsOf(s, id).map(r => entityOf(s, r.source === id ? r.target : r.source)).filter(e => e && !e.archived);
function neighborhood(s, ids, depth = 1) {
  const seen = new Set(ids);
  let wave = [...seen];
  for (let i = 0; i < depth; i++) {
    const next = [];
    for (const r of s.relationships) if (wave.includes(r.source) || wave.includes(r.target)) for (const id of [r.source, r.target]) if (!seen.has(id)) {
      seen.add(id);
      next.push(id);
    }
    wave = next;
  }
  return seen;
}
function taskSet(s, id) {
  return s.tasks.filter(t => !t.archived && (t.project === id || s.relationships.some(r => r.source === t.id && r.target === id && ["belongs_to", "part_of"].includes(r.type))));
}
function progressOf(s, id) {
  const ts = taskSet(s, id);
  return ts.length ? Math.round(ts.filter(t => t.status === "Done").length / ts.length * 100) : 0;
}
const clamp = n => Math.max(0, Math.min(100, Math.round(n)));
const healthLabel = n => n >= 85 ? "Healthy" : n >= 65 ? "Stable" : n >= 40 ? "Attention" : "At Risk";
HealthService.projectHealth = function(s, id, now = Date.now()) {
  const p = entityOf(s, id);
  if (!p) return {
    score: 0,
    label: "No context",
    factors: []
  };
  const ts = taskSet(s, id),
    open = ts.filter(t => t.status !== "Done"),
    overdue = open.filter(t => t.dueDate && Date.parse(t.dueDate + "T23:59:59") < now).length,
    blocked = open.filter(t => t.status === "Blocked").length,
    stale = Math.max(0, Math.floor((now - Date.parse(p.updatedAt)) / 864e5) - 7),
    days = p.deadline ? (Date.parse(p.deadline) - now) / 864e5 : Infinity,
    decisions = linksOf(s, id).filter(e => e.type === "decision" && e.status === "Active" && ((now - Date.parse(e.updatedAt)) / 864e5 > 14 || relationsOf(s, e.id).some(r => r.type === "blocks"))).length;
  const goals = linksOf(s, id).filter(e => e.type === "goal");
  const factors = [["Overdue tasks", -Math.min(30, overdue * 9)], ["Blocked tasks", -Math.min(30, blocked * 13)], ["Inactivity", -Math.min(15, stale)], ["Deadline pressure", open.length && days < 7 ? -15 : open.length && days < 21 ? -5 : 0], ["Decisions to review", -Math.min(15, decisions * 5)], ["Completed work", Math.min(8, ts.filter(t => t.status === "Done").length * 2)], ["Recent activity", s.events.some(e => (e.entityId === id || ts.some(t => t.id === e.entityId)) && now - Date.parse(e.timestamp) < 7 * 864e5) ? 3 : 0], ["Goal progress", goals.length ? Math.round(goals.reduce((a, g) => a + g.progress, 0) / goals.length / 25) : 0]];
  const score = clamp(100 + factors.reduce((a, f) => a + f[1], 0));
  return {
    score,
    label: healthLabel(score),
    factors,
    overdue,
    blocked,
    decisions
  };
}
HealthService.goalHealth = function(s, id) {
  const g = entityOf(s, id);
  if (!g) return {
    score: 0,
    label: "No context"
  };
  const links = linksOf(s, id),
    projects = links.filter(e => e.type === "project"),
    ts = links.filter(e => e.type === "task"),
    days = (Date.parse(g.targetDate) - Date.now()) / 864e5;
  let score = 55 + (+g.progress || 0) * 0.35;
  if (projects.length) score += (projects.reduce((a, p) => a + HealthService.projectHealth(s, p.id).score, 0) / projects.length - 70) * 0.3;else score -= 15;
  score -= Math.min(25, ts.filter(t => t.status === "Blocked").length * 10);
  score += Math.min(10, ts.filter(t => t.status === "Done").length * 2);
  if (days < 0 && g.progress < 100) score -= 25;else if (days < 14 && g.progress < 70) score -= 15;
  if (Date.now() - Date.parse(g.updatedAt) > 14 * 864e5) score -= 8;
  score = clamp(score);
  return {
    score,
    label: healthLabel(score)
  };
}
HealthService.velocity = function(s, id) {
  const ids = new Set(taskSet(s, id).map(t => t.id)),
    now = Date.now(),
    events = s.events.filter(e => e.type === "task_completed" && ids.has(e.entityId)),
    recent = events.filter(e => now - Date.parse(e.timestamp) < 7 * 864e5).length,
    previous = events.filter(e => now - Date.parse(e.timestamp) >= 7 * 864e5 && now - Date.parse(e.timestamp) < 14 * 864e5).length;
  return {
    recent,
    previous,
    label: previous ? `${recent >= previous ? "+" : ""}${Math.round((recent - previous) / previous * 100)}%` : recent ? `${recent} completed · new activity` : "Stable · 0 completed"
  };
}

function routeInfo() {
  const bits = location.hash.replace(/^#\/?/, "").split("?")[0].split("/");
  return {
    page: bits[0] || "home",
    id: bits[1] ? decodeURIComponent(bits[1]) : null
  };
}
const currentRoute = () => routeInfo().page;
function entityRoute(id) {
  const e = entityOf(AppState, id);
  return e?.entities ? "constellations/" + encodeURIComponent(id) : e?.type === "project" ? "projects/" + encodeURIComponent(id) : e?.type === "goal" ? "goals/" + encodeURIComponent(id) : "entity/" + encodeURIComponent(id);
}
function trackVisit(id) {
  if (HistoricalState) return;
  AppState.recentlyViewed = [{
    entityId: id,
    timestamp: dateAgo()
  }, ...AppState.recentlyViewed.filter(v => v.entityId !== id)].slice(0, 24);
  if (contextPath.at(-1) !== id) {
    const at = contextPath.indexOf(id);
    contextPath = at >= 0 ? contextPath.slice(0, at + 1) : [...contextPath, id].slice(-4);
  }
  StorageService.save();
  smartBreadcrumbs();
}
function smartBreadcrumbs() {
  const el = $("#breadcrumb");
  if (!el) return;
  let ids = contextPath.filter(id => entityOf(viewState(), id));
  const current = routeInfo().id;
  if (current && entityOf(viewState(), current) && !ids.includes(current)) ids.push(current);
  if (!ids.length) {
    el.textContent = t(Router.currentRoute());
    return;
  }
  el.innerHTML = ids.map(id => `<a href="#/${entityRoute(id)}">${esc(entityName(entityOf(viewState(), id)))}</a>`).join('<span class="muted"> / </span>');
}
function renderShell() {
  baseShell();
  const s = AppState.settings;
  document.documentElement.lang = s.language;
  document.body.dataset.theme = s.theme;
  document.body.dataset.density = s.density;
  document.body.classList.toggle("high-contrast", !!s.highContrast);
  document.documentElement.style.setProperty("--green", {
    Green: "#00ff87",
    Blue: "#00d9ff",
    Violet: "#ab8aff"
  }[s.accent] || "#00ff87");
  $$(".nav a[href],.bottom-nav a[href]").forEach(a => {
    const key = a.getAttribute("href").slice(2),
      span = $("span", a);
    if (span && routes.includes(key)) span.textContent = t(key);
  });
  smartBreadcrumbs();
}
EventService.emit = function(type, id, description, importance = "Low", evaluate = true) {
  if (HistoricalState) return;
  HistoryService.record(type);
  baseAddEvent(type, id, description, importance, evaluate);
  if (["task_blocked", "task_completed", "goal_updated"].includes(type)) {
    pendingPropagation = {
      id,
      at: Date.now()
    };
    for (const g of graphInstances.values()) g.propagate?.(id);
  }
}
EntityService.create = function(type, data) { AppStore.getState()[collections[type]].push(data); EventService.emit(type + '_created', data.id, (data.name || data.title) + ' created'); return data; };
EntityService.update = function(id, patch) {
  if (HistoricalState) {
    toast("Historical snapshot is read-only.", "info");
    return;
  }
  baseUpdate(id, patch);
}
EntityService.archive = function(id) {
  if (!HistoricalState) baseDelete(id);
}
RelationshipService.create = function(a, b, type) {
  if (HistoricalState) throw Error("Historical snapshot is read-only");
  if (!getEntity(a) || !getEntity(b)) throw Error("Choose valid entities");
  baseCreateRel(a, b, type);
}
function resetState() {
  HistoricalState = null;
  ScenarioState = null;
  scenarioBase = null;
  flowDraft = null;
  projectId = null;
  selectedId = null;
  contextPath = [];
  graphFocus = null;
  AppState = MigrationService.migrateToCurrent(seed());
  AppState.settings.language = "pt-BR";
  committedDomain = domain(AppState);
  historyRevision = AppState.history?.changes?.length || 0;
  try { Repository.save("nolvya_onboarding", { complete: false, cleanTest: true }); } catch {}
  StorageService.save();
  closeInspector();
  render();
  welcome();
  toast("Espaço de trabalho limpo. Configure seu nome para começar.");
}
async function importWorkspace(file) {
  try {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) throw Error("Workspace file must be under 10 MB");
    const parsed = JSON.parse(await file.text());
    let candidate = parsed;
    if (SchemaService.detectVersion(parsed) < 3) candidate = MigrationService.migrateToCurrent(parsed);
    SchemaService.validate(candidate);
    const pHTML = "<p>Schema: " + (candidate.schemaVersion || candidate.version || CURRENT_SCHEMA_VERSION) + "</p>" + "<p>" + (candidate.projects?.length || 0) + " Projects</p><p>Replace this workspace?</p>";
    modal(t("settings.importWs"), pHTML, button(t("common.cancel"), "close-modal") + button("Import", "phase-import", "primary"));
    $('[data-action="phase-import"]').addEventListener("click", () => {
      const backup = AppStore.getRealState() ? JSON.parse(JSON.stringify(AppStore.getRealState())) : null;
      try {
        HistoricalState = null;
        AppState = candidate;
        committedDomain = domain(AppState);
        ScenarioState = null;
        SessionState.projectId = null;
        contextPath = [];
        StorageService.save();
        closeModal();
        Router.navigate("home");
        toast(t("common.success"));
      } catch (err) {
        if (backup) AppState = backup;
        toast("Error during import: " + err.message, "error");
      }
    }, { once: true });
  } catch (e) {
    toast(t("errors.wrong") + " " + e.message, "error");
  }
}
let pendingPropagation = null;
const graphCache = new Map();
const relStyle = {
  blocks: {
    color: "#f6c453",
    width: 2.1,
    dash: ""
  },
  depends_on: {
    color: "#9f89dc",
    width: 1.6,
    dash: "5 5"
  },
  supports: {
    color: "#00bf83",
    width: 1.5,
    dash: ""
  },
  belongs_to: {
    color: "#647b75",
    width: 1,
    dash: ""
  },
  part_of: {
    color: "#647b75",
    width: 1,
    dash: ""
  },
  created_by: {
    color: "#8b7bc4",
    width: 1,
    dash: "2 5"
  },
  related_to: {
    color: "#657681",
    width: 0.8,
    dash: "2 7"
  },
  connected_to: {
    color: "#657681",
    width: 1,
    dash: ""
  }
};
function graphData(s, opts) {
  let entities = entitiesOf(s);
  const c = s.constellations.find(c => c.id === opts.scope || c.id === opts.focus);
  let roots = opts.scope ? c?.entities || [] : opts.focus ? [opts.focus] : [];
  if (roots.length) {
    const ids = neighborhood(s, roots, opts.depth || coreDepth);
    entities = entities.filter(e => ids.has(e.id));
  } else if (opts.world || opts.overview) {
    entities = entities.filter(e => ["project", "goal", "organization"].includes(e.type) || opts.layer === "Activity" && s.events.filter(a => a.entityId === e.id && Date.now() - Date.parse(a.timestamp) < 7 * 864e5).length > 1 || opts.layer === "Pulse" && e.status === "Blocked").slice(0, 40);
  }
  if (opts.layer === "Goals") entities = entities.filter(e => ["goal", "project"].includes(e.type));
  if (opts.layer === "Projects") entities = entities.filter(e => e.type === "project");
  if (opts.filter && opts.filter !== "all") entities = entities.filter(e => e.type === opts.filter);
  if (opts.query) entities = entities.filter(e => fuzzyScore(entityName(e), opts.query) > 0);
  const virtual = (opts.world || opts.overview || c) && (!opts.filter || opts.filter === "all") && !opts.query ? s.constellations.filter(x => !c || x.id === c.id).map(x => ({
    ...x,
    type: "constellation",
    status: "Active",
    createdAt: s.history?.baselineAt || dateAgo(),
    updatedAt: s.history?.baselineAt || dateAgo()
  })) : [];
  if (typeof innerWidth !== "undefined" && innerWidth < 768 && (opts.world || opts.overview) && (!opts.layer || opts.layer === "World")) entities = entities.filter(e => e.type === "project").slice(0, 1).concat(entities.filter(e => e.type === "goal").slice(0, 1));
  const nodes = [...virtual, ...entities].slice(0, typeof innerWidth !== "undefined" && innerWidth < 768 ? 18 : 100);
  const ids = new Set(nodes.map(e => e.id));
  const edges = s.relationships.filter(r => ids.has(r.source) && ids.has(r.target));
  virtual.forEach(c => c.entities.filter(id => ids.has(id)).forEach(id => edges.push({
    id: "virtual_" + c.id + "_" + id,
    source: c.id,
    target: id,
    type: "part_of",
    virtual: true
  })));
  return {
    nodes,
    edges
  };
}
function initGraphV2(id, options = {}) {
  const shell = document.getElementById(id);
  if (!shell) return;
  graphInstances.get(id)?.destroy?.();
  const svg = $("svg", shell),
    s = options.state || viewState(),
    opts = {
      depth: coreDepth,
      ...options
    };
  const mobile = innerWidth < 768,
    W = mobile ? Math.max(360, shell.clientWidth) : 1200,
    H = mobile ? Math.max(600, shell.clientHeight) : 680;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("role", "group");
  const ctl = new AbortController();
  let frame,
    propagationFrame,
    drag = null,
    pointers = new Map(),
    pinch = 0,
    lastTap = {
      time: 0,
      id: null
    },
    moved = false,
    zoomState = {
      x: 0,
      y: 0,
      k: 1
    };
  const pos = new Map(),
    nodeEls = new Map(),
    edgeEls = new Map();
  let data,
    group,
    edgeGroup,
    haloGroup,
    selected = null;
  const prior = graphCache.get(id) || new Map();
  const root = document.createElementNS("http://www.w3.org/2000/svg", "g");
  svg.replaceChildren(root);
  const nodeRadius = e => mobile ? e.type === "project" || e.type === "constellation" || e.id === opts.focus ? 24 : e.type === "goal" ? 19 : 14 : e.id === opts.focus ? 38 : e.type === "constellation" ? 32 : e.type === "organization" ? 29 : e.type === "project" ? 25 : e.type === "goal" ? 19 : 13;
  function layout() {
    data = graphData(s, opts);
    const targets = new Map(),
      projects = data.nodes.filter(e => e.type === "project"),
      consts = data.nodes.filter(e => e.type === "constellation");
    const anchors = consts.length ? consts : projects.length ? projects : data.nodes.filter(e => e.type === "organization");
    const centers = new Map();
    anchors.forEach((e, i) => {
      const a = 2 * Math.PI * i / Math.max(anchors.length, 1) - Math.PI / 2;
      centers.set(e.id, {
        x: W / 2 + Math.cos(a) * W * 0.29,
        y: H / 2 + Math.sin(a) * H * 0.27
      });
      if (anchors.length === 1) centers.set(e.id, {
        x: W / 2,
        y: H / 2
      });else if (anchors.length <= 4) centers.set(e.id, {
        x: W * (i % 2 ? 0.74 : 0.26),
        y: H * (i < 2 ? 0.31 : 0.72)
      });
    });
    let buckets = new Map();
    data.nodes.forEach(e => {
      let key = e.id;
      if (!centers.has(key)) {
        const c = consts.find(c => c.entities.includes(e.id));
        const p = projects.find(p => e.project === p.id || data.edges.some(r => r.source === p.id && r.target === e.id || r.target === p.id && r.source === e.id));
        key = c?.id || p?.id || anchors[0]?.id || "free";
      }
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(e);
    });
    for (const [key, nodes] of buckets) {
      const center = centers.get(key) || {
        x: W / 2,
        y: H / 2
      };
      nodes.forEach((e, i) => {
        if (e.id === key) targets.set(e.id, center);else {
          const a = i * 2.399963,
            ring = Math.floor(i / 8),
            rad = (W < 800 ? 76 : 110) + ring * 36;
          targets.set(e.id, {
            x: Math.max(52, Math.min(W - 52, center.x + Math.cos(a) * rad)),
            y: Math.max(75, Math.min(H - 70, center.y + Math.sin(a) * rad * 0.8))
          });
        }
      });
    }
    if (opts.focus && !cScope()) {
      const center = targets.get(opts.focus) || {
        x: W / 2,
        y: H / 2
      };
      let rest = data.nodes.filter(e => e.id !== opts.focus);
      targets.set(opts.focus, {
        x: W / 2,
        y: H / 2
      });
      rest.forEach((e, i) => {
        const a = i * 2 * Math.PI / Math.max(1, rest.length) - Math.PI / 2,
          r = (W < 800 ? 165 : 235) + Math.floor(i / 14) * 35;
        targets.set(e.id, {
          x: W / 2 + Math.cos(a) * r * (W < 800 ? 1 : 1.6),
          y: H / 2 + Math.sin(a) * r * 0.85
        });
      });
    }
    if (mobile) {
      centers.clear();
      const count = data.nodes.length,
        rows = Math.ceil(count / 2),
        spacing = Math.max(115, (H - 220) / Math.max(rows - 1, 1));
      data.nodes.forEach((e, i) => targets.set(e.id, {
        x: count === 1 ? W / 2 : W * (i % 2 ? 0.75 : 0.25),
        y: 85 + Math.floor(i / 2) * spacing
      }));
    }
    return {
      targets,
      centers,
      buckets
    };
  }
  function cScope() {
    return s.constellations.some(c => c.id === opts.focus || c.id === opts.scope);
  }
  function rebuild() {
    const {
      targets,
      centers,
      buckets
    } = layout();
    const old = new Map([...pos]);
    for (const [id, p] of prior) if (!old.has(id)) old.set(id, p);
    root.innerHTML = "";
    haloGroup = document.createElementNS(svg.namespaceURI, "g");
    edgeGroup = document.createElementNS(svg.namespaceURI, "g");
    group = document.createElementNS(svg.namespaceURI, "g");
    root.append(haloGroup, edgeGroup, group);
    nodeEls.clear();
    edgeEls.clear();
    for (const [key, p] of centers) {
      const entity = data.nodes.find(e => e.id === key);
      haloGroup.innerHTML += `<ellipse cx="${p.x}" cy="${p.y}" rx="${W < 800 ? 125 : 190}" ry="140" fill="${entity?.color || colors[entity?.type] || "#00ff87"}" fill-opacity=".025" stroke="${entity?.color || "#00ff87"}" stroke-opacity=".06"/><text x="${p.x}" y="${Math.max(65, p.y - 135)}" text-anchor="middle" fill="#71877e" font-size="10" letter-spacing="2">${esc(entityName(entity).toUpperCase())}</text>`;
    }
    for (const r of data.edges) {
      const style = relStyle[r.type] || relStyle.related_to,
        el = document.createElementNS(svg.namespaceURI, "path");
      el.setAttribute("fill", "none");
      el.setAttribute("stroke", style.color);
      el.setAttribute("stroke-width", style.width);
      el.setAttribute("stroke-dasharray", style.dash);
      el.setAttribute("opacity", r.type === "blocks" ? ".7" : ".34");
      el.setAttribute("class", "relation-path");
      el.dataset.edge = r.id;
      const title = document.createElementNS(svg.namespaceURI, "title");
      title.textContent = r.type.replaceAll("_", " ");
      el.append(title);
      edgeGroup.append(el);
      edgeEls.set(r.id, el);
    }
    for (const e of data.nodes) {
      const el = document.createElementNS(svg.namespaceURI, "g"),
        r = nodeRadius(e),
        color = e.color || colors[e.type] || "#00ff87",
        heat = s.events.filter(ev => ev.entityId === e.id && Date.now() - Date.parse(ev.timestamp) < 7 * 864e5).length;
      el.setAttribute("class", "universe-node");
      el.dataset.node = e.id;
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", entityName(e) + ", " + e.type);
      const ambient = e.type === "project" ? `${progressOf(s, e.id)}% · ${taskSet(s, e.id).filter(t => t.status === "Blocked").length} blockers` : e.type === "goal" ? `${e.progress}% progressing` : e.type === "constellation" ? `${e.entities.length} entities` : heat ? `${heat} recent changes` : "";
      el.innerHTML = `<title>${esc(entityName(e))}</title><circle r="${r + 9 + Math.min(heat, 6)}" fill="none" stroke="${color}" stroke-width="${Math.min(heat, 3) + 1}" opacity="${heat ? ".11" : ".035"}"/><circle class="node-ring" r="${r}" fill="#0b1312" stroke="${color}" stroke-opacity=".65"/><svg x="-9" y="-9" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.5"><path d="${paths[e.type] || paths[e.type === "constellation" ? "constellations" : "projects"]}"/></svg><text x="0" y="${r + 24}" text-anchor="middle" font-family="system-ui" font-size="${mobile ? 15 : e.type === "project" || e.type === "constellation" ? 14 : 12}" fill="#e0e9e5">${esc(entityName(e).slice(0, mobile ? 20 : 32))}</text>${ambient ? `<text x="0" y="${r + 42}" text-anchor="middle" fill="#7a9589" font-family="monospace" font-size="${mobile ? 12 : 10}">${esc(ambient)}</text>` : ""}`;
      group.append(el);
      nodeEls.set(e.id, el);
      pos.set(e.id, old.get(e.id) || {
        x: W / 2,
        y: H / 2
      });
    }
    for (const id of pos.keys()) if (!targets.has(id)) pos.delete(id);
    const start = performance.now(),
      reduced = AppState.settings.reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
    function animate(now) {
      const q = reduced ? 1 : Math.min(1, (now - start) / 540),
        ease = 1 - Math.pow(1 - q, 3);
      for (const [id, to] of targets) {
        const from = old.get(id) || {
          x: W / 2,
          y: H / 2
        };
        pos.set(id, {
          x: from.x + (to.x - from.x) * ease,
          y: from.y + (to.y - from.y) * ease
        });
        nodeEls.get(id).style.opacity = String(old.has(id) ? 1 : q);
      }
      paint();
      if (q < 1) frame = requestAnimationFrame(animate);else graphCache.set(id, new Map(pos));
    }
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(animate);
    if (!data.nodes.length) {
      group.innerHTML = `<text x="${W / 2}" y="${H / 2}" fill="#98a2ad" text-anchor="middle">No entities in this context.</text>`;
    }
  }
  function paint() {
    root.setAttribute("transform", `translate(${zoomState.x} ${zoomState.y}) scale(${zoomState.k})`);
    for (const [id, p] of pos) nodeEls.get(id)?.setAttribute("transform", `translate(${p.x} ${p.y})`);
    for (const r of data.edges) {
      const a = pos.get(r.source),
        b = pos.get(r.target);
      if (a && b) {
        const mx = (a.x + b.x) / 2,
          my = (a.y + b.y) / 2;
        edgeEls.get(r.id).setAttribute("d", `M${a.x} ${a.y} Q${mx + 14} ${my - 14} ${b.x} ${b.y}`);
      }
    }
  }
  function trace(id) {
    const adjacent = new Set([id, ...data.edges.filter(r => r.source === id || r.target === id).flatMap(r => [r.source, r.target])]);
    for (const [key, el] of nodeEls) el.style.opacity = !id || adjacent.has(key) ? 1 : 0.18;
    for (const r of data.edges) {
      const relevant = r.source === id || r.target === id,
        el = edgeEls.get(r.id);
      el.style.opacity = !id ? r.type === "blocks" ? 0.7 : 0.34 : relevant ? 1 : 0.07;
      el.classList.toggle("traced", !!id && relevant);
    }
  }
  function propagate(id) {
    trace(id);
    cancelAnimationFrame(propagationFrame);
    $$(".context-particle", root).forEach(e => e.remove());
    if (AppState.settings.reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new Set([id]),
      travel = [];
    let wave = [id];
    for (let depth = 0; depth < 3; depth++) {
      let next = [];
      for (const from of wave) for (const r of data.edges) {
        const to = r.source === from ? r.target : r.target === from ? r.source : null;
        if (to && !seen.has(to)) {
          seen.add(to);
          next.push(to);
          travel.push({
            from,
            to,
            delay: depth * 340
          });
        }
      }
      wave = next;
    }
    const particles = travel.slice(0, 16).filter(t => pos.has(t.from) && pos.has(t.to)).map(t => {
      const dot = document.createElementNS(svg.namespaceURI, "circle");
      dot.setAttribute("class", "context-particle");
      dot.setAttribute("r", "2.6");
      dot.setAttribute("fill", "#b2ffda");
      dot.setAttribute("opacity", "0");
      root.append(dot);
      return {
        ...t,
        dot
      };
    });
    const begin = performance.now();
    function animate(now) {
      const elapsed = now - begin;
      for (const p of particles) {
        const t = (elapsed - p.delay) / 600;
        if (t < 0 || t > 1) {
          p.dot.setAttribute("opacity", "0");
          continue;
        }
        const a = pos.get(p.from),
          b = pos.get(p.to),
          cx = (a.x + b.x) / 2 + 14,
          cy = (a.y + b.y) / 2 - 14;
        p.dot.setAttribute("cx", (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x);
        p.dot.setAttribute("cy", (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y);
        p.dot.setAttribute("opacity", Math.sin(t * Math.PI));
      }
      if (elapsed < 1500 && !ctl.signal.aborted) propagationFrame = requestAnimationFrame(animate);else {
        particles.forEach(p => p.dot.remove());
        trace(selected);
      }
    }
    propagationFrame = requestAnimationFrame(animate);
  }
  function zoom(f) {
    const prev = zoomState.k;
    zoomState.k = Math.max(0.3, Math.min(3, prev * f));
    zoomState.x = W / 2 - (W / 2 - zoomState.x) * zoomState.k / prev;
    zoomState.y = H / 2 - (H / 2 - zoomState.y) * zoomState.k / prev;
    paint();
  }
  const on = (name, fn) => svg.addEventListener(name, fn, {
    signal: ctl.signal,
    passive: false
  });
  const point = e => {
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  };
  function inspect(id) {
    selected = id;
    trace(id);
    propagate(id);
    const entity = data.nodes.find(e => e.id === id);
    if (opts.scenario) {
      modal("Scenario context", `<h2>${esc(entityName(entity))}</h2><p>${esc(entity?.status || "")}</p><p class="meta">Isolated scenario. Workspace entities are unchanged.</p>`, entity?.type === "task" ? button("Complete in scenario", "scenario-complete", "primary", id) : "");
      return;
    }
    if (entity?.type === "constellation") {
      openConstellation(id);
    } else openInspector(id);
  }
  on("pointerover", e => {
    const id = e.target.closest("[data-node]")?.dataset.node;
    if (id && !drag) trace(id);
  });
  on("pointerout", e => {
    if (!svg.contains(e.relatedTarget) || !e.relatedTarget?.closest?.("[data-node]")) trace(selected);
  });
  on("focusin", e => trace(e.target.closest("[data-node]")?.dataset.node));
  on("pointerdown", e => {
    if (e.button === 2) return;
    if (e.cancelable) e.preventDefault();
    cancelAnimationFrame(frame);
    const p = point(e);
    pointers.set(e.pointerId, p);
    svg.setPointerCapture(e.pointerId);
    if (pointers.size === 2) {
      const ps = [...pointers.values()];
      pinch = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      drag = null;
      return;
    }
    drag = {
      id: e.target.closest("[data-node]")?.dataset.node,
      x: p.x,
      y: p.y,
      total: 0
    };
    moved = false;
  });
  on("pointermove", e => {
    if (!pointers.has(e.pointerId)) return;
    const p = point(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) {
      const ps = [...pointers.values()],
        d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      if (pinch) zoom(d / pinch);
      pinch = d;
      moved = true;
      return;
    }
    if (!drag) return;
    const dx = p.x - drag.x,
      dy = p.y - drag.y;
    drag.total += Math.abs(dx) + Math.abs(dy);
    moved = drag.total > 5;
    if (drag.id) {
      const v = pos.get(drag.id);
      v.x += dx / zoomState.k;
      v.y += dy / zoomState.k;
    } else {
      zoomState.x += dx;
      zoomState.y += dy;
    }
    drag.x = p.x;
    drag.y = p.y;
    paint();
  });
  on("pointerup", e => {
    pointers.delete(e.pointerId);
    if (drag?.id && !moved) {
      const id = drag.id;
      if (lastTap.id === id && Date.now() - lastTap.time < 320) focusEntity(id);else inspect(id);
      lastTap = {
        id,
        time: Date.now()
      };
    }
    drag = null;
    pinch = 0;
    graphCache.set(id, new Map(pos));
  });
  on("pointercancel", e => {
    pointers.delete(e.pointerId);
    drag = null;
  });
  on("wheel", e => {
    e.preventDefault();
    zoom(e.deltaY > 0 ? 0.9 : 1.1);
  });
  on("keydown", e => {
    const id = e.target.closest("[data-node]")?.dataset.node;
    if (id && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      inspect(id);
    }
    if (id && e.key === "f") {
      e.preventDefault();
      focusEntity(id);
    }
  });
  on("contextmenu", e => {
    const id = e.target.closest("[data-node]")?.dataset.node;
    if (id && !id.startsWith("constellation")) {
      e.preventDefault();
      contextMenu(e, id);
    }
  });
  rebuild();
  const api = {
    zoom,
    fit() {
      zoomState = {
        x: 0,
        y: 0,
        k: 1
      };
      paint();
    },
    update(patch) {
      Object.assign(opts, patch);
      rebuild();
    },
    propagate,
    destroy() {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(propagationFrame);
      ctl.abort();
      graphCache.set(id, new Map(pos));
      graphInstances.delete(id);
    }
  };
  graphInstances.set(id, api);
  const oldCleanup = routeCleanup;
  routeCleanup = () => {
    oldCleanup();
    api.destroy();
  };
  return api;
}
initGraph = initGraphV2;
focusEntity = function (id) {
  closeInspector();
  graphFocus = id;
  graphFilter = "all";
  graphQuery = "";
  worldMode = false;
  trackVisit(id);
  if (Router.currentRoute() === "core" && graphInstances.has("coreGraph")) {
    history.replaceState(null, "", "#/core/" + encodeURIComponent(id));
    graphInstances.get("coreGraph").update({
      focus: id,
      world: false,
      filter: "all",
      query: "",
      depth: coreDepth
    });
    smartBreadcrumbs();
  } else Router.navigate("core/" + encodeURIComponent(id));
};
function graphMarkup(id, large = false) {
  return baseGraphMarkup(id, large) + `<div class="graph-caption"><span>${HistoricalState ? '<span class="snapshot-pill">' + esc(dateText(historicalAt)) + " · READ ONLY</span>" : '<span class="green">LIVE</span>'}</span><details><summary>Relationship legend</summary><div class="row wrap">${Object.entries(relStyle).map(([k, v]) => `<span class="meta"><i style="display:inline-block;width:20px;border-top:2px ${v.dash ? "dashed" : "solid"} ${v.color};margin-right:6px"></i>${esc(k.replaceAll("_", " "))}</span>`).join("")}</div></details></div>`;
}
function ambientContext(e, s = AppState) {
  if (e.type === "project") return `${progressOf(s, e.id)}% complete · ${HealthService.projectHealth(s, e.id).label}`;
  if (e.type === "goal") return `${e.progress}% · ${HealthService.goalHealth(s, e.id).label}`;
  return `${relationsOf(s, e.id).length} connections`;
}
homePage = function () {
  const hr = new Date().getHours(),
    greeting = AppState.settings.language === "pt-BR" ? hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite" : "Good " + (hr < 12 ? "morning" : hr < 18 ? "afternoon" : "evening");
  const changed = new Set(AppState.events.filter(e => new Date(e.timestamp).toDateString() === new Date().toDateString() && e.entityId).map(e => e.entityId)).size;
  return head(t("world").toUpperCase(), `${greeting}, ${esc(AppState.user.name)}.`, AppState.settings.language === "pt-BR" ? `Seu universo mudou em ${changed} contextos importantes hoje.` : `Your world changed in ${changed} meaningful ${changed === 1 ? "place" : "places"} today.`, button("+ " + t("capture"), "quick-capture")) + `<div class="tabs world-layers">${["World", "Activity", "Goals", "Projects", "Pulse"].map(layer => `<button data-action="world-layer" data-value="${layer}" class="${homeLayer === layer ? "selected" : ""}">${layer}</button>`).join("")}<span class="spacer"></span><span class="meta">${AppState.constellations.length} worlds · ${AppState.relationships.length} connections</span></div>${graphMarkup("worldGraph", true)}<div class="row between" style="margin:30px 0 14px"><span class="eyebrow">${t("pinned")}</span><span class="meta">Pin anything from its context inspector.</span></div><div class="pinned-strip">${[...allEntities(), ...AppState.constellations].filter(e => e.pinned).map(e => button(icon(e.type || "constellations") + " " + esc(entityName(e)), "deep-open", "", e.id)).join("") || '<p class="meta">Your next important context belongs here.</p>'}</div><div class="home-signals">${PulseService.getPulse().slice(0, 3).map(p => `<article><small class="eyebrow">${esc(p.label)}</small><h3>${esc(p.text)}</h3>${button("Show Context", "pulse-context", "quiet", p.id)}</article>`).join("")}</div>`;
};
corePage = function () {
  return head("RELATIONSHIPS, MADE VISIBLE", "Nolvya Core", HistoricalState ? `Your world on ${dateText(historicalAt)} · Read-only snapshot` : "Follow the context. Find what matters.", HistoricalState ? button(t("present"), "present", "primary") : button("World View", "world-view") + button("+ Entity", "create")) + `<div class="row wrap core-controls"><label>${t("common.search")}<input id="graphSearch" value="${esc(graphQuery)}" placeholder="Find context…"></label><label>Type<select id="graphType"><option value="all">All entities</option>${types.map(x => `<option ${graphFilter === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><div><small>Depth</small><div class="tabs" style="margin:7px 0">${[1, 2, 3].map(n => `<button data-action="depth" data-value="${n}" class="${coreDepth === n ? "selected" : ""}">${n} hop${n > 1 ? "s" : ""}</button>`).join("")}</div></div>${graphFocus ? button("Clear focus", "world-view") : ""}</div>${graphMarkup("coreGraph", true)}`;
};
function projectsPage() {
  let html = baseProjectsPage();
  const p = getEntity(projectId);
  if (!p) return html;
  html = html.replace('</div><div class="metrics">', `${button("Dependency Map", "dependency-tab")}</div><div class="metrics">`);
  if (!html.includes('data-action="dependency-tab"')) html = html.replace('<div class="tabs">', '<div class="tabs">' + button("Dependency Map", "dependency-tab"));
  if (projectTab === "Dependency Map") return head("PROJECT DEPENDENCIES", esc(p.name), "Relationships around this project.", button("Overview", "project-overview") + button(t("focus"), "start-focus", "", p.id)) + graphMarkup("dependencyGraph", true);
  if (projectTab === "Overview") {
    const h = HealthService.projectHealth(AppState, p.id),
      v = HealthService.velocity(AppState, p.id);
    html = html.replace(blockedLabel(p), `${h.score} · ${h.label}`);
    html += `<div class="project-analysis"><section class="panel"><div class="row between"><h3>Health · ${h.score}/100</h3>${button(t("focus"), "start-focus", "", p.id)}</div><p class="meta">Deterministic workspace assessment. Base 100, clamped to 0–100.</p>${h.factors.map(([label, n]) => `<div class="row between health-factor"><span>${label}</span><span class="mono ${n < 0 ? "muted" : "green"}">${n > 0 ? "+" : ""}${n}</span></div>`).join("")}</section><section><h3>Velocity · ${esc(v.label)}</h3><p class="meta">${v.recent} completed in 7 days vs ${v.previous} in the previous 7 days. From recorded events.</p><h3 style="margin-top:24px">Goal health</h3>${linked(p.id).filter(e => e.type === "goal").map(g => `<div class="row between health-factor">${button(esc(g.name), "deep-open", "quiet", g.id)}${badge(HealthService.goalHealth(AppState, g.id).score + " · " + HealthService.goalHealth(AppState, g.id).label)}</div>`).join("") || "<p>No connected goals.</p>"}<h3 style="margin-top:24px">Decisions requiring review · ${h.decisions}</h3>${linked(p.id).filter(e => e.type === "decision" && e.status === "Active").map(entityRow).join("")}<h3 style="margin-top:24px">Recent activity</h3>${timelineEvents(AppState.events.filter(e => neighborhood(AppState, [p.id], 1).has(e.entityId)).slice(0, 4))}</section></div>`;
  }
  return html;
}
function blockedLabel(p) {
  return taskSet(AppState, p.id).some(t => t.status === "Blocked") ? "Needs attention" : "On track";
}
PulseService.getPulse = function() {
  const original = basePulse();
  const unique = new Map();
  original.forEach(p => {
    const event = AppState.events.find(e => e.entityId === p.id && e.description === p.text);
    const key = p.label === "DEPENDENCY DETECTED" ? "blocked_task_" + p.id : p.label === "CONTEXT GAP" ? "goal_context_" + p.id : p.label === "REVISIT A DECISION" ? "decision_review_" + p.id : event ? "event_" + event.type + "_" + p.id : "insight_" + p.id + "_" + p.label;
    if (unique.has(key)) return;
    const entity = getEntity(p.id),
      score = Math.min(100, {
        Low: 15,
        Medium: 40,
        High: 70,
        Critical: 92
      }[p.importance] + (entity?.priority === "High" ? 5 : 0));
    const stored = AppState.insightRegistry[key];
    if (!stored) AppState.insightRegistry[key] = {
      firstSeen: p.time,
      lastSeen: p.time
    };
    unique.set(key, {
      ...p,
      score,
      insightKey: key,
      firstSeen: stored?.firstSeen || p.time
    });
  });
  return [...unique.values()].sort((a, b) => b.score - a.score || Date.parse(b.time) - Date.parse(a.time));
}
function causalTrail(id, s = AppState) {
  const e = entityOf(s, id);
  if (!e) return "";
  const project = e.type === "task" ? entityOf(s, e.project) : e.type === "project" ? e : linksOf(s, id).find(e => e.type === "project");
  const goal = project ? linksOf(s, project.id).find(e => e.type === "goal") : null;
  const parts = [e, ...(project && project.id !== e.id ? [project] : []), ...(goal && goal.id !== e.id ? [goal] : [])];
  return `<div class="causal-trail">${parts.map((p, i) => `${i ? '<span class="meta">' + (i === 1 && e.status === "Blocked" ? "impacts" : "supports") + " →</span>" : ""}<button data-action="deep-open" data-id="${esc(p.id)}">${icon(p.type)} ${esc(entityName(p))}</button>`).join("")}</div>`;
}
pulsePage = function () {
  const list = PulseService.getPulse().filter(p => pulseFilter === "Everything" || pulseFilter === "Important" && p.score >= 70 || p.category === pulseFilter);
  return head("CHANGES THAT MATTER", "Pulse", "Understand the cause. Follow the effect.") + `<div class="tabs">${["Everything", "Important", "Projects", "Goals", "Decisions", "Activity"].map(v => `<button data-action="pulse-filter" data-value="${v}" class="${pulseFilter === v ? "selected" : ""}">${v}</button>`).join("")}</div>${["Projects", "Goals", "Decisions", "Activity"].map(group => {
    const ps = list.filter(p => p.category === group);
    return ps.length ? `<section class="pulse-group"><div class="eyebrow">${group === "Projects" ? "PROJECT HEALTH" : group} · ${ps.length} INSIGHTS</div>${ps.map(p => `<article class="pulse-item"><span class="type-icon">${icon("pulse")}</span><div>${badge(p.importance)} <small>${dateText(p.time)}</small><h3>${esc(p.text)}</h3>${causalTrail(p.id)}</div>${p.id ? button("Show Context", "pulse-context", "", p.id) : ""}</article>`).join("")}</section>` : "";
  }).join("") || '<p class="empty">No matching insights.</p>'}`;
};
openConstellation = function (id) {
  closeModal();
  trackVisit(id);
  Router.navigate("constellations/" + encodeURIComponent(id));
};
function constellationWorld(id) {
  const c = AppState.constellations.find(c => c.id === id);
  if (!c) return missingPage();
  const ids = new Set(c.entities),
    ents = c.entities.map(getEntity).filter(e => e && !e.archived),
    ps = ents.filter(e => e.type === "project"),
    health = ps.length ? Math.round(ps.reduce((a, p) => a + HealthService.projectHealth(AppState, p.id).score, 0) / ps.length) : null;
  return head("DIGITAL WORLD", esc(c.name), esc(c.description), button(c.favorite ? "★ Favorite" : "☆ Favorite", "favorite", "", id) + button(c.pinned ? "Unpin" : "Pin to Home", "pin", "", id) + button("Edit", "edit-const", "", id) + button("Enter Focus", "const-focus", "primary", id)) + `<div class="world-meta">${badge(ents.length + " entities")}${badge(AppState.relationships.filter(r => ids.has(r.source) && ids.has(r.target)).length + " internal connections")}${badge(AppState.events.filter(e => ids.has(e.entityId)).length + " events")}${badge((ps.length ? Math.round(ps.reduce((a, p) => a + progressOf(AppState, p.id), 0) / ps.length) : 0) + "% project progress")}${health === null ? "" : badge(health + " health")}</div>${graphMarkup("constellationGraph", true)}<div class="project-analysis"><section><h2>World Pulse</h2>${PulseService.getPulse().filter(p => ids.has(p.id)).slice(0, 6).map(p => `<article class="health-factor"><p>${esc(p.text)}</p>${button("Show Context", "pulse-context", "quiet", p.id)}</article>`).join("") || "<p>No local insights.</p>"}</section><section><h2>World timeline</h2>${timelineEvents(AppState.events.filter(e => ids.has(e.entityId)).slice(0, 8))}</section></div>`;
}
function missingPage() {
  return head("CONTEXT NOT FOUND", "This context is unavailable.", "It may belong to a different local workspace.", button("Your world", "route", "", "home"));
}
function timelineEvents(events) {
  const now = new Date(),
    mid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const groups = [["Today", e => Date.parse(e.timestamp) >= mid], ["Yesterday", e => Date.parse(e.timestamp) >= mid - 864e5 && Date.parse(e.timestamp) < mid], ["This Week", e => Date.parse(e.timestamp) >= mid - 7 * 864e5 && Date.parse(e.timestamp) < mid - 864e5], ["Earlier", e => Date.parse(e.timestamp) < mid - 7 * 864e5]];
  return groups.map(([name, test]) => {
    const list = events.filter(test);
    return list.length ? `<section class="chronology"><span class="eyebrow">${name}</span>${baseTimelineEvents(list)}</section>` : "";
  }).join("") || '<p class="empty">No activity in this period.</p>';
}
timelinePage = function () {
  const days = {
    Today: 1,
    "7 Days": 7,
    "30 Days": 30,
    Year: 365,
    "All Time": Infinity
  }[timelineRange];
  return head("MEMORY, MADE VISIBLE", "Timeline", "Explore the history your workspace has actually recorded.") + `<section class="panel time-machine"><div class="row between wrap"><div><span class="eyebrow green">TIME MACHINE 2.0</span><h2 id="timeDate" style="margin:12px 0"></h2><small>Replayable history begins ${dateText(AppState.history.baselineAt)} at ${new Date(AppState.history.baselineAt).toLocaleTimeString()}. Earlier legacy activity is informational only.</small></div>${button("View world at this time", "time-view", "primary")}</div><label style="margin-top:25px">Recorded changes · ${AppState.history.changes.length}<input id="historySlider" type="range" min="0" max="${AppState.history.changes.length}" value="${Math.min(historyRevision, AppState.history.changes.length)}" step="1"></label><div id="timeStats" class="row wrap"></div><div class="row wrap" style="margin-top:16px">${button("Compare with today", "time-compare")}${HistoricalState ? button(t("present"), "present") : ""}</div><div id="historyCompare"></div></section><div class="tabs">${["Today", "7 Days", "30 Days", "Year", "All Time"].map(v => `<button data-action="timeline-range" data-value="${v}" class="${timelineRange === v ? "selected" : ""}">${v}</button>`).join("")}</div>${timelineEvents(AppState.events.filter(e => Date.now() - Date.parse(e.timestamp) < days * 864e5))}`;
};
function snapshotTime(revision) {
  return revision ? AppState.history.changes[revision - 1].timestamp : AppState.history.baselineAt;
}
updateTimeMachine = function (value) {
  historyRevision = Math.max(0, Math.min(AppState.history.changes.length, +value));
  const s = HistoryService.reconstruct(historyRevision);
  $("#timeDate").textContent = "Your world on " + dateText(snapshotTime(historyRevision)) + " · " + new Date(snapshotTime(historyRevision)).toLocaleTimeString();
  $("#timeStats").innerHTML = ["projects", "files", "tasks", "goals"].map(k => badge(s[k].filter(e => !e.archived).length + " " + k)).join("") + badge(s.relationships.length + " connections") + badge("Revision " + historyRevision);
  if ($("#historyCompare")) $("#historyCompare").innerHTML = "";
};
function compareHistory() {
  const past = HistoryService.reconstruct(historyRevision);
  $("#historyCompare").innerHTML = `<table class="comparison"><thead><tr><th>Measure</th><th>Selected revision</th><th>Today</th><th>Change</th></tr></thead><tbody>${[["Projects", s => s.projects.filter(e => !e.archived).length], ["Completed tasks", s => s.tasks.filter(t => !t.archived && t.status === "Done").length], ["Connections", s => s.relationships.length], ["Goals", s => s.goals.filter(e => !e.archived).length]].map(([name, fn]) => {
    const a = fn(past),
      b = fn(AppState);
    return `<tr><td>${name}</td><td>${a}</td><td>${b}</td><td>${b - a >= 0 ? "+" : ""}${b - a}</td></tr>`;
  }).join("")}</tbody></table>`;
}
function historyDetails(id) {
  const changes = AppState.history.changes.filter(h => h.entityId === id || h.collection === "relationships" && (h.before?.source === id || h.before?.target === id || h.after?.source === id || h.after?.target === id));
  return changes.slice().reverse().map(h => {
    const keys = new Set([...Object.keys(h.before || {}), ...Object.keys(h.after || {})]);
    const diff = [...keys].filter(k => !["updatedAt", "createdAt", "id"].includes(k) && JSON.stringify(h.before?.[k]) !== JSON.stringify(h.after?.[k]));
    return `<article class="history-diff"><small>${dateText(h.timestamp)} · ${new Date(h.timestamp).toLocaleTimeString()}</small><div class="meta">${esc(h.eventType.replaceAll("_", " "))}</div>${!h.before ? '<span class="green">Created</span>' : !h.after ? "<span>Removed</span>" : diff.map(k => `<div><strong>${esc(k)}</strong><p>${esc(JSON.stringify(h.before[k]) ?? "—")} → ${esc(JSON.stringify(h.after[k]) ?? "—")}</p></div>`).join("")}</article>`;
  }).join("") || "<p>No reconstructible changes since the migration baseline.</p>";
}
insight = function (e) {
  if (!e) return "";
  const s = viewState();
  if (e.type === "project") {
    const h = HealthService.projectHealth(s, e.id),
      v = HealthService.velocity(s, e.id);
    return `${h.label} · ${h.score}/100. ${h.blocked} blocked tasks, ${h.overdue} overdue tasks and ${h.decisions} decisions requiring review. Progress ${progressOf(s, e.id)}%. Velocity: ${v.label}.`;
  }
  if (e.type === "goal") {
    const h = HealthService.goalHealth(s, e.id);
    return `${h.label} · ${h.score}/100. ${e.progress}% progress, ${linksOf(s, e.id).filter(e => e.type === "project").length} supporting projects. Target ${e.targetDate || "not set"}.`;
  }
  return `${relationsOf(s, e.id).length} relationships. ${s.events.filter(ev => ev.entityId === e.id).length} recorded activities. ${e.status === "Blocked" ? "Resolve the connected dependency before continuing." : Date.now() - Date.parse(e.updatedAt) > 7 * 864e5 ? "This context has not changed in over a week." : "Review the connected context for the next action."}`;
};
openInspector = function (id) {
  const s = viewState(),
    e = entityOf(s, id);
  if (!e) return;
  if (e.entities) {
    openConstellation(id);
    return;
  }
  selectedId = id;
  trackVisit(id);
  if (!["Overview", "Relationships", "Activity", "Insights", "History"].includes(inspectorTab)) inspectorTab = "Overview";
  const rel = relationsOf(s, id);
  let body = "";
  if (inspectorTab === "Overview") body = `<p>${esc(e.description || e.context || "No description yet.")}</p><div class="field"><small>Status</small>${badge(labelStatus(e.status))}</div><div class="field"><small>Created / Updated</small>${dateText(e.createdAt)} / ${dateText(e.updatedAt)}</div><div class="field"><small>Context</small>${esc(ambientContext(e, s))}</div><div class="field"><small>Tags</small>${e.tags.map(badge).join(" ") || "No tags"}</div>${e.type === "decision" ? ["decision", "reason", "impact"].map(k => `<div class="field"><small>${k}</small>${esc(e[k])}</div>`).join("") : ""}`;
  if (inspectorTab === "Relationships") body = [...new Set(rel.map(r => r.type))].map(type => `<section class="relationship-group"><h3 class="eyebrow">${esc(type.replaceAll("_", " "))}</h3>${rel.filter(r => r.type === type).map(r => {
    const other = entityOf(s, r.source === id ? r.target : r.source);
    return `<div class="row"><button class="relation" data-action="inspect" data-id="${esc(other?.id || "")}"><small>${r.source === id ? "Outgoing" : "Incoming"}</small><br>${esc(entityName(other))}</button>${HistoricalState ? "" : button("×", "unlink", "quiet", r.id)}</div>`;
  }).join("")}</section>`).join("") || "<p>No connections yet.</p>";
  if (inspectorTab === "Activity") body = timelineEvents(s.events.filter(x => x.entityId === id).slice(0, 20));
  if (inspectorTab === "History") body = historyDetails(id);
  if (inspectorTab === "Insights") body = `<span class="eyebrow green">LOCAL INTELLIGENCE</span><p style="margin-top:15px">${esc(insight(e))}</p>${causalTrail(id, s)}${button("Run simulation", "simulate-entity", "", id)}`;
  $("#panels").innerHTML = `<aside class="inspector" aria-label="Context inspector"><div class="row between"><span class="eyebrow">${HistoricalState ? "HISTORICAL CONTEXT" : "CONTEXT INSPECTOR"}</span>${button("×", "close-inspector", "quiet")}</div><h2>${esc(entityName(e))}</h2><span class="badge">${e.type}</span><div class="row wrap actions">${button("Open", "deep-open", "", id)}${button("Focus", "focus", "", id)}${button("✦ Think", "think2", "", id)}${button("Copy Link", "copy-link", "", id)}${HistoricalState ? "" : button("Edit", "edit", "", id) + button("Connect", "connect", "", id) + button(e.favorite ? "★ Favorite" : "☆ Favorite", "favorite", "", id) + button(e.pinned ? "Unpin" : "Pin to Home", "pin", "", id) + (["project", "goal"].includes(e.type) ? button(t("focus"), "start-focus", "", id) : "")}</div><div class="tabs">${["Overview", "Relationships", "Activity", "Insights", "History"].map(tab => `<button data-action="inspector2-tab" data-value="${tab}" class="${inspectorTab === tab ? "selected" : ""}">${tab}</button>`).join("")}</div>${body}${HistoricalState ? "" : `<div style="margin-top:25px">${button("Archive entity", "archive", "danger", id)}</div>`}</aside>`;
};
simulationPage = function () {
  return head("EXPERIMENT WITHOUT CONSEQUENCES", "Nolvya Lab", "Explore possible futures.", ScenarioState ? button("Reset Scenario", "scenario-reset") : "") + `<form id="labForm" class="lab-form"><label>What do you want to simulate?<input name="scenario" required maxlength="300" value="${esc(scenarioTitle)}" placeholder="Launch with fewer blockers…"></label><label>Project<select name="project">${AppState.projects.filter(p => !p.archived).map(p => `<option value="${esc(p.id)}" ${scenarioProject === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label><label>Horizon · days<input name="days" type="number" min="1" max="365" value="${scenarioDays}" required></label><button type="submit" class="primary">${t("simulation.build")}</button></form><p class="meta">Scenario analysis based on workspace data and explicit assumptions. No success probabilities or external AI.</p><div id="labResult"></div>`;
};
SimulationService.startScenario = function(id, title = "Explore project dependencies", days = 30) {
  scenarioProject = id;
  scenarioTitle = title;
  scenarioDays = days;
  scenarioCapacity = 1;
  scenarioBase = clone(AppState);
  ScenarioState = clone(scenarioBase);
}
function scenarioStats(s) {
  const ts = taskSet(s, scenarioProject),
    h = HealthService.projectHealth(s, scenarioProject);
  return {
    progress: progressOf(s, scenarioProject),
    blocked: ts.filter(t => t.status === "Blocked").length,
    health: h.score
  };
}
function drawScenario() {
  if (!ScenarioState || !$("#labResult")) return;
  const before = scenarioStats(scenarioBase),
    after = scenarioStats(ScenarioState),
    ts = taskSet(ScenarioState, scenarioProject),
    available = ts.filter(t => !t.paused && t.status !== "Blocked" && t.status !== "Done").length,
    capacity = Math.floor(scenarioDays / 7 * scenarioCapacity),
    illustrated = ts.length ? Math.round((ts.filter(t => t.status === "Done").length + Math.min(capacity, available)) / ts.length * 100) : 0;
  $("#labResult").innerHTML = `<section class="simulation-result"><div class="row between wrap"><div><span class="eyebrow green">SANDBOX · CHANGES ARE NOT SAVED TO YOUR WORKSPACE</span><h2 style="margin:12px 0">${esc(scenarioTitle)}</h2></div>${button("Reset Scenario", "scenario-reset")}</div><table class="comparison"><thead><tr><th>Measure</th><th>Current · captured at start</th><th>Scenario</th></tr></thead><tbody>${Object.keys(before).map(k => `<tr><td>${k[0].toUpperCase() + k.slice(1)}</td><td>${before[k]}${k === "progress" ? "%" : ""}</td><td class="green">${after[k]}${k === "progress" ? "%" : ""}</td></tr>`).join("")}</tbody></table><div class="row wrap scenario-controls"><label>Capacity · tasks / week<input id="scenarioCapacity" type="number" min="0" max="30" step="1" value="${scenarioCapacity}"></label><label>Project deadline<input id="scenarioDeadline" type="date" value="${esc(entityOf(ScenarioState, scenarioProject)?.deadline || "")}"></label>${button("Add Dependency", "scenario-dependency")}</div><p class="meta">Explicit assumption: ${scenarioCapacity} tasks per week over ${scenarioDays} days, excluding blocked and paused tasks. Illustrative capacity progress: ${illustrated}%. Dependencies are shown below; actual effort is not estimated.</p>${graphMarkup("scenarioGraph", true)}<h3 style="margin:24px 0 12px">Scenario actions</h3>${ts.map(t => `<div class="task-row"><span class="title">${esc(entityName(t))}<small style="display:block">${esc(t.status)}${t.paused ? " · Paused in scenario" : ""}</small></span>${t.status === "Blocked" ? button("Resolve blocker", "scenario-resolve", "", t.id) : ""}${t.status !== "Done" ? button("Complete task", "scenario-complete", "", t.id) : ""}${button(t.paused ? "Resume" : "Pause task", "scenario-pause", "", t.id)}</div>`).join("")}</section>`;
  initGraph("scenarioGraph", {
    state: ScenarioState,
    focus: scenarioProject,
    depth: 3,
    scenario: true
  });
}
function scenarioDependency() {
  const items = entitiesOf(ScenarioState).filter(e => neighborhood(ScenarioState, [scenarioProject], 3).has(e.id));
  modal("Add scenario dependency", `<form id="scenarioDependencyForm">${selectField("source", "Source", items.map(e => ({
    value: e.id,
    label: entityName(e)
  })), "")}${selectField("type", "Relationship", ["blocks", "depends_on", "supports", "related_to"], "depends_on")}${selectField("target", "Target", items.map(e => ({
    value: e.id,
    label: entityName(e)
  })), "")}</form>`, `<button form="scenarioDependencyForm" class="primary">Add in scenario only</button>`);
}
function flowTemplate(f = {}) {
  return {
    nodes: [{
      id: "trigger",
      type: "trigger",
      label: "When task changes",
      value: f.trigger || "task_blocked",
      x: 90,
      y: 180
    }, {
      id: "condition",
      type: "condition",
      label: "Check priority",
      value: f.condition || "High",
      x: 365,
      y: 180
    }, {
      id: "yesAction",
      type: "action",
      label: "Create alert",
      value: f.action || "pulse",
      importance: f.action === "timeline" ? "Low" : f.action === "pulse" ? "High" : "Critical",
      x: 680,
      y: 90
    }, {
      id: "noAction",
      type: "action",
      label: "Otherwise",
      value: f.action ? "none" : "pulse",
      importance: "Low",
      x: 680,
      y: 330
    }],
    edges: [{
      id: "e1",
      source: "trigger",
      target: "condition",
      port: "next"
    }, {
      id: "e2",
      source: "condition",
      target: "yesAction",
      port: "yes"
    }, {
      id: "e3",
      source: "condition",
      target: "noAction",
      port: "no"
    }]
  };
}
function validateFlow(g) {
  const errors = [];
  if (!g || !Array.isArray(g.nodes) || !Array.isArray(g.edges) || g.nodes.length > 100 || g.edges.length > 300) return ["Invalid graph"];
  const ids = new Set(g.nodes.map(n => n.id));
  if (ids.size !== g.nodes.length) errors.push("Duplicate node IDs");
  const triggers = g.nodes.filter(n => n.type === "trigger");
  if (triggers.length !== 1) errors.push("Use exactly one Trigger");
  for (const n of g.nodes) {
    if (typeof n.id !== "string" || typeof n.label !== "string" || !Number.isFinite(n.x) || !Number.isFinite(n.y)) errors.push("Invalid node data");
    const values = n.type === "trigger" ? ["task_blocked", "task_completed", "goal_updated", "connection_created"] : n.type === "condition" ? ["Any", "High", "Medium", "Low"] : n.type === "action" ? ["pulse", "timeline", "none"] : [];
    if (!values.includes(n.value)) errors.push("Invalid node value");
    if (n.type === "action" && !["Low", "Medium", "High", "Critical"].includes(n.importance || "Low")) errors.push("Invalid importance");
    const outgoing = g.edges.filter(e => e.source === n.id);
    if (n.type === "trigger" && (outgoing.length !== 1 || outgoing[0]?.port !== "next")) errors.push("Trigger must connect to one next node");
    if (n.type === "condition" && (outgoing.length !== 2 || !outgoing.some(e => e.port === "yes") || !outgoing.some(e => e.port === "no"))) errors.push("Condition requires YES and NO connections");
    if (n.type === "action" && outgoing.length) errors.push("Actions must end a branch");
  }
  for (const e of g.edges) if (!ids.has(e.source) || !ids.has(e.target) || e.source === e.target || g.nodes.find(n => n.id === e.target)?.type === "trigger") errors.push("Invalid connection");
  const visited = new Set(),
    stack = new Set();
  function visit(id) {
    if (stack.has(id)) {
      errors.push("Cycles are not supported");
      return;
    }
    if (visited.has(id)) return;
    visited.add(id);
    stack.add(id);
    g.edges.filter(e => e.source === id).forEach(e => visit(e.target));
    stack.delete(id);
  }
  if (triggers[0]) visit(triggers[0].id);
  if (visited.size !== g.nodes.length) errors.push("Every node must be connected to the Trigger");
  if (!g.nodes.some(n => n.type === "action" && visited.has(n.id))) errors.push("Trigger needs an Action");
  return [...new Set(errors)];
}
function evaluateFlow(graph, type, entity) {
  const errors = validateFlow(graph);
  if (errors.length) return {
    errors,
    trace: [],
    actions: []
  };
  const trace = [],
    actions = [];
  let node = graph.nodes.find(n => n.type === "trigger");
  if (node.value !== type) return {
    trace: [{
      id: node.id,
      message: "Trigger did not match"
    }],
    actions,
    errors: []
  };
  trace.push({
    id: node.id,
    message: "Trigger matched"
  });
  for (let i = 0; i < graph.nodes.length && node; i++) {
    let port = "next";
    if (node.type === "condition") {
      const yes = node.value === "Any" || entity?.priority === node.value;
      port = yes ? "yes" : "no";
      trace.push({
        id: node.id,
        message: "Condition " + (yes ? "passed · YES" : "not met · NO")
      });
    }
    if (node.type === "action") {
      trace.push({
        id: node.id,
        message: node.value === "none" ? "Branch completed · no action" : "Action executed · " + node.value
      });
      if (node.value !== "none") actions.push(node);
      break;
    }
    const edge = graph.edges.find(e => e.source === node.id && e.port === port);
    node = graph.nodes.find(n => n.id === edge?.target);
  }
  return {
    trace,
    actions,
    errors: []
  };
}
const runFlows = function (type, entity) {
  for (const f of AppState.flows.filter(f => f.enabled)) {
    const result = evaluateFlow(f.graph || flowTemplate(f), type, entity);
    for (const action of result.actions) EventService.emit(action.value === "pulse" ? "flow_alert" : "flow_event", entity?.id || null, `${f.name}: ${entityName(entity)}`, action.importance || "Low", false);
  }
};
function flowPage() {
  return baseFlowPage() + `<p class="meta">Edit a flow to open its canvas. Connect output ports to inputs, or use the accessible Connect controls. Test mode never changes your workspace.</p>`;
}
editFlow = function (id) {
  flowDraft = clone(AppState.flows.find(f => f.id === id) || {
    id: generateId("flow"),
    name: "New context flow",
    trigger: "task_blocked",
    condition: "High",
    action: "pulse",
    enabled: false,
    graph: flowTemplate()
  });
  flowConnectFrom = null;
  Router.navigate("flow/" + encodeURIComponent(flowDraft.id));
};
function flowEditorPage() {
  return head("VISUAL AUTOMATION", esc(flowDraft.name), "Drag nodes. Connect a branch. Test before activation.", button("All flows", "exit-flow") + button("Validate", "validate-flow") + button("Test Flow", "test-flow") + button("Save flow", "save-flow", "primary")) + `<div class="row wrap flow-toolbar"><label style="flex:1">Flow name<input id="flowName" value="${esc(flowDraft.name)}" maxlength="100"></label>${["trigger", "condition", "action"].map(type => button("+ " + type, "flow-add", "", type)).join("")}<label><input id="flowEnabled" type="checkbox" ${flowDraft.enabled ? "checked" : ""}>Activate on save</label></div><div class="flow-canvas" id="flowCanvas"><svg viewBox="0 0 1000 620" role="group" aria-label="Automation canvas"></svg><div class="graph-tools">${button("+", "flow-zoom-in")}${button("−", "flow-zoom-out")}${button("Fit", "flow-fit")}</div><div class="flow-hint" id="flowHint">Select an output port, then a target input.</div></div><div class="row wrap" style="margin-top:16px">${button("Connect nodes", "flow-connect-form")}${button("Manage connections", "flow-edges")}</div><div class="flow-node-access">${flowDraft.graph.nodes.map(n => button(n.type + ": " + esc(n.label), "flow-edit-node", "", n.id)).join("")}</div><div id="flowValidation" aria-live="polite"></div><div id="flowTestResult" aria-live="polite"></div>`;
}
let flowCanvasAPI = null;
function initFlowCanvas() {
  flowEditorCleanup();
  const svg = $("#flowCanvas svg");
  if (!svg) return;
  const flowMobile = innerWidth < 768;
  if (flowMobile) svg.setAttribute("viewBox", `0 0 ${Math.max(350, $("#flowCanvas").clientWidth)} 570`);
  const ctl = new AbortController();
  let view = {
      x: flowMobile ? -65 : 0,
      y: 0,
      k: 1
    },
    drag = null,
    total = 0;
  const g = document.createElementNS(svg.namespaceURI, "g");
  svg.append(g);
  function draw() {
    g.setAttribute("transform", `translate(${view.x} ${view.y}) scale(${view.k})`);
    g.innerHTML = flowDraft.graph.edges.map(e => {
      const a = flowDraft.graph.nodes.find(n => n.id === e.source),
        b = flowDraft.graph.nodes.find(n => n.id === e.target);
      if (!a || !b) return "";
      const ay = a.y + (a.type === "condition" ? e.port === "yes" ? 45 : 95 : 70);
      return `<path d="M${a.x + 210} ${ay} C${a.x + 265} ${ay},${b.x - 50} ${b.y + 70},${b.x} ${b.y + 70}" fill="none" stroke="${e.port === "no" ? "#9984c4" : "#00bb85"}" stroke-width="2"/><text x="${a.x + 222}" y="${ay - 9}" fill="#98a2ad" font-size="11">${e.port.toUpperCase()}</text>`;
    }).join("") + flowDraft.graph.nodes.map(n => `<g transform="translate(${n.x} ${n.y})" data-flow-node="${esc(n.id)}" tabindex="0" role="button" aria-label="Edit ${esc(n.type)}: ${esc(n.label)}"><rect width="210" height="140" rx="12" fill="#10191a" stroke="${n.type === "trigger" ? "#00bb85" : n.type === "condition" ? "#8b6abd" : "#4a8cbf"}" stroke-opacity=".7"/><text x="18" y="27" fill="#93a69d" font-size="11" letter-spacing="2">${n.type.toUpperCase()}</text><text x="18" y="58" fill="#f5f7f9" font-size="14">${esc(n.label.slice(0, 24))}</text><text x="18" y="86" fill="#a5b3ad" font-size="12">${esc(n.value.replaceAll("_", " "))}</text><text x="18" y="119" fill="#637e70" font-size="11">Click to edit · Drag to move</text>${n.type !== "trigger" ? `<circle cx="0" cy="70" r="10" fill="#183d30" stroke="#00ff87" data-flow-input="${esc(n.id)}" role="button" tabindex="0" aria-label="Input for ${esc(n.label)}"/>` : ""}${n.type === "trigger" ? `<circle cx="210" cy="70" r="10" fill="#183d30" stroke="#00ff87" data-flow-output="${esc(n.id)}" data-port="next" role="button" tabindex="0" aria-label="Connect next"/>` : n.type === "condition" ? `<circle cx="210" cy="45" r="10" fill="#183d30" stroke="#00ff87" data-flow-output="${esc(n.id)}" data-port="yes" role="button" tabindex="0" aria-label="Connect yes branch"/><circle cx="210" cy="95" r="10" fill="#302343" stroke="#ad8ae0" data-flow-output="${esc(n.id)}" data-port="no" role="button" tabindex="0" aria-label="Connect no branch"/>` : ""}</g>`).join("");
  }
  const point = e => {
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  };
  const on = (k, f) => svg.addEventListener(k, f, {
    signal: ctl.signal,
    passive: false
  });
  function activate(target) {
    const out = target.closest("[data-flow-output]"),
      input = target.closest("[data-flow-input]");
    if (out) {
      flowConnectFrom = {
        source: out.dataset.flowOutput,
        port: out.dataset.port
      };
      $("#flowHint").textContent = "Now select the destination input.";
      return;
    }
    if (input && flowConnectFrom) {
      try {
        connectFlowNodes(flowConnectFrom.source, input.dataset.flowInput, flowConnectFrom.port);
        flowConnectFrom = null;
        $("#flowHint").textContent = "Connection created.";
        draw();
      } catch (e) {
        toast(e.message, "error");
      }
      return;
    }
    const id = target.closest("[data-flow-node]")?.dataset.flowNode;
    if (id) editFlowNode(id);
  }
  on("pointerdown", e => {
    if (e.target.closest("[data-flow-input],[data-flow-output]")) {
      activate(e.target);
      return;
    }
    const p = point(e);
    drag = {
      id: e.target.closest("[data-flow-node]")?.dataset.flowNode,
      x: p.x,
      y: p.y,
      target: e.target
    };
    total = 0;
    svg.setPointerCapture(e.pointerId);
  });
  on("pointermove", e => {
    if (!drag) return;
    const p = point(e),
      dx = p.x - drag.x,
      dy = p.y - drag.y;
    total += Math.abs(dx) + Math.abs(dy);
    if (drag.id) {
      const n = flowDraft.graph.nodes.find(n => n.id === drag.id);
      n.x += dx / view.k;
      n.y += dy / view.k;
    } else {
      view.x += dx;
      view.y += dy;
    }
    drag.x = p.x;
    drag.y = p.y;
    draw();
  });
  on("pointerup", () => {
    if (drag?.id && total < 5) editFlowNode(drag.id);
    drag = null;
  });
  on("pointercancel", () => drag = null);
  on("wheel", e => {
    e.preventDefault();
    zoom(e.deltaY > 0 ? 0.9 : 1.1);
  });
  on("keydown", e => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      activate(e.target);
    }
  });
  function zoom(f) {
    view.k = Math.max(0.3, Math.min(2, view.k * f));
    draw();
  }
  flowCanvasAPI = {
    draw,
    zoom,
    fit() {
      view = {
        x: 0,
        y: 0,
        k: 1
      };
      draw();
    }
  };
  draw();
  flowEditorCleanup = () => {
    ctl.abort();
    flowCanvasAPI = null;
  };
  const prev = routeCleanup;
  routeCleanup = () => {
    prev();
    flowEditorCleanup();
  };
}
function connectFlowNodes(source, target, port) {
  const a = flowDraft.graph.nodes.find(n => n.id === source),
    b = flowDraft.graph.nodes.find(n => n.id === target);
  if (!a || !b || a === b || a.type === "action" || b.type === "trigger") throw Error("Choose a valid output and destination");
  if (a.type === "condition" && !["yes", "no"].includes(port)) throw Error("Choose YES or NO for a condition");
  if (a.type === "trigger") port = "next";
  const old = clone(flowDraft.graph.edges);
  flowDraft.graph.edges = flowDraft.graph.edges.filter(e => !(e.source === source && e.port === port));
  flowDraft.graph.edges.push({
    id: generateId("wire"),
    source,
    target,
    port
  });
  if (validateFlow(flowDraft.graph).includes("Cycles are not supported")) {
    flowDraft.graph.edges = old;
    throw Error("This would create a cycle");
  }
}
function editFlowNode(id) {
  const n = flowDraft.graph.nodes.find(n => n.id === id);
  modal("Edit " + n.type, `<form id="flowNodeForm" data-id="${esc(id)}">${field("label", "Label", n.label, "text", 'required maxlength="60"')}${selectField("value", "Behavior", n.type === "trigger" ? ["task_blocked", "task_completed", "goal_updated", "connection_created"] : n.type === "condition" ? ["Any", "High", "Medium", "Low"] : ["pulse", "timeline", "none"], n.value)}${n.type === "action" ? selectField("importance", "Importance", ["Low", "Medium", "High", "Critical"], n.importance || "Low") : ""}</form>`, button("Remove node", "flow-remove-node", "danger", id) + `<button form="flowNodeForm" class="primary">Save node</button>`);
}
function flowConnectForm() {
  modal("Connect nodes", `<form id="flowConnectForm">${selectField("source", "From output", flowDraft.graph.nodes.filter(n => n.type !== "action").map(n => ({
    value: n.id,
    label: n.label
  })), "")}${selectField("port", "Branch", ["next", "yes", "no"], "next")}${selectField("target", "To input", flowDraft.graph.nodes.filter(n => n.type !== "trigger").map(n => ({
    value: n.id,
    label: n.label
  })), "")}</form>`, `<button form="flowConnectForm" class="primary">Connect</button>`);
}
function testFlowModal() {
  modal("Test Flow · no permanent changes", `<form id="testFlowForm">${selectField("type", "Event", ["task_blocked", "task_completed", "goal_updated", "connection_created"], "task_blocked")}${selectField("priority", "Sample entity priority", ["High", "Medium", "Low"], "High")}</form>`, `<button form="testFlowForm" class="primary">Run local test</button>`);
}
function saveFlow() {
  const errors = validateFlow(flowDraft.graph);
  if (errors.length) {
    $("#flowValidation").innerHTML = `<div class="panel" style="margin-top:16px"><h3>Connect this flow before saving</h3>${errors.map(e => `<p>${esc(e)}</p>`).join("")}</div>`;
    return;
  }
  flowDraft.name = $("#flowName").value.trim() || "Context flow";
  flowDraft.enabled = $("#flowEnabled").checked;
  flowDraft.trigger = flowDraft.graph.nodes.find(n => n.type === "trigger").value;
  flowDraft.condition = flowDraft.graph.nodes.find(n => n.type === "condition")?.value || "Any";
  flowDraft.action = flowDraft.graph.nodes.find(n => n.type === "action" && n.value !== "none")?.value || "timeline";
  const ix = AppState.flows.findIndex(f => f.id === flowDraft.id);
  if (ix < 0) AppState.flows.push(clone(flowDraft));else AppState.flows[ix] = clone(flowDraft);
  EventService.emit("flow_updated", null, flowDraft.name + " graph saved");
  StorageService.save();
  toast("Flow validated and saved");
}
function currentContext() {
  const id = routeInfo().id || selectedId || contextPath.at(-1);
  return entityOf(viewState(), id) ? id : null;
}
function quickCapture() {
  if (HistoricalState) {
    toast("Return to Present to capture an idea.", "info");
    return;
  }
  const id = currentContext(),
    context = entityOf(AppState, id);
  modal(t("capture"), `<form id="quickCaptureForm" data-context="${esc(id || "")}"><label>${AppState.settings.language === "pt-BR" ? "O que você quer guardar?" : "What is on your mind?"}<input name="text" id="captureText" required maxlength="300" autocomplete="off" placeholder="Review authentication flow…"></label><div class="row wrap">${selectField("type", "Save as", [{
    value: "task",
    label: "Task"
  }, {
    value: "idea",
    label: "Idea"
  }, {
    value: "decision",
    label: "Decision"
  }, {
    value: "document",
    label: "Note"
  }], "task")}${context ? `<label><input name="connect" type="checkbox" checked>Connect to ${esc(entityName(context))}</label>` : ""}</div><small>Enter to save · Esc to close</small></form>`, `<button form="quickCaptureForm" class="primary">${t("save")}</button>`);
  requestAnimationFrame(() => $("#captureText")?.focus());
}
function saveCapture(form) {
  const d = new FormData(form),
    type = d.get("type"),
    name = d.get("text").trim();
  if (!name) throw Error("Write something first");
  const context = form.dataset.context && entityOf(AppState, form.dataset.context),
    e = {
      id: generateId(type),
      type,
      name,
      title: name,
      description: type === "document" ? name : "",
      status: type === "task" ? "Planned" : "Active",
      priority: "Medium",
      tags: [],
      createdAt: dateAgo(),
      updatedAt: dateAgo()
    };
  if (type === "decision") Object.assign(e, {
    context: "Captured in context",
    decision: name,
    reason: "",
    impact: "",
    date: dateAgo()
  });
  if (context && d.has("connect") && context.type === "project" && type === "task") e.project = context.id;
  AppState[collections[type]].push(e);
  EventService.emit(type + "_created", e.id, name + " captured");
  if (context && d.has("connect")) {
    if (context.entities) {
      context.entities.push(e.id);
      StorageService.save();
    } else RelationshipService.create(e.id, context.id, e.project ? "belongs_to" : "related_to");
  }
  closeModal();
  render();
  toast("Captured in your world");
}
function fuzzyScore(text, query) {
  const a = String(text).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
    b = String(query).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  if (!b) return 1;
  if (a === b) return 120;
  if (a.startsWith(b)) return 100;
  if (a.includes(b)) return 80;
  let j = 0,
    last = -1,
    gaps = 0;
  for (let i = 0; i < a.length && j < b.length; i++) if (a[i] === b[j]) {
    gaps += last >= 0 ? i - last - 1 : 0;
    last = i;
    j++;
  }
  return j === b.length ? Math.max(1, 50 - gaps) : 0;
}
renderSearch = function (q) {
  const action = (name, a, id = "", group = t("actions")) => ({
    name,
    action: a,
    id,
    group
  });
  let list = [];
  if (!q.trim()) {
    list.push(...AppState.recentlyViewed.map(v => entityOf(AppState, v.entityId)).filter(Boolean).slice(0, 6).map(e => action(entityName(e), "deep-open", e.id, t("recent"))));
    list.push(...[...allEntities(), ...AppState.constellations].filter(e => e.pinned).map(e => action(entityName(e), "deep-open", e.id, t("pinned"))));
  }
  list.push(action(t("capture"), "quick-capture"), action(t("focus"), "choose-focus"), action("Run simulation", "route", "simulation"), action("Export workspace", "export"), action("Toggle reduced motion", "motion"), action("Toggle density", "density-toggle"), ...["task", "project", "goal", "decision", "idea", "file"].map(type => action("Create " + type, "create-type", type)), ...routes.map(r => action(t(r), "route", r, t("navigation"))), ...allEntities().map(e => action((e.favorite ? "★ " : "") + entityName(e), "deep-open", e.id, t("entities"))), ...AppState.constellations.map(c => action((c.favorite ? "★ " : "") + c.name, "deep-open", c.id, t("constellations"))));
  list = list.map((c, i) => ({
    ...c,
    score: fuzzyScore(c.name, q),
    original: i
  })).filter(c => c.score > 0);
  if (q) list.sort((a, b) => b.score - a.score || a.original - b.original);
  list = list.slice(0, 70);
  commandIndex = Math.min(commandIndex, Math.max(0, list.length - 1));
  let group = "";
  $("#commandResults").innerHTML = list.map((c, i) => {
    const title = c.group !== group ? `<div class="eyebrow" style="padding:12px 10px">${esc(c.group)}</div>` : "";
    group = c.group;
    const ix = c.name.toLowerCase().indexOf(q.toLowerCase()),
      label = q && ix >= 0 ? esc(c.name.slice(0, ix)) + "<mark>" + esc(c.name.slice(ix, ix + q.length)) + "</mark>" + esc(c.name.slice(ix + q.length)) : esc(c.name);
    return title + `<button role="option" aria-selected="${i === commandIndex}" id="result-${i}" class="search-result ${i === commandIndex ? "current" : ""}" data-action="${c.action}" data-id="${esc(c.id)}">${icon("core")} ${label}</button>`;
  }).join("") || '<p class="empty">No matching context.</p>';
  $("#commandInput").setAttribute("aria-activedescendant", "result-" + commandIndex);
};
function searchModal() {
  baseSearchModal();
  $("#modalTitle").textContent = t("search");
}
function shortcutOverlay() {
  modal(t("shortcuts"), `<table class="comparison"><tbody>${[["Ctrl / Cmd + K", "Command Center"], ["Ctrl / Cmd + Shift + N", "Quick Capture"], ["N", "Create entity"], ["P", "Projects"], ["G", "Core"], ["T", "Timeline"], ["/", "Search"], ["?", "Keyboard shortcuts"], ["Esc", "Close current panel"], ["Enter / Space", "Open focused node"], ["F (on a Core node)", "Focus that node"]].map(([k, v]) => `<tr><td><kbd>${k}</kbd></td><td>${v}</td></tr>`).join("")}</tbody></table><p class="meta">Workspace shortcuts do not run while editing a field.</p>`);
}
function startFocus(id) {
  const e = getEntity(id);
  if (!e || !["project", "goal"].includes(e.type)) {
    chooseFocus();
    return;
  }
  focusSession = {
    entityId: id,
    started: Date.now()
  };
  closeModal();
  closeInspector();
  Router.navigate("focus/" + encodeURIComponent(id));
}
function chooseFocus() {
  modal("Choose your focus", AppState.projects.concat(AppState.goals).filter(e => !e.archived).map(e => button(icon(e.type) + " " + esc(entityName(e)), "start-focus", "relation", e.id)).join(""));
}
function focusPage(id) {
  const e = getEntity(id);
  if (!e) return missingPage();
  if (!focusSession || focusSession.entityId !== id) focusSession = {
    entityId: id,
    started: Date.now()
  };
  const ids = neighborhood(AppState, [id], 2),
    tasks = AppState.tasks.filter(t => !t.archived && ids.has(t.id) && t.status !== "Done"),
    current = tasks.find(t => t.status === "In Progress") || tasks[0];
  return `<section class="focus-room"><div class="row between"><span class="eyebrow green">FOCUS SESSION</span>${button("End focus", "end-focus", "", id)}</div><h1>${esc(entityName(e))}</h1><p>${esc(e.description)}</p><div class="focus-current"><span class="eyebrow">CURRENT TASK</span>${current ? `<h2>${esc(entityName(current))}</h2><p>${esc(current.description)}</p><div class="row wrap" style="margin-top:20px">${button("Mark done", "toggle-task", "primary", current.id)}${button("Context", "inspect", "", current.id)}</div>` : "<h2>Room for your next action.</h2>" + button(t("capture"), "quick-capture")}</div><h3>Next actions</h3>${tasks.filter(t => t !== current).slice(0, 5).map(entityRow).join("")}<label style="margin-top:30px">Session notes<textarea id="focusNotes" data-id="${esc(id)}" maxlength="5000" placeholder="Keep your thoughts close to the work…">${esc(e.focusNotes || "")}</textarea></label><small id="focusSaved">Notes save when you leave the field.</small></section>`;
}
IntelligenceService = {
  ask(question, context, state) {
    const q = question.toLowerCase(),
      ctx = entityOf(state, context),
      ids = ctx?.entities ? neighborhood(state, ctx.entities, 2) : context ? neighborhood(state, [context], 2) : new Set(entitiesOf(state).map(e => e.id)),
      scope = entitiesOf(state).filter(e => ids.has(e.id));
    let entities = [],
      answer = "";
    const actions = [];
    if (/block|bloque|attention|aten/.test(q)) {
      entities = scope.filter(e => e.type === "task" && e.status === "Blocked");
      const overdue = scope.filter(e => e.type === "task" && e.status !== "Done" && e.dueDate && Date.parse(e.dueDate + "T23:59:59") < Date.now());
      answer = `${ctx ? entityName(ctx) + ": " : ""}${entities.length} blocked tasks and ${overdue.length} overdue tasks need review.`;
      if (!entities.length) entities = overdue;
      actions.push({
        label: "View blockers in Core",
        action: "pulse-context",
        id: entities[0]?.id || context || "project_0"
      });
    } else if (/neglect|inativ|parad/.test(q)) {
      entities = scope.filter(e => e.type === "project" && Date.now() - Date.parse(e.updatedAt) > 7 * 864e5);
      answer = `${entities.length} projects have no direct update in the last 7 days.`;
    } else if (/goal|meta|risk|risco/.test(q)) {
      entities = scope.filter(e => e.type === "goal");
      answer = entities.map(g => `${entityName(g)}: ${HealthService.goalHealth(state, g.id).label} (${HealthService.goalHealth(state, g.id).score}/100), ${g.progress}% progress`).join(". ") || "No goals in this context.";
      if (context) actions.push({
        label: "Connect a goal",
        action: "connect",
        id: context
      });
    } else if (/week|today|changed|hoje|semana|mud/.test(q)) {
      const days = /today|hoje/.test(q) ? 1 : 7,
        ev = state.events.filter(e => ids.has(e.entityId) && Date.now() - Date.parse(e.timestamp) < days * 864e5);
      answer = `${ev.length} recorded changes in ${days} days. ` + ev.slice(0, 4).map(e => e.description).join(". ");
      entities = [...new Set(ev.map(e => e.entityId))].map(id => entityOf(state, id)).filter(Boolean);
    } else if (/decision|decis/.test(q)) {
      entities = scope.filter(e => e.type === "decision" && e.status === "Active");
      answer = `${entities.length} active decisions in this context. Review their reasons and dependencies.`;
    } else if (/project|projeto/.test(q)) {
      entities = scope.filter(e => e.type === "project");
      answer = entities.map(p => `${p.name}: ${HealthService.projectHealth(state, p.id).label}, ${progressOf(state, p.id)}% complete`).join(". ");
    } else {
      answer = "I can inspect blockers, goals, project health, decisions, neglected projects and recent changes. All answers use local rules.";
    }
    const project = ctx?.type === "project" ? ctx : scope.find(e => e.type === "project");
    if (project) {
      actions.push({
        label: "Open project",
        action: "deep-open",
        id: project.id
      }, {
        label: "Run simulation",
        action: "simulate-entity",
        id: project.id
      });
    }
    return {
      answer,
      entities: entities.slice(0, 8),
      actions,
      insights: entities.slice(0, 3).map(e => ({
        entityId: e.id,
        connections: relationsOf(state, e.id).length
      }))
    };
  }
};
let intelligenceContext = null;
aiPanel = function () {
  intelligenceContext = currentContext();
  const ctx = entityOf(viewState(), intelligenceContext);
  modal("✦ Nolvya Intelligence", `<span class="eyebrow green">LOCAL INTELLIGENCE</span><p style="margin:14px 0">${ctx ? "Context: " + esc(entityName(ctx)) : t("world")}</p><small>Rule-based context engine · no external model</small><form id="aiForm" style="margin-top:18px"><label>Your question<input id="aiQuestion" name="question" required maxlength="500" placeholder="What needs attention?"></label><button class="primary">Think</button></form><div class="tabs">${["What needs attention?", "What changed this week?", "Which goals are at risk?", "Review decisions"].map(q => `<button data-action="ai-suggestion" data-value="${q}">${q}</button>`).join("")}</div><div id="aiAnswer" aria-live="polite"></div>`);
};
answerAI = function (q) {
  const result = IntelligenceService.ask(q, intelligenceContext, viewState());
  $("#aiAnswer").innerHTML = `<section class="panel" style="margin-top:18px"><p>${esc(result.answer)}</p>${result.entities.map(entityRow).join("")}<div class="row wrap" style="margin-top:18px">${result.actions.map(a => button(a.label, a.action, "", a.id)).join("")}</div></section>`;
};
let settingsCategory = "Appearance";
const oldSettingsPage = settingsPage;
settingsPage = function () {
  const s = AppState.settings,
    category = settingsCategory;
  const setting = (key, label, options) => `<label>${label}<select data-setting="${key}">${options.map(o => {
    const value = typeof o === "string" ? o : o.value,
      label = typeof o === "string" ? o : o.label;
    return `<option value="${esc(value)}" ${s[key] === value ? "selected" : ""}>${esc(label)}</option>`;
  }).join("")}</select></label>`;
  let body = "";
  if (category === "Appearance") body = `<div class="settings-grid">${setting("theme", "Theme", ["Dark", "Black", "System"])}${setting("accent", "Accent", [{
    value: "Green",
    label: "Nolvya Green"
  }, {
    value: "Blue",
    label: "Electric Blue"
  }, {
    value: "Violet",
    label: "Violet"
  }])}${setting("density", "Density", ["Comfortable", "Compact"])}${setting("language", t("language"), [{
    value: "en",
    label: "English"
  }, {
    value: "pt-BR",
    label: "Português (Brasil)"
  }])}</div><p class="meta">Navigation, command categories and key workspace controls are localized. Some detailed views remain in English in this frontend edition.</p>`;
  if (category === "Workspace") body = `<div class="settings-row"><div><h3>Identity</h3><p>Update your name, username and bio.</p></div>${button("Edit identity", "edit-profile")}</div><div class="settings-row"><div><h3>Onboarding</h3><p>Revisit the first constellation without removing your work.</p></div>${button("Restart onboarding", "restart-onboarding")}</div><div class="settings-row"><h3>Archived entities</h3>${button("Manage archive", "archive-manager")}</div>`;
  if (category === "Data") body = `<div class="settings-row"><div><h3>${t("settings.export")}</h3><p>Includes entities, relationships, visual flows and reconstructible history.</p></div>${button("Export JSON", "export")}</div><div class="settings-row"><div><h3>${t("settings.importWs")}</h3><p>Phase 1 and Phase 2 exports are validated before confirmation.</p></div><label>JSON file<input id="importPicker" type="file" accept=".json,application/json"></label></div><div class="settings-row"><div><h3>${t("settings.resetDemo")}</h3><p>Replaces local data and starts a fresh history baseline.</p></div>${button("Reset", "reset", "danger")}</div><p class="meta" style="margin-top:22px">History begins ${dateText(AppState.history.baselineAt)} · ${AppState.history.changes.length} recorded changes. Export backups regularly; browser storage is finite.</p>`;
  if (category === "Accessibility") body = `<div class="settings-row"><h3>Reduced motion</h3>${button(s.reducedMotion ? "Enabled" : "Disabled", "motion")}</div><div class="settings-row"><h3>High contrast</h3>${button(s.highContrast ? "Enabled" : "Disabled", "contrast-toggle")}</div><p class="meta" style="margin-top:20px">System reduced-motion preferences are always respected. Graph nodes support Tab, Enter and Space. Flow connections also have form controls.</p>`;
  if (category === "Shortcuts") body = button("View all shortcuts", "shortcuts");
  if (category === "About") body = `<h2>Nolvya One · Experience & Intelligence</h2><p style="margin-top:16px">Frontend edition 2.0. One file. Local data. Contextual intelligence.</p><p class="meta" style="margin-top:16px">No backend, public identity publishing, external AI, real authentication or file uploads. Entity links resolve only where the matching workspace data exists. System theme follows your system preference with a softer dark palette when light mode is selected.</p>`;
  return head("YOUR WORLD, YOUR PREFERENCES", t("settings")) + `<div class="tabs">${["Appearance", "Workspace", "Data", "Accessibility", "Shortcuts", "About"].map(c => `<button data-action="settings-category" data-value="${c}" class="${c === category ? "selected" : ""}">${t(c.toLowerCase())}</button>`).join("")}</div><section class="panel" style="max-width:950px">${body}</section>`;
};
function entityPage(id) {
  const e = entityOf(viewState(), id);
  if (!e) return missingPage();
  return head(e.type.toUpperCase(), esc(entityName(e)), esc(e.description || e.context || ""), button("Inspect", "inspect", "", id) + button("Focus in Core", "focus", "", id) + button("Copy Link", "copy-link", "", id)) + `<div class="panel"><div class="row wrap">${badge(labelStatus(e.status))}${badge(ambientContext(e, viewState()))}${!HistoricalState && ["project", "goal"].includes(e.type) ? button(t("focus"), "start-focus", "", id) : ""}</div><p style="margin-top:20px">${esc(insight(e))}</p></div>${graphMarkup("entityGraph", true)}`;
}
render = function () {
  clearTimeout(graphSearchTimer);
  routeCleanup();
  routeCleanup = () => {};
  clearTimeout(simulationTimer);
  const {
    page: r,
    id
  } = routeInfo();
  if (HistoricalState && !["core", "timeline", "entity", "goals"].includes(r)) {
    HistoricalState = null;
    historicalAt = null;
    toast("Returned to Present", "info");
  }
  if (r === "projects") projectId = id || null;else projectId = null;
  if (r === "core" && id) {
    graphFocus = id;
    worldMode = false;
  }
  if (r === "flow" && id && flowDraft?.id !== id) flowDraft = clone(AppState.flows.find(f => f.id === id) || null);
  document.body.classList.toggle("focus-active", r === "focus");
  renderShell();
  let content;
  if (r === "constellations" && id) content = constellationWorld(id);else if (["entity", "goals"].includes(r) && id) content = entityPage(id);else if (r === "flow" && id) content = flowDraft ? flowEditorPage() : missingPage();else if (r === "focus" && id) content = focusPage(id);else if (r === "projects" && id && !getEntity(id)) content = missingPage();else content = ({
    home: homePage,
    core: corePage,
    pulse: pulsePage,
    constellations: constellationsPage,
    projects: projectsPage,
    timeline: timelinePage,
    simulation: simulationPage,
    flow: flowPage,
    vault: vaultPage,
    identity: identityPage,
    settings: settingsPage
  }[r] || missingPage)();
  $("#main").innerHTML = content;
  if (r === "home") initGraph("worldGraph", {
    world: true,
    layer: homeLayer
  });
  if (r === "core") initGraph("coreGraph", {
    focus: graphFocus,
    world: worldMode,
    depth: coreDepth,
    filter: graphFilter,
    query: graphQuery
  });
  if (r === "projects" && id && ["Connections", "Dependency Map"].includes(projectTab)) initGraph(projectTab === "Connections" ? "projectGraph" : "dependencyGraph", {
    focus: id,
    depth: projectTab === "Dependency Map" ? 3 : coreDepth
  });
  if (r === "constellations" && id) initGraph("constellationGraph", {
    scope: id,
    depth: 1
  });
  if (["entity", "goals"].includes(r) && id) initGraph("entityGraph", {
    focus: id,
    depth: 1
  });
  if (r === "timeline") updateTimeMachine(historyRevision);
  if (r === "vault") initDropzone();
  if (r === "projects" && taskView === "Kanban") initKanban();
  if (r === "simulation" && ScenarioState) drawScenario();
  if (r === "flow" && id && flowDraft) initFlowCanvas();
  if (pendingPropagation && Date.now() - pendingPropagation.at < 1800 && !HistoricalState) {
    const pending = pendingPropagation;
    requestAnimationFrame(() => {
      for (const g of graphInstances.values()) g.propagate?.(pending.id);
    });
  }
  if (id && entityOf(AppState, id) && !HistoricalState) trackVisit(id);
  if (HistoricalState) {
    const banner = document.createElement("div");
    banner.className = "snapshot-banner";
    banner.innerHTML = `<span>TIME MACHINE · ${esc(dateText(historicalAt))} · Read only</span>${button(t("present"), "present", "primary")}`;
    $("#main").prepend(banner);
  }
};
async function copyEntityLink(id) {
  const url = location.href.split("#")[0] + "#/" + entityRoute(id);
  try {
    await navigator.clipboard.writeText(url);
    toast("Entity link copied. Matching workspace data is required.", "info");
  } catch {
    modal("Copy entity link", `<label>Local workspace link<input id="copyLinkField" readonly value="${esc(url)}"></label><p class="meta">This link opens the entity only in a browser that has the matching workspace data. It does not publish your information.</p>`);
    $("#copyLinkField").select();
  }
}
function returnPresent() {
  HistoricalState = null;
  historicalAt = null;
  closeInspector();
  Router.navigate("core");
  render();
}
const mutatingActions = new Set(["create", "create-type", "new-project", "new-task", "new-goal", "new-decision", "new-file", "edit", "connect", "unlink", "archive", "confirm-archive", "restore", "toggle-task", "new-const", "edit-const", "new-flow", "edit-flow", "toggle-flow", "edit-profile", "confirm-reset", "onboard-finish", "favorite", "pin", "quick-capture", "start-focus"]);
document.addEventListener("click", e => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const a = el.dataset.action,
    id = el.dataset.id,
    v = el.dataset.value;
  const handled = new Set(["deep-open", "project-open", "open", "all-projects", "project-list", "search-open", "const-inspect", "world-layer", "world-view", "depth", "pulse-context", "favorite", "pin", "copy-link", "think2", "inspector2-tab", "think", "const-focus", "time-view", "present", "time-compare", "scenario-reset", "scenario-resolve", "scenario-complete", "scenario-pause", "scenario-dependency", "simulate-entity", "dependency-tab", "project-overview", "quick-capture", "choose-focus", "start-focus", "end-focus", "shortcuts", "density-toggle", "contrast-toggle", "settings-category", "exit-flow", "flow-add", "flow-edit-node", "flow-remove-node", "flow-connect-form", "flow-edges", "flow-unlink", "validate-flow", "test-flow", "save-flow", "flow-zoom-in", "flow-zoom-out", "flow-fit", "toggle-flow"]);
  if (HistoricalState && mutatingActions.has(a)) {
    e.preventDefault();
    e.stopImmediatePropagation();
    toast("This snapshot is read-only. Return to Present to make changes.", "info");
    return;
  }
  if (!handled.has(a)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  try {
    switch (a) {
      case "project-open":
      case "open":
      case "deep-open":
      case "search-open":
      case "const-inspect":
        closeModal();
        trackVisit(id);
        Router.navigate(entityRoute(id));
        break;
      case "all-projects":
      case "project-list":
        projectId = null;
        contextPath = [];
        Router.navigate("projects");
        break;
      case "world-layer":
        homeLayer = v;
        $$(".world-layers button").forEach(b => b.classList.toggle("selected", b.dataset.value === v));
        graphInstances.get("worldGraph")?.update({
          layer: v
        });
        break;
      case "world-view":
        graphFocus = null;
        worldMode = true;
        graphFilter = "all";
        graphQuery = "";
        if (Router.currentRoute() === "core") {
          history.replaceState(null, "", "#/core");
          graphInstances.get("coreGraph")?.update({
            focus: null,
            scope: null,
            world: true,
            query: "",
            filter: "all"
          });
          $("#graphSearch").value = "";
          $("#graphType").value = "all";
        } else Router.navigate("core");
        break;
      case "depth":
        coreDepth = +v;
        $$('[data-action="depth"]').forEach(b => b.classList.toggle("selected", +b.dataset.value === coreDepth));
        graphInstances.get("coreGraph")?.update({
          depth: coreDepth
        });
        break;
      case "pulse-context":
        coreDepth = 3;
        closeModal();
        focusEntity(id);
        setTimeout(() => graphInstances.get("coreGraph")?.propagate(id), 580);
        break;
      case "favorite":
      case "pin":
        {
          const entity = entityOf(AppState, id);
          if (!entity) break;
          const key = a === "favorite" ? "favorite" : "pinned";
          if (entity.type) EntityService.update(id, {
            [key]: !entity[key]
          });else {
            entity[key] = !entity[key];
            StorageService.save();
          }
          const selected = selectedId;
          render();
          if (selected) openInspector(selected);
          toast(entity[key] ? a === "favorite" ? "Added to favorites" : "Pinned to Home" : "Removed");
          break;
        }
      case "copy-link":
        copyEntityLink(id);
        break;
      case "think":
      case "think2":
        inspectorTab = "Insights";
        openInspector(id);
        break;
      case "inspector2-tab":
        inspectorTab = v;
        openInspector(selectedId);
        break;
      case "const-focus":
        coreDepth = 1;
        graphFocus = id;
        worldMode = false;
        Router.navigate("core/" + encodeURIComponent(id));
        break;
      case "time-view":
        HistoricalState = HistoryService.reconstruct(historyRevision);
        historicalAt = snapshotTime(historyRevision);
        graphFocus = null;
        worldMode = true;
        Router.navigate("core");
        break;
      case "present":
        returnPresent();
        break;
      case "time-compare":
        compareHistory();
        break;
      case "dependency-tab":
        projectTab = "Dependency Map";
        render();
        break;
      case "project-overview":
        projectTab = "Overview";
        render();
        break;
      case "scenario-reset":
        ScenarioState = clone(scenarioBase);
        scenarioCapacity = 1;
        drawScenario();
        break;
      case "scenario-resolve":
      case "scenario-complete":
      case "scenario-pause":
        {
          const task = entityOf(ScenarioState, id);
          if (a === "scenario-resolve") task.status = "Planned";
          if (a === "scenario-complete") {
            task.status = "Done";
            task.paused = false;
          }
          if (a === "scenario-pause") task.paused = !task.paused;
          closeModal();
          drawScenario();
          break;
        }
      case "scenario-dependency":
        scenarioDependency();
        break;
      case "simulate-entity":
        {
          const entity = getEntity(id);
          const p = entity?.type === "project" ? entity : linksOf(AppState, id).find(e => e.type === "project") || AppState.projects[0];
          if (!p) throw Error("Create a project first");
          SimulationService.startScenario(p.id, "Explore " + entityName(p), 30);
          closeModal();
          Router.navigate("simulation");
          break;
        }
      case "quick-capture":
        quickCapture();
        break;
      case "choose-focus":
        chooseFocus();
        break;
      case "start-focus":
        startFocus(id);
        break;
      case "end-focus":
        focusSession = null;
        Router.navigate(entityRoute(id));
        break;
      case "shortcuts":
        shortcutOverlay();
        break;
      case "density-toggle":
        AppState.settings.density = AppState.settings.density === "Compact" ? "Comfortable" : "Compact";
        StorageService.save();
        closeModal();
        render();
        break;
      case "contrast-toggle":
        AppState.settings.highContrast = !AppState.settings.highContrast;
        StorageService.save();
        render();
        break;
      case "settings-category":
        settingsCategory = v;
        render();
        break;
      case "exit-flow":
        flowDraft = null;
        Router.navigate("flow");
        break;
      case "flow-add":
        {
          const type = id;
          flowDraft.graph.nodes.push({
            id: generateId("flownode"),
            type,
            label: type[0].toUpperCase() + type.slice(1),
            value: type === "trigger" ? "task_blocked" : type === "condition" ? "High" : "pulse",
            importance: "Low",
            x: 200 + Math.random() * 100,
            y: 100 + Math.random() * 250
          });
          flowCanvasAPI.draw();
          break;
        }
      case "flow-edit-node":
        editFlowNode(id);
        break;
      case "flow-remove-node":
        flowDraft.graph.nodes = flowDraft.graph.nodes.filter(n => n.id !== id);
        flowDraft.graph.edges = flowDraft.graph.edges.filter(e => e.source !== id && e.target !== id);
        closeModal();
        flowCanvasAPI.draw();
        break;
      case "flow-connect-form":
        flowConnectForm();
        break;
      case "flow-edges":
        modal("Flow connections", flowDraft.graph.edges.map(e => `<div class="row between health-factor"><span>${esc(flowDraft.graph.nodes.find(n => n.id === e.source)?.label)} · ${esc(e.port.toUpperCase())} → ${esc(flowDraft.graph.nodes.find(n => n.id === e.target)?.label)}</span>${button("Remove", "flow-unlink", "danger", e.id)}</div>`).join("") || "<p>No connections.</p>");
        break;
      case "flow-unlink":
        flowDraft.graph.edges = flowDraft.graph.edges.filter(e => e.id !== id);
        closeModal();
        flowCanvasAPI.draw();
        break;
      case "validate-flow":
        {
          const errors = validateFlow(flowDraft.graph);
          $("#flowValidation").innerHTML = `<div class="panel" style="margin-top:18px">${errors.length ? errors.map(x => "<p>" + esc(x) + "</p>").join("") : '<span class="green">Valid flow · all branches reach an action.</span>'}</div>`;
          break;
        }
      case "test-flow":
        testFlowModal();
        break;
      case "save-flow":
        saveFlow();
        break;
      case "flow-zoom-in":
        flowCanvasAPI.zoom(1.2);
        break;
      case "flow-zoom-out":
        flowCanvasAPI.zoom(0.8);
        break;
      case "flow-fit":
        flowCanvasAPI.fit();
        break;
      case "toggle-flow":
        {
          const f = AppState.flows.find(f => f.id === id),
            errors = validateFlow(f.graph);
          if (!f.enabled && errors.length) throw Error(errors[0]);
          f.enabled = !f.enabled;
          EventService.emit("flow_updated", null, f.name + (f.enabled ? " activated" : " paused"));
          render();
          break;
        }
    }
  } catch (err) {
    toast(err.message, "error");
  }
}, true);
document.addEventListener("submit", e => {
  const form = e.target;
  if (HistoricalState && form.id !== "aiForm") {
    e.preventDefault();
    e.stopImmediatePropagation();
    toast("Historical snapshot is read-only.", "info");
    return;
  }
  if (!["quickCaptureForm", "labForm", "scenarioDependencyForm", "flowNodeForm", "flowConnectForm", "testFlowForm"].includes(form.id)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  try {
    const d = Object.fromEntries(new FormData(form));
    switch (form.id) {
      case "quickCaptureForm":
        saveCapture(form);
        break;
      case "labForm":
        SimulationService.startScenario(d.project, d.scenario, +d.days);
        drawScenario();
        break;
      case "scenarioDependencyForm":
        if (d.source === d.target) throw Error("Choose two different entities");
        if (ScenarioState.relationships.some(r => r.source === d.source && r.target === d.target && r.type === d.type)) throw Error("Dependency already exists");
        ScenarioState.relationships.push({
          id: generateId("scenario_rel"),
          ...d,
          createdAt: dateAgo()
        });
        closeModal();
        drawScenario();
        break;
      case "flowNodeForm":
        Object.assign(flowDraft.graph.nodes.find(n => n.id === form.dataset.id), d);
        closeModal();
        flowCanvasAPI.draw();
        break;
      case "flowConnectForm":
        connectFlowNodes(d.source, d.target, d.port);
        closeModal();
        flowCanvasAPI.draw();
        break;
      case "testFlowForm":
        {
          const result = evaluateFlow(flowDraft.graph, d.type, {
            priority: d.priority
          });
          closeModal();
          $("#flowTestResult").innerHTML = `<section class="panel" style="margin-top:20px"><h3>Test result · no changes saved</h3>${result.errors.length ? result.errors.map(x => "<p>" + esc(x) + "</p>").join("") : result.trace.map((x, i) => `<div class="health-factor"><span class="green">${i + 1}.</span> ${esc(x.message)}</div>`).join("")}</section>`;
          break;
        }
    }
  } catch (err) {
    toast(err.message, "error");
  }
}, true);
document.addEventListener("change", e => {
  const el = e.target;
  if (HistoricalState && (el.dataset.taskStatus || el.dataset.setting || el.id === "filePicker" || el.id === "importPicker")) {
    e.stopImmediatePropagation();
    render();
    return;
  }
  if (el.dataset.setting) {
    AppState.settings[el.dataset.setting] = el.value;
    StorageService.save();
    render();
  }
  if (el.id === "scenarioCapacity") {
    scenarioCapacity = Math.max(0, Math.min(30, Number(el.value) || 0));
    drawScenario();
  }
  if (el.id === "scenarioDeadline") {
    entityOf(ScenarioState, scenarioProject).deadline = el.value;
    drawScenario();
  }
  if (el.id === "flowName" && flowDraft) flowDraft.name = el.value;
  if (el.id === "flowEnabled" && flowDraft) flowDraft.enabled = el.checked;
  if (el.id === "focusNotes") {
    EntityService.update(el.dataset.id, {
      focusNotes: el.value
    });
    $("#focusSaved").textContent = "Notes saved locally.";
  }
  if (el.id === "graphType") {
    e.stopImmediatePropagation();
    graphFilter = el.value;
    graphInstances.get("coreGraph")?.update({
      filter: graphFilter
    });
  }
}, true);
document.addEventListener("input", e => {
  if (e.target.id === "historySlider") updateTimeMachine(+e.target.value);
  if (e.target.id === "graphSearch") {
    e.stopImmediatePropagation();
    graphQuery = e.target.value;
    clearTimeout(graphSearchTimer);
    graphSearchTimer = setTimeout(() => graphInstances.get("coreGraph")?.update({
      query: graphQuery
    }), 130);
  }
}, true);
document.addEventListener("keydown", e => {
  const editable = e.target.closest('input,textarea,select,[contenteditable="true"],[contenteditable=""]');
  if (editable) {
    if ((e.ctrlKey || e.metaKey) && ["k", "n"].includes(e.key.toLowerCase())) e.stopImmediatePropagation();
    return;
  }
  if ($(".modal") || $("#welcomeRoot").children.length) return;
  let action = null;
  const key = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && key === "n") action = quickCapture;else if (e.ctrlKey || e.metaKey) {
    if (key === "k") action = searchModal;else return;
  } else if (e.key === "?") action = shortcutOverlay;else if (e.key === "/") action = searchModal;else if (!e.altKey && !e.shiftKey) {
    if (key === "n") action = () => document.querySelector('[data-action="create"]').click();
    if (key === "p") action = () => Router.navigate("projects");
    if (key === "g") action = () => Router.navigate("core");
    if (key === "t") action = () => Router.navigate("timeline");
  }
  if (action) {
    e.preventDefault();
    e.stopImmediatePropagation();
    action();
  }
}, true);


/* NOLVYA 2.6 — product polish: Portuguese-first, bills/reminders, responsive constellations */
i18n.en.nav.bills = "Bills";
i18n["pt-BR"].nav.bills = "Contas";
i18n.en.bills = {
  title: "Bills & reminders", eyebrow: "FINANCIAL REMINDERS", subtitle: "Keep upcoming payments visible and under control.",
  add: "Add bill", open: "Open", paid: "Paid", overdue: "Overdue", soon: "Due soon", upcoming: "Upcoming",
  due7: "Due in 7 days", totalOpen: "Open total", overdueTotal: "Overdue total", next: "Next payment",
  name: "Bill name", amount: "Amount", currency: "Currency", dueDate: "Due date", reminder: "Reminder",
  reminderDays: "Notify me this many days before", reminderTime: "Reminder time", browserNotify: "Browser notification",
  notes: "Notes", markPaid: "Mark as paid", reopen: "Reopen", edit: "Edit", delete: "Delete", notifications: "Notifications",
  enableNotifications: "Enable browser notifications", notificationsOn: "Browser notifications enabled", notificationsOff: "Browser notifications are not enabled",
  localNotice: "Reminders always appear inside Nolvya. Browser notifications work while the app is open or when you return to it.",
  empty: "No bills yet. Add your first payment to create a reminder.", all: "All", openFilter: "Open", paidFilter: "Paid",
  save: "Save bill", deleteConfirm: "Delete this bill?", deleteText: "This removes the reminder from this workspace.",
  paidToast: "Bill marked as paid", savedToast: "Bill saved", deletedToast: "Bill removed", permissionDenied: "Notification permission was not granted.",
  notificationTitle: "Payment reminder", today: "Due today", days: "days", day: "day"
};
i18n["pt-BR"].bills = {
  title: "Contas e avisos", eyebrow: "AVISOS FINANCEIROS", subtitle: "Mantenha pagamentos próximos visíveis e sob controle.",
  add: "Adicionar conta", open: "Em aberto", paid: "Paga", overdue: "Vencida", soon: "Vence em breve", upcoming: "Próxima",
  due7: "Vencem em 7 dias", totalOpen: "Total em aberto", overdueTotal: "Total vencido", next: "Próximo pagamento",
  name: "Nome da conta", amount: "Valor", currency: "Moeda", dueDate: "Data de vencimento", reminder: "Aviso",
  reminderDays: "Avisar com esta antecedência (dias)", reminderTime: "Horário do aviso", browserNotify: "Notificação do navegador",
  notes: "Observações", markPaid: "Marcar como paga", reopen: "Reabrir", edit: "Editar", delete: "Excluir", notifications: "Notificações",
  enableNotifications: "Ativar notificações do navegador", notificationsOn: "Notificações do navegador ativadas", notificationsOff: "Notificações do navegador ainda não estão ativadas",
  localNotice: "Os avisos sempre aparecem dentro da Nolvya. As notificações do navegador funcionam enquanto o app estiver aberto ou quando você voltar a acessá-lo.",
  empty: "Nenhuma conta cadastrada. Adicione seu primeiro pagamento para criar um aviso.", all: "Todas", openFilter: "Em aberto", paidFilter: "Pagas",
  save: "Salvar conta", deleteConfirm: "Excluir esta conta?", deleteText: "Isso remove o aviso deste espaço de trabalho.",
  paidToast: "Conta marcada como paga", savedToast: "Conta salva", deletedToast: "Conta removida", permissionDenied: "A permissão para notificações não foi concedida.",
  notificationTitle: "Lembrete de pagamento", today: "Vence hoje", days: "dias", day: "dia"
};


Object.assign(i18n.en, { world:"Your digital world", capture:"Quick Capture", pinned:"Pinned", present:"Return to Present", language:"Language", actions:"Actions", navigation:"Navigation", entities:"Entities", recent:"Recently viewed", save:"Save", search:"Search", shortcuts:"Shortcuts", focus:"Start focus session", constellations:"Constellations", days:"days" });
Object.assign(i18n["pt-BR"], { world:"Seu mundo digital", capture:"Captura rápida", pinned:"Fixados", present:"Voltar ao presente", language:"Idioma", actions:"Ações", navigation:"Navegação", entities:"Entidades", recent:"Vistos recentemente", save:"Salvar", search:"Pesquisar", shortcuts:"Atalhos", focus:"Iniciar sessão de foco", constellations:"Constelações", days:"dias" });

paths.bills = "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2V3z M8 8h8 M8 12h8 M8 16h5";
if (!routes.includes("bills")) routes.splice(routes.indexOf("timeline"), 0, "bills");

const _migrateToCurrent26 = MigrationService.migrateToCurrent;
MigrationService.migrateToCurrent = function(data) {
  const out = _migrateToCurrent26(data);
  out.bills = Array.isArray(out.bills) ? out.bills : [];
  out.settings = out.settings || {};
  if (out.settings.language === "Português (Brasil)") out.settings.language = "pt-BR";
  if (!out.settings.localeInitialized) {
    out.settings.language = "pt-BR";
    out.settings.localeInitialized = true;
  }
  return out;
};

function billLocale() { return currentLocale() === "pt-BR" ? "pt-BR" : "en-US"; }
function billMoney(bill) {
  const currency = bill.currency || "BRL";
  try { return new Intl.NumberFormat(billLocale(), { style:"currency", currency }).format(Number(bill.amount)||0); }
  catch { return `${currency} ${(Number(bill.amount)||0).toFixed(2)}`; }
}
function billGroupTotal(list) {
  const groups=new Map();
  for(const b of list){const c=b.currency||"BRL";groups.set(c,(groups.get(c)||0)+(Number(b.amount)||0));}
  if(!groups.size)return new Intl.NumberFormat(billLocale(),{style:"currency",currency:"BRL"}).format(0);
  return [...groups.entries()].map(([currency,total])=>{try{return new Intl.NumberFormat(billLocale(),{style:"currency",currency}).format(total);}catch{return `${currency} ${total.toFixed(2)}`;}}).join(" · ");
}
function localDateValue(v) {
  if (!v) return "";
  const d = new Date(v + "T12:00:00");
  return Number.isFinite(d.getTime()) ? d.toLocaleDateString(billLocale(), { day:"2-digit", month:"short", year:"numeric" }) : v;
}
function billDayDiff(bill, now = new Date()) {
  const due = new Date((bill.dueDate || "") + "T23:59:59");
  if (!Number.isFinite(due.getTime())) return Infinity;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  return Math.round((dueStart - start) / 864e5);
}
function billState(bill) {
  if (bill.paid) return "paid";
  const diff = billDayDiff(bill);
  if (diff < 0) return "overdue";
  if (diff <= Math.max(1, Number(bill.reminderDays ?? 3))) return "soon";
  return "open";
}
function billStatusLabel(bill) {
  const st = billState(bill);
  return st === "paid" ? t("bills.paid") : st === "overdue" ? t("bills.overdue") : st === "soon" ? t("bills.soon") : t("bills.open");
}
function normalizeBills() {
  AppState.bills = Array.isArray(AppState.bills) ? AppState.bills : [];
  AppState.bills = AppState.bills.map(b => ({
    currency:"BRL", reminderDays:3, reminderTime:"09:00", notify:true, paid:false, notes:"", createdAt:dateAgo(), updatedAt:dateAgo(), ...b
  }));
}
// normalizeBills() will be called during initialization
let billFilter = "open";

function billMetrics() {
  const open = AppState.bills.filter(b => !b.paid);
  const overdue = open.filter(b => billState(b) === "overdue");
  const due7 = open.filter(b => { const d=billDayDiff(b); return d>=0 && d<=7; });
  const next = open.slice().sort((a,b)=>(a.dueDate||"").localeCompare(b.dueDate||""))[0] || null;
  return {
    open, overdue, due7, next,
    openTotal: open.reduce((a,b)=>a+(Number(b.amount)||0),0),
    overdueTotal: overdue.reduce((a,b)=>a+(Number(b.amount)||0),0)
  };
}
function billsPage() {
  const m = billMetrics();
  const visible = AppState.bills.filter(b => billFilter === "all" || billFilter === "paid" ? (billFilter === "all" ? true : !!b.paid) : !b.paid)
    .sort((a,b)=> (a.paid-b.paid) || (a.dueDate||"").localeCompare(b.dueDate||""));
  const permission = typeof Notification === "undefined" ? "unsupported" : Notification.permission;
  const notifyText = permission === "granted" ? t("bills.notificationsOn") : t("bills.notificationsOff");
  const nextText = m.next ? `${localDateValue(m.next.dueDate)} · ${billMoney(m.next)}` : "—";
  return head(t("bills.eyebrow"), t("bills.title"), t("bills.subtitle"), button("+ " + t("bills.add"), "new-bill", "primary") + (permission !== "granted" ? button(t("bills.enableNotifications"), "bill-notify") : "")) + `
    <div class="bill-dashboard">
      <div class="bill-summary-grid">
        <div class="bill-summary-card"><small>${t("bills.totalOpen")}</small><strong>${billGroupTotal(m.open)}</strong><span class="meta">${m.open.length} ${t("bills.open").toLowerCase()}</span></div>
        <div class="bill-summary-card"><small>${t("bills.due7")}</small><strong>${m.due7.length}</strong><span class="meta">${m.due7.length ? billGroupTotal(m.due7) : "—"}</span></div>
        <div class="bill-summary-card"><small>${t("bills.overdueTotal")}</small><strong style="color:${m.overdue.length?'var(--red)':'var(--green)'}">${billGroupTotal(m.overdue)}</strong><span class="meta">${m.overdue.length} ${t("bills.overdue").toLowerCase()}</span></div>
        <div class="bill-summary-card"><small>${t("bills.next")}</small><strong style="font-size:19px">${esc(nextText)}</strong><span class="meta">${m.next ? esc(m.next.title) : "—"}</span></div>
      </div>
      <div class="notification-note row between wrap"><div><strong>${t("bills.notifications")}</strong><p style="margin-top:4px">${esc(notifyText)}</p><small>${t("bills.localNotice")}</small></div>${permission !== "granted" ? button(t("bills.enableNotifications"),"bill-notify") : ""}</div>
      <div class="row between wrap"><div class="tabs" style="margin:0">${[["open","openFilter"],["paid","paidFilter"],["all","all"]].map(([v,k])=>`<button data-action="bill-filter" data-value="${v}" class="${billFilter===v?'selected':''}">${t("bills."+k)}</button>`).join("")}</div><span class="meta">${visible.length}</span></div>
      <div class="bill-list">${visible.map(billCard).join("") || `<div class="empty">${t("bills.empty")}</div>`}</div>
    </div>`;
}
function billCard(bill) {
  const state = billState(bill);
  const diff = billDayDiff(bill);
  const dueHint = bill.paid ? (bill.paidAt ? `${currentLocale()==="pt-BR"?"Pago em":"Paid on"} ${dateText(bill.paidAt)}` : "") : diff === 0 ? t("bills.today") : diff < 0 ? `${Math.abs(diff)} ${Math.abs(diff)===1?t("bills.day"):t("bills.days")} · ${t("bills.overdue")}` : `${diff} ${diff===1?t("bills.day"):t("bills.days")}`;
  return `<article class="bill-card ${state}">
    <div><div class="row wrap"><span class="bill-status ${state}">${billStatusLabel(bill)}</span><span class="meta">${esc(dueHint)}</span></div><h3 style="margin:10px 0 4px;font-size:17px">${esc(bill.title)}</h3><div class="bill-amount">${esc(billMoney(bill))}</div><div class="bill-meta"><span class="meta">${t("bills.dueDate")}: <strong>${esc(localDateValue(bill.dueDate))}</strong></span><span class="meta">${t("bills.reminder")}: ${Number(bill.reminderDays||0)} ${t("bills.days")} · ${esc(bill.reminderTime||"09:00")}</span>${bill.notify?`<span class="meta">● ${t("bills.browserNotify")}</span>`:""}</div>${bill.notes?`<p style="margin-top:10px">${esc(bill.notes)}</p>`:""}</div>
    <div class="bill-actions">${button(bill.paid?t("bills.reopen"):t("bills.markPaid"),"bill-toggle-paid","",bill.id)}${button(t("bills.edit"),"edit-bill","",bill.id)}${button(t("bills.delete"),"delete-bill","danger",bill.id)}</div>
  </article>`;
}
function billModal(id) {
  const bill = AppState.bills.find(b=>b.id===id) || {title:"",amount:"",currency:"BRL",dueDate:"",reminderDays:3,reminderTime:"09:00",notify:true,notes:""};
  modal(id ? t("bills.edit") : t("bills.add"), `<form id="billForm" data-id="${esc(id||"")}"><div class="form-grid">${field("title",t("bills.name"),bill.title,"text",'required maxlength="100"')}${field("amount",t("bills.amount"),bill.amount,"number",'required min="0" step="0.01"')}${selectField("currency",t("bills.currency"),["BRL","USD","EUR"],bill.currency||"BRL")}${field("dueDate",t("bills.dueDate"),bill.dueDate,"date","required")}${field("reminderDays",t("bills.reminderDays"),bill.reminderDays,"number",'min="0" max="365"')}${field("reminderTime",t("bills.reminderTime"),bill.reminderTime||"09:00","time")}${selectField("recurrence",recurrenceLabel(),recurrenceOptions(),bill.recurrence||"none")}</div><label><input type="checkbox" name="notify" ${bill.notify!==false?'checked':''}>${t("bills.browserNotify")}</label><label>${t("bills.notes")}<textarea name="notes" maxlength="500">${esc(bill.notes||"")}</textarea></label></form>`, `<button data-action="close-modal">${t("common.cancel")}</button><button class="primary" form="billForm" type="submit">${t("bills.save")}</button>`);
}
function saveBillForm(form) {
  const data = Object.fromEntries(new FormData(form));
  const id = form.dataset.id || generateId("bill");
  const prev = AppState.bills.find(b=>b.id===id);
  const bill = {
    id, title:String(data.title||"").trim(), amount:Math.max(0,Number(data.amount)||0), currency:data.currency||"BRL", dueDate:data.dueDate,
    reminderDays:Math.max(0,Math.min(365,Number(data.reminderDays)||0)), reminderTime:data.reminderTime||"09:00", notify:form.elements.notify.checked,
    notes:String(data.notes||"").trim(), recurrence:data.recurrence||"none", paid:prev?.paid||false, paidAt:prev?.paidAt||null, createdAt:prev?.createdAt||dateAgo(), updatedAt:dateAgo(), lastNotifiedDate:prev?.lastNotifiedDate||null
  };
  if (!bill.title || !bill.dueDate) throw Error(t("errors.incomplete"));
  if (prev) Object.assign(prev,bill); else AppState.bills.push(bill);
  EventService.emit("bill_updated", null, `${bill.title} · ${billMoney(bill)}`, "Low", false);
  StorageService.save(); closeModal(); render(); toast(t("bills.savedToast")); checkBillReminders(true);
}
async function requestBillNotifications() {
  if (!("Notification" in window)) { toast(currentLocale()==="pt-BR"?"Este navegador não oferece notificações locais.":"This browser does not support local notifications.","warning"); return; }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") toast(t("bills.permissionDenied"),"warning"); else { toast(t("bills.notificationsOn")); checkBillReminders(true); render(); }
}
function checkBillReminders(force=false) {
  if (!AppState?.bills) return;
  const now = new Date();
  const today = isoOf(now);
  let dirty = false;
  for (const b of AppState.bills) {
    if (b.paid || b.notify === false || !b.dueDate) continue;
    const diff = billDayDiff(b,now);
    const days = Math.max(0,Number(b.reminderDays)||0);
    if (diff > days) continue;
    const [hh,mm] = String(b.reminderTime||"09:00").split(":").map(Number);
    const afterTime = now.getHours()>hh || (now.getHours()===hh && now.getMinutes()>=mm);
    if (!force && diff>=0 && !afterTime) continue;
    if (b.lastNotifiedDate === today && !force) continue;
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      const dueText = diff < 0 ? `${t("bills.overdue")} · ${localDateValue(b.dueDate)}` : diff===0 ? t("bills.today") : `${diff} ${diff===1?t("bills.day"):t("bills.days")}`;
      try { new Notification(t("bills.notificationTitle"), { body:`${b.title} · ${billMoney(b)} · ${dueText}`, tag:`nolvya-bill-${b.id}` }); } catch {}
      b.lastNotifiedDate = today; dirty = true;
    }
  }
  if (dirty) StorageService.save();
}
function updateBillNavBadge() {
  const count = billMetrics().overdue.length + billMetrics().due7.length;
  for (const a of $$('a[href="#/bills"]')) {
    let badgeEl = $(".bill-nav-count", a);
    if (count && !badgeEl) { badgeEl=document.createElement("span"); badgeEl.className="bill-nav-count"; a.append(badgeEl); }
    if (badgeEl) { badgeEl.textContent=String(count); badgeEl.hidden=!count; }
  }
}
function injectBillHomeSummary() {
  if (routeInfo().page !== "home") return;
  const m=billMetrics();
  if (!m.overdue.length && !m.due7.length) return;
  const main=$("#main"), anchor=$(".world-layers",main) || main.firstElementChild;
  const wrap=document.createElement("section"); wrap.className="bill-home-alert";
  const count=m.overdue.length+m.due7.length;
  wrap.innerHTML=`<div><span class="eyebrow">${t("bills.eyebrow")}</span><p style="margin-top:5px"><strong>${count}</strong> ${currentLocale()==="pt-BR"?"pagamento(s) pedem atenção nos próximos dias.":"payment(s) need attention in the next few days."}</p></div>${button(t("nav.bills"),"route","primary","bills")}`;
  anchor?.insertAdjacentElement("afterend",wrap);
}

// Preserve the visual language of the original constellation while distributing nodes more evenly.
orbit = function(c) {
  const ids=(c.entities||[]).slice(0,12), n=Math.max(ids.length,1);
  return `<svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><radialGradient id="g-${esc(c.id)}"><stop offset="0" stop-color="${c.color}" stop-opacity=".13"/><stop offset="1" stop-color="${c.color}" stop-opacity="0"/></radialGradient></defs><circle cx="240" cy="150" r="112" fill="url(#g-${esc(c.id)})"/><ellipse cx="240" cy="150" rx="168" ry="92" fill="none" stroke="${c.color}" stroke-opacity=".16" transform="rotate(-17 240 150)"/><ellipse cx="240" cy="150" rx="116" ry="116" fill="none" stroke="${c.color}" stroke-opacity=".08"/><circle cx="240" cy="150" r="30" fill="${c.color}" fill-opacity=".07" stroke="${c.color}" stroke-opacity=".65"/>${ids.map((id,i)=>{const angle=-Math.PI/2+(Math.PI*2*i/n); const scale=i%3===1?.80:i%3===2?.92:1; const x=240+Math.cos(angle)*158*scale; const y=150+Math.sin(angle)*84*scale; const r=i%4===0?8:i%2?5.5:6.5; return `<line x1="240" y1="150" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${c.color}" stroke-opacity=".17"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#111b18" stroke="${c.color}" stroke-opacity=".72"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r+6}" fill="none" stroke="${c.color}" stroke-opacity=".06"/>`;}).join("")}<text x="240" y="158" fill="${c.color}" text-anchor="middle" font-size="24">✧</text></svg>`;
};
constellationsPage = function() {
  const pt=currentLocale()==="pt-BR";
  return head(pt?"CONTEXTO EM ÓRBITA":"CONTEXT, IN ORBIT", t("nav.constellations"), pt?"Diferentes partes da sua vida. Um único universo conectado.":"Different parts of your life. One connected universe.", button(pt?"+ Nova constelação":"+ New constellation","new-const","primary")) + `<div class="const-grid">${AppState.constellations.map(c=>`<button class="panel const-card" data-action="const-open" data-id="${esc(c.id)}"><div class="orbital">${orbit(c)}</div><div class="details"><span class="eyebrow" style="color:${c.color}">${c.entities.length} ${pt?"ENTIDADES CONECTADAS":"CONNECTED ENTITIES"}</span><h2 style="margin:10px 0">${esc(c.name)}</h2><p>${esc(c.description)}</p></div></button>`).join("")}</div>`;
};


// Portuguese-first versions of the most visible world surfaces.
homePage = function() {
  const pt=currentLocale()==="pt-BR", hr=new Date().getHours();
  const greeting=pt?(hr<12?"Bom dia":hr<18?"Boa tarde":"Boa noite"):(hr<12?"Good morning":hr<18?"Good afternoon":"Good evening");
  const changed=new Set(AppState.events.filter(e=>new Date(e.timestamp).toDateString()===new Date().toDateString()&&e.entityId).map(e=>e.entityId)).size;
  const layers=[["World",pt?"Mundo":"World"],["Activity",t("home.activity")],["Goals",t("home.goals")],["Projects",t("home.projects")],["Pulse","Pulse"]];
  return head(t("home.world").toUpperCase(),`${greeting}, ${esc(AppState.user.name)}.`,pt?`Seu universo mudou em ${changed} ${changed===1?"contexto importante":"contextos importantes"} hoje.`:`Your world changed in ${changed} meaningful ${changed===1?"place":"places"} today.`,button("+ "+t("capture"),"quick-capture")) + `<div class="tabs world-layers">${layers.map(([value,label])=>`<button data-action="world-layer" data-value="${value}" class="${homeLayer===value?'selected':''}">${label}</button>`).join("")}<span class="spacer"></span><span class="meta">${AppState.constellations.length} ${pt?"mundos":"worlds"} · ${AppState.relationships.length} ${pt?"conexões":"connections"}</span></div>${graphMarkup("worldGraph",true)}<div class="row between" style="margin:30px 0 14px"><span class="eyebrow">${t("pinned")}</span><span class="meta">${pt?"Fixe qualquer item pelo Inspetor de Contexto.":"Pin anything from its context inspector."}</span></div><div class="pinned-strip">${[...allEntities(),...AppState.constellations].filter(e=>e.pinned).map(e=>button(icon(e.type||"constellations")+" "+esc(entityName(e)),"deep-open","",e.id)).join("")||`<p class="meta">${pt?"Seu próximo contexto importante pode ficar aqui.":"Your next important context belongs here."}</p>`}</div><div class="home-signals">${PulseService.getPulse().slice(0,3).map(p=>`<article><small class="eyebrow">${esc(p.label)}</small><h3>${esc(p.text)}</h3>${button(t("home.showContext"),"pulse-context","quiet",p.id)}</article>`).join("")}</div>`;
};
corePage = function() {
  const pt=currentLocale()==="pt-BR";
  return head(pt?"RELACIONAMENTOS, AGORA VISÍVEIS":"RELATIONSHIPS, MADE VISIBLE","Nolvya Core",HistoricalState?(pt?`Seu mundo em ${dateText(historicalAt)} · snapshot somente leitura`:`Your world on ${dateText(historicalAt)} · Read-only snapshot`):(pt?"Siga o contexto. Encontre o que importa.":"Follow the context. Find what matters."),HistoricalState?button(t("timeline.present"),"present","primary"):button(t("core.worldView"),"world-view")+button("+ "+(pt?"Entidade":"Entity"),"create")) + `<div class="row wrap core-controls"><label>${t("common.search")}<input id="graphSearch" value="${esc(graphQuery)}" placeholder="${pt?"Encontrar contexto…":"Find context…"}"></label><label>${t("core.type")}<select id="graphType"><option value="all">${t("core.allEntities")}</option>${types.map(x=>`<option value="${x}" ${graphFilter===x?'selected':''}>${x}</option>`).join("")}</select></label><div><small>${t("core.depth")}</small><div class="tabs" style="margin:7px 0">${[1,2,3].map(n=>`<button data-action="depth" data-value="${n}" class="${coreDepth===n?'selected':''}">${n} ${n>1?t("core.hops"):t("core.hop")}</button>`).join("")}</div></div>${graphFocus?button(t("core.clearFocus"),"world-view"):""}</div>${graphMarkup("coreGraph",true)}`;
};
pulsePage = function() {
  const pt=currentLocale()==="pt-BR";
  const filterLabels={Everything:t("pulse.everything"),Important:t("pulse.important"),Projects:t("pulse.projects"),Goals:t("pulse.goals"),Decisions:t("pulse.decisions"),Activity:t("pulse.activity")};
  const pulses=PulseService.getPulse().filter(p=>pulseFilter==="Everything"||pulseFilter==="Important"&&["High","Critical"].includes(p.importance)||p.category===pulseFilter);
  return head(pt?"O SINAL, NÃO O RUÍDO":"THE SIGNAL, NOT THE NOISE","Pulse",t("pulse.title")) + `<div class="tabs">${Object.keys(filterLabels).map(f=>`<button data-action="pulse-filter" data-value="${f}" class="${f===pulseFilter?'selected':''}">${filterLabels[f]}</button>`).join("")}</div>${pulses.map(p=>`<article class="pulse-item"><div class="type-icon">${icon("pulse")}</div><div><div class="row wrap"><span class="eyebrow">${esc(p.label)}</span>${badge(labelPriority(p.importance))}<small>${dateText(p.time)}</small></div><h3>${esc(p.text)}</h3><span class="meta">${esc(entityName(getEntity(p.id)))}</span></div>${p.id?button(t("home.showContext"),"pulse-context","",p.id):""}</article>`).join("")||`<div class="empty">${t("home.empty")}</div>`}`;
};
ambientContext = function(e,s=AppState){const pt=currentLocale()==="pt-BR"; if(e.type==="project")return `${progressOf(s,e.id)}% ${pt?"concluído":"complete"} · ${labelHealth(HealthService.projectHealth(s,e.id).label)}`; if(e.type==="goal")return `${e.progress}% · ${labelHealth(HealthService.goalHealth(s,e.id).label)}`; return `${relationsOf(s,e.id).length} ${pt?"conexões":"connections"}`;};

// Better status rendering without changing stored domain values.
taskList = function(ts) {
  const pt=currentLocale()==="pt-BR";
  return ts.map(t=>`<div class="task-row"><button class="quiet" data-action="toggle-task" data-id="${esc(t.id)}" aria-label="${t.status==="Done"?(pt?"Reabrir":"Reopen"):(pt?"Concluir":"Complete")} ${esc(entityName(t))}">${t.status==="Done"?'<span class="green">✓</span>':"○"}</button><button class="title quiet" style="text-align:left" data-action="inspect" data-id="${esc(t.id)}">${esc(entityName(t))}<small style="display:block">${esc(t.dueDate|| (pt?"Sem vencimento":"No due date"))}</small></button>${badge(labelPriority(t.priority))}<select data-task-status="${esc(t.id)}" aria-label="${pt?"Status de":"Status of"} ${esc(entityName(t))}">${statuses.map(s=>`<option value="${s}" ${t.status===s?"selected":""}>${labelStatus(s)}</option>`).join("")}</select></div>`).join("") || `<div class="empty">${pt?"Nenhuma tarefa aqui ainda.":"No tasks here yet."}</div>`;
};
kanban = function(ts) {
  const pt=currentLocale()==="pt-BR";
  return `<div class="kanban">${statuses.map(s=>`<section class="column" data-drop-status="${s}"><h3>${labelStatus(s)} · ${ts.filter(t=>t.status===s).length}</h3>${ts.filter(t=>t.status===s).map(t=>`<article class="task-card" draggable="true" data-task="${esc(t.id)}"><button class="quiet" style="padding:0;text-align:left" data-action="inspect" data-id="${esc(t.id)}"><h3>${esc(entityName(t))}</h3></button>${badge(labelPriority(t.priority))}<label style="margin:8px 0 0"><span class="meta">${pt?"Mover para":"Move to"}</span><select data-task-status="${esc(t.id)}">${statuses.map(v=>`<option value="${v}" ${v===s?"selected":""}>${labelStatus(v)}</option>`).join("")}</select></label></article>`).join("")}</section>`).join("")}</div>`;
};

// Fully localized settings surface.
settingsPage = function() {
  const s=AppState.settings, category=settingsCategory, pt=currentLocale()==="pt-BR";
  const setting=(key,label,options)=>`<label>${label}<select data-setting="${key}">${options.map(o=>{const value=typeof o==="string"?o:o.value, label=typeof o==="string"?o:o.label; return `<option value="${esc(value)}" ${s[key]===value?"selected":""}>${esc(label)}</option>`;}).join("")}</select></label>`;
  const catLabel={Appearance:t("settings.appearance"),Workspace:t("settings.workspace"),Data:t("settings.data"),Accessibility:t("settings.accessibility"),Shortcuts:t("settings.shortcuts"),About:t("settings.about")};
  let body="";
  if(category==="Appearance") body=`<div class="settings-grid">${setting("theme",t("settings.theme"),[{value:"Dark",label:pt?"Escuro":"Dark"},{value:"Black",label:pt?"Preto":"Black"},{value:"System",label:pt?"Sistema":"System"}])}${setting("accent",t("settings.accent"),[{value:"Green",label:pt?"Verde Nolvya":"Nolvya Green"},{value:"Blue",label:pt?"Azul elétrico":"Electric Blue"},{value:"Violet",label:pt?"Violeta":"Violet"}])}${setting("density",t("settings.density"),[{value:"Comfortable",label:pt?"Confortável":"Comfortable"},{value:"Compact",label:pt?"Compacta":"Compact"}])}${setting("language",pt?"Idioma":"Language",[{value:"pt-BR",label:"Português (Brasil)"},{value:"en",label:"English"}])}</div><p class="meta">${pt?"O português é o idioma padrão. A alteração de idioma é aplicada imediatamente sem mudar seus dados.":"Portuguese is the default language. Language changes apply immediately without changing your data."}</p>`;
  if(category==="Workspace") body=`<div class="settings-row"><div><h3>${t("settings.identity")}</h3><p>${pt?"Atualize seu nome, usuário e biografia.":"Update your name, username and bio."}</p></div>${button(t("identity.edit"),"edit-profile")}</div><div class="settings-row"><div><h3>Onboarding</h3><p>${pt?"Revise sua primeira constelação sem remover seu trabalho.":"Revisit your first constellation without removing your work."}</p></div>${button(t("settings.restart"),"restart-onboarding")}</div><div class="settings-row"><div><h3>${pt?"Itens arquivados":"Archived entities"}</h3><p>${pt?"Restaure itens que saíram das visualizações ativas.":"Restore items removed from active views."}</p></div>${button(t("settings.manageArch"),"archive-manager")}</div><div class="settings-row"><div><h3>${t("nav.bills")}</h3><p>${pt?"Gerencie contas, vencimentos e avisos financeiros.":"Manage bills, due dates and payment reminders."}</p></div>${button(pt?"Abrir contas":"Open bills","route","", "bills")}</div>`;
  if(category==="Data") body=`<div class="settings-row"><div><h3>${t("settings.export")}</h3><p>${pt?"Inclui entidades, relacionamentos, fluxos e histórico reconstruível.":"Includes entities, relationships, flows and reconstructible history."}</p></div>${button(pt?"Exportar JSON":"Export JSON","export")}</div><div class="settings-row"><div><h3>${t("settings.importWs")}</h3><p>${pt?"Arquivos antigos são migrados e validados antes da substituição.":"Older exports are migrated and validated before replacement."}</p></div><label>${pt?"Arquivo JSON":"JSON file"}<input id="importPicker" type="file" accept=".json,application/json"></label></div><div class="settings-row"><div><h3>${t("settings.resetDemo")}</h3><p>${pt?"Remove todos os dados locais e cria um workspace vazio para novos testes.":"Removes all local data and creates an empty workspace for fresh testing."}</p></div>${button(pt?"Limpar":"Clear","reset","danger")}</div><p class="meta" style="margin-top:22px">${pt?"O histórico começa em":"History begins"} ${dateText(AppState.history.baselineAt)} · ${AppState.history.changes.length} ${pt?"alterações registradas":"recorded changes"}.</p>`;
  if(category==="Accessibility") body=`<div class="settings-row"><div><h3>${t("settings.reducedMotion")}</h3><p>${pt?"Reduz animações e transições não essenciais.":"Reduces non-essential animation and transitions."}</p></div>${button(s.reducedMotion?t("settings.enabled"):t("settings.disabled"),"motion")}</div><div class="settings-row"><div><h3>${t("settings.highContrast")}</h3><p>${pt?"Aumenta contraste em textos e divisores.":"Increases contrast in text and separators."}</p></div>${button(s.highContrast?t("settings.enabled"):t("settings.disabled"),"contrast-toggle")}</div>`;
  if(category==="Shortcuts") body=`<p style="margin-bottom:18px">${pt?"Use o teclado para navegar mais rápido pela Nolvya.":"Use the keyboard to move faster through Nolvya."}</p>${button(t("settings.viewAll"),"shortcuts")}`;
  if(category==="About") body=`<h2>Nolvya One · Experience & Intelligence</h2><p style="margin-top:16px">Frontend ${APP_VERSION} · Schema ${CURRENT_SCHEMA_VERSION}</p><p class="meta" style="margin-top:16px">${pt?"Espaço local em um único arquivo. Sem backend, autenticação real ou envio de arquivos. Inteligência e simulações usam regras locais.":"Local single-file workspace. No backend, real authentication or file uploads. Intelligence and simulations use local rules."}</p>`;
  return head(pt?"SEU MUNDO, SUAS PREFERÊNCIAS":"YOUR WORLD, YOUR PREFERENCES",t("nav.settings"),pt?"Ajuste a experiência sem alterar seus dados.":"Tune the experience without changing your data.") + `<div class="tabs">${Object.keys(catLabel).map(c=>`<button data-action="settings-category" data-value="${c}" class="${c===category?'selected':''}">${catLabel[c]}</button>`).join("")}</div><section class="panel" style="max-width:950px">${body}</section>`;
};


vaultPage = function() {
  const fs=AppState.files.filter(f=>!f.archived), pt=currentLocale()==="pt-BR";
  return head(pt?"UM LUGAR PARA CADA REFERÊNCIA":"A PLACE FOR EVERY REFERENCE","Vault",pt?`${fs.length} registros de arquivos conectados.`:`${fs.length} connected file records.`,button(pt?"+ Adicionar registro":"+ Add record","new-file","primary")) + `<div class="dropzone" id="dropzone"><label style="margin:0;cursor:pointer">${pt?'Solte arquivos aqui ou <span class="green">procure arquivos</span>':'Drop files here or <span class="green">browse files</span>'}<input id="filePicker" type="file" multiple style="max-width:300px;margin:10px auto"></label><small>${pt?"Apenas metadados. Os arquivos ficam no seu dispositivo; nenhum conteúdo é enviado ou armazenado.":"Metadata only. Files stay on your device; no upload or file content storage."}</small></div><div class="tabs">${[["Grid",t("vault.grid")],["List",t("vault.list")]].map(([v,l])=>`<button data-action="vault-view" data-value="${v}" class="${vaultView===v?'selected':''}">${l}</button>`).join("")}</div>${vaultView==="Grid"?`<div class="vault-grid">${fs.map(fileCard).join("")}</div>`:fs.map(entityRow).join("")}`;
};

// Improve the intelligence panel localization without changing the rule engine.
aiPanel = function() {
  intelligenceContext=currentContext(); const ctx=entityOf(viewState(),intelligenceContext); const pt=currentLocale()==="pt-BR";
  const qs=pt?["O que precisa de atenção?","O que mudou esta semana?","Quais objetivos estão em risco?","Revisar decisões"]:["What needs attention?","What changed this week?","Which goals are at risk?","Review decisions"];
  modal("✦ Nolvya Intelligence",`<span class="eyebrow green">${t("intelligence.title")}</span><p style="margin:14px 0">${ctx?t("intelligence.context")+": "+esc(entityName(ctx)):t("home.world")}</p><small>${t("intelligence.ruleBased")} · ${pt?"sem modelo externo":"no external model"}</small><form id="aiForm" style="margin-top:18px"><label>${t("intelligence.question")}<input id="aiQuestion" name="question" required maxlength="500" placeholder="${t("intelligence.attention")}"></label><button class="primary">${t("intelligence.think")}</button></form><div class="tabs">${qs.map(q=>`<button data-action="ai-suggestion" data-value="${q}">${q}</button>`).join("")}</div><div id="aiAnswer" aria-live="polite"></div>`);
};

// Exact UI localization layer for legacy hard-coded labels. It never translates input values or user content.
const PT_EXACT = new Map(Object.entries({
  "Show Context":"Mostrar contexto","World":"Mundo","Activity":"Atividade","Goals":"Objetivos","Projects":"Projetos","Pulse":"Pulse",
  "Relationship legend":"Legenda de relacionamentos","Type":"Tipo","All entities":"Todas as entidades","Depth":"Profundidade","World View":"Visão global","Clear focus":"Limpar foco",
  "Overview":"Visão geral","Tasks":"Tarefas","Connections":"Conexões","Timeline":"Linha do tempo","Files":"Arquivos","Decisions":"Decisões","Project Health":"Saúde do projeto","Progress":"Progresso","Open Tasks":"Tarefas abertas","Blocked":"Bloqueadas","Velocity":"Velocidade","Goal Health":"Saúde do objetivo","Recent activity":"Atividade recente","Dependency Map":"Mapa de dependências","New task":"Nova tarefa",
  "Today":"Hoje","Yesterday":"Ontem","This Week":"Esta semana","Earlier":"Mais antigos","All Time":"Todo o período","Time Machine":"Máquina do tempo","Compare with today":"Comparar com hoje","Return to Present":"Voltar ao presente",
  "Current":"Atual","Scenario":"Cenário","Health":"Saúde","Capacity":"Capacidade","Deadline":"Prazo","Reset Scenario":"Redefinir cenário","Resolve Blocker":"Resolver bloqueio","Complete Task":"Concluir tarefa","Pause Task":"Pausar tarefa","Resume Task":"Retomar tarefa","Add Dependency":"Adicionar dependência",
  "Edit":"Editar","Open":"Abrir","Connect":"Conectar","Archive":"Arquivar","Restore":"Restaurar","History":"Histórico","Insights":"Insights","Favorite":"Favorito","Pin to Home":"Fixar no início","Copy Link":"Copiar link","Inspect":"Inspecionar","Focus in Core":"Focar no Core",
  "Search anything":"Pesquisar","Local workspace · demo":"Espaço local · demonstração","Your world":"Seu mundo","Personal workspace":"Espaço pessoal","More":"Mais","Create":"Criar",
  "Grid":"Grade","List":"Lista","Metadata only":"Apenas metadados","Drop files here":"Solte arquivos aqui","Browse files":"Procurar arquivos",
  "IDEAS INTO MOTION":"IDEIAS EM MOVIMENTO","Every project has a world around it.":"Todo projeto tem um mundo ao redor.","+ New project":"+ Novo projeto","All tasks":"Todas as tarefas","Decision log":"Registro de decisões","Active":"Ativo","Paused":"Pausado","Pause":"Pausar","No date":"Sem data","MEMORY, MADE VISIBLE":"MEMÓRIA, AGORA VISÍVEL","Explore the history your workspace has actually recorded.":"Explore o histórico que seu espaço de trabalho realmente registrou.","EXPERIMENT WITHOUT CONSEQUENCES":"EXPERIMENTE SEM CONSEQUÊNCIAS","Explore possible futures.":"Explore futuros possíveis.","What do you want to simulate?":"O que você quer simular?","Project":"Projeto","Horizon · days":"Horizonte · dias","Scenario analysis based on workspace data and explicit assumptions. No success probabilities or external AI.":"Análise de cenário baseada nos dados do espaço e em premissas explícitas. Sem probabilidades de sucesso ou IA externa.","LET CONTEXT DO THE WORK":"DEIXE O CONTEXTO TRABALHAR","Small automations. Meaningful connections.":"Pequenas automações. Conexões significativas.","+ Create flow":"+ Criar fluxo","A PLACE FOR EVERY REFERENCE":"UM LUGAR PARA CADA REFERÊNCIA","+ Add record":"+ Adicionar registro","Drop files here or browse files":"Solte arquivos aqui ou procure arquivos","Metadata only. Files stay on your device; no upload or file content storage.":"Apenas metadados. Os arquivos permanecem no seu dispositivo; nenhum conteúdo é enviado ou armazenado.","YOUR DIGITAL SIGNATURE":"SUA ASSINATURA DIGITAL","Identity":"Identidade","A small window into your connected world.":"Uma pequena janela para o seu mundo conectado.","Edit identity":"Editar identidade","NOLVYA IDENTITY":"IDENTIDADE NOLVYA","Digital identity powered by Nolvya.":"Identidade digital da Nolvya.","Preview public profile":"Pré-visualizar perfil público","DEPENDENCY DETECTED":"DEPENDÊNCIA DETECTADA","CONTEXT GAP":"LACUNA DE CONTEXTO","REVISIT A DECISION":"REVISAR UMA DECISÃO","Everything":"Tudo","Important":"Importante","Decisions":"Decisões","Activity":"Atividade","Enabled":"Ativado","Disabled":"Desativado","Everything has a connection.":"Tudo possui uma conexão.","Fit":"Ajustar","DRAG TO EXPLORE · DOUBLE CLICK TO FOCUS":"ARRASTE PARA EXPLORAR · CLIQUE DUAS VEZES PARA FOCAR","LIVE":"AO VIVO","READ ONLY":"SOMENTE LEITURA","NOLVYA CORE":"NOLVYA CORE","CONNECTED ENTITIES":"ENTIDADES CONECTADAS","Theme":"Tema","Accent":"Destaque","Density":"Densidade","Appearance":"Aparência","Workspace":"Espaço","Data":"Dados","Accessibility":"Acessibilidade","Shortcuts":"Atalhos","About":"Sobre"
}));
function applyRuntimeLocalization(root=document) {
  if(currentLocale()!=="pt-BR") return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){const p=node.parentElement;if(!p||["SCRIPT","STYLE","TEXTAREA","OPTION"].includes(p.tagName))return NodeFilter.FILTER_REJECT; const v=node.nodeValue.trim(); return PT_EXACT.has(v)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;}});
  const nodes=[]; while(walker.nextNode())nodes.push(walker.currentNode);
  for(const n of nodes){const raw=n.nodeValue,trim=raw.trim(),translated=PT_EXACT.get(trim); n.nodeValue=raw.replace(trim,translated);}
  const dynamicWalker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){const p=node.parentElement;if(!p||["SCRIPT","STYLE","TEXTAREA","OPTION"].includes(p.tagName))return NodeFilter.FILTER_REJECT;const v=node.nodeValue.trim();return /(\d+) worlds · (\d+) connections|^(\d+)% · (\d+) blockers$|^(\d+)% progressing$|^(\d+) entities$|^(\d+) recent changes$|^(\d+) tasks · (\d+) connections$|^(\d+)% complete$/.test(v)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;}});
  const dynamic=[];while(dynamicWalker.nextNode())dynamic.push(dynamicWalker.currentNode);
  for(const n of dynamic){let v=n.nodeValue.trim();v=v.replace(/(\d+) worlds · (\d+) connections/,"$1 mundos · $2 conexões").replace(/^(\d+)% · (\d+) blockers$/,"$1% · $2 bloqueios").replace(/^(\d+)% progressing$/,"$1% em progresso").replace(/^(\d+) entities$/,"$1 entidades").replace(/^(\d+) recent changes$/,"$1 alterações recentes").replace(/^(\d+) tasks · (\d+) connections$/,"$1 tarefas · $2 conexões").replace(/^(\d+)% complete$/,"$1% concluído");n.nodeValue=n.nodeValue.replace(n.nodeValue.trim(),v);}
  for(const el of $$('[aria-label],[title],[placeholder]',root)){
    for(const attr of ["aria-label","title","placeholder"]){const v=el.getAttribute(attr); if(v&&PT_EXACT.has(v)) el.setAttribute(attr,PT_EXACT.get(v));}
  }
}

// Localized shell with a mobile-first navigation set.
const _shell26=renderShell;
renderShell=function(){
  _shell26();
  document.documentElement.lang=currentLocale()==="pt-BR"?"pt-BR":"en";
  for(const a of $$(".nav a[href]")){const key=a.getAttribute("href").replace("#/",""); const span=$("span",a); if(span&&routes.includes(key)) span.textContent=t("nav."+key);}
  $("#bottomNav").innerHTML=["home","core","projects","bills"].map(r=>`<a href="#/${r}" class="${Router.currentRoute()===r?'active':''}" ${Router.currentRoute()===r?'aria-current="page"':''}>${icon(r)}<span>${r==="home" && currentLocale()==="pt-BR" ? "Início" : t("nav."+r)}</span></a>`).join("")+`<button data-action="more">${icon("settings")}<span>${t("common.more")}</span></button>`;
  const local=$(".local-status"); if(local)local.textContent=currentLocale()==="pt-BR"?"Espaço local · demonstração":"Local workspace · demo";
  const search=$("[data-action='search'] .desktop"); if(search)search.textContent=t("common.search"); const sideSearch=$(".sidebar [data-action='search'] span"); if(sideSearch)sideSearch.innerHTML=t("common.search")+" <small>⌘ K</small>";
  const create=$("[data-action='create']"); if(create)create.textContent="+ "+t("common.create");
  smartBreadcrumbs(); updateBillNavBadge(); applyRuntimeLocalization(document);
};
smartBreadcrumbs=function(){const el=$("#breadcrumb"); if(!el)return; let ids=contextPath.filter(id=>entityOf(viewState(),id)); const current=routeInfo().id; if(current&&entityOf(viewState(),current)&&!ids.includes(current))ids.push(current); if(!ids.length){el.textContent=t("nav."+Router.currentRoute());return;} el.innerHTML=ids.map(id=>`<a href="#/${entityRoute(id)}">${esc(entityName(entityOf(viewState(),id)))}</a>`).join('<span class="muted"> / </span>');};

// Keep the existing renderer for all established routes; handle Bills as a native page.
const _render26=render;
render=function(){
  if(routeInfo().page==="bills"){
    clearTimeout(graphSearchTimer); routeCleanup(); routeCleanup=()=>{}; clearTimeout(simulationTimer); document.body.classList.remove("focus-active"); renderShell(); $("#main").innerHTML=billsPage();
  } else _render26();
  injectBillHomeSummary(); updateBillNavBadge(); applyRuntimeLocalization(document); checkBillReminders();
};

// Localize dynamically-created modals and inspector content too.
const _modal26=modal;
modal=function(...args){_modal26(...args); requestAnimationFrame(()=>applyRuntimeLocalization($("#modalRoot")));};
const _openInspector26=openInspector;
openInspector=function(id){_openInspector26(id); requestAnimationFrame(()=>applyRuntimeLocalization($("#panels")));};

// Bills actions are intentionally isolated from the legacy action router.
document.addEventListener("click", async e=>{
  const el=e.target.closest("[data-action]"); if(!el)return; const a=el.dataset.action,id=el.dataset.id,v=el.dataset.value;
  if(!["new-bill","edit-bill","bill-toggle-paid","delete-bill","confirm-delete-bill","bill-notify","bill-filter"].includes(a))return;
  e.preventDefault(); e.stopImmediatePropagation();
  try{
    if(a==="new-bill")billModal();
    if(a==="edit-bill")billModal(id);
    if(a==="bill-filter"){billFilter=v;render();}
    if(a==="bill-notify")await requestBillNotifications();
    if(a==="bill-toggle-paid"){const b=AppState.bills.find(x=>x.id===id); if(!b)return; const rolls=!b.paid&&b.recurrence&&b.recurrence!=="none"; if(rolls){b.dueDate=nextBillDate(b.dueDate,b.recurrence);b.lastNotifiedDate=null;}else{b.paid=!b.paid;b.paidAt=b.paid?dateAgo():null;} b.updatedAt=dateAgo(); StorageService.save(); render(); toast(rolls||b.paid?t("bills.paidToast"):t("bills.reopen"));}
    if(a==="delete-bill")modal(t("bills.deleteConfirm"),`<p>${t("bills.deleteText")}</p>`,button(t("common.cancel"),"close-modal")+button(t("bills.delete"),"confirm-delete-bill","danger",id));
    if(a==="confirm-delete-bill"){AppState.bills=AppState.bills.filter(b=>b.id!==id);StorageService.save();closeModal();render();toast(t("bills.deletedToast"));}
  }catch(err){toast(err.message||t("errors.incomplete"),"error");}
},true);
document.addEventListener("submit",e=>{if(e.target.id!=="billForm")return;e.preventDefault();e.stopImmediatePropagation();try{saveBillForm(e.target);}catch(err){toast(err.message||t("errors.incomplete"),"error");}},true);

// Recheck reminders while the workspace is in use; no background promise is made when the page is closed.
setInterval(()=>{if(document.visibilityState==="visible")checkBillReminders();},60000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkBillReminders();});

// A lightweight mutation observer finishes localization for legacy UI fragments added after render.
const localeObserver=new MutationObserver(muts=>{if(currentLocale()!=="pt-BR")return; for(const m of muts)for(const n of m.addedNodes)if(n.nodeType===1)applyRuntimeLocalization(n);});
localeObserver.observe(document.body,{childList:true,subtree:true});

// Stronger runtime checks than the placeholder self-test from the prior build.
Nolvya.runtimeCheck=function(){const errors=[]; for(const [name,obj] of Object.entries({StorageService,SchemaService,MigrationService,EntityService,RelationshipService,EventService,HistoryService,PulseService,HealthService,SearchService,SimulationService,FlowService,IntelligenceService,Router,AppEvents}))if(!obj)errors.push(name); return {ok:!errors.length,errors};};
Nolvya.selfTest=function(){const errors=[]; const rt=Nolvya.runtimeCheck(); errors.push(...rt.errors); if(!Array.isArray(AppState.bills))errors.push("bills"); if(!i18n["pt-BR"]?.bills)errors.push("pt-BR bills translations"); return {ok:!errors.length,errors,warnings:[]};};

/* NOLVYA 2.7 — mundo de exemplo, modelos, Hoje, desfazer, recorrência, .ics, backup, captura inteligente */
const L=(p,e)=>currentLocale()==="pt-BR"?p:e;
function isoOf(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function isoDay(n){const d=new Date();d.setDate(d.getDate()+n);return isoOf(d);}
function addIso(iso,n){const d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+n);return isoOf(d);}
function nextBillDate(iso,rec){
  const d=new Date(iso+"T12:00:00");
  if(rec==="weekly"){d.setDate(d.getDate()+7);return isoOf(d);}
  const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+(rec==="yearly"?12:1));
  d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return isoOf(d);
}
const recurrenceLabel=()=>L("Recorrência","Recurrence");
const recurrenceOptions=()=>[["none",L("Não repete","Does not repeat")],["weekly",L("Semanal","Weekly")],["monthly",L("Mensal","Monthly")],["yearly",L("Anual","Yearly")]].map(([value,label])=>({value,label}));

/* ---------- criação de entidades (mundo de exemplo e modelos) ---------- */
function mkEnt(type,name,o={},ago=10){
  const e={id:generateId(type),type,name,description:"",status:"Active",priority:"Medium",tags:[],createdAt:dateAgo(ago),updatedAt:dateAgo(Math.min(ago,2)),...o};
  if(type==="task"||type==="decision")e.title=name;
  AppState[collections[type]].push(e);return e;
}
const mkRel=(a,b,type)=>AppState.relationships.push({id:generateId("relationship"),source:a.id,target:b.id,type,createdAt:dateAgo(5)});
const mkEvent=(type,e,description,importance="Low",ago=0)=>AppState.events.push({id:generateId("activity"),type,entityId:e?.id||null,description,importance,timestamp:dateAgo(ago)});

function loadSampleWorld(){
  const p1=mkEnt("project","Lançar o app Nolvya",{description:"Do protótipo ao primeiro grupo de usuários beta.",status:"In Progress",deadline:isoDay(20)},25);
  const p2=mkEnt("project","Organizar finanças pessoais",{description:"Contas em dia e reserva de emergência.",status:"In Progress",deadline:isoDay(45)},18);
  const g1=mkEnt("goal","Chegar a 100 usuários beta",{progress:35,targetDate:isoDay(40)},20);
  const g2=mkEnt("goal","Reserva de emergência",{progress:20,targetDate:isoDay(120)},15);
  const t1=mkEnt("task","Definir identidade visual",{status:"Done",project:p1.id,dueDate:isoDay(-10)},24);
  const t2=mkEnt("task","Publicar página de lançamento",{status:"In Progress",project:p1.id,priority:"High",dueDate:isoDay(4)},12);
  const t3=mkEnt("task","Integrar pagamentos",{status:"Blocked",project:p1.id,priority:"High",dueDate:isoDay(-1)},9,);
  const t4=mkEnt("task","Revisar termos de uso",{status:"Planned",project:p1.id,dueDate:isoDay(9)},6);
  const t5=mkEnt("task","Listar todas as assinaturas",{status:"Planned",project:p2.id,dueDate:isoDay(2)},5);
  const t6=mkEnt("task","Renegociar plano de internet",{status:"Backlog",project:p2.id},4);
  const d1=mkEnt("decision","Usar armazenamento local no MVP",{decision:"Guardar dados no navegador",reason:"Zero custo e privacidade total",impact:"Sem sincronização entre dispositivos",context:"Escolha de arquitetura",date:isoDay(-20),updatedAt:dateAgo(20)},22);
  const pe=mkEnt("person","Marina · Design",{description:"Cuida da identidade e da interface."},20);
  const id=mkEnt("idea","Modo família com contas compartilhadas",{description:"Dividir contas e lembretes com quem mora junto."},3);
  [t1,t2,t3,t4].forEach(t=>mkRel(t,p1,"belongs_to"));[t5,t6].forEach(t=>mkRel(t,p2,"belongs_to"));
  mkRel(t3,t2,"blocks");mkRel(p1,g1,"supports");mkRel(p2,g2,"supports");
  mkRel(d1,p1,"related_to");mkRel(pe,p1,"connected_to");mkRel(id,p1,"related_to");
  AppState.constellations.push(
    {id:generateId("constellation"),name:"Trabalho",description:"Tudo ligado ao lançamento do app.",icon:"projects",color:"#00ff87",entities:[p1.id,g1.id,d1.id,pe.id,id.id,t2.id,t3.id]},
    {id:generateId("constellation"),name:"Vida pessoal",description:"Finanças e metas do dia a dia.",icon:"goal",color:"#00d9ff",entities:[p2.id,g2.id,t5.id,t6.id]});
  mkEvent("task_completed",t1,"Definir identidade visual · Done","Low",3);
  mkEvent("task_blocked",t3,"Integrar pagamentos · Blocked","High",1);
  mkEvent("goal_updated",g1,"Chegar a 100 usuários beta · 35%","Low",0);
  mkEvent("project_created",p2,"Organizar finanças pessoais criado","Low",2);
  const bill=(title,amount,due,rec)=>AppState.bills.push({id:generateId("bill"),title,amount,currency:"BRL",dueDate:isoDay(due),reminderDays:3,reminderTime:"09:00",notify:true,notes:"",recurrence:rec,paid:false,paidAt:null,createdAt:dateAgo(),updatedAt:dateAgo(),lastNotifiedDate:null});
  bill("Internet",119.9,3,"monthly");bill("Aluguel",1850,8,"monthly");bill("Cartão de crédito",642.35,-2,"none");
  StorageService.save();
}
const TEMPLATES={
  launch:{n:"Lançamento de produto",d:"Do conceito ao primeiro cliente.",t:["Definir proposta de valor","Construir versão inicial","Testar com 5 pessoas","Publicar página de divulgação","Planejar comunicação de lançamento"]},
  study:{n:"Plano de estudos",d:"Uma meta de aprendizado dividida em etapas.",t:["Definir objetivo e prazo","Reunir materiais","Estudar por 30 min por dia","Fazer exercícios práticos","Revisar e testar conhecimento"]},
  finance:{n:"Finanças pessoais",d:"Contas em dia e orçamento sob controle.",t:["Listar receitas e despesas fixas","Cadastrar contas a pagar","Cortar uma assinatura","Definir valor mensal de reserva","Revisar o mês"]},
  trip:{n:"Viagem",d:"Planejar do roteiro à volta para casa.",t:["Escolher destino e datas","Reservar transporte","Reservar hospedagem","Montar roteiro","Fazer lista de bagagem"]}
};
function applyTemplate(key){
  const tp=TEMPLATES[key];if(!tp)return;
  const p=mkEnt("project",tp.n,{description:tp.d,status:"In Progress",deadline:isoDay(30)},0);
  tp.t.forEach((name,i)=>{const t=mkEnt("task",name,{status:i?"Planned":"In Progress",project:p.id,dueDate:isoDay(3+i*4)},0);mkRel(t,p,"belongs_to");});
  EventService.emit("project_created",p.id,p.name+" criado a partir de modelo");
}
function templateModal(){
  modal(L("Começar com um modelo","Start from a template"),`<p style="margin-bottom:18px">${L("Cria um projeto com tarefas já conectadas.","Creates a project with connected tasks.")}</p><div class="choices">${Object.entries(TEMPLATES).map(([k,v])=>button(`<strong>${esc(v.n)}</strong><br><small>${esc(v.d)}</small>`,"tpl-apply","",k)).join("")}</div>`);
}

/* ---------- Desfazer / refazer (usa os snapshots de domínio do histórico) ---------- */
const undoStack=[],redoStack=[];let undoing=false;
const _record27=HistoryService.record;
HistoryService.record=function(){
  if(!undoing&&!HistoricalState&&committedDomain&&AppState.history){
    try{if(JSON.stringify(domain(AppState))!==JSON.stringify(committedDomain)){undoStack.push(committedDomain);if(undoStack.length>30)undoStack.shift();redoStack.length=0;}}catch{}
  }
  return _record27.apply(this,arguments);
};
function stepHistory(dir){
  if(HistoricalState){toast(L("Volte ao presente para desfazer.","Return to Present to undo."),"warning");return;}
  const from=dir<0?undoStack:redoStack,to=dir<0?redoStack:undoStack,snap=from.pop();
  if(!snap){toast(dir<0?L("Nada para desfazer.","Nothing to undo."):L("Nada para refazer.","Nothing to redo."),"warning");return;}
  to.push(clone(domain(AppState)));undoing=true;
  try{for(const k of domainKeys)AppState[k]=clone(snap[k]);StorageService.save();}finally{undoing=false;}
  closeInspector();render();toast(dir<0?L("Alteração desfeita.","Change undone."):L("Alteração refeita.","Change redone."));
}
$(".topbar > .row:last-child")?.insertAdjacentHTML("afterbegin",`<button data-action="undo" class="quiet" title="Ctrl+Z" aria-label="Desfazer / Undo">↶</button><button data-action="redo" class="quiet" title="Ctrl+Shift+Z" aria-label="Refazer / Redo">↷</button>`);
document.addEventListener("keydown",e=>{
  if(!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();if(k!=="z"&&k!=="y")return;
  if(e.target.closest?.('input,textarea,select,[contenteditable="true"]')||$(".modal"))return;
  e.preventDefault();stepHistory(k==="y"||e.shiftKey?1:-1);
},true);

/* ---------- Captura inteligente: "pagar internet R$ 120 dia 10" cria uma conta ---------- */
function parseBillText(text){
  if(!/(pagar|pague|conta|boleto|fatura|vence|mensalidade|assinatura)/i.test(text))return null;
  const m=text.match(/R\$\s*(\d[\d.]*(?:,\d{1,2})?)|(\d[\d.]*(?:,\d{1,2})?)\s*reais/i);if(!m)return null;
  const amount=Number((m[1]||m[2]).replace(/\./g,"").replace(",","."));if(!Number.isFinite(amount))return null;
  let due=isoDay(7);const day=text.match(/dia\s+(\d{1,2})/i);
  if(/hoje/i.test(text))due=isoDay(0);else if(/amanh[ãa]/i.test(text))due=isoDay(1);
  else if(day){const n=new Date(),t=new Date(n.getFullYear(),n.getMonth(),Math.min(+day[1],28+3));const start=new Date(n.getFullYear(),n.getMonth(),n.getDate());if(t<start)t.setMonth(t.getMonth()+1);due=isoOf(t);}
  let title=text.replace(m[0],"").replace(/dia\s+\d{1,2}/i,"").replace(/amanh[ãa]|hoje/gi,"").replace(/^\s*(pagar|pague)\s+/i,"").replace(/\s+/g," ").trim()||"Conta";
  title=title[0].toUpperCase()+title.slice(1);
  return {id:generateId("bill"),title,amount,currency:"BRL",dueDate:due,reminderDays:3,reminderTime:"09:00",notify:true,notes:"",recurrence:"none",paid:false,paidAt:null,createdAt:dateAgo(),updatedAt:dateAgo(),lastNotifiedDate:null};
}
const _saveCapture27=saveCapture;
saveCapture=function(form){
  const fd=new FormData(form),bill=fd.get("type")==="task"?parseBillText(String(fd.get("text")||"")):null;
  if(!bill)return _saveCapture27(form);
  AppState.bills.push(bill);StorageService.save();closeModal();render();
  toast(L(`Conta criada: ${bill.title} · ${billMoney(bill)} · ${localDateValue(bill.dueDate)}`,`Bill created: ${bill.title}`));
};
const _quickCapture27=quickCapture;
quickCapture=function(){_quickCapture27();$("#quickCaptureForm small")?.append(L(" · Dica: “pagar internet R$ 120 dia 10” cria uma conta."," · Tip: “pagar internet R$ 120 dia 10” creates a bill."));};

/* ---------- Exportar contas para o calendário (.ics) ---------- */
function exportBillsICS(){
  const bills=AppState.bills.filter(b=>!b.paid&&b.dueDate);
  if(!bills.length){toast(L("Nenhuma conta em aberto para exportar.","No open bills to export."),"warning");return;}
  const esc2=s=>String(s).replace(/[\\;,]/g,"\\$&").replace(/\n/g," "),stamp=new Date().toISOString().replace(/[-:]|\.\d+/g,"");
  const L2=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Nolvya//Contas//PT","CALSCALE:GREGORIAN"];
  for(const b of bills){
    const n=Math.max(0,Number(b.reminderDays)||0),r={weekly:"WEEKLY",monthly:"MONTHLY",yearly:"YEARLY"}[b.recurrence];
    L2.push("BEGIN:VEVENT","UID:"+b.id+"@nolvya","DTSTAMP:"+stamp,"DTSTART;VALUE=DATE:"+b.dueDate.replace(/-/g,""),"DTEND;VALUE=DATE:"+addIso(b.dueDate,1).replace(/-/g,""),"SUMMARY:"+esc2(`${b.title} · ${billMoney(b)}`));
    if(r)L2.push("RRULE:FREQ="+r);
    L2.push("BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+esc2(b.title),"TRIGGER:"+(n?"-P"+n+"D":"PT0S"),"END:VALARM","END:VEVENT");
  }
  L2.push("END:VCALENDAR");download("contas-nolvya.ics",L2.join("\r\n"),"text/calendar");
  toast(L("Arquivo .ics gerado. Abra-o no seu calendário.",".ics file created. Open it in your calendar."));
}

/* ---------- Painel "Hoje" e estado vazio da Home ---------- */
function injectToday(){
  const main=$("#main"),head=$(".page-head",main);if(!head||$(".today-panel",main)||HistoricalState)return;
  if(!allEntities().length){
    $(".world-layers",main)?.remove();$("#worldGraph",main)?.remove();$(".graph-caption",main)?.remove();
    head.insertAdjacentHTML("afterend",`<section class="empty-hero panel"><span class="eyebrow green">${L("COMECE POR AQUI","START HERE")}</span><h2 style="margin:12px 0 8px">${L("Seu universo está vazio, e isso é bom.","Your universe is empty, and that's fine.")}</h2><p>${L("Crie algo, use um modelo pronto ou explore um mundo de exemplo para ver tudo conectado.","Create something, use a template, or explore a sample world to see everything connected.")}</p><div class="row wrap" style="margin-top:22px">${button(L("+ Criar primeiro projeto","+ Create first project"),"new-project","primary")}${button(L("Usar um modelo","Use a template"),"project-template")}${button(L("Explorar com exemplo","Explore a sample"),"load-sample")}${button(L("Adicionar conta","Add bill"),"new-bill")}</div></section>`);
    return;
  }
  const open=AppState.tasks.filter(t=>!t.archived&&t.status!=="Done"),seen=new Set(),pick=a=>a.filter(t=>!seen.has(t.id)&&seen.add(t.id));
  const due=pick(open.filter(t=>t.dueDate&&t.dueDate<=isoDay(0))),blocked=pick(open.filter(t=>t.status==="Blocked")),doing=pick(open.filter(t=>t.status==="In Progress"));
  const bills=AppState.bills.filter(b=>!b.paid&&["overdue","soon"].includes(billState(b))).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  const task=t=>button(esc(entityName(t)),"inspect","quiet",t.id);
  const groups=[[L("Vencendo agora","Due now"),due.map(task)],[L("Bloqueadas","Blocked"),blocked.map(task)],[L("Em andamento","In progress"),doing.map(task)],[L("Contas","Bills"),bills.map(b=>button(esc(b.title)+" · "+esc(billMoney(b)),"route","quiet","bills"))]].filter(g=>g[1].length);
  if(!groups.length)return;
  head.insertAdjacentHTML("afterend",`<section class="today-panel"><span class="eyebrow green">${L("HOJE","TODAY")}</span><div class="today-grid">${groups.map(([n,items])=>`<div class="today-grp"><h3>${n} · ${items.length}</h3>${items.slice(0,4).join("")}</div>`).join("")}</div></section>`);
}
function postRender27(){
  const page=routeInfo().page,id=routeInfo().id;
  if(page==="home")injectToday();
  if(page==="projects"&&!id)$(".page-head .row")?.insertAdjacentHTML("beforeend",button(L("Usar modelo","Use template"),"project-template"));
  if(page==="bills")$(".page-head .row")?.insertAdjacentHTML("beforeend",button(L("Exportar .ics","Export .ics"),"export-ics"));
}
const _render27=render;
render=function(){_render27();try{postRender27();}catch(err){console.error(err);}};

/* ---------- Onboarding com mundo de exemplo ---------- */
const _onboarding27=onboarding;
onboarding=function(step=1){_onboarding27(step);if(step===3)$(".modal-foot")?.insertAdjacentHTML("afterbegin",button(L("Explorar com exemplo","Explore with a sample"),"onboard-sample"));};

/* ---------- Ações novas ---------- */
document.addEventListener("click",e=>{
  const el=e.target.closest("[data-action]");if(!el)return;
  const a=el.dataset.action,id=el.dataset.id;
  if(!["undo","redo","load-sample","onboard-sample","project-template","tpl-apply","export-ics"].includes(a))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(HistoricalState&&["load-sample","tpl-apply"].includes(a)){toast(L("Volte ao presente para alterar.","Return to Present to make changes."),"warning");return;}
  try{
    if(a==="undo")stepHistory(-1);
    if(a==="redo")stepHistory(1);
    if(a==="export-ics")exportBillsICS();
    if(a==="project-template")templateModal();
    if(a==="tpl-apply"){applyTemplate(id);closeModal();render();toast(L("Modelo aplicado.","Template applied."));}
    if(a==="load-sample"){loadSampleWorld();render();toast(L("Mundo de exemplo carregado. Use Desfazer para remover.","Sample world loaded. Use Undo to remove it."));}
    if(a==="onboard-sample"){loadSampleWorld();$('[data-action="onboard-finish"]')?.click();toast(L("Mundo de exemplo carregado.","Sample world loaded."));}
  }catch(err){toast(err.message||t("errors.incomplete"),"error");}
},true);

/* ---------- Lembrete semanal de backup ---------- */
const _exportWorkspace27=exportWorkspace;
exportWorkspace=function(){_exportWorkspace27();try{localStorage.setItem("nolvya_last_export",String(Date.now()));}catch{}};
setTimeout(()=>{try{
  const last=Number(localStorage.getItem("nolvya_last_export")||0);
  if(!last){localStorage.setItem("nolvya_last_export",String(Date.now()));return;}
  if(allEntities().length>3&&Date.now()-last>7*864e5)toast(L("Faça um backup: Configurações → Dados → Exportar JSON.","Time for a backup: Settings → Data → Export JSON."),"warning");
}catch{}},2500);

/* NOLVYA 2.8 — Caderno: notas em blocos, [[links]], backlinks, diário, desenho com caneta, ditado */
i18n.en.nav.notes="Notes";i18n["pt-BR"].nav.notes="Notas";
paths.notes="M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h3";
if(!routes.includes("notes"))routes.splice(routes.indexOf("bills"),0,"notes");
const _mig28=MigrationService.migrateToCurrent;
MigrationService.migrateToCurrent=function(d){const o=_mig28(d);o.notes=Array.isArray(o.notes)?o.notes:[];return o;};
const NB=()=>(AppState.notes=Array.isArray(AppState.notes)?AppState.notes:[]);
let activeNoteId=null,noteQuery="",noteFilter="all",noteMobileEditor=false,noteTimer,connTimer,inkTool={c:"#00ff87",w:2.5,erase:false};
const inkColors=["#f5f7f9","#00ff87","#00d9ff","#f6c453","#ff5a67"];
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
const noteById=id=>NB().find(n=>n.id===id);
const noteText=n=>n.blocks.map(b=>b.type==="ink"?"":b.text||"").join("\n");
const queueSave=()=>{clearTimeout(noteTimer);noteTimer=setTimeout(()=>{const n=noteById(activeNoteId);if(n)n.updatedAt=dateAgo();StorageService.save();},500);};
function mkNote(title="",blocks=null,extra={}){
  const n={id:generateId("note"),title,blocks:blocks||[{id:generateId("b"),type:"p",text:""}],tags:[],pinned:false,links:[],noteLinks:[],createdAt:dateAgo(),updatedAt:dateAgo(),...extra};
  NB().unshift(n);return n;
}
function parseLinks(n){
  const names=new Map();
  NB().forEach(x=>{if(x.id!==n.id&&x.title)names.set(norm(x.title),{k:"n",id:x.id});});
  allEntities().forEach(e=>names.set(norm(entityName(e)),{k:"e",id:e.id}));
  const txt=n.blocks.filter(b=>b.type!=="code"&&b.type!=="ink").map(b=>b.text||"").join("\n"),res=[],miss=[],re=/\[\[([^\]\n]+)\]\]/g;let m;
  while((m=re.exec(txt))){const t=m[1].trim(),hit=names.get(norm(t));hit?res.push(hit):miss.push(t);}
  n.links=[...new Set(res.filter(r=>r.k==="e").map(r=>r.id))];n.noteLinks=[...new Set(res.filter(r=>r.k==="n").map(r=>r.id))];
  return [...new Set(miss)];
}
function openNote(id){activeNoteId=id;noteMobileEditor=true;Router.navigate("notes");}
function dailyNote(){
  const day=isoDay(0);let n=NB().find(x=>x.daily===day);
  if(!n){
    const open=AppState.tasks.filter(t=>!t.archived&&t.status!=="Done"&&(t.status==="In Progress"||(t.dueDate&&t.dueDate<=day))).slice(0,6);
    const bills=AppState.bills.filter(b=>!b.paid&&billDayDiff(b)<=3);
    const bl=[{type:"h",text:L("Prioridades de hoje","Today's priorities")},...open.map(t=>({type:"todo",text:`[[${entityName(t)}]]`,done:false})),...bills.map(b=>({type:"todo",text:`${L("Pagar","Pay")} ${b.title} · ${billMoney(b)}`,done:false})),{type:"h",text:L("Anotações","Notes")},{type:"p",text:""}].map(b=>({id:generateId("b"),...b}));
    n=mkNote(L("Diário · ","Journal · ")+localDateValue(day),bl,{daily:day,tags:["diário"]});parseLinks(n);StorageService.save();
  }
  openNote(n.id);
}
const noteMD=n=>`# ${n.title||"Sem título"}\n\n`+n.blocks.map(b=>b.type==="h"?"## "+b.text:b.type==="todo"?`- [${b.done?"x":" "}] ${b.text}`:b.type==="code"?"```\n"+b.text+"\n```":b.type==="ink"?"*(desenho)*":b.text).join("\n\n");

/* ---------- Marcação ---------- */
function filteredNotes(){
  const q=norm(noteQuery);
  return NB().filter(n=>(noteFilter==="pinned"?n.pinned:noteFilter==="daily"?n.daily:true)&&(!q||norm(n.title+" "+noteText(n)+" "+n.tags.join(" ")).includes(q)))
    .sort((a,b)=>(b.pinned-a.pinned)||Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
}
function noteItems(){
  const l=filteredNotes();
  return l.map(n=>`<button class="note-item ${n.id===activeNoteId?"active":""}" data-action="note-open" data-id="${esc(n.id)}"><strong>${n.pinned?"★ ":""}${esc(n.title||L("Sem título","Untitled"))}</strong><small>${esc(noteText(n).replace(/\s+/g," ").slice(0,90)||L("Nota vazia","Empty note"))}</small><small>${dateText(n.updatedAt)}${n.tags.length?" · "+esc(n.tags.map(t=>"#"+t).join(" ")):""}</small></button>`).join("")||`<p class="meta" style="padding:12px">${L("Nenhuma nota encontrada.","No notes found.")}</p>`;
}
function blockHTML(b){
  const tools=`<span class="tools">${button("↑","nb-up","quiet",b.id)}${button("↓","nb-down","quiet",b.id)}${button("×","nb-del","quiet",b.id)}</span>`;
  let body;
  if(b.type==="ink")body=`<div class="ink-wrap"><div class="ink-bar">${inkColors.map(c=>`<button class="swatch" style="background:${c}" data-action="ink-color" data-value="${c}" aria-label="${c}"></button>`).join("")}${button(L("Borracha","Eraser"),"ink-erase","quiet")}${button(L("Desfazer traço","Undo stroke"),"ink-undo","quiet")}${button(L("Limpar","Clear"),"ink-clear","quiet")}</div><canvas class="ink" width="800" height="300" data-ink="${b.id}" aria-label="${L("Área de desenho: use a caneta ou o dedo","Drawing area: use a pen or finger")}"></canvas></div>`;
  else{
    const ph={p:L("Escreva… use [[nome]] para conectar","Write… use [[name]] to link"),h:L("Título da seção","Section title"),todo:L("Tarefa","To-do"),code:"código / code"}[b.type];
    body=`${b.type==="todo"?`<input type="checkbox" data-bdone="${b.id}" ${b.done?"checked":""} aria-label="${L("Concluída","Done")}">`:""}<textarea data-bt="${b.id}" rows="1" spellcheck="${b.type!=="code"}" placeholder="${ph}">${esc(b.text||"")}</textarea>`;
  }
  return `<div class="nblock ${b.type}" data-bid="${b.id}">${body}${tools}</div>`;
}
function connsHTML(n){
  const miss=parseLinks(n),ents=n.links.map(getEntity).filter(Boolean),nts=n.noteLinks.map(noteById).filter(Boolean),back=NB().filter(x=>x.id!==n.id&&x.noteLinks.includes(n.id));
  const sec=(t,items)=>items.length?`<div class="relationship-group"><h3 class="eyebrow">${t}</h3><div class="row wrap">${items.join("")}</div></div>`:"";
  const out=sec(L("Conectada a","Linked to"),[...ents.map(e=>button(icon(e.type)+" "+esc(entityName(e)),"inspect","",e.id)),...nts.map(x=>button(icon("notes")+" "+esc(x.title||"…"),"note-open","",x.id))])
    +sec(L("Mencionada em","Mentioned in"),back.map(x=>button(icon("notes")+" "+esc(x.title||"…"),"note-open","",x.id)))
    +sec(L("Criar nota","Create note"),miss.map(t=>`<button data-action="note-create-linked" data-value="${esc(t)}">+ ${esc(t)}</button>`));
  return out||`<p class="meta">${L("Digite [[nome]] para conectar esta nota a projetos, metas, pessoas ou outras notas.","Type [[name]] to link this note to projects, goals, people or other notes.")}</p>`;
}
function editorHTML(n){
  return `<div class="row between wrap"><button class="quiet note-back" data-action="note-back">← ${L("Notas","Notes")}</button><div class="row wrap">${button(n.pinned?"★":"☆","note-pin","quiet",n.id)}${button("🎙 "+L("Ditar","Dictate"),"note-voice","quiet")}${button(".md","note-md","quiet",n.id)}${button(L("Excluir","Delete"),"note-del","quiet danger",n.id)}</div></div>
  <input class="note-title" data-note-title value="${esc(n.title)}" placeholder="${L("Sem título","Untitled")}" maxlength="150" aria-label="${L("Título","Title")}">
  <input class="note-tags" data-note-tags value="${esc(n.tags.join(", "))}" placeholder="${L("tags separadas por vírgula","comma separated tags")}" aria-label="Tags">
  <div class="note-blocks">${n.blocks.map(blockHTML).join("")}</div>
  <div class="note-add row wrap">${[["p","Texto","Text"],["h","Título","Heading"],["todo","Lista","To-do"],["code","Código","Code"],["ink","Desenho","Drawing"]].map(([t,p,e])=>button("+ "+L(p,e),"note-add","quiet",t)).join("")}</div>
  <div id="noteConns" class="note-conns">${connsHTML(n)}</div>`;
}
function notesPage(){
  const n=noteById(activeNoteId),filters=[["all",L("Todas","All")],["pinned",L("Fixadas","Pinned")],["daily",L("Diário","Journal")]];
  return head(L("CADERNO","NOTEBOOK"),L("Notas","Notes"),L("Escreva, desenhe e conecte ideias ao seu mundo.","Write, draw and connect ideas to your world."),button(L("+ Nova nota","+ New note"),"note-new","primary")+button(L("Nota de hoje","Today's note"),"note-daily"))
   +`<div class="notes-layout ${n&&noteMobileEditor?"editing":""}"><aside class="notes-list"><input data-note-query value="${esc(noteQuery)}" placeholder="${L("Buscar nas notas…","Search notes…")}" aria-label="${L("Buscar nas notas","Search notes")}"><div class="tabs" style="margin:0">${filters.map(([v,l])=>`<button data-action="note-filter" data-value="${v}" class="${noteFilter===v?"selected":""}">${l}</button>`).join("")}</div><div class="notes-items">${noteItems()}</div></aside><section class="note-editor">${n?editorHTML(n):`<div class="empty"><p style="margin-bottom:18px">${L("Selecione uma nota ou comece uma nova.","Select a note or start a new one.")}</p><div class="row wrap" style="justify-content:center">${button(L("+ Nova nota","+ New note"),"note-new","primary")}${button(L("Nota de hoje","Today's note"),"note-daily")}</div></div>`}</section></div>`;
}
function initNoteEditor(){
  $$(".note-editor textarea").forEach(t=>{t.style.height="auto";t.style.height=t.scrollHeight+"px";});
  initInk($(".note-editor"));
}
function renderNoteEditor(focusBid){
  const n=noteById(activeNoteId),el=$(".note-editor");if(!n||!el)return;
  el.innerHTML=editorHTML(n);initNoteEditor();
  if(focusBid){const t=$(`[data-bt="${focusBid}"]`);t?.focus();t?.setSelectionRange(t.value.length,t.value.length);}
}
/* ---------- Desenho: caneta com pressão, rejeição de palma ---------- */
function initInk(root){
  $$("canvas[data-ink]",root).forEach(cv=>{
    const n=noteById(activeNoteId),b=n?.blocks.find(x=>x.id===cv.dataset.ink);if(!b)return;b.strokes=b.strokes||[];
    const ctx=cv.getContext("2d");let cur=null,penSeen=false;
    const draw=s=>{ctx.globalCompositeOperation=s.e?"destination-out":"source-over";ctx.strokeStyle=s.c;ctx.lineCap=ctx.lineJoin="round";for(let i=1;i<s.p.length;i++){const a=s.p[i-1],q=s.p[i];ctx.lineWidth=(s.e?18:s.w)*(.4+q[2]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();}};
    const redraw=()=>{ctx.globalCompositeOperation="source-over";ctx.clearRect(0,0,cv.width,cv.height);b.strokes.forEach(draw);};
    const pt=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height,e.pointerType==="pen"?(e.pressure||.5):.5];};
    redraw();
    cv.onpointerdown=e=>{if(e.pointerType==="pen")penSeen=true;if(e.pointerType==="touch"&&penSeen)return;e.preventDefault();cv.setPointerCapture(e.pointerId);const p=pt(e);cur={c:inkTool.c,w:inkTool.w,e:inkTool.erase,p:[p,[p[0]+.1,p[1],p[2]]]};draw(cur);};
    cv.onpointermove=e=>{if(!cur)return;cur.p.push(pt(e));draw({...cur,p:cur.p.slice(-2)});};
    const end=()=>{if(!cur)return;b.strokes.push(cur);cur=null;queueSave();};
    cv.onpointerup=end;cv.onpointercancel=end;
    cv._undo=()=>{b.strokes.pop();redraw();queueSave();};
    cv._clear=()=>{b.strokes=[];redraw();queueSave();};
  });
}
/* ---------- Ditado ---------- */
function dictate(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast(L("Seu navegador não suporta ditado por voz.","Your browser does not support voice dictation."),"warning");return;}
  const r=new SR();r.lang=currentLocale()==="pt-BR"?"pt-BR":"en-US";
  r.onresult=ev=>{const text=[...ev.results].map(x=>x[0].transcript).join(" ").trim(),n=noteById(activeNoteId);if(!n||!text)return;
    const last=n.blocks[n.blocks.length-1];if(last&&["p","h","todo"].includes(last.type)&&!last.text)last.text=text;else n.blocks.push({id:generateId("b"),type:"p",text});
    queueSave();renderNoteEditor();};
  r.onerror=()=>toast(L("Não foi possível captar o áudio.","Could not capture audio."),"error");
  r.start();toast(L("Ouvindo… fale agora.","Listening… speak now."));
}
/* ---------- Integração com o resto da Nolvya ---------- */
const _insp28=openInspector;
openInspector=function(id){
  _insp28(id);const p=$(".inspector");if(!p||HistoricalState||!getEntity(id))return;
  const ns=NB().filter(n=>n.links.includes(id));
  p.insertAdjacentHTML("beforeend",`<section style="margin-top:28px"><span class="eyebrow green">${L("NOTAS","NOTES")} · ${ns.length}</span>${ns.map(n=>button(esc(n.title||L("Sem título","Untitled")),"note-open","relation",n.id)).join("")}${button(L("+ Nota sobre isto","+ Note about this"),"note-from-entity","quiet",id)}</section>`);
};
const _rs28=renderSearch;
renderSearch=function(q){
  _rs28(q);if(!q.trim())return;const t=norm(q),hits=NB().filter(n=>norm(n.title+" "+noteText(n)+" "+n.tags.join(" ")).includes(t)).slice(0,5);
  if(hits.length)$("#commandResults")?.insertAdjacentHTML("beforeend",`<div class="eyebrow" style="padding:12px 10px">${L("Notas","Notes")}</div>`+hits.map(n=>`<button class="search-result" data-action="note-open" data-id="${esc(n.id)}">${icon("notes")} ${esc(n.title||L("Sem título","Untitled"))}</button>`).join(""));
};
const _sc28=saveCapture;
saveCapture=function(form){
  const fd=new FormData(form);if(fd.get("type")!=="document")return _sc28(form);
  const text=String(fd.get("text")||"").trim();if(!text)throw Error(L("Escreva algo primeiro","Write something first"));
  const n=mkNote(text.slice(0,60),[{id:generateId("b"),type:"p",text}]),ctx=form.dataset.context&&getEntity(form.dataset.context);
  if(ctx&&fd.has("connect"))n.blocks[0].text+=` [[${entityName(ctx)}]]`;
  parseLinks(n);StorageService.save();closeModal();render();toast(L("Nota salva no Caderno.","Note saved to Notebook."));
};
const _render28=render;
render=function(){
  if(routeInfo().page!=="notes"){_render28();return;}
  if(HistoricalState){HistoricalState=null;historicalAt=null;}
  clearTimeout(graphSearchTimer);routeCleanup();routeCleanup=()=>{};clearTimeout(simulationTimer);document.body.classList.remove("focus-active");projectId=null;
  renderShell();$("#main").innerHTML=notesPage();initNoteEditor();updateBillNavBadge();
};
/* ---------- Ações ---------- */
document.addEventListener("click",e=>{
  const el=e.target.closest("[data-action]");if(!el)return;
  const a=el.dataset.action,id=el.dataset.id,v=el.dataset.value;
  if(!["note-open","note-new","note-daily","note-add","note-pin","note-del","note-del-ok","note-md","note-voice","note-back","note-filter","note-create-linked","note-from-entity","nb-up","nb-down","nb-del","ink-color","ink-erase","ink-undo","ink-clear"].includes(a))return;
  e.preventDefault();e.stopImmediatePropagation();
  const n=noteById(activeNoteId),idx=n?.blocks.findIndex(b=>b.id===id),cv=()=>el.closest(".nblock")?.querySelector("canvas");
  try{
    if(a==="note-open"){closeModal();closeInspector();openNote(id);}
    if(a==="note-new"){const x=mkNote("");StorageService.save();openNote(x.id);requestAnimationFrame(()=>$("[data-note-title]")?.focus());}
    if(a==="note-daily")dailyNote();
    if(a==="note-from-entity"){const ent=getEntity(id),x=mkNote(L("Notas · ","Notes · ")+entityName(ent),[{id:generateId("b"),type:"p",text:`[[${entityName(ent)}]] `}]);parseLinks(x);StorageService.save();closeInspector();openNote(x.id);}
    if(a==="note-create-linked"){const x=mkNote(v);StorageService.save();openNote(x.id);}
    if(a==="note-back"){noteMobileEditor=false;render();}
    if(a==="note-filter"){noteFilter=v;render();}
    if(!n)return;
    if(a==="note-add"){const b={id:generateId("b"),type:id,text:"",done:false};n.blocks.push(b);queueSave();renderNoteEditor(b.id);}
    if(a==="note-pin"){n.pinned=!n.pinned;StorageService.save();render();}
    if(a==="note-md")download((n.title||"nota").replace(/[^\w\- ]+/g,"")+".md",noteMD(n),"text/markdown");
    if(a==="note-voice")dictate();
    if(a==="note-del")modal(L("Excluir esta nota?","Delete this note?"),`<p>${L("Esta ação remove a nota e seus desenhos deste espaço de trabalho.","This removes the note and its drawings from this workspace.")}</p>`,button(t("common.cancel"),"close-modal")+button(L("Excluir","Delete"),"note-del-ok","danger",id));
    if(a==="note-del-ok"){AppState.notes=NB().filter(x=>x.id!==id);activeNoteId=null;noteMobileEditor=false;StorageService.save();closeModal();render();toast(L("Nota excluída.","Note deleted."));}
    if(a==="nb-del"&&n.blocks.length>1){n.blocks.splice(idx,1);queueSave();renderNoteEditor();}
    if((a==="nb-up"&&idx>0)||(a==="nb-down"&&idx<n.blocks.length-1)){const j=a==="nb-up"?idx-1:idx+1;[n.blocks[idx],n.blocks[j]]=[n.blocks[j],n.blocks[idx]];queueSave();renderNoteEditor();}
    if(a==="ink-color"){inkTool.c=v;inkTool.erase=false;}
    if(a==="ink-erase"){inkTool.erase=!inkTool.erase;toast(inkTool.erase?L("Borracha ativa","Eraser on"):L("Caneta ativa","Pen on"));}
    if(a==="ink-undo")cv()?._undo();
    if(a==="ink-clear")cv()?._clear();
  }catch(err){toast(err.message||t("errors.incomplete"),"error");}
},true);
document.addEventListener("input",e=>{
  const t=e.target,n=noteById(activeNoteId);if(!n&&!t.matches?.("[data-note-query]"))return;
  if(t.matches("[data-note-query]")){noteQuery=t.value;$(".notes-items").innerHTML=noteItems();return;}
  if(t.matches("[data-note-title]")){n.title=t.value;queueSave();$(".notes-items").innerHTML=noteItems();return;}
  if(t.matches("[data-note-tags]")){n.tags=t.value.split(",").map(s=>s.trim().replace(/^#/,"")).filter(Boolean);queueSave();return;}
  if(t.matches("textarea[data-bt]")){
    const b=n.blocks.find(x=>x.id===t.dataset.bt);if(!b)return;b.text=t.value;
    t.style.height="auto";t.style.height=t.scrollHeight+"px";
    let m;
    if(b.type==="p"&&(m=b.text.match(/^(#{1,3}\s|(?:\[\]|- \[ ?\])\s|```)/))){b.type=m[1][0]==="#"?"h":m[1][0]==="`"?"code":"todo";b.text=b.text.slice(m[1][0]==="`"?3:m[1].length);queueSave();renderNoteEditor(b.id);return;}
    queueSave();clearTimeout(connTimer);connTimer=setTimeout(()=>{const c=$("#noteConns");if(c)c.innerHTML=connsHTML(n);},350);
  }
});
document.addEventListener("change",e=>{
  const t=e.target;if(!t.matches?.("input[data-bdone]"))return;
  const b=noteById(activeNoteId)?.blocks.find(x=>x.id===t.dataset.bdone);if(b){b.done=t.checked;queueSave();}
});
document.addEventListener("keydown",e=>{
  const t=e.target.closest?.("textarea[data-bt]");if(!t||e.isComposing)return;
  const n=noteById(activeNoteId),i=n?.blocks.findIndex(x=>x.id===t.dataset.bt);if(!n||i<0)return;const b=n.blocks[i];
  if(e.key==="Enter"&&!e.shiftKey&&b.type!=="code"){
    e.preventDefault();const nb={id:generateId("b"),type:b.type==="todo"?"todo":"p",text:"",done:false};
    if(b.type==="todo"&&!b.text.trim()){b.type="p";renderNoteEditor(b.id);queueSave();return;}
    n.blocks.splice(i+1,0,nb);queueSave();renderNoteEditor(nb.id);
  }else if(e.key==="Backspace"&&!b.text&&n.blocks.length>1){
    e.preventDefault();n.blocks.splice(i,1);queueSave();renderNoteEditor(n.blocks[Math.max(0,i-1)].id);
  }
},true);

/* NOLVYA 2.9 — Estudos: matérias, flashcards (repetição espaçada), foco Pomodoro, plano reverso, notas e radar */
i18n.en.nav.study="Study";i18n["pt-BR"].nav.study="Estudos";
paths.study="M2 9l10-5 10 5-10 5z M6 11v5c3 2 9 2 12 0v-5";
if(!routes.includes("study"))routes.splice(routes.indexOf("bills"),0,"study");
const _mig29=MigrationService.migrateToCurrent;
MigrationService.migrateToCurrent=function(d){const o=_mig29(d);o.study=o.study&&typeof o.study==="object"?o.study:{};return o;};
const ST=()=>{const s=AppState.study=AppState.study&&typeof AppState.study==="object"?AppState.study:{};s.subjects=s.subjects||[];s.cards=s.cards||[];s.sessions=s.sessions||[];return s;};
let studyTab="subjects",reviewQueue=[],reviewShown=false,reviewSubject="all",planDraft=null;
const pomo={mode:"focus",subject:"",end:0,left:25*60,running:false,focusMin:25,breakMin:5};
const subjById=id=>ST().subjects.find(s=>s.id===id),cardById=id=>ST().cards.find(c=>c.id===id);
const dayDiff=iso=>Math.round((Date.parse(iso+"T12:00:00")-Date.parse(isoDay(0)+"T12:00:00"))/864e5);
const fmtClock=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
const studyMin=(sub,days)=>ST().sessions.filter(x=>x.date>=isoDay(1-days)&&(!sub||x.subject===sub)).reduce((a,x)=>a+x.minutes,0);
const dueCards=sub=>ST().cards.filter(c=>c.due<=isoDay(0)&&(!sub||sub==="all"||c.subject===sub));
function gradeStats(s){const g=s.grades||[],w=g.reduce((a,x)=>a+x.weight,0),sum=g.reduce((a,x)=>a+x.score*x.weight,0),target=s.target||7;return{avg:w?sum/w:null,w,target,need:w<100?(target*100-sum)/(100-w):null};}
function gradeLine(s){
  const g=gradeStats(s);if(g.avg===null)return L("Sem notas lançadas","No grades yet");
  const tail=g.w>=100?(g.avg>=g.target?L("Meta atingida","Target reached"):L("Meta não atingida","Target missed")):g.need<=0?L("meta garantida","target secured"):g.need>10?L(`meta ${g.target} inalcançável`,`target ${g.target} out of reach`):L(`precisa de ${g.need.toFixed(1)} no restante`,`needs ${g.need.toFixed(1)} on the rest`);
  return `${L("Média","Avg")} ${g.avg.toFixed(1)} · ${tail}`;
}
function studyStreak(){const days=new Set(ST().sessions.map(x=>x.date));let n=0,i=days.has(isoDay(0))?0:1;while(days.has(isoDay(-i))){n++;i++;}return n;}
function radarAlerts(){
  return ST().subjects.filter(s=>s.exam&&dayDiff(s.exam)>=0&&dayDiff(s.exam)<=21).map(s=>{const h=studyMin(s.id,7)/60,goal=s.goal||5;return h<goal*.6?L(`${s.name}: prova em ${dayDiff(s.exam)} dia(s) e só ${h.toFixed(1)} h estudadas nos últimos 7 dias (meta ${goal} h).`,`${s.name}: exam in ${dayDiff(s.exam)} day(s), only ${h.toFixed(1)} h studied in 7 days (goal ${goal} h).`):null;}).filter(Boolean);
}
function heatHTML(){
  const map={};ST().sessions.forEach(x=>map[x.date]=(map[x.date]||0)+x.minutes);
  return `<div class="heat" role="img" aria-label="${L("Mapa de estudo das últimas 12 semanas","Study heatmap, last 12 weeks")}">${Array.from({length:84},(_,i)=>{const d=isoDay(i-83),m=map[d]||0,l=m>=120?4:m>=60?3:m>=30?2:m>0?1:0;return `<i class="h${l}" title="${d} · ${m} min"></i>`;}).join("")}</div>`;
}
function subjectCard(s){
  const d=s.exam?dayDiff(s.exam):null,due=dueCards(s.id).length;
  return `<article class="panel subj-card" style="border-top:3px solid ${esc(s.color)}"><div class="row between"><h3>${esc(s.name)}</h3>${s.exam?badge(d<0?L("prova passou","exam done"):d===0?L("prova hoje","exam today"):L(`prova em ${d} d`,`exam in ${d} d`)):""}</div><p class="meta" style="margin:10px 0">${(studyMin(s.id,7)/60).toFixed(1)} h / ${s.goal||5} h ${L("na semana","this week")} · ${due} ${L("cartões para revisar","cards due")}</p><div class="progress"><i style="width:${Math.min(100,studyMin(s.id,7)/60/(s.goal||5)*100)}%;background:${esc(s.color)}"></i></div><p class="meta" style="margin:12px 0">${esc(gradeLine(s))}</p><div class="row wrap">${button(L("Notas","Grades"),"subj-grades","",s.id)}${button(L("Estudar","Study"),"study-focus-subj","",s.id)}${button(L("Editar","Edit"),"subj-edit","quiet",s.id)}</div></article>`;
}
function subjectsTab(){
  const S=ST(),al=radarAlerts(),week=studyMin(null,7);
  return (al.length?`<section class="panel" style="border-color:#f6c45344;margin-bottom:20px"><span class="eyebrow" style="color:var(--yellow)">${L("RADAR DE LACUNAS","GAP RADAR")}</span>${al.map(a=>`<p style="margin-top:10px">${esc(a)}</p>`).join("")}</section>`:"")
   +`<div class="metrics"><div><small>${L("Sequência","Streak")}</small><strong>${studyStreak()} ${L("dias","days")}</strong></div><div><small>${L("Esta semana","This week")}</small><strong>${(week/60).toFixed(1)} h</strong></div><div><small>${L("Cartões para hoje","Cards due")}</small><strong>${dueCards().length}</strong></div><div><small>${L("Matérias","Subjects")}</small><strong>${S.subjects.length}</strong></div></div>`
   +`<div class="eyebrow section-label">${L("ÚLTIMAS 12 SEMANAS","LAST 12 WEEKS")}</div>${heatHTML()}<div style="margin:26px 0 12px" class="eyebrow">${L("MATÉRIAS","SUBJECTS")}</div>`
   +(S.subjects.length?`<div class="subj-grid">${S.subjects.map(subjectCard).join("")}</div>`:`<div class="empty">${L("Adicione sua primeira matéria para começar.","Add your first subject to get started.")}<div style="margin-top:16px">${button(L("+ Matéria","+ Subject"),"subj-new","primary")}</div></div>`);
}
function reviewTab(){
  const S=ST(),due=dueCards(reviewSubject),c=cardById(reviewQueue[0]);
  const bar=`<div class="row wrap" style="margin-bottom:20px"><label style="margin:0">${L("Matéria","Subject")}<select data-rsubject><option value="all">${L("Todas","All")}</option>${S.subjects.map(s=>`<option value="${esc(s.id)}" ${reviewSubject===s.id?"selected":""}>${esc(s.name)}</option>`).join("")}</select></label><span class="spacer"></span>${button(L("+ Cartão","+ Card"),"card-new")}${button(L("Importar das Notas","Import from Notes"),"card-import")}</div>`;
  if(c){
    return bar+`<section class="flash panel"><small class="meta">${reviewQueue.length} ${L("restantes","left")} · ${esc(subjById(c.subject)?.name||"")}</small><div class="flash-face">${esc(c.front)}</div>${reviewShown?`<div class="flash-face back">${esc(c.back)}</div><div class="row wrap" style="justify-content:center">${[[0,L("Errei","Again")],[1,L("Difícil","Hard")],[2,L("Bom","Good")],[3,L("Fácil","Easy")]].map(([q,l])=>`<button class="${q===2?"primary":""}" data-action="review-grade" data-value="${q}">${l}</button>`).join("")}</div>`:`<div class="row" style="justify-content:center">${button(L("Mostrar resposta","Show answer"),"review-show","primary")}</div>`}<div class="row" style="justify-content:center;margin-top:16px">${button(L("Encerrar","End"),"review-end","quiet")}</div></section>`;
  }
  return bar+`<div class="panel" style="text-align:center;padding:40px"><h2>${due.length?`${due.length} ${L("cartões para revisar","cards to review")}`:L("Tudo em dia por hoje.","All caught up for today.")}</h2><p style="margin:12px 0 22px">${S.cards.length} ${L("cartões no total. Dica: escreva “pergunta :: resposta” numa nota e importe.","cards total. Tip: write “question :: answer” in a note and import it.")}</p>${due.length?button(L("Começar revisão","Start review"),"study-start","primary"):""}</div>`;
}
function focusTab(){
  const S=ST();
  return `<section class="panel pomo"><span class="eyebrow green">${pomo.mode==="focus"?L("FOCO","FOCUS"):L("PAUSA","BREAK")}</span><div id="pomoClock" class="pomo-clock">${fmtClock(pomo.left)}</div><div class="row wrap" style="justify-content:center"><label style="margin:0">${L("Matéria","Subject")}<select data-pomo="subject"><option value="">—</option>${S.subjects.map(s=>`<option value="${esc(s.id)}" ${pomo.subject===s.id?"selected":""}>${esc(s.name)}</option>`).join("")}</select></label><label style="margin:0">${L("Foco (min)","Focus (min)")}<input type="number" min="1" max="180" data-pomo="focus" value="${pomo.focusMin}"></label><label style="margin:0">${L("Pausa (min)","Break (min)")}<input type="number" min="1" max="60" data-pomo="break" value="${pomo.breakMin}"></label></div><div class="row wrap" style="justify-content:center;margin-top:20px">${pomo.running?button(L("Pausar","Pause"),"pomo-pause"):button(L("Iniciar","Start"),"pomo-start","primary")}${button(L("Reiniciar","Reset"),"pomo-reset","quiet")}</div><p class="meta" style="margin-top:18px">${L("Sessões de foco concluídas contam no mapa de estudo e na meta semanal da matéria.","Completed focus sessions count towards the heatmap and weekly goal.")}</p></section>`;
}
function planTab(){
  const S=ST();
  return `<form id="planForm" class="panel"><div class="form-grid">${selectField("subject",L("Matéria (com data de prova)","Subject (with exam date)"),S.subjects.filter(s=>s.exam).map(s=>({value:s.id,label:`${s.name} · ${s.exam}`})),"")}<label class="full">${L("Tópicos, um por linha","Topics, one per line")}<textarea name="topics" required rows="6" placeholder="${L("Limites\nDerivadas\nIntegrais","Limits\nDerivatives\nIntegrals")}"></textarea></label></div><button class="primary" type="submit">${L("Gerar plano reverso","Generate reverse plan")}</button><p class="meta" style="margin-top:12px">${L("Distribui os tópicos entre hoje e a prova, reservando o último dia para revisão geral.","Spreads topics between today and the exam, keeping the last day for a final review.")}</p></form><div id="planOut"></div>`;
}
function studyPage(){
  const tabs=[["subjects",L("Matérias","Subjects")],["review",L("Revisar","Review")],["focus",L("Foco","Focus")],["plan",L("Plano","Plan")]];
  return head(L("ÁREA ACADÊMICA","ACADEMIC AREA"),L("Estudos","Study"),L("Matérias, revisão espaçada, foco e plano até a prova.","Subjects, spaced review, focus and a plan up to the exam."),button(L("+ Matéria","+ Subject"),"subj-new","primary"))
   +`<div class="tabs">${tabs.map(([v,l])=>`<button data-action="study-tab" data-value="${v}" class="${studyTab===v?"selected":""}">${l}</button>`).join("")}</div>`+({subjects:subjectsTab,review:reviewTab,focus:focusTab,plan:planTab}[studyTab])();
}
/* ---------- Modais ---------- */
function subjModal(id){
  const s=subjById(id)||{name:"",exam:"",color:"#00d9ff",goal:5,target:7};
  modal(id?L("Editar matéria","Edit subject"):L("Nova matéria","New subject"),`<form id="subjForm" data-id="${esc(id||"")}"><div class="form-grid"><div class="full">${field("name",L("Nome","Name"),s.name,"text",'required maxlength="80"')}</div>${field("exam",L("Data da prova","Exam date"),s.exam||"","date")}${field("color",L("Cor","Color"),s.color,"color")}${field("goal",L("Meta semanal (horas)","Weekly goal (hours)"),s.goal||5,"number",'min="1" max="60" step="0.5"')}${field("target",L("Média desejada","Target average"),s.target||7,"number",'min="1" max="10" step="0.1"')}</div></form>`,(id?button(L("Excluir","Delete"),"subj-del","danger",id):"")+`<button class="primary" form="subjForm" type="submit">${t("common.save")}</button>`);
}
function gradesModal(id){
  const s=subjById(id);if(!s)return;s.grades=s.grades||[];
  modal(L("Notas · ","Grades · ")+esc(s.name),`<p style="margin-bottom:14px">${esc(gradeLine(s))}</p>${s.grades.map(g=>`<div class="row between health-factor"><span>${esc(g.name)} · ${g.score} · ${g.weight}%</span>${button("×","grade-del","quiet",g.id+"|"+id)}</div>`).join("")||`<p class="meta">${L("Nenhuma nota ainda.","No grades yet.")}</p>`}<form id="gradeForm" data-id="${esc(id)}" style="margin-top:18px"><div class="form-grid">${field("name",L("Avaliação","Assessment"),"","text",'required maxlength="60"')}${field("score",L("Nota (0–10)","Score (0–10)"),"","number",'required min="0" max="10" step="0.1"')}${field("weight",L("Peso (%)","Weight (%)"),"","number",'required min="1" max="100"')}</div></form>`,`<button class="primary" form="gradeForm" type="submit">${L("Adicionar nota","Add grade")}</button>`);
}
const subjOpts=()=>ST().subjects.map(s=>({value:s.id,label:s.name}));
function cardModal(){
  if(!ST().subjects.length){toast(L("Crie uma matéria primeiro.","Create a subject first."),"warning");return;}
  modal(L("Novo cartão","New card"),`<form id="cardForm">${selectField("subject",L("Matéria","Subject"),subjOpts(),reviewSubject!=="all"?reviewSubject:"")}<label>${L("Frente (pergunta)","Front (question)")}<textarea name="front" required maxlength="500"></textarea></label><label>${L("Verso (resposta)","Back (answer)")}<textarea name="back" required maxlength="1000"></textarea></label></form>`,`<button class="primary" form="cardForm" type="submit">${t("common.save")}</button>`);
}
function importModal(){
  if(!ST().subjects.length||!NB().length){toast(L("Precisa de uma matéria e de uma nota com linhas “pergunta :: resposta”.","Needs a subject and a note with “question :: answer” lines."),"warning");return;}
  modal(L("Importar das Notas","Import from Notes"),`<form id="importForm">${selectField("note",L("Nota","Note"),NB().map(n=>({value:n.id,label:n.title||"…"})),"")}${selectField("subject",L("Matéria","Subject"),subjOpts(),"")}<p class="meta">${L("Cada linha no formato “pergunta :: resposta” vira um cartão.","Each “question :: answer” line becomes a card.")}</p></form>`,`<button class="primary" form="importForm" type="submit">${L("Importar","Import")}</button>`);
}
/* ---------- Lógica ---------- */
function gradeCard(q){
  const id=reviewQueue.shift(),c=cardById(id);if(!c)return;
  if(q===0){c.ease=Math.max(1.3,c.ease-.2);c.lapses=(c.lapses||0)+1;c.reps=0;c.interval=0;reviewQueue.push(id);}
  else{c.reps++;c.interval=c.reps===1?1:c.reps===2?(q===3?4:3):Math.max(1,Math.round(c.interval*c.ease*(q===1?.8:q===3?1.3:1)));c.ease=Math.max(1.3,c.ease+(q===1?-.15:q===3?.15:0));c.due=isoDay(c.interval);}
  reviewShown=false;StorageService.save();
}
function beep(){try{const c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.setValueAtTime(.15,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.8);o.start();o.stop(c.currentTime+.8);}catch{}}
function pomoDone(){
  pomo.running=false;
  if(pomo.mode==="focus"){ST().sessions.push({id:generateId("session"),subject:pomo.subject,date:isoDay(0),minutes:pomo.focusMin});StorageService.save();pomo.mode="break";pomo.left=pomo.breakMin*60;}
  else{pomo.mode="focus";pomo.left=pomo.focusMin*60;}
  beep();const msg=pomo.mode==="break"?L("Foco concluído. Hora da pausa!","Focus done. Break time!"):L("Pausa terminou. Vamos voltar?","Break over. Ready?");
  toast(msg);try{if(typeof Notification!=="undefined"&&Notification.permission==="granted")new Notification("Nolvya",{body:msg});}catch{}
  document.title="NOLVYA ONE — Seu mundo conectado";if(routeInfo().page==="study")render();
}
setInterval(()=>{
  if(!pomo.running)return;pomo.left=Math.max(0,Math.round((pomo.end-Date.now())/1000));
  const c=$("#pomoClock");if(c)c.textContent=fmtClock(pomo.left);document.title=fmtClock(pomo.left)+" · Nolvya";
  if(pomo.left<=0)pomoDone();
},1000);
function buildPlan(s,topics){
  const days=dayDiff(s.exam);if(days<2)throw Error(L("A prova precisa estar a pelo menos 2 dias.","The exam must be at least 2 days away."));
  const rows=topics.map((t,i)=>({date:isoDay(Math.floor(i*(days-1)/topics.length)),title:`${s.name}: ${t}`}));
  rows.push({date:isoDay(days-1),title:`${s.name}: ${L("revisão geral","final review")}`});return rows;
}
/* ---------- Render ---------- */
const _render29=render;
render=function(){
  if(routeInfo().page!=="study"){_render29();return;}
  if(HistoricalState){HistoricalState=null;historicalAt=null;}
  clearTimeout(graphSearchTimer);routeCleanup();routeCleanup=()=>{};clearTimeout(simulationTimer);document.body.classList.remove("focus-active");projectId=null;
  renderShell();$("#main").innerHTML=studyPage();updateBillNavBadge();
};
/* ---------- Ações ---------- */
const studyActions=["study-tab","subj-new","subj-edit","subj-del","subj-del-ok","subj-grades","grade-del","study-focus-subj","card-new","card-import","study-start","review-show","review-grade","review-end","pomo-start","pomo-pause","pomo-reset","plan-create"];
document.addEventListener("click",e=>{
  const el=e.target.closest("[data-action]");if(!el||!studyActions.includes(el.dataset.action))return;
  e.preventDefault();e.stopImmediatePropagation();const a=el.dataset.action,id=el.dataset.id,v=el.dataset.value,S=ST();
  try{
    if(a==="study-tab"){studyTab=v;render();}
    if(a==="subj-new")subjModal();
    if(a==="subj-edit")subjModal(id);
    if(a==="subj-grades")gradesModal(id);
    if(a==="subj-del")modal(L("Excluir matéria?","Delete subject?"),`<p>${L("Remove a matéria, seus cartões e notas lançadas.","Removes the subject, its cards and grades.")}</p>`,button(t("common.cancel"),"close-modal")+button(L("Excluir","Delete"),"subj-del-ok","danger",id));
    if(a==="subj-del-ok"){S.subjects=S.subjects.filter(s=>s.id!==id);S.cards=S.cards.filter(c=>c.subject!==id);StorageService.save();closeModal();render();}
    if(a==="grade-del"){const [gid,sid]=id.split("|"),s=subjById(sid);s.grades=s.grades.filter(g=>g.id!==gid);StorageService.save();gradesModal(sid);}
    if(a==="study-focus-subj"){pomo.subject=id;studyTab="focus";render();}
    if(a==="card-new")cardModal();
    if(a==="card-import")importModal();
    if(a==="study-start"){reviewQueue=dueCards(reviewSubject).map(c=>c.id);reviewShown=false;render();}
    if(a==="review-show"){reviewShown=true;render();}
    if(a==="review-grade"){gradeCard(+v);render();}
    if(a==="review-end"){reviewQueue=[];reviewShown=false;render();}
    if(a==="pomo-start"){if(typeof Notification!=="undefined"&&Notification.permission==="default")Notification.requestPermission();pomo.end=Date.now()+pomo.left*1000;pomo.running=true;render();}
    if(a==="pomo-pause"){pomo.running=false;document.title="NOLVYA ONE — Seu mundo conectado";render();}
    if(a==="pomo-reset"){pomo.running=false;pomo.mode="focus";pomo.left=pomo.focusMin*60;document.title="NOLVYA ONE — Seu mundo conectado";render();}
    if(a==="plan-create"&&planDraft){
      const p=mkEnt("project",L("Estudar: ","Study: ")+planDraft.s.name,{description:L("Plano reverso até a prova.","Reverse plan up to the exam."),status:"In Progress",deadline:planDraft.s.exam},0);
      planDraft.rows.forEach(r=>{const t2=mkEnt("task",r.title,{status:"Planned",project:p.id,dueDate:r.date},0);mkRel(t2,p,"belongs_to");});
      EventService.emit("project_created",p.id,p.name+" criado a partir do plano");planDraft=null;toast(L("Projeto e tarefas criados.","Project and tasks created."));Router.navigate("projects");
    }
  }catch(err){toast(err.message||t("errors.incomplete"),"error");}
},true);
document.addEventListener("submit",e=>{
  const f=e.target;if(!["subjForm","gradeForm","cardForm","importForm","planForm"].includes(f.id))return;
  e.preventDefault();e.stopImmediatePropagation();const d=Object.fromEntries(new FormData(f)),S=ST();
  try{
    if(f.id==="subjForm"){
      const o={name:d.name.trim(),exam:d.exam||"",color:d.color,goal:+d.goal||5,target:+d.target||7},s=subjById(f.dataset.id);
      if(s)Object.assign(s,o);else S.subjects.push({id:generateId("subject"),grades:[],...o});
      StorageService.save();closeModal();render();toast(L("Matéria salva.","Subject saved."));
    }
    if(f.id==="gradeForm"){const s=subjById(f.dataset.id);if(gradeStats(s).w+ +d.weight>100)throw Error(L("A soma dos pesos passa de 100%.","Weights exceed 100%."));s.grades.push({id:generateId("grade"),name:d.name.trim(),score:+d.score,weight:+d.weight});StorageService.save();gradesModal(s.id);render();}
    if(f.id==="cardForm"){S.cards.push({id:generateId("card"),subject:d.subject,front:d.front.trim(),back:d.back.trim(),ease:2.5,interval:0,reps:0,due:isoDay(0)});StorageService.save();closeModal();render();toast(L("Cartão criado.","Card created."));}
    if(f.id==="importForm"){
      const n=noteById(d.note);let c=0;
      noteText(n).split("\n").forEach(line=>{const i=line.indexOf("::");if(i<1)return;const q=line.slice(0,i).trim(),a=line.slice(i+2).trim();
        if(q&&a&&!S.cards.some(x=>x.subject===d.subject&&x.front===q)){S.cards.push({id:generateId("card"),subject:d.subject,front:q,back:a,ease:2.5,interval:0,reps:0,due:isoDay(0)});c++;}});
      StorageService.save();closeModal();render();toast(L(`${c} cartões importados.`,`${c} cards imported.`),c?"success":"warning");
    }
    if(f.id==="planForm"){
      const s=subjById(d.subject),topics=d.topics.split("\n").map(x=>x.trim()).filter(Boolean);if(!s)throw Error(L("Escolha uma matéria com data de prova.","Pick a subject with an exam date."));
      planDraft={s,rows:buildPlan(s,topics)};
      $("#planOut").innerHTML=`<section class="panel" style="margin-top:20px"><h3>${L("Plano até","Plan until")} ${localDateValue(s.exam)}</h3>${planDraft.rows.map(r=>`<div class="row between health-factor"><span>${esc(r.title)}</span><span class="meta">${localDateValue(r.date)}</span></div>`).join("")}<div style="margin-top:18px">${button(L("Criar projeto e tarefas","Create project and tasks"),"plan-create","primary")}</div></section>`;
    }
  }catch(err){toast(err.message||t("errors.incomplete"),"error");}
},true);
document.addEventListener("change",e=>{
  const t2=e.target;
  if(t2.matches?.("[data-rsubject]")){reviewSubject=t2.value;reviewQueue=[];render();}
  if(t2.matches?.("[data-pomo]")){
    const k=t2.dataset.pomo;if(k==="subject")pomo.subject=t2.value;
    else{const n=Math.max(1,Math.min(k==="focus"?180:60,+t2.value||1));if(k==="focus")pomo.focusMin=n;else pomo.breakMin=n;if(!pomo.running)pomo.left=(pomo.mode==="focus"?pomo.focusMin:pomo.breakMin)*60;}
    if(!pomo.running)render();
  }
});

/* NOLVYA 3.0 — Radar: colisões entre áreas da vida + termômetro financeiro */
i18n.en.nav.radar="Radar";i18n["pt-BR"].nav.radar="Radar";
paths.radar="M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M12 12l6-6 M12 3a9 9 0 1 0 9 9";
if(!routes.includes("radar"))routes.splice(routes.indexOf("bills"),0,"radar");
const _mig30=MigrationService.migrateToCurrent;
MigrationService.migrateToCurrent=function(d){const o=_mig30(d);o.finance=o.finance&&typeof o.finance==="object"?o.finance:{income:0};return o;};
const FN=()=>(AppState.finance=AppState.finance&&typeof AppState.finance==="object"?AppState.finance:{income:0});
let radarTab="collisions";
const money=v=>{try{return new Intl.NumberFormat(billLocale(),{style:"currency",currency:"BRL"}).format(v);}catch{return "R$ "+v.toFixed(2);}};
const AREA={work:{c:"#00ff87",n:()=>L("Trabalho","Work")},finance:{c:"#f6c453",n:()=>L("Finanças","Finance")},study:{c:"#00d9ff",n:()=>L("Estudos","Study")}};
function billOccurrences(b,h){
  const out=[],end=isoDay(h);let d=b.dueDate;
  for(let i=0;i<12&&d&&d<=end;i++){out.push(d);if(!b.recurrence||b.recurrence==="none")break;d=nextBillDate(d,b.recurrence);}
  return out;
}
function radarItems(h=14){
  const now=isoDay(0),end=isoDay(h),out=[];
  const push=(date,area,w,label,act,id)=>{const d=date<now?now:date;if(d<=end)out.push({date:d,area,w,label,act,id,late:date<now});};
  AppState.tasks.filter(t=>!t.archived&&t.status!=="Done"&&t.dueDate).forEach(t=>push(t.dueDate,"work",({Critical:4,High:3,Medium:2}[t.priority]||1)+(t.status==="Blocked"?1:0),entityName(t),"inspect",t.id));
  AppState.projects.filter(p=>!p.archived&&p.deadline&&p.status!=="Done").forEach(p=>push(p.deadline,"work",4,L("Prazo: ","Deadline: ")+p.name,"inspect",p.id));
  AppState.goals.filter(g=>!g.archived&&g.targetDate&&g.progress<100).forEach(g=>push(g.targetDate,"work",3,L("Meta: ","Goal: ")+g.name,"inspect",g.id));
  AppState.bills.filter(b=>!b.paid&&b.dueDate).forEach(b=>billOccurrences(b,h).forEach(d=>push(d,"finance",d<now?3:2,`${b.title} · ${billMoney(b)}`,"route","bills")));
  ST().subjects.filter(s=>s.exam&&s.exam>=now).forEach(s=>push(s.exam,"study",5,L("Prova: ","Exam: ")+s.name,"route","study"));
  return out;
}
function collisions(h=14){
  const items=radarItems(h),days=Array.from({length:h+1},(_,i)=>isoDay(i)),by=d=>items.filter(x=>x.date===d),cl=[];
  for(let i=0;i<=h-2;i++){
    const its=days.slice(i,i+3).flatMap(by);
    if(its.reduce((a,x)=>a+x.w,0)>=10&&new Set(its.map(x=>x.area)).size>=2){const last=cl[cl.length-1];if(last&&i<=last.j)last.j=i+2;else cl.push({i,j:i+2});}
  }
  return cl.map(c=>{const its=days.slice(c.i,c.j+1).flatMap(by);return{from:days[c.i],to:days[c.j],score:its.reduce((a,x)=>a+x.w,0),areas:[...new Set(its.map(x=>x.area))],items:its};});
}
function advice(c){
  const a=[],has=k=>c.items.some(x=>x.area===k),bills=c.items.filter(x=>x.area==="finance").length;
  if(has("study")&&has("finance"))a.push(L("Pague as contas antes da prova para não dividir a atenção.","Pay bills before the exam so they don't split your focus."));
  if(has("study")&&has("work"))a.push(L("Antecipe as entregas de trabalho para antes da semana de prova.","Move work deliveries ahead of exam week."));
  if(bills>=2)a.push(L("Vários vencimentos juntos: antecipe um ou peça outra data de vencimento.","Several bills together: pay one early or ask for another due date."));
  if(has("work")&&!has("study")&&c.items.length>=4)a.push(L("Muitas entregas na mesma janela: renegocie o prazo de uma delas.","Many deliveries in one window: renegotiate one deadline."));
  if(c.items.some(x=>x.late))a.push(L("Há itens atrasados: resolva-os primeiro, eles pesam em todo o resto.","Overdue items: clear them first, they weigh on everything else."));
  return a.length?a:[L("Distribua estes itens em dias diferentes.","Spread these items over different days.")];
}
/* ---------- Termômetro financeiro ---------- */
function finHealth(){
  const now=isoDay(0),brl=b=>!b.currency||b.currency==="BRL",open=AppState.bills.filter(b=>!b.paid&&b.dueDate),income=+FN().income||0;
  const overdue=open.filter(b=>b.dueDate<now).length,due7=open.filter(b=>b.dueDate>=now&&b.dueDate<=isoDay(7)).length;
  const commit=open.filter(brl).reduce((a,b)=>a+billOccurrences(b,30).filter(d=>d>=now||d<now).length*(Number(b.amount)||0),0);
  const ratio=income?commit/income:null,reserve=AppState.goals.find(g=>!g.archived&&/reserva|emerg|emergen/i.test(entityName(g)));
  const factors=[
    [L("Contas vencidas","Overdue bills"),-Math.min(35,overdue*12)],
    [L("Vencendo em 7 dias","Due in 7 days"),-Math.min(10,due7*3)],
    [L("Comprometimento da renda (30 dias)","Income committed (30 days)"),ratio===null?0:ratio>.8?-30:ratio>.6?-18:ratio>.4?-8:0],
    [L("Reserva de emergência","Emergency fund"),reserve?Math.round(reserve.progress*.15):0],
    [L("Contas com aviso ativo","Bills with reminders"),open.length&&open.every(b=>b.notify!==false)?5:0]
  ];
  const score=Math.max(0,Math.min(100,Math.round(80+factors.reduce((a,f)=>a+f[1],0))));
  return{score,label:healthLabel(score),factors,commit,ratio,income,reserve:!!reserve};
}
function weeklyCommit(){
  const now=isoDay(0),w=[0,0,0,0,0];
  AppState.bills.filter(b=>!b.paid&&b.dueDate&&(!b.currency||b.currency==="BRL")).forEach(b=>billOccurrences(b,34).forEach(d=>{const k=Math.max(0,Math.min(4,Math.floor(dayDiff(d<now?now:d)/7)));w[k]+=Number(b.amount)||0;}));
  return w;
}
/* ---------- Páginas ---------- */
function stripHTML(){
  const items=radarItems(14),cl=collisions(14),hot=new Set(cl.flatMap(c=>Array.from({length:dayDiff(c.to)-dayDiff(c.from)+1},(_,i)=>addIso(c.from,i))));
  return `<div class="rstrip" role="img" aria-label="${L("Carga dos próximos 14 dias por área","Next 14 days load by area")}">${Array.from({length:15},(_,i)=>{
    const d=isoDay(i),its=items.filter(x=>x.date===d),dt=new Date(d+"T12:00:00");
    return `<div class="rday ${hot.has(d)?"hot":""}" title="${d} · ${its.length}"><div class="rbars">${its.map(x=>`<i style="height:${Math.min(x.w*7,34)}px;background:${AREA[x.area].c}"></i>`).join("")}</div><small>${dt.getDate()}</small><small class="meta">${dt.toLocaleDateString(billLocale(),{weekday:"narrow"})}</small></div>`;}).join("")}</div><div class="row wrap" style="margin-top:10px">${Object.values(AREA).map(a=>`<span class="meta"><i class="rdot" style="background:${a.c}"></i>${a.n()}</span>`).join("")}</div>`;
}
function collisionsTab(){
  const cl=collisions(14);
  return `<div class="eyebrow section-label">${L("PRÓXIMOS 14 DIAS","NEXT 14 DAYS")}</div>${stripHTML()}<div style="margin-top:26px"></div>`
   +(cl.length?cl.map(c=>`<article class="panel collision ${c.score>=20?"high":""}"><div class="row between wrap"><div><span class="eyebrow" style="color:${c.score>=20?"var(--red)":"var(--yellow)"}">${c.score>=20?L("COLISÃO FORTE","HEAVY COLLISION"):L("COLISÃO","COLLISION")}</span><h2 style="margin-top:8px">${localDateValue(c.from)} → ${localDateValue(c.to)}</h2></div><div class="row wrap">${c.areas.map(k=>`<span class="badge" style="color:${AREA[k].c}">${AREA[k].n()}</span>`).join("")}</div></div><div style="margin:14px 0">${c.items.sort((a,b)=>a.date.localeCompare(b.date)).map(x=>`<div class="row between health-factor"><span><i class="rdot" style="background:${AREA[x.area].c}"></i>${esc(x.label)}${x.late?` <small class="meta">· ${L("atrasado","overdue")}</small>`:""}</span>${button(localDateValue(x.date),x.act,"quiet",x.id)}</div>`).join("")}</div><span class="eyebrow green">${L("SUGESTÕES","SUGGESTIONS")}</span>${advice(c).map(s=>`<p style="margin-top:10px">${esc(s)}</p>`).join("")}</article>`).join("")
    :`<div class="panel" style="text-align:center;padding:40px"><h2>${L("Nenhuma colisão à vista.","No collisions ahead.")}</h2><p style="margin-top:10px">${L("Sua carga de trabalho, estudos e contas está bem distribuída nos próximos 14 dias.","Your work, study and bills load is well spread over the next 14 days.")}</p></div>`);
}
function financeTab(){
  const h=finHealth(),w=weeklyCommit(),mx=Math.max(1,...w),col=h.score>=85?"var(--green)":h.score>=65?"#9be564":h.score>=40?"var(--yellow)":"var(--red)";
  return `<div class="row-split"><section class="panel"><span class="eyebrow green">${L("TERMÔMETRO FINANCEIRO","FINANCIAL THERMOMETER")}</span><div class="thermo" style="color:${col}">${h.score}<small>/100</small></div>${badge(labelHealth(h.label))}<div class="progress" style="margin:16px 0 8px"><i style="width:${h.score}%;background:${col}"></i></div><p class="meta">${L("Base 80, ajustada pelos fatores abaixo. Cálculo transparente, sem dados externos.","Base 80, adjusted by the factors below. Transparent, no external data.")}</p>${h.factors.map(([n,v])=>`<div class="row between health-factor"><span>${n}</span><span class="mono ${v<0?"muted":"green"}">${v>0?"+":""}${v}</span></div>`).join("")}${h.income?"":`<p class="meta" style="margin-top:12px">${L("Informe sua renda mensal para medir o comprometimento.","Enter your monthly income to measure how much is committed.")}</p>`}${h.reserve?"":`<p class="meta" style="margin-top:6px">${L("Crie uma meta chamada “Reserva de emergência” para pontuar a reserva.","Create a goal called “Emergency fund” to score your reserve.")}</p>`}</section>
  <section class="panel"><span class="eyebrow">${L("COMPROMISSOS EM 30 DIAS","30-DAY COMMITMENTS")}</span><h2 style="margin:10px 0 16px">${money(h.commit)}${h.ratio!==null?` <small class="meta">· ${Math.round(h.ratio*100)}% ${L("da renda","of income")}</small>`:""}</h2>${w.map((v,i)=>`<div class="wk"><small class="meta">${i<4?L(`Semana ${i+1}`,`Week ${i+1}`):L("Dias 29+","Days 29+")}</small><div class="progress" style="margin:6px 0"><i style="width:${v/mx*100}%;background:var(--yellow)"></i></div><small>${money(v)}</small></div>`).join("")}<form id="incomeForm" style="margin-top:20px" class="row wrap">${field("income",L("Renda mensal (R$)","Monthly income (R$)"),FN().income||"","number",'min="0" step="0.01"')}<button class="primary" type="submit" style="margin-top:6px">${t("common.save")}</button></form></section></div>`;
}
function radarPage(){
  return head(L("VISÃO INTEGRADA","INTEGRATED VIEW"),"Radar",L("Veja onde trabalho, estudos e contas colidem, antes que aconteça.","See where work, study and bills collide, before it happens."))
   +`<div class="tabs">${[["collisions",L("Colisões","Collisions")],["finance",L("Finanças","Finance")]].map(([v,l])=>`<button data-action="radar-tab" data-value="${v}" class="${radarTab===v?"selected":""}">${l}</button>`).join("")}</div>`+(radarTab==="finance"?financeTab():collisionsTab());
}
const _render30=render;
render=function(){
  if(routeInfo().page==="radar"){
    if(HistoricalState){HistoricalState=null;historicalAt=null;}
    clearTimeout(graphSearchTimer);routeCleanup();routeCleanup=()=>{};clearTimeout(simulationTimer);document.body.classList.remove("focus-active");projectId=null;
    renderShell();$("#main").innerHTML=radarPage();updateBillNavBadge();return;
  }
  _render30();
  try{if(routeInfo().page==="home"&&!HistoricalState){const cl=collisions(14);if(cl.length&&!$(".radar-alert")){
    $(".page-head")?.insertAdjacentHTML("afterend",`<section class="bill-home-alert radar-alert"><div><span class="eyebrow">RADAR</span><p style="margin-top:5px"><strong>${cl.length}</strong> ${L(cl.length>1?"colisões de agenda nos próximos 14 dias.":"colisão de agenda nos próximos 14 dias.",cl.length>1?"schedule collisions in the next 14 days.":"schedule collision in the next 14 days.")}</p></div>${button(L("Ver Radar","Open Radar"),"route","primary","radar")}</section>`);}}}catch(err){console.error(err);}
};
document.addEventListener("click",e=>{
  const el=e.target.closest('[data-action="radar-tab"]');if(!el)return;
  e.preventDefault();e.stopImmediatePropagation();radarTab=el.dataset.value;render();
},true);
document.addEventListener("submit",e=>{
  if(e.target.id!=="incomeForm")return;e.preventDefault();e.stopImmediatePropagation();
  FN().income=Math.max(0,Number(new FormData(e.target).get("income"))||0);StorageService.save();render();toast(L("Renda salva.","Income saved."));
},true);



/* NOLVYA 3.1 — Tutorial guiado contextual, persistente por usuário/página */
const TutorialService = (() => {
  const boot = window.__NOLVYA_BOOTSTRAP__ || {};
  const remoteProgress = boot.tutorialProgress && typeof boot.tutorialProgress === "object" ? boot.tutorialProgress : {};
  const progress = new Map(Object.entries(remoteProgress));
  let active = null;
  let steps = [];
  let stepIndex = 0;
  let suppressForPage = false;
  let autoTimer = null;
  let lastPageKey = null;
  let visitPageKey = null;
  let autoShownThisVisit = false;

  const tx = (pt, en) => currentLocale() === "pt-BR" ? pt : en;

  const PAGE_GUIDES = {
    home: {
      title: ["Início — seu mundo digital", "Home — your digital world"],
      purpose: ["Esta é a visão geral da Nolvya. Ela reúne o que merece atenção, itens fixados, sinais do seu workspace e uma representação visual das conexões.", "This is Nolvya's overview. It brings together what needs attention, pinned items, workspace signals and a visual map of connections."],
      areas: [
        [".sidebar", "Menu principal", "Use este menu para trocar de área. Cada módulo mostra o mesmo workspace por um ângulo diferente."],
        [".world-layers", "Camadas do seu mundo", "Troque a camada do gráfico sem sair da página. Isso ajuda a enxergar atividade, metas, projetos ou sinais do Pulse."],
        ["#worldGraph, .graph-shell", "Mapa do seu mundo", "Os nós representam itens do seu workspace e as linhas mostram como eles se relacionam. Você pode explorar visualmente as conexões."],
        [".today-panel", "Hoje", "Quando houver itens relevantes para hoje, eles são agrupados aqui para você começar pelo que precisa de atenção agora."],
        [".home-signals", "Sinais", "Resumo de mudanças e situações que a Nolvya considera importantes no momento."]
      ]
    },
    core: {
      title: ["Core — mapa de contexto", "Core — context map"],
      purpose: ["O Core é o mapa vivo das relações entre projetos, tarefas, metas, pessoas, decisões, arquivos e outros itens. Use-o para entender o contexto, não apenas listar dados.", "Core is the living map of relationships between projects, tasks, goals, people, decisions, files and other items."],
      areas: [
        [".core-controls", "Controles do Core", "Pesquise, filtre tipos e escolha quantos níveis de conexão devem aparecer ao redor do foco atual."],
        ["#coreGraph, .graph-shell", "Grafo conectado", "Clique em um nó para inspecioná-lo. O foco ajuda a acompanhar dependências e relações sem perder o contexto."],
        [".graph-tools", "Zoom e enquadramento", "Use estes controles quando quiser aproximar, afastar ou reenquadrar todo o mapa."]
      ]
    },
    pulse: {
      title: ["Pulse — mudanças que importam", "Pulse — changes that matter"],
      purpose: ["O Pulse transforma o estado do workspace em sinais: bloqueios, riscos, atrasos, metas e mudanças que merecem atenção.", "Pulse turns workspace state into signals such as blockers, risks, delays, goals and meaningful changes."],
      areas: [
        [".tabs", "Filtros do Pulse", "Filtre os sinais para ver apenas o tipo de contexto que você quer analisar."],
        [".pulse-group, .pulse-item", "Insights", "Cada insight explica uma situação e normalmente permite abrir o contexto relacionado no Core ou no item de origem."]
      ]
    },
    constellations: {
      title: ["Constelações — mundos conectados", "Constellations — connected worlds"],
      purpose: ["Constelações agrupam entidades relacionadas em um mundo visual: por exemplo trabalho, faculdade, vida pessoal ou um produto específico.", "Constellations group related entities into a visual world, such as work, school, personal life or a specific product."],
      areas: [[".const-grid", "Suas constelações", "Cada cartão representa um conjunto de itens conectados. Abra uma constelação para entrar naquele contexto."]]
    },
    "constellations.detail": {
      title: ["Mundo da constelação", "Constellation world"],
      purpose: ["Aqui você enxerga somente o universo daquela constelação: entidades, conexões, progresso, Pulse e histórico relacionados.", "Here you see only the universe of this constellation: entities, connections, progress, Pulse and related history."],
      areas: [
        [".world-meta", "Resumo do mundo", "Estes indicadores mostram a dimensão e a atividade desta constelação."],
        ["#constellationGraph, .graph-shell", "Mapa da constelação", "Explore as relações internas sem o ruído do restante do workspace."],
        [".project-analysis", "Pulse e linha do tempo", "Use esta área para entender o que está acontecendo dentro deste mundo e o que mudou recentemente."]
      ]
    },
    projects: {
      title: ["Projetos — execução organizada", "Projects — organized execution"],
      purpose: ["Projetos agrupam tarefas, decisões, arquivos, metas e relações em torno de um resultado que você quer alcançar.", "Projects group tasks, decisions, files, goals and relationships around an outcome you want to achieve."],
      areas: [[".project-row, .empty", "Lista de projetos", "Abra um projeto para acompanhar tarefas, progresso, conexões, decisões e saúde daquele contexto."]]
    },
    "projects.detail": {
      title: ["Workspace do projeto", "Project workspace"],
      purpose: ["Esta página reúne tudo relacionado ao projeto. As abas separam execução, conexões, arquivos, metas, decisões e histórico sem quebrar o contexto.", "This page brings together everything related to the project, with tabs for execution, connections, files, goals, decisions and history."],
      areas: [
        [".tabs", "Abas do projeto", "Use as abas para mudar a perspectiva sem sair do projeto."],
        [".metrics", "Indicadores", "Mostram progresso, tarefas abertas, bloqueios, velocidade e outros sinais do projeto."],
        [".kanban, .task-row", "Tarefas", "Acompanhe e altere o estado das tarefas. No Kanban, você pode mover cartões entre etapas."]
      ]
    },
    bills: {
      title: ["Contas — pagamentos e avisos", "Bills — payments and reminders"],
      purpose: ["Cadastre contas a pagar, valores, vencimentos e avisos. A Nolvya usa esses dados também no Radar financeiro e nos alertas do seu workspace.", "Register bills, amounts, due dates and reminders. Nolvya also uses this data in the financial Radar and workspace alerts."],
      areas: [
        [".bill-summary-grid", "Resumo financeiro", "Veja rapidamente total em aberto, vencimentos próximos, atrasos e o próximo pagamento."],
        [".notification-note", "Notificações", "Aqui você vê o estado das notificações e pode autorizar avisos do navegador."],
        [".bill-list", "Contas cadastradas", "Cada conta pode ser paga, reaberta, editada ou excluída."]
      ]
    },
    notes: {
      title: ["Notas — seu caderno conectado", "Notes — your connected notebook"],
      purpose: ["O Caderno guarda notas em blocos e permite ligar uma anotação a entidades da Nolvya. É útil para registrar contexto que não cabe em uma tarefa ou decisão.", "The Notebook stores block-based notes and can link notes to Nolvya entities."],
      areas: [
        [".note-shell, .note-layout, #noteEditor", "Caderno", "Crie notas, organize blocos, faça links e mantenha conhecimento próximo do contexto relacionado."],
        [".tabs", "Filtros", "Use os filtros para localizar notas gerais, fixadas ou outros agrupamentos disponíveis."]
      ]
    },
    study: {
      title: ["Estudos — aprendizado e revisão", "Study — learning and review"],
      purpose: ["A área Estudos reúne matérias, notas, cartões de revisão, sessões de foco e planejamento até provas.", "Study brings together subjects, grades, review cards, focus sessions and planning toward exams."],
      areas: [
        [".tabs", "Modos de estudo", "Troque entre visão geral, revisão, foco e planejamento conforme o que precisa fazer agora."],
        [".panel", "Conteúdo da etapa", "Esta área muda conforme a aba escolhida e concentra as ações daquela etapa de estudo."]
      ]
    },
    radar: {
      title: ["Radar — visão integrada", "Radar — integrated view"],
      purpose: ["O Radar cruza trabalho, estudos e finanças para revelar períodos de sobrecarga e mostrar o termômetro financeiro.", "Radar crosses work, study and finances to reveal overload periods and financial health."],
      areas: [
        [".tabs", "Colisões e finanças", "Alterne entre conflitos de agenda e a leitura financeira do seu mês."],
        [".panel", "Análise", "As análises são calculadas com os dados do próprio workspace e deixam os fatores visíveis para você entender o resultado."]
      ]
    },
    timeline: {
      title: ["Linha do Tempo — memória do workspace", "Timeline — workspace memory"],
      purpose: ["A Linha do Tempo registra mudanças e permite voltar a revisões anteriores com o Time Machine sem alterar o estado atual.", "Timeline records changes and lets you inspect previous revisions with Time Machine without changing current state."],
      areas: [
        [".time-machine", "Time Machine", "Escolha uma revisão, veja como o workspace estava naquele momento e compare com o presente."],
        [".chronology, .tabs", "Atividade registrada", "Filtre o período para entender o que aconteceu ao longo do tempo."]
      ]
    },
    simulation: {
      title: ["Simulação — explore sem alterar dados reais", "Simulation — explore without changing real data"],
      purpose: ["A Simulação cria um cenário separado do workspace real. Você pode testar bloqueios, prazos, capacidade e dependências sem salvar essas mudanças no projeto verdadeiro.", "Simulation creates a state separate from the real workspace so you can test blockers, deadlines, capacity and dependencies safely."],
      areas: [
        [".lab-form", "Criar cenário", "Escolha o contexto que deseja simular e gere um cenário de trabalho isolado."],
        [".scenario-grid, .simulation-result", "Atual × cenário", "Compare o estado real com o cenário para entender o efeito das mudanças testadas."]
      ]
    },
    flow: {
      title: ["Flow — automações contextuais", "Flow — contextual automations"],
      purpose: ["Flows definem o que a Nolvya deve fazer quando um evento ocorre e determinadas condições são atendidas.", "Flows define what Nolvya should do when an event occurs and conditions are met."],
      areas: [[".panel, .flow-chain", "Automações", "Abra um Flow para editar o gatilho, as condições e as ações visualmente."]]
    },
    "flow.detail": {
      title: ["Editor visual do Flow", "Visual Flow editor"],
      purpose: ["Neste canvas você monta a automação conectando Trigger, Condition e Action. Teste antes de ativar para confirmar o comportamento.", "On this canvas you build automation by connecting Trigger, Condition and Action. Test before enabling it."],
      areas: [
        [".flow-toolbar", "Barra do Flow", "Adicione nós, altere o nome e escolha se a automação ficará ativa ao salvar."],
        [".flow-canvas", "Canvas", "Arraste nós e conecte as portas para definir o caminho da automação."],
        ["#flowValidation, #flowTestResult", "Validação e teste", "Erros de estrutura e resultados do teste aparecem aqui antes da ativação."]
      ]
    },
    vault: {
      title: ["Vault — referências e arquivos", "Vault — references and files"],
      purpose: ["O Vault organiza metadados e referências de arquivos ligados ao seu trabalho. Nesta fase ele não envia o conteúdo do arquivo para um armazenamento externo.", "Vault organizes file metadata and references connected to your work."],
      areas: [
        [".dropzone", "Adicionar referência", "Arraste um arquivo aqui para registrar seus metadados no workspace."],
        [".vault-grid", "Biblioteca", "Alterne a visualização e abra registros já cadastrados."]
      ]
    },
    identity: {
      title: ["Identidade — seu perfil na Nolvya", "Identity — your Nolvya profile"],
      purpose: ["Aqui ficam nome, usuário, bio e demais informações que representam sua identidade dentro do workspace.", "This area contains the profile information that represents you inside the workspace."],
      areas: [[".identity-card", "Cartão de identidade", "Edite as informações que serão usadas para identificar você na interface e em recursos futuros de perfil."]]
    },
    settings: {
      title: ["Configurações — comportamento do sistema", "Settings — system behavior"],
      purpose: ["Personalize aparência, acessibilidade, dados, idioma e opções do workspace. Alterações de dados sensíveis ficam concentradas aqui.", "Customize appearance, accessibility, data, language and workspace options here."],
      areas: [
        [".tabs", "Categorias", "Cada aba agrupa um tipo de configuração para evitar misturar aparência, dados e acessibilidade."],
        [".panel", "Opções da categoria", "Os controles desta área mudam conforme a categoria selecionada."]
      ]
    },
    focus: {
      title: ["Sessão de Foco", "Focus session"],
      purpose: ["O modo Foco reduz a interface para você trabalhar em um projeto ou meta sem distrações, mantendo próximas as próximas ações e anotações.", "Focus mode reduces the interface so you can work on a project or goal with fewer distractions."],
      areas: [[".focus-room", "Ambiente de foco", "Use esta área durante a sessão e encerre quando quiser voltar à navegação normal."]]
    },
    entity: {
      title: ["Contexto da entidade", "Entity context"],
      purpose: ["Esta página apresenta um item individual e as relações que ajudam a entender onde ele se encaixa no seu mundo.", "This page presents an individual item and the relationships that show where it fits in your world."],
      areas: [[".panel", "Resumo", "Veja o estado e o contexto do item antes de abrir o inspetor ou focá-lo no Core."], [".graph-shell", "Conexões", "O mini grafo mostra as relações diretamente ligadas a este item."]]
    }
  };

  const ACTION_HELP = {
    search: ["Abre a busca global para localizar páginas, projetos, tarefas, metas, notas e outros itens.", "Opens global search for pages and workspace items."],
    create: ["Abre o menu de criação rápida para adicionar um novo item ao workspace.", "Opens the quick creation menu."],
    "create-type": ["Cria um novo item do tipo escolhido e abre os campos necessários para preenchê-lo.", "Creates a new item of the selected type."],
    "quick-capture": ["Abre a Captura Rápida para registrar uma tarefa, ideia, decisão ou nota sem interromper seu fluxo.", "Opens Quick Capture."],
    ai: ["Abre a Nolvya Intelligence para fazer perguntas sobre o contexto atual usando as regras locais do workspace.", "Opens Nolvya Intelligence for the current context."],
    think: ["Analisa o item atual e mostra sinais, relações e possíveis próximas ações.", "Analyzes the current item and suggests contextual actions."],
    think2: ["Abre a análise contextual da Nolvya Intelligence para esta entidade.", "Opens contextual Intelligence analysis for this entity."],
    route: ["Leva para a área indicada pelo botão sem alterar os dados atuais.", "Navigates to the area indicated by the button."],
    more: ["Abre opções adicionais de navegação no celular.", "Opens additional navigation options on mobile."],
    collapse: ["Recolhe ou expande o menu lateral para liberar mais espaço na tela.", "Collapses or expands the sidebar."],
    open: ["Abre o item selecionado na página correspondente.", "Opens the selected item."],
    "deep-open": ["Abre diretamente o contexto completo deste item.", "Opens the full context for this item."],
    "project-open": ["Entra no workspace deste projeto para ver tarefas, metas, arquivos, decisões e conexões.", "Opens this project's workspace."],
    inspect: ["Abre o Inspetor de Contexto sem sair da página atual.", "Opens the Context Inspector."],
    "const-inspect": ["Inspeciona um item ligado à constelação atual.", "Inspects an item from the current constellation."],
    focus: ["Centraliza este item no Core para enxergar suas conexões mais relevantes.", "Focuses this item in Core."],
    "start-focus": ["Inicia uma Sessão de Foco para trabalhar neste projeto ou meta com menos distrações.", "Starts a Focus Session."],
    "end-focus": ["Encerra a Sessão de Foco e volta à navegação normal.", "Ends the Focus Session."],
    "clear-focus": ["Remove o foco atual do grafo e volta à visão mais ampla.", "Clears the current graph focus."],
    "const-focus": ["Entra em modo de foco usando esta constelação como contexto principal.", "Starts focus using this constellation as context."],
    connect: ["Cria uma relação entre o item atual e outro item do workspace.", "Creates a relationship between items."],
    unlink: ["Remove uma relação existente sem excluir as entidades conectadas.", "Removes a relationship without deleting entities."],
    archive: ["Move o item para o arquivo. Ele deixa as visões ativas, mas pode ser restaurado depois.", "Archives the item so it can be restored later."],
    "confirm-archive": ["Confirma o arquivamento deste item.", "Confirms archiving."],
    "archive-manager": ["Abre o gerenciador de itens arquivados para revisar ou restaurar dados.", "Opens archived items management."],
    restore: ["Restaura um item arquivado para o workspace ativo.", "Restores an archived item."],
    favorite: ["Marca ou desmarca este contexto como favorito para acesso rápido.", "Toggles this context as a favorite."],
    pin: ["Fixa ou desafixa este item na página inicial.", "Pins or unpins this item on Home."],
    "copy-link": ["Copia o link direto deste contexto para a área de transferência.", "Copies a direct link to this context."],
    "world-layer": ["Troca a camada visual do mundo sem navegar para outra página.", "Changes the visual world layer."],
    "world-view": ["Volta o grafo para uma visão ampla de todo o mundo conectado.", "Returns the graph to World View."],
    depth: ["Define quantos níveis de relacionamento o Core deve expandir a partir do foco.", "Sets how many relationship levels Core expands."],
    "zoom-in": ["Aproxima o grafo para observar nós e relações com mais detalhe.", "Zooms in on the graph."],
    "zoom-out": ["Afasta o grafo para mostrar mais contexto ao mesmo tempo.", "Zooms out of the graph."],
    "graph-fit": ["Reenquadra automaticamente todos os nós visíveis dentro da área do gráfico.", "Fits visible graph nodes into view."],
    "pulse-filter": ["Filtra os insights do Pulse pelo tipo escolhido.", "Filters Pulse insights."],
    "pulse-context": ["Abre no Core o contexto que originou este insight para investigar a causa.", "Opens the context behind this insight in Core."],
    "new-project": ["Abre o formulário para criar um novo projeto.", "Opens the form for a new project."],
    "new-task": ["Abre o formulário para criar uma nova tarefa.", "Opens the form for a new task."],
    "new-goal": ["Abre o formulário para criar uma nova meta.", "Opens the form for a new goal."],
    "new-decision": ["Registra uma nova decisão e seu contexto para consulta futura.", "Records a new decision and its context."],
    "new-file": ["Adiciona uma nova referência de arquivo ao Vault.", "Adds a new file reference to Vault."],
    edit: ["Abre a edição do item selecionado.", "Edits the selected item."],
    "project-tab": ["Troca a seção exibida dentro do projeto mantendo o mesmo contexto.", "Changes the section within the current project."],
    "task-view": ["Alterna a visualização de tarefas entre lista e Kanban.", "Switches task view between list and Kanban."],
    "toggle-task": ["Altera rapidamente o estado de conclusão da tarefa.", "Quickly changes the task completion state."],
    "all-projects": ["Volta para a lista completa de projetos.", "Returns to all projects."],
    "project-list": ["Volta para a lista completa de projetos.", "Returns to the project list."],
    "all-tasks": ["Mostra todas as tarefas disponíveis neste contexto.", "Shows all tasks in this context."],
    "all-goals": ["Mostra todas as metas disponíveis neste contexto.", "Shows all goals in this context."],
    "all-decisions": ["Mostra todas as decisões disponíveis neste contexto.", "Shows all decisions in this context."],
    "dependency-tab": ["Abre o mapa de dependências do projeto para visualizar bloqueios e relações entre tarefas.", "Opens the project's dependency map."],
    "project-overview": ["Retorna para o resumo principal do projeto.", "Returns to the project overview."],
    "new-const": ["Abre o formulário para criar uma nova constelação.", "Creates a new constellation."],
    "edit-const": ["Edita nome, descrição e composição da constelação.", "Edits the constellation."],
    "const-open": ["Entra no mundo visual desta constelação.", "Opens this constellation world."],
    "search-const": ["Localiza uma constelação ou contexto relacionado.", "Searches constellations or related context."],
    "timeline-range": ["Muda o período de atividade exibido na Linha do Tempo.", "Changes the Timeline period."],
    "time-view": ["Abre o workspace exatamente como ele estava na revisão selecionada, em modo somente leitura.", "Views the selected historical revision in read-only mode."],
    present: ["Sai do snapshot histórico e volta aos dados atuais.", "Returns from history to the current workspace."],
    "time-compare": ["Compara a revisão escolhida com o estado atual para mostrar o que mudou.", "Compares the selected revision with today."],
    "scenario-preset": ["Aplica um cenário de simulação predefinido para acelerar a análise.", "Applies a simulation preset."],
    "scenario-reset": ["Descarta todas as alterações do cenário e volta ao ponto inicial da simulação.", "Resets the simulation scenario."],
    "scenario-resolve": ["Simula a resolução de um bloqueio sem alterar os dados reais.", "Simulates resolving a blocker."],
    "scenario-complete": ["Simula a conclusão de uma tarefa apenas dentro do cenário.", "Simulates task completion in the scenario."],
    "scenario-pause": ["Simula pausar ou retomar uma tarefa dentro do cenário.", "Simulates pausing or resuming a task."],
    "scenario-dependency": ["Adiciona uma dependência somente ao cenário para analisar o efeito no projeto.", "Adds a dependency only to the scenario."],
    "simulate-entity": ["Abre a Simulação já usando este item como contexto.", "Starts Simulation from this item."],
    "new-flow": ["Cria uma nova automação visual.", "Creates a new visual automation."],
    "edit-flow": ["Abre o editor visual desta automação.", "Opens the Flow editor."],
    "toggle-flow": ["Ativa ou pausa a execução automática deste Flow.", "Enables or pauses this Flow."],
    "flow-add": ["Adiciona ao canvas um novo Trigger, Condition ou Action.", "Adds a Trigger, Condition or Action node."],
    "flow-edit-node": ["Abre as propriedades deste nó para alterar sua regra.", "Edits this Flow node."],
    "flow-remove-node": ["Remove o nó selecionado e as conexões ligadas a ele.", "Removes the selected node and its edges."],
    "flow-connect-form": ["Abre uma forma acessível de conectar dois nós sem precisar arrastar no canvas.", "Opens an accessible node connection form."],
    "flow-edges": ["Mostra e permite gerenciar as conexões existentes do Flow.", "Manages Flow connections."],
    "flow-unlink": ["Remove uma conexão entre dois nós do Flow.", "Removes a Flow edge."],
    "validate-flow": ["Verifica se o Flow possui estrutura válida antes de salvar ou ativar.", "Validates the Flow structure."],
    "test-flow": ["Executa um teste isolado da automação sem alterar permanentemente o workspace.", "Tests the Flow without permanent workspace changes."],
    "save-flow": ["Salva nome, nós, conexões e estado de ativação do Flow.", "Saves the Flow."],
    "flow-zoom-in": ["Aproxima o canvas do Flow.", "Zooms in on the Flow canvas."],
    "flow-zoom-out": ["Afasta o canvas do Flow.", "Zooms out of the Flow canvas."],
    "flow-fit": ["Reenquadra os nós do Flow dentro do canvas.", "Fits Flow nodes into the canvas."],
    "exit-flow": ["Sai do editor e volta para a lista de automações.", "Leaves the Flow editor."],
    "vault-view": ["Alterna a forma como os registros do Vault são exibidos.", "Changes the Vault view."],
    "edit-profile": ["Abre os campos para editar sua identidade na Nolvya.", "Edits your Nolvya identity."],
    "preview-profile": ["Mostra uma prévia de como o perfil poderia ser apresentado.", "Previews the profile."],
    "settings-category": ["Troca a categoria de configurações exibida.", "Changes the Settings category."],
    motion: ["Ativa ou desativa movimentos e animações para maior conforto e acessibilidade.", "Toggles reduced motion."],
    "contrast-toggle": ["Ativa ou desativa o modo de alto contraste.", "Toggles high contrast."],
    "density-toggle": ["Alterna a densidade da interface entre mais espaçosa e mais compacta.", "Toggles interface density."],
    shortcuts: ["Abre a lista de atalhos de teclado disponíveis.", "Shows keyboard shortcuts."],
    export: ["Baixa uma cópia JSON do workspace para backup ou migração.", "Exports a JSON backup of the workspace."],
    reset: ["Inicia o processo para limpar os dados do workspace. A confirmação é exigida antes da exclusão.", "Starts the workspace reset process."],
    "confirm-reset": ["Confirma a limpeza dos dados do workspace.", "Confirms workspace reset."],
    "restart-onboarding": ["Reabre a configuração inicial sem precisar criar outra conta.", "Restarts the initial onboarding."],
    "new-bill": ["Abre o formulário para cadastrar uma nova conta a pagar e definir seu aviso.", "Opens the form for a new bill."],
    "edit-bill": ["Altera valor, vencimento, recorrência, aviso ou observações desta conta.", "Edits this bill."],
    "bill-toggle-paid": ["Marca a conta como paga ou reabre uma conta já paga. Em contas recorrentes, avança o próximo vencimento.", "Marks the bill paid or reopens it."],
    "delete-bill": ["Pede confirmação para excluir a conta e seu aviso.", "Asks to delete the bill."],
    "confirm-delete-bill": ["Exclui definitivamente esta conta do workspace.", "Deletes the bill."],
    "bill-notify": ["Solicita ao navegador permissão para mostrar lembretes de pagamento.", "Requests browser notification permission."],
    "bill-filter": ["Filtra as contas entre abertas, pagas ou todas.", "Filters bills."],
    "export-ics": ["Exporta os vencimentos em formato .ics para importar em aplicativos de calendário.", "Exports due dates as an .ics calendar file."],
    "note-new": ["Cria uma nota vazia no Caderno.", "Creates a blank note."],
    "note-daily": ["Abre ou cria a nota diária da data atual.", "Opens or creates today's daily note."],
    "note-open": ["Abre esta nota no editor.", "Opens this note."],
    "note-add": ["Adiciona um novo bloco à nota atual.", "Adds a new block to the note."],
    "note-pin": ["Fixa ou desafixa a nota para facilitar o acesso.", "Pins or unpins the note."],
    "note-del": ["Pede confirmação antes de excluir esta nota.", "Asks to delete this note."],
    "note-del-ok": ["Confirma a exclusão da nota.", "Confirms note deletion."],
    "note-md": ["Exporta a nota atual em Markdown (.md).", "Exports the current note as Markdown."],
    "note-voice": ["Inicia o ditado por voz quando o navegador oferece suporte.", "Starts voice dictation when supported."],
    "note-back": ["No celular, volta do editor para a lista de notas.", "Returns from the mobile editor to the note list."],
    "note-filter": ["Filtra as notas conforme a categoria escolhida.", "Filters notes."],
    "note-create-linked": ["Cria uma nova nota já ligada ao contexto indicado.", "Creates a note linked to the indicated context."],
    "note-from-entity": ["Cria uma nota ligada diretamente à entidade que você está inspecionando.", "Creates a note linked to the inspected entity."],
    "nb-up": ["Move este bloco uma posição para cima na nota.", "Moves this note block up."],
    "nb-down": ["Move este bloco uma posição para baixo na nota.", "Moves this note block down."],
    "nb-del": ["Remove este bloco da nota.", "Deletes this note block."],
    "ink-color": ["Escolhe a cor da caneta para desenhos na nota.", "Chooses the drawing pen color."],
    "ink-erase": ["Ativa ou desativa a borracha no bloco de desenho.", "Toggles the drawing eraser."],
    "ink-undo": ["Desfaz o último traço do desenho.", "Undoes the last drawing stroke."],
    "ink-clear": ["Limpa o desenho atual.", "Clears the current drawing."],
    "study-tab": ["Muda a seção da área Estudos.", "Changes the Study section."],
    "subj-new": ["Cria uma nova matéria com objetivo e, se desejar, data de prova.", "Creates a new subject."],
    "subj-edit": ["Edita os dados desta matéria.", "Edits this subject."],
    "subj-grades": ["Abre as notas e pesos cadastrados para esta matéria.", "Opens grades for this subject."],
    "subj-del": ["Pede confirmação para excluir a matéria e seus dados vinculados.", "Asks to delete the subject."],
    "subj-del-ok": ["Confirma a exclusão da matéria.", "Confirms subject deletion."],
    "grade-del": ["Remove uma nota lançada da matéria.", "Deletes a recorded grade."],
    "study-focus-subj": ["Seleciona esta matéria como contexto da sessão de foco.", "Selects this subject for focus."],
    "card-new": ["Cria um novo cartão de revisão.", "Creates a review card."],
    "card-import": ["Importa cartões a partir de uma nota usando o formato suportado.", "Imports review cards from a note."],
    "study-start": ["Inicia a sessão de revisão com os cartões que estão vencendo.", "Starts a due-card review session."],
    "review-show": ["Revela a resposta do cartão atual para você se autoavaliar.", "Reveals the current card answer."],
    "review-grade": ["Registra como foi sua lembrança e recalcula quando o cartão deverá aparecer novamente.", "Grades recall and schedules the card again."],
    "review-end": ["Encerra a sessão de revisão atual.", "Ends the review session."],
    "pomo-start": ["Inicia o temporizador de foco configurado.", "Starts the focus timer."],
    "pomo-pause": ["Pausa o temporizador sem perder o tempo restante.", "Pauses the focus timer."],
    "pomo-reset": ["Reinicia o temporizador para a duração configurada.", "Resets the focus timer."],
    "plan-create": ["Transforma o plano de estudos gerado em um projeto real com tarefas e prazos.", "Turns the study plan into a real project with tasks."],
    "radar-tab": ["Alterna o Radar entre colisões de agenda e análise financeira.", "Switches Radar between schedule collisions and finance."],
    "project-template": ["Abre modelos prontos para criar um projeto e tarefas conectadas mais rapidamente.", "Opens ready-made project templates."],
    "tpl-apply": ["Aplica o modelo escolhido e cria projeto e tarefas no workspace.", "Applies the selected template."],
    "load-sample": ["Carrega dados de exemplo para explorar o sistema. Use apenas quando quiser testar a Nolvya com conteúdo fictício.", "Loads sample data to explore Nolvya."],
    "onboard-sample": ["Conclui o onboarding carregando um mundo de exemplo para você explorar.", "Finishes onboarding with a sample world."],
    undo: ["Desfaz a última alteração registrada quando essa ação pode ser revertida.", "Undoes the last reversible change."],
    redo: ["Refaz uma alteração que acabou de ser desfeita.", "Redoes the last undone change."]
  };

  function currentPageKey() {
    const info = routeInfo();
    const page = info.page || "home";
    const id = info.id;
    if (page === "projects" && id) return "projects.detail";
    if (page === "constellations" && id) return "constellations.detail";
    if (page === "flow" && id) return "flow.detail";
    if (page === "entity" || page === "goals") return "entity";
    return page;
  }

  function localFallback() {
    try {
      const key = `nolvya:tutorial:${boot.workspace?.publicId || "local"}`;
      return JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch { return {}; }
  }

  if (!boot.tutorialProgress) {
    for (const [key, value] of Object.entries(localFallback())) progress.set(key, value);
  }

  function saveLocalFallback() {
    try {
      const key = `nolvya:tutorial:${boot.workspace?.publicId || "local"}`;
      localStorage.setItem(key, JSON.stringify(Object.fromEntries(progress)));
    } catch {}
  }

  async function persist(pageKey, dismissed, completed = false) {
    const old = progress.get(pageKey) || {};
    progress.set(pageKey, { ...old, dismissed: !!dismissed, completedAt: completed ? new Date().toISOString() : old.completedAt || null, updatedAt: new Date().toISOString() });
    saveLocalFallback();
    if (!boot.endpoints?.tutorial) return;
    try {
      const response = await fetch(boot.endpoints.tutorial, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": boot.csrf },
        body: JSON.stringify({ csrf: boot.csrf, pageKey, dismissed: !!dismissed, completed: !!completed })
      });
      if (!response.ok) throw new Error("tutorial preference save failed");
      boot.tutorialProgress = Object.fromEntries(progress);
    } catch (error) {
      console.error("Nolvya tutorial preference failed", error);
      try { toast(tx("A preferência do tutorial foi salva neste navegador, mas não foi possível sincronizá-la com o servidor.", "Tutorial preference was saved in this browser but could not sync to the server."), "warning"); } catch {}
    }
  }

  function isDismissed(pageKey) { return !!progress.get(pageKey)?.dismissed; }
  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity || 1) > 0 && r.width > 3 && r.height > 3;
  }
  function labelOf(el) {
    return String(el?.innerText || el?.getAttribute?.("aria-label") || el?.getAttribute?.("title") || tx("Controle", "Control")).replace(/\s+/g, " ").trim().slice(0, 90);
  }
  function actionHelp(el) {
    const action = el?.dataset?.action || "";
    const pair = ACTION_HELP[action];
    if (pair) return tx(pair[0], pair[1]);
    const label = labelOf(el);
    return tx(`Este controle executa “${label}” nesta página. Use-o quando quiser aplicar essa ação ao contexto que está aberto.`, `This control runs “${label}” on this page. Use it when you want to apply that action to the current context.`);
  }
  function guideFor(pageKey) {
    return PAGE_GUIDES[pageKey] || {
      title: ["Guia desta página", "Page guide"],
      purpose: ["Esta página faz parte do seu workspace conectado. O tutorial abaixo destaca as áreas e os controles que estão disponíveis agora.", "This page is part of your connected workspace. The guide highlights the areas and controls currently available."],
      areas: []
    };
  }

  function buildSteps(pageKey) {
    const guide = guideFor(pageKey);
    const out = [{ title: tx(guide.title[0], guide.title[1]), text: tx(guide.purpose[0], guide.purpose[1]), target: null, intro: true }];
    for (const area of guide.areas || []) {
      const el = document.querySelector(area[0]);
      if (isVisible(el)) out.push({ title: tx(area[1], area[1]), text: tx(area[2], area[2]), target: el, area: true });
    }
    const candidates = [...document.querySelectorAll('#main button[data-action], .topbar button[data-action], .focus-room button[data-action]')]
      .filter(el => isVisible(el) && !String(el.dataset.action || "").startsWith("tutorial") && el.dataset.action !== "page-tutorial");
    const seen = new Set();
    for (const el of candidates) {
      const action = el.dataset.action || "button";
      const label = labelOf(el);
      const unique = `${action}|${label}`;
      if (seen.has(unique)) continue;
      seen.add(unique);
      out.push({ title: tx(`Botão: ${label}`, `Button: ${label}`), text: actionHelp(el), target: el, button: true });
    }
    out.push({
      title: tx("Você já conhece esta página", "You now know this page"),
      text: tx("O guia pode ser aberto novamente pelo botão ? no topo. Se marcar “Não mostrar novamente nesta página”, somente esta página deixará de iniciar o tutorial automaticamente; as outras continuam independentes.", "You can reopen this guide from the ? button. Disabling automatic display applies only to this page."),
      target: null,
      final: true
    });
    return out;
  }

  function ensureRoot() {
    let root = document.getElementById("tutorialRoot");
    if (!root) {
      root = document.createElement("div");
      root.id = "tutorialRoot";
      root.className = "tutorial-root";
      root.setAttribute("aria-live", "polite");
      document.body.append(root);
    }
    return root;
  }

  function positionCard(target) {
    const card = document.querySelector(".tutorial-card");
    const ring = document.querySelector(".tutorial-ring");
    if (!card) return;
    if (innerWidth <= 700 || !target || !isVisible(target)) {
      card.style.left = innerWidth <= 700 ? "12px" : `${Math.max(18, (innerWidth - card.offsetWidth) / 2)}px`;
      card.style.top = innerWidth <= 700 ? "auto" : `${Math.max(18, (innerHeight - card.offsetHeight) / 2)}px`;
      if (ring) ring.hidden = true;
      return;
    }
    const r = target.getBoundingClientRect();
    const gap = 16;
    const width = card.offsetWidth || 410;
    const height = card.offsetHeight || 280;
    const rightSpace = innerWidth - r.right;
    const leftSpace = r.left;
    let left = rightSpace >= width + gap ? r.right + gap : leftSpace >= width + gap ? r.left - width - gap : Math.max(18, Math.min(innerWidth - width - 18, r.left));
    let top = Math.max(18, Math.min(innerHeight - height - 18, r.top));
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
    if (ring) {
      ring.hidden = false;
      ring.style.left = `${Math.max(6, r.left - 7)}px`;
      ring.style.top = `${Math.max(6, r.top - 7)}px`;
      ring.style.width = `${Math.min(innerWidth - 12, r.width + 14)}px`;
      ring.style.height = `${Math.min(innerHeight - 12, r.height + 14)}px`;
    }
  }

  function renderStep() {
    if (!active || !steps.length) return;
    stepIndex = Math.max(0, Math.min(stepIndex, steps.length - 1));
    let step = steps[stepIndex];
    if (step.target && !isVisible(step.target)) {
      const dir = stepIndex < steps.length - 1 ? 1 : -1;
      stepIndex += dir;
      step = steps[stepIndex];
    }
    const root = ensureRoot();
    const pct = Math.round(((stepIndex + 1) / steps.length) * 100);
    const noTarget = !step.target || !isVisible(step.target);
    root.innerHTML = `${noTarget ? '<div class="tutorial-backdrop"></div>' : '<div class="tutorial-ring"></div>'}<section class="tutorial-card" role="dialog" aria-modal="true" aria-label="${tx("Tutorial guiado", "Guided tutorial")}">
      <div class="tutorial-kicker"><span>${tx("Guia da página", "Page guide")}</span><span>${stepIndex + 1}/${steps.length}</span></div>
      <h2>${esc(step.title)}</h2>
      <p>${esc(step.text)}</p>
      <div class="tutorial-progress" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <label class="tutorial-persist"><input id="tutorialDontShow" type="checkbox" ${suppressForPage ? "checked" : ""}><span><strong>${tx("Não mostrar novamente nesta página", "Do not show again on this page")}</strong><br>${tx("Essa escolha vale somente para esta página. As outras páginas continuam mostrando seus próprios tutoriais.", "This choice applies only to this page. Other pages keep their own tutorials.")}</span></label>
      <div class="tutorial-actions">
        <button class="tutorial-skip quiet" data-tutorial-action="skip">${tx("Pular por agora", "Skip for now")}</button>
        ${stepIndex > 0 ? `<button data-tutorial-action="prev">${tx("Voltar", "Back")}</button>` : ""}
        <button class="tutorial-next primary" data-tutorial-action="next">${stepIndex === steps.length - 1 ? tx("Concluir", "Finish") : tx("Próximo", "Next")}</button>
      </div>
    </section>`;
    if (step.target && isVisible(step.target)) {
      const rect = step.target.getBoundingClientRect();
      if (rect.top < 80 || rect.bottom > innerHeight - 80) step.target.scrollIntoView({ behavior: AppState?.settings?.reducedMotion ? "auto" : "smooth", block: "center" });
      setTimeout(() => positionCard(step.target), AppState?.settings?.reducedMotion ? 0 : 220);
    } else positionCard(null);
    setTimeout(() => document.querySelector(".tutorial-card [data-tutorial-action='next']")?.focus(), 20);
  }

  function start(manual = false) {
    const pageKey = currentPageKey();
    if (!manual && isDismissed(pageKey)) return;
    if (document.querySelector(".modal") || document.querySelector("#welcomeRoot")?.children.length) return;
    close(false);
    active = { pageKey, manual };
    lastPageKey = pageKey;
    suppressForPage = isDismissed(pageKey);
    steps = buildSteps(pageKey);
    stepIndex = 0;
    renderStep();
  }

  function close(completed = false) {
    if (!active) { document.getElementById("tutorialRoot")?.remove(); return; }
    const pageKey = active.pageKey;
    document.getElementById("tutorialRoot")?.remove();
    if (completed) persist(pageKey, suppressForPage, true);
    active = null;
    steps = [];
    stepIndex = 0;
  }

  function next() {
    if (!active) return;
    if (stepIndex >= steps.length - 1) { close(true); return; }
    stepIndex++;
    renderStep();
  }
  function prev() { if (active && stepIndex > 0) { stepIndex--; renderStep(); } }
  function skip() { close(false); }

  function ensureHelpButton() {
    const topRow = document.querySelector(".topbar > .row:last-child");
    if (topRow && !topRow.querySelector('[data-action="page-tutorial"]')) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tutorial-help-button";
      btn.dataset.action = "page-tutorial";
      btn.setAttribute("aria-label", tx("Tutorial desta página", "Tutorial for this page"));
      btn.setAttribute("title", tx("Tutorial desta página", "Tutorial for this page"));
      btn.innerHTML = `?<span class="tutorial-help-label desktop"> ${tx("Guia", "Guide")}</span>`;
      const createButton = topRow.querySelector('[data-action="create"]');
      topRow.insertBefore(btn, createButton || topRow.firstChild);
    }
    if (document.body.classList.contains("focus-active") && !document.querySelector(".tutorial-focus-help")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tutorial-help-button tutorial-focus-help";
      btn.dataset.action = "page-tutorial";
      btn.textContent = "?";
      btn.setAttribute("aria-label", tx("Tutorial desta página", "Tutorial for this page"));
      document.body.append(btn);
    } else if (!document.body.classList.contains("focus-active")) document.querySelector(".tutorial-focus-help")?.remove();
  }

  function annotateControls(root = document) {
    const buttons = root.querySelectorAll ? root.querySelectorAll('button[data-action]') : [];
    for (const el of buttons) {
      if (el.dataset.action === "page-tutorial" || String(el.dataset.action || "").startsWith("tutorial")) continue;
      const help = actionHelp(el);
      el.dataset.tutorialHelp = help;
      if (!el.getAttribute("title")) el.setAttribute("title", help);
    }
  }

  function afterRender() {
    ensureHelpButton();
    annotateControls(document);
    clearTimeout(autoTimer);
    const pageKey = currentPageKey();
    if (pageKey !== visitPageKey) {
      visitPageKey = pageKey;
      autoShownThisVisit = false;
    }
    if (active && active.pageKey !== pageKey) close(false);
    autoTimer = setTimeout(() => {
      if (document.visibilityState === "hidden") return;
      if (document.querySelector(".modal") || document.querySelector("#welcomeRoot")?.children.length) return;
      if (!isDismissed(pageKey) && !autoShownThisVisit && !active) {
        autoShownThisVisit = true;
        start(false);
      }
    }, 650);
  }

  document.addEventListener("click", event => {
    const help = event.target.closest('[data-action="page-tutorial"]');
    if (help) {
      event.preventDefault();
      event.stopImmediatePropagation();
      start(true);
      return;
    }
    const control = event.target.closest("[data-tutorial-action]");
    if (!control) return;
    event.preventDefault();
    event.stopPropagation();
    const action = control.dataset.tutorialAction;
    if (action === "next") next();
    if (action === "prev") prev();
    if (action === "skip") skip();
  }, true);

  document.addEventListener("change", event => {
    if (event.target?.id !== "tutorialDontShow" || !active) return;
    suppressForPage = !!event.target.checked;
    persist(active.pageKey, suppressForPage, false);
  }, true);

  document.addEventListener("keydown", event => {
    if (!active) return;
    if (event.key === "Escape") { event.preventDefault(); skip(); }
    if (event.key === "ArrowRight" && !event.target.closest("input,textarea,select")) { event.preventDefault(); next(); }
    if (event.key === "ArrowLeft" && !event.target.closest("input,textarea,select")) { event.preventDefault(); prev(); }
  }, true);
  addEventListener("resize", () => { if (active) positionCard(steps[stepIndex]?.target || null); });

  const tutorialObserver = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) {
      if (node.matches?.('button[data-action]')) annotateControls(node.parentElement || document);
      else annotateControls(node);
    }
  });
  tutorialObserver.observe(document.body, { childList: true, subtree: true });

  return { start, close, afterRender, currentPageKey, isDismissed, persist, annotateControls };
})();

const _renderTutorial31 = render;
render = function() {
  _renderTutorial31();
  requestAnimationFrame(() => TutorialService.afterRender());
};


// Pin and favorites are ordinary entity properties; existing exports remain valid.
function renderErrorScreen(err) {
  const errorId = "ERR_" + Math.random().toString(36).substr(2, 6).toUpperCase();
  console.error(`[Boot Diagnostic ${errorId}] Boot failure:`, err);
  document.body.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;text-align:center;padding:20px;font-family:system-ui,sans-serif;">
      <h2>Não foi possível carregar este espaço com segurança.</h2>
      <p>Seus dados no servidor não foram alterados.</p>
      <p style="margin-bottom:24px;color:var(--muted, #98a2ad);">Recarregue a página ou exporte/investigue o estado antes de continuar.</p>
      <button id="recoveryReloadBtn" style="padding:10px 20px;border-radius:6px;background:var(--green, #00ff87);color:#000;border:none;cursor:pointer;font-weight:bold;">Recarregar página</button>
      <small style="margin-top:20px;color:var(--muted);font-family:monospace;">Diagnostic ID: ${errorId}</small>
    </div>
  `;
  const btn = document.getElementById("recoveryReloadBtn");
  if (btn) btn.addEventListener("click", () => location.reload());
}

function initializeWorkspace() {
  const boot = NolvyaServer.boot;
  const version = Number(boot.workspaceVersion || 0);

  if (!boot.workspaceState && version === 0) {
    try {
      AppState = seed();
      BootState.phase = "new";
      BootState.source = "seed";
      if (typeof normalizeBills === "function") normalizeBills();
      AppState.settings = { ...AppState.settings, ...Repository.load("nolvya_settings") };
      committedDomain = domain(AppState);
      historyRevision = AppState.history.changes.length;
      render();
      if (!Repository.load("nolvya_onboarding")?.complete) welcome();
    } catch (err) {
      console.error("Failed to initialize new workspace seed", err);
      BootState.phase = "error";
      BootState.error = err;
      renderErrorScreen(err);
    }
    return;
  }

  try {
    const rawState = Repository.load("nolvya_state"); 
    if (!rawState) throw new Error("No remote state found to load.");

    let candidate = rawState;
    if (SchemaService.detectVersion(candidate) < 3) {
      candidate = MigrationService.migrateToCurrent(candidate);
    }
    candidate = SchemaService.validate(candidate);

    AppState = candidate;
    BootState.phase = "ready";
    BootState.source = "server";
    BootState.dirty = false;
    if (typeof normalizeBills === "function") normalizeBills();
    AppState.settings = { ...AppState.settings, ...Repository.load("nolvya_settings") };
    committedDomain = domain(AppState);
    historyRevision = AppState.history.changes.length;

    render();
    if (!Repository.load("nolvya_onboarding")?.complete) welcome();
  } catch (err) {
    console.error("Boot failure:", err);
    BootState.phase = "error";
    BootState.error = err;
    renderErrorScreen(err);
  }
}

// A load failure must never fall back to seed because doing so could overwrite a valid remote workspace.
initializeWorkspace();

if (typeof Nolvya !== "undefined") {
  Nolvya.bootStatus = function() {
    return {
      phase: BootState.phase,
      source: BootState.source,
      workspaceVersion: Number(NolvyaServer.boot?.workspaceVersion || 0),
      dirty: BootState.dirty
    };
  };
}
