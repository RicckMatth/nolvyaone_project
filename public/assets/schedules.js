/* Escalas de trabalho e pausas. Horários apresentados no fuso da operação. */
(() => {
  'use strict';
  const esc = window.NolvyaCode.escape;
  const zone = 'America/Sao_Paulo';
  const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit' });
  const timeFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: zone, hour:'2-digit', minute:'2-digit' });
  const dateFormat = new Intl.DateTimeFormat('pt-BR', { timeZone:'UTC', weekday:'short', day:'2-digit', month:'2-digit' });
  const kinds = { work:'Turno', off:'Folga', vacation:'Férias' };
  const breaks = { short:['Pausa de 10 min',10], long:['Pausa de 20 min',20], meal:['Refeição',60] };
  const dateKey = date => date.toISOString().slice(0,10);
  const clock = time => timeFormat.format(time);
  const hours = minutes => (minutes < 0 ? '−' : minutes > 0 ? '+' : '') + Math.floor(Math.abs(minutes)/60) + 'h ' + Math.abs(minutes)%60 + 'min';
  const $ = selector => document.querySelector(selector);
  let current, api, reference = dayFormat.format(new Date()), period = 'week', selectedEmployee = '';

  function bounds() {
    const start = new Date(reference + 'T00:00:00Z');
    const end = new Date(start);
    if (period === 'week') {
      start.setUTCDate(start.getUTCDate() - (start.getUTCDay()+6)%7);
      end.setTime(start.getTime());
      end.setUTCDate(end.getUTCDate()+6);
    } else {
      start.setUTCDate(1);
      end.setUTCMonth(end.getUTCMonth()+1, 0);
    }
    return [dateKey(start), dateKey(end)];
  }

  function rows() {
    const data = api.data();
    return (data.shifts || []).filter(row => row.moduleId === current.id &&
      (api.manager() || (row.status === 'published' && row.employee === data.actor.email)));
  }

  function breakStatus(item, now) {
    if (item.endedAt !== null) return 'Concluída';
    if (item.startedAt !== null) return now - item.startedAt > item.end - item.start ? 'Tempo excedido' : 'Em pausa';
    if (now >= item.end) return 'Sem registro';
    return now >= item.start ? 'Na janela' : 'Programada';
  }

  function render(module, bridge) {
    if (module.id !== current?.id) selectedEmployee = '';
    current = module;
    api = bridge;
    const manager = api.manager();
    const all = rows();
    const drafts = all.filter(row => row.status === 'draft');
    const [from,to] = bounds();
    const visible = all.filter(row => row.date >= from && row.date <= to && (!selectedEmployee || row.employee === selectedEmployee));
    const balance = visible.filter(row => row.status === 'published').reduce((total,row) => total + row.balance, 0);
    const online = api.context().isServer;
    const actions = manager && online ? '<button class="primary-btn" data-schedule="generate">Gerar escala</button>' : '';
    const draftBar = manager && drafts.length ? `<div class="schedule-draft"><span>${drafts.length} registros em rascunho</span><button class="ghost-btn" data-schedule="discard">Descartar rascunho</button><button class="primary-btn" data-schedule="publish">Publicar e notificar equipe</button></div>` : '';
    const controls = `<div class="schedule-controls">
      <label>Período<select id="schedulePeriod" class="field"><option value="week" ${period==='week'?'selected':''}>Semana</option><option value="month" ${period==='month'?'selected':''}>Mês</option></select></label>
      <label>Data de referência<input id="scheduleReference" class="field" type="date" value="${esc(reference)}"></label>
      ${manager ? `<label>Colaborador<select id="scheduleEmployee" class="field"><option value="">Todos</option>${members().map(person => `<option value="${esc(person.email)}" ${person.email===selectedEmployee?'selected':''}>${esc(person.email)}</option>`).join('')}</select></label>` : ''}
      <div class="schedule-balance"><small>Banco de horas no período</small><strong>${hours(balance)}</strong></div>
    </div>`;
    api.layout(module.name, module.description || 'Turnos, folgas, férias e pausas em horário de Brasília.',
      (online ? '' : '<p class="info-note">Entre na versão conectada para gerar escalas e registrar pausas.</p>') +
      draftBar + '<section id="scheduleLive" class="schedule-live" aria-label="Pausas em tempo real"></section>' +
      controls + grid(visible, from, to, manager), actions);
    $('#schedulePeriod').onchange = event => { period = event.target.value; render(current,api); };
    $('#scheduleReference').onchange = event => { if (event.target.value) { reference = event.target.value; render(current,api); } };
    if (manager) $('#scheduleEmployee').onchange = event => { selectedEmployee = event.target.value; render(current,api); };
    live();
  }

  function grid(visible, from, to, manager) {
    const byDate = new Map();
    for (const row of visible) {
      if (!byDate.has(row.date)) byDate.set(row.date, []);
      byDate.get(row.date).push(row);
    }
    const days = [];
    const date = new Date(from + 'T00:00:00Z');
    while (dateKey(date) <= to) {
      const key = dateKey(date);
      days.push(`<section class="schedule-day"><h3>${dateFormat.format(date)}</h3>${(byDate.get(key)||[]).map(row => `
        <article class="schedule-shift ${row.kind}">
          <strong>${row.kind==='work' ? clock(row.start)+'–'+clock(row.end) : kinds[row.kind]}</strong>
          ${manager ? '<small>'+esc(row.employee)+'</small>' : ''}
          ${row.status==='draft' ? '<small>Rascunho</small>' : ''}
          ${row.balance ? '<small>Banco de horas '+hours(row.balance)+'</small>' : ''}
          ${row.breaks.map(item => `<small>${breaks[item.kind][0]} · ${clock(item.start)}–${clock(item.end)}</small>`).join('')}
        </article>`).join('') || '<small>Sem escala</small>'}</section>`);
      date.setUTCDate(date.getUTCDate()+1);
    }
    return `<div class="schedule-grid">${days.join('')}</div>`;
  }

  function members() {
    const data = api.data();
    return data.members?.length ? data.members : [{email:data.actor.email,role:data.actor.role}];
  }

  function live() {
    const root = $('#scheduleLive');
    if (!root || !current) return;
    const now = Date.now();
    const entries = rows().filter(row => row.status==='published').flatMap(row => row.breaks.map(item => ({row,item})));
    const active = entries.filter(({item}) => item.startedAt !== null && item.endedAt === null);
    const today = dayFormat.format(now);
    const upcoming = entries.filter(({item}) => item.startedAt === null && item.end > now && dayFormat.format(item.start) === today)
      .sort((a,b) => a.item.start-b.item.start);
    const displayed = [...active, ...upcoming.slice(0,8)];
    const content = `<h2>Pausas agora</h2>${displayed.length ? displayed.map(({row,item}) => {
      const status = breakStatus(item,now);
      const action = row.employee===api.data().actor.email && (item.startedAt!==null ? 'endBreak' : now>=item.start && now<item.end ? 'startBreak' : '');
      return `<div class="schedule-live-row"><span class="schedule-light ${status==='Tempo excedido'?'late':status==='Em pausa'?'active':'waiting'}"></span>
        <div><strong>${status}</strong><small>${esc(row.employee)} · ${breaks[item.kind][0]} · ${clock(item.start)}–${clock(item.end)}</small></div>
        ${action ? `<button class="ghost-btn" data-schedule="${action}" data-shift="${esc(row.id)}" data-break="${esc(item.id)}" data-enterprise-submit>${action==='startBreak'?'Iniciar pausa':'Encerrar pausa'}</button>` : ''}</div>`;
    }).join('') : '<p class="info-note">Nenhuma pausa em andamento ou prevista para hoje.</p>'}`;
    if (root.dataset.content !== content) {
      root.innerHTML = content;
      root.dataset.content = content;
    }
  }

  function generate() {
    const version = api.data().version;
    const [from,to] = bounds();
    api.modal(`<h2>Gerar escala</h2><form id="scheduleForm" class="enterprise-form">
      <fieldset><legend>Colaboradores</legend><div class="schedule-people">${members().map(person =>
        `<label><input type="checkbox" name="employee" value="${esc(person.email)}" ${person.email===selectedEmployee?'checked':''}> ${esc(person.email)}</label>`).join('')}</div></fieldset>
      <div class="enterprise-form-row"><label>De<input type="date" name="from" value="${from}" class="field" required></label><label>Até<input type="date" name="to" value="${to}" class="field" required></label></div>
      <label>Modelo<select class="field" name="pattern"><option value="5x2">5x2</option><option value="6x1">6x1</option><option value="12x36">12x36</option><option value="work">Turno diário</option><option value="off">Folga</option><option value="vacation">Férias</option></select></label>
      <div class="enterprise-form-row"><label>Início do turno<input type="time" name="start" value="08:00" class="field" required></label><label>Duração em minutos<input type="number" name="minutes" min="30" max="960" value="480" class="field" required></label></div>
      <p class="info-note">O ciclo começa no primeiro dia selecionado. No modelo 12x36, cada turno tem 12 horas.</p>
      <label>Banco de horas por turno em minutos<input class="field" type="number" name="balance" min="-960" max="960" value="0" required></label>
      <fieldset><legend>Pausas do turno</legend>${Object.entries(breaks).map(([key,[name]],index) => `<div class="enterprise-form-row"><label><span><input type="checkbox" name="break-${key}"> ${name}</span></label><label>Minutos após início<input class="field" type="number" name="offset-${key}" min="0" max="960" value="${120+120*index}"></label></div>`).join('')}
      <label>Intervalo entre colaboradores em minutos<input class="field" type="number" name="stagger" min="0" max="60" value="0" required></label></fieldset>
      <p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p>
      <button class="primary-btn" type="submit" data-enterprise-submit>Salvar rascunho</button></form>`,'enterprise-config-modal');
    $('#scheduleForm').onsubmit = async event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const employees = fields.getAll('employee');
      if (!employees.length) { $('#enterpriseFormError').textContent='Selecione pelo menos um colaborador.'; return; }
      const windows = Object.keys(breaks).filter(key => fields.has('break-'+key)).map(kind => ({kind,offset:Number(fields.get('offset-'+kind))}));
      const input = { action:'generateSchedule', moduleId:current.id, expectedVersion:version, employees, breaks:windows };
      for (const name of ['from','to','pattern','start']) input[name]=fields.get(name);
      for (const name of ['minutes','balance','stagger']) input[name]=Number(fields.get(name));
      if (await api.mutate(input,'Rascunho salvo.')) {
        reference = input.from;
        api.closeModal();
        render(current,api);
      }
    };
  }

  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-schedule]');
    if (!button || !api) return;
    event.preventDefault();
    const action = button.dataset.schedule;
    if (action === 'generate') { if (api.manager()) generate(); return; }
    if (['publish','discard'].includes(action)) {
      const publish = action === 'publish';
      const version = api.data().version;
      const count = rows().filter(row => row.status==='draft').length;
      api.modal(`<h2>${publish?'Publicar escala':'Descartar rascunho'}</h2><p>${publish?`${count} registros serão publicados e os colaboradores afetados receberão um aviso.`:`${count} registros de rascunho serão descartados.`}</p><p id="enterpriseFormError" class="enterprise-error-text" role="alert"></p><button class="primary-btn" id="confirmSchedule" data-enterprise-submit>Confirmar</button>`);
      $('#confirmSchedule').onclick = async () => {
        if (await api.mutate({action:publish?'publishSchedule':'discardSchedule',moduleId:current.id,expectedVersion:version},publish?'Escala publicada.':'Rascunho descartado.')) {
          api.closeModal();
          render(current,api);
        }
      };
      return;
    }
    if (await api.mutate({action,moduleId:current.id,shiftId:button.dataset.shift,breakId:button.dataset.break},'Pausa registrada.')) render(current,api);
  });
  setInterval(live, 1000);
  window.NolvyaSchedules = Object.freeze({ render });
})();
