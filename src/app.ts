(() => {
  'use strict';
  const { parsePerformance, formatPerformance, rankEntries } = Fieldhouse;
  type Meet = Fieldhouse.Meet;
  type Workspace = Fieldhouse.Workspace;
  type CompetitionEvent = Fieldhouse.CompetitionEvent;
  type Entry = Fieldhouse.Entry;
  type Page = 'overview' | 'athletes' | 'events' | 'results';
  const KEY = 'fieldhouse-data-v1';
  function $(selector: '#modal'): HTMLDialogElement;
  function $(selector: '#field-status'): HTMLSelectElement;
  function $(selector: string): HTMLElement;
  function $(selector: string): HTMLElement {
    const element = document.querySelector(selector);
    if (!(element instanceof HTMLElement)) throw new Error(`Missing element: ${selector}`);
    return element;
  }
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (value: string | number | null | undefined) => String(value ?? '').replace(/[&<>"']/g, char => entities[char]);
  const id = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const makeEvent = (id: string, name: string, category: string, type: Fieldhouse.EventType, time: string, entries: Entry[] = []): CompetitionEvent => ({ id, name, category, type, time, entries });
  const sample = (): Workspace => {
    const athletes = [
      ['a1', 'Jordan Williams', 'Northside Track Club', '101'], ['a2', 'Amara Johnson', 'Eastwood Athletics', '102'],
      ['a3', 'Noah Martinez', 'Summit Running Club', '103'], ['a4', 'Sophie Chen', 'Northside Track Club', '104'],
      ['a5', 'Ethan Brooks', 'Westlake Athletics', '105'], ['a6', 'Olivia Davis', 'Eastwood Athletics', '106'],
      ['a7', 'Mason Taylor', 'Summit Running Club', '107'], ['a8', 'Ava Robinson', 'Westlake Athletics', '108'],
      ['a9', 'Lucas Thompson', 'Northside Track Club', '109'], ['a10', 'Mia Garcia', 'Eastwood Athletics', '110'],
      ['a11', 'Isaiah Brown', 'Summit Running Club', '111'], ['a12', 'Chloe Wilson', 'Westlake Athletics', '112']
    ].map(([id, name, club, bib]) => ({ id, name, club, bib }));
    return { selectedMeetId: 'demo', meets: [{ id: 'demo', name: 'Spring Invitational 2026', date: '2026-05-24', venue: 'Westfield Stadium', athletes, events: [
      makeEvent('e1', '100m Dash', "Women's · Track", 'time', '09:00', [{ athleteId: 'a2', value: 1214 }, { athleteId: 'a4', value: 1248 }, { athleteId: 'a6', value: 1271 }, { athleteId: 'a8', value: 1294 }]),
      makeEvent('e2', '400m Sprint', "Men's · Track", 'time', '09:45', [{ athleteId: 'a1', value: 4952 }, { athleteId: 'a3', value: 5018 }, { athleteId: 'a5' }, { athleteId: 'a7' }]),
      makeEvent('e3', 'Long Jump', "Women's · Field", 'distance', '10:30', [{ athleteId: 'a2' }, { athleteId: 'a4' }, { athleteId: 'a10' }]),
      makeEvent('e4', '1500m Run', "Men's · Track", 'time', '11:15', [{ athleteId: 'a3' }, { athleteId: 'a9' }, { athleteId: 'a11' }]),
      makeEvent('e5', 'High Jump', "Men's · Field", 'distance', '12:00', [{ athleteId: 'a1' }, { athleteId: 'a5' }]),
      makeEvent('e6', '200m Dash', "Women's · Track", 'time', '13:00', [{ athleteId: 'a6' }, { athleteId: 'a8' }, { athleteId: 'a12' }])
    ] }] };
  };
  let state: Workspace;
  let page: Page = 'overview';
  let toastTimer: ReturnType<typeof setTimeout>;
  try {
    const stored = localStorage.getItem(KEY);
    state = stored ? JSON.parse(stored) : sample();
    if (!Array.isArray(state.meets) || !state.meets.some(meet => meet.id === state.selectedMeetId)) throw new Error('Invalid workspace data');
    if (!stored) localStorage.setItem(KEY, JSON.stringify(state));
  } catch (error) {
    $('#content').innerHTML = '<div class="empty"><strong>Unable to open your workspace</strong>Your browser storage could not be read. Please check your browser settings or restore your saved data.</div>';
    console.error('Unable to load workspace:', error);
    return;
  }
  const selectedMeet = (workspace: Workspace): Meet => {
    const selected = workspace.meets.find(item => item.id === workspace.selectedMeetId);
    if (!selected) throw new Error('Selected competition not found.');
    return selected;
  };
  const meet = () => selectedMeet(state);
  const athlete = (m: Meet, athleteId: string) => m.athletes.find(item => item.id === athleteId);
  const requireEvent = (m: Meet, eventId: string): CompetitionEvent => {
    const event = m.events.find(item => item.id === eventId);
    if (!event) throw new Error('Event not found.');
    return event;
  };
  const isPage = (value: string): value is Page => ['overview', 'athletes', 'events', 'results'].includes(value);
  const isResultStatus = (value: string): value is Fieldhouse.ResultStatus => ['DNS', 'DNF', 'DQ', 'NM'].includes(value);
  const eventStatus = (event: CompetitionEvent) => {
    const recorded = event.entries.filter(entry => entry.value || entry.status).length;
    if (recorded && recorded === event.entries.length) return 'Completed';
    return recorded ? 'In progress' : 'Scheduled';
  };
  const statusHtml = (event: CompetitionEvent) => {
    const status = eventStatus(event);
    return `<span class="status ${status === 'Completed' ? 'done' : status === 'In progress' ? 'live' : 'scheduled'}"><i></i>${status}</span>`;
  };
  const dateLabel = (date: string) => {
    if (!date) return 'Date to be announced';
    const parsed = new Date(`${date}T12:00:00`);
    return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const timeLabel = (time: string) => {
    if (!time) return 'Time TBD';
    const [hour, minute] = time.split(':').map(Number);
    return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
  };
  const resultLabel = (entry: Entry, event: CompetitionEvent) => entry.status || (entry.value ? `${formatPerformance(entry.value, event.type)} ${event.type === 'time' ? 's' : 'm'}` : 'Not recorded');
  const eventSymbol = (event: CompetitionEvent) => `<span class="event-symbol ${event.type === 'distance' ? 'field' : ''}">${event.type === 'time' ? '◷' : '↗'}</span>`;
  const toast = (message: string) => {
    $('#toast').textContent = message;
    $('#toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2600);
  };
  function update(mutator: (next: Workspace, meet: Meet) => void, message?: string) {
    const next = structuredClone(state);
    try {
      mutator(next, selectedMeet(next));
      localStorage.setItem(KEY, JSON.stringify(next));
      state = next;
      render();
      if (message) toast(message);
      return true;
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Could not save your changes. Please check browser storage.');
      console.error('Unable to save workspace:', error);
      return false;
    }
  }
  const empty = (title: string, description: string, button = '') => `<div class="empty"><strong>${title}</strong>${description}${button ? `<br>${button}` : ''}</div>`;
  const heading = (eyebrow: string, title: string, description: string, action = '') => `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
  const actionButton = (action: string, label: string, extra = '') => `<button class="button primary ${extra}" data-action="${action}"><span>＋</span> ${label}</button>`;
  function eventRows(events: CompetitionEvent[]) {
    if (!events.length) return `<tr><td colspan="4">${empty('No events yet', 'Add an event to start building your schedule.')}</td></tr>`;
    return events.map(event => `<tr><td><button class="row-button event-name" data-action="event-detail" data-id="${esc(event.id)}">${eventSymbol(event)}<span><strong>${esc(event.name)}</strong><small>${esc(event.category)}</small></span></button></td><td>${timeLabel(event.time)}</td><td>${event.entries.length} athletes</td><td>${statusHtml(event)}</td></tr>`).join('');
  }
  function overview(m: Meet) {
    const recorded = m.events.filter(event => event.entries.some(entry => entry.value || entry.status)).length;
    const completed = m.events.filter(event => eventStatus(event) === 'Completed').length;
    const registrations = m.events.reduce((sum, event) => sum + event.entries.length, 0);
    const events = [...m.events].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
    return `${heading('YOUR MEET, ALL IN ONE PLACE', 'Meet overview', "Here's what's happening at your competition.", actionButton('new-meet', 'New competition'))}
      <section class="hero"><div class="hero-copy"><span class="pill"><i></i> COMPETITION WORKSPACE</span><h2>${esc(m.name)}</h2><p>${dateLabel(m.date)} &nbsp;·&nbsp; ${esc(m.venue || 'Venue to be announced')}</p><button class="button light" data-page="events">Manage competition <span>↗</span></button></div><div class="hero-track" aria-hidden="true"><div class="track-lane"></div><div class="track-lane"></div><div class="track-lane"></div><div class="track-lane"></div><div class="track-lane"></div><div class="track-lane"></div><div class="track-line"></div></div></section>
      <div class="stats">
        <div class="stat"><div class="stat-top">Total athletes <span class="stat-icon">♧</span></div><div class="stat-bottom"><span class="stat-number">${m.athletes.length}</span><span class="stat-note">registered athletes</span></div></div>
        <div class="stat"><div class="stat-top">Total events <span class="stat-icon orange">◷</span></div><div class="stat-bottom"><span class="stat-number">${m.events.length}</span><span class="stat-note">on the schedule</span></div></div>
        <div class="stat"><div class="stat-top">Event entries <span class="stat-icon blue">▧</span></div><div class="stat-bottom"><span class="stat-number">${registrations}</span><span class="stat-note">across all events</span></div></div>
        <div class="stat"><div class="stat-top">Events completed <span class="stat-icon purple">♜</span></div><div class="stat-bottom"><span class="stat-number">${completed}</span><span class="stat-note">of ${m.events.length} events</span></div></div>
      </div>
      <div class="dashboard-grid"><section><div class="section-heading"><div><h2>Event schedule</h2><p>A look at what's on the track and field</p></div><button class="text-button" data-page="events">View all events &nbsp;→</button></div><div class="panel table-wrap"><table><thead><tr><th>Event</th><th>Time</th><th>Entries</th><th>Status</th></tr></thead><tbody>${eventRows(events.slice(0, 5))}</tbody></table></div></section>
      <section><div class="section-heading"><div><h2>Meet snapshot</h2><p>Your competition at a glance</p></div></div><div class="panel activity-list">
        <div class="activity-item"><span class="activity-icon">♧</span><div class="activity-copy"><strong>Athletes ready to compete</strong><p>${m.athletes.length} athletes in your competition roster</p></div><span class="activity-time">ROSTER</span></div>
        <div class="activity-item"><span class="activity-icon peach">◷</span><div class="activity-copy"><strong>Events on the schedule</strong><p>${m.events.length} events with ${registrations} total entries</p></div><span class="activity-time">EVENTS</span></div>
        <div class="activity-item"><span class="activity-icon">♜</span><div class="activity-copy"><strong>Results are taking shape</strong><p>${recorded} events have recorded performances</p></div><span class="activity-time">RESULTS</span></div>
      </div><div class="quick-actions"><button class="quick-card" data-action="new-athlete"><span class="stat-icon">＋</span><span><strong>Add athlete</strong><small>Grow your roster</small></span><span class="quick-arrow">↗</span></button><button class="quick-card" data-action="new-event"><span class="stat-icon orange">＋</span><span><strong>Create event</strong><small>Build your schedule</small></span><span class="quick-arrow">↗</span></button></div></section></div>`;
  }
  function athletesPage(m: Meet) {
    return `${heading('THE PEOPLE BEHIND THE PERFORMANCE', 'Athletes', 'Manage the athletes registered for this competition.', actionButton('new-athlete', 'Add athlete'))}
      <div class="toolbar"><p>${m.athletes.length} athlete${m.athletes.length === 1 ? '' : 's'} on the roster</p></div><div class="panel table-wrap">${m.athletes.length ? `<table><thead><tr><th>Athlete</th><th>Bib</th><th>Club / team</th><th>Events</th><th></th></tr></thead><tbody>${m.athletes.map(a => `<tr><td><strong>${esc(a.name)}</strong></td><td>${esc(a.bib || '—')}</td><td>${esc(a.club || '—')}</td><td>${m.events.filter(e => e.entries.some(entry => entry.athleteId === a.id)).length}</td><td><button class="text-button" data-action="delete-athlete" data-id="${esc(a.id)}">Remove</button></td></tr>`).join('')}</tbody></table>` : empty('Your roster is empty', 'Add your first athlete to get started.', actionButton('new-athlete', 'Add athlete'))}</div>`;
  }
  function eventsPage(m: Meet) {
    const events = [...m.events].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
    return `${heading('READY, SET, ORGANIZE', 'Events', 'Build your schedule, manage entries, and record performances.', actionButton('new-event', 'Create event'))}
      <div class="toolbar"><p>${events.length} event${events.length === 1 ? '' : 's'} scheduled · Select an event to manage it</p></div>${events.length ? `<div class="event-grid">${events.map(event => `<button class="event-card" data-action="event-detail" data-id="${esc(event.id)}"><div class="event-card-top">${eventSymbol(event)}${statusHtml(event)}</div><h3>${esc(event.name)}</h3><p>${esc(event.category)} · ${timeLabel(event.time)}</p><div class="event-card-bottom"><span>♧ &nbsp;${event.entries.length} registered</span><span>Manage event &nbsp;→</span></div></button>`).join('')}</div>` : `<div class="panel">${empty('No events on the schedule', 'Create an event to start organizing your competition.', actionButton('new-event', 'Create event'))}</div>`}`;
  }
  function resultsPage(m: Meet) {
    return `${heading('EVERY PERFORMANCE MATTERS', 'Competition results', `Rankings for ${esc(m.name)} · ${dateLabel(m.date)}`, '<button class="button primary" data-action="print">↓ &nbsp; Print / save PDF</button>')}
      <p class="print-only">${esc(m.venue || '')}</p><div class="section-stack">${m.events.length ? m.events.map(event => {
        const entries = rankEntries(event);
        return `<section class="result-card"><div class="result-title"><div><h3>${esc(event.name)}</h3><p>${esc(event.category)} · ${timeLabel(event.time)} · ${event.type === 'time' ? 'Lowest time wins' : 'Longest distance wins'}</p></div>${statusHtml(event)}</div>${entries.length ? `<div class="table-wrap"><table><thead><tr><th>Place</th><th>Athlete</th><th>Club / team</th><th>Performance</th></tr></thead><tbody>${entries.map(entry => { const a = athlete(m, entry.athleteId); return `<tr><td>${entry.rank ? `<span class="rank-badge ${entry.rank === 1 ? 'first' : ''}">${entry.rank}</span>` : '—'}</td><td><strong>${esc(a?.name || 'Unknown athlete')}</strong></td><td>${esc(a?.club || '—')}</td><td><strong>${esc(resultLabel(entry, event))}</strong></td></tr>`; }).join('')}</tbody></table></div>` : empty('No entries yet', 'Register athletes in this event to see results.')}</section>`;
      }).join('') : `<div class="panel">${empty('No results yet', 'Create an event and record performances to generate results.')}</div>`}</div>`;
  }
  function render() {
    const m = meet();
    $('#sidebar-meet').textContent = m.name;
    $('#athlete-nav-count').textContent = String(m.athletes.length);
    $('#breadcrumb-page').textContent = { overview: 'Overview', athletes: 'Athletes', events: 'Events', results: 'Results' }[page];
    document.querySelectorAll<HTMLElement>('.nav-link').forEach(button => button.classList.toggle('active', button.dataset.page === page));
    $('#content').innerHTML = ({ overview, athletes: athletesPage, events: eventsPage, results: resultsPage })[page](m);
  }
  function modal(title: string, description: string, body: string) {
    $('#modal-content').innerHTML = `<div class="modal-header"><div><h2>${title}</h2><p>${description}</p></div><button class="close-button" data-action="close-modal" aria-label="Close">×</button></div><div class="modal-body">${body}</div>`;
    if (!$('#modal').open) $('#modal').showModal();
  }
  const input = (label: string, name: string, options = '') => `<div class="field"><label for="field-${name}">${label}</label><input id="field-${name}" name="${name}" ${options}></div>`;
  function meetForm() {
    modal('Create competition', 'Set up a new home for your meet.', `<form data-form="meet">${input('Competition name', 'name', 'required maxlength="100" placeholder="e.g. Summer Invitational"')}<div class="form-grid">${input('Competition date', 'date', 'type="date" required')}${input('Venue', 'venue', 'maxlength="100" placeholder="e.g. Westfield Stadium"')}</div><div class="modal-actions"><button type="button" class="button" data-action="close-modal">Cancel</button><button class="button primary">Create competition</button></div></form>`);
  }
  function athleteForm() {
    modal('Add athlete', `Add an athlete to ${esc(meet().name)}.`, `<form data-form="athlete">${input('Full name', 'name', 'required maxlength="100" placeholder="e.g. Alex Morgan"')}<div class="form-grid">${input('Club / team', 'club', 'maxlength="100" placeholder="e.g. Northside Track Club"')}${input('Bib number', 'bib', 'maxlength="20" placeholder="e.g. 101"')}</div><div class="modal-actions"><button type="button" class="button" data-action="close-modal">Cancel</button><button class="button primary">Add athlete</button></div></form>`);
  }
  function eventForm() {
    modal('Create event', 'Add an event to your competition schedule.', `<form data-form="event">${input('Event name', 'name', 'required maxlength="100" placeholder="e.g. 100m Dash"')}<div class="form-grid"><div class="field"><label for="field-type">Scoring type</label><select id="field-type" name="type"><option value="time">Time — lowest wins</option><option value="distance">Distance — highest wins</option></select></div>${input('Start time', 'time', 'type="time"')}</div>${input('Category', 'category', 'maxlength="100" placeholder="e.g. Women’s · Track"')}<div class="modal-actions"><button type="button" class="button" data-action="close-modal">Cancel</button><button class="button primary">Create event</button></div></form>`);
  }
  function eventDetail(eventId: string) {
    const m = meet();
    const event = m.events.find(item => item.id === eventId);
    if (!event) return;
    const available = m.athletes.filter(a => !event.entries.some(entry => entry.athleteId === a.id));
    modal(esc(event.name), `${esc(event.category)} · ${timeLabel(event.time)} · ${event.type === 'time' ? 'Lowest time wins' : 'Longest distance wins'}`, `<div class="modal-section-title"><h3>Registered athletes (${event.entries.length})</h3>${statusHtml(event)}</div>
      ${event.entries.length ? `<div class="entry-list">${rankEntries(event).map(entry => { const a = athlete(m, entry.athleteId); return `<div class="entry-row"><div class="entry-name"><strong>${esc(a?.name || 'Unknown athlete')}</strong><small>${esc(a?.club || 'No club')} ${a?.bib ? `· #${esc(a.bib)}` : ''}</small></div><span class="entry-result">${entry.rank ? `#${entry.rank} · ` : ''}${esc(resultLabel(entry, event))}</span><div class="entry-actions"><button class="button small" data-action="performance" data-id="${esc(event.id)}" data-athlete="${esc(entry.athleteId)}">Record</button><button class="button small danger" data-action="remove-entry" data-id="${esc(event.id)}" data-athlete="${esc(entry.athleteId)}" aria-label="Remove ${esc(a?.name || 'athlete')} from event">×</button></div></div>`; }).join('')}</div>` : `<div class="entry-list">${empty('No athletes entered', 'Register athletes below to get started.')}</div>`}
      ${available.length ? `<form data-form="entry" data-id="${esc(event.id)}" class="inline-form"><div class="field"><label for="entry-athlete">Register an athlete</label><select id="entry-athlete" name="athleteId" required>${available.map(a => `<option value="${esc(a.id)}">${esc(a.name)}${a.bib ? ` (#${esc(a.bib)})` : ''}</option>`).join('')}</select></div><button class="button primary">Add to event</button></form>` : `<p class="modal-note">${m.athletes.length ? 'All roster athletes are registered for this event.' : 'Add athletes to your roster before registering them for this event.'}</p>`}
      <div class="divider"></div><button class="button danger small" data-action="delete-event" data-id="${esc(event.id)}">Remove event</button>`);
  }
  function performanceForm(eventId: string, athleteId: string) {
    const m = meet(), event = m.events.find(item => item.id === eventId), a = athlete(m, athleteId);
    const entry = event?.entries.find(item => item.athleteId === athleteId);
    if (!event || !a || !entry) return;
    const statuses: Record<Fieldhouse.ResultStatus, string> = { DNS: 'Did not start', DNF: 'Did not finish', DQ: 'Disqualified', NM: 'No mark' };
    modal('Record performance', `${esc(a.name)} · ${esc(event.name)}`, `<form data-form="performance" data-id="${esc(eventId)}" data-athlete="${esc(athleteId)}"><div class="field"><label for="field-status">Result type</label><select id="field-status" name="status"><option value="">Performance</option>${Object.entries(statuses).map(([status, label]) => `<option value="${status}" ${entry.status === status ? 'selected' : ''}>${status} — ${label}</option>`).join('')}</select></div><div class="field" id="performance-field"><label for="field-value">${event.type === 'time' ? 'Time (seconds or minutes:seconds)' : 'Distance (metres)'}</label><input id="field-value" name="value" value="${entry.value ? formatPerformance(entry.value, event.type) : ''}" placeholder="${event.type === 'time' ? 'e.g. 12.45 or 1:04.25' : 'e.g. 6.42'}"><small>Use up to two decimal places. ${event.type === 'time' ? 'Lower times rank higher.' : 'Longer distances rank higher.'}</small></div><div class="modal-actions"><button type="button" class="button" data-action="event-detail" data-id="${esc(eventId)}">Back</button><button class="button primary">Save performance</button></div></form>`);
    const status = $('#field-status');
    const toggle = () => { $('#performance-field').hidden = Boolean(status.value); };
    status.addEventListener('change', toggle);
    toggle();
  }
  function chooseMeet() {
    modal('Your competitions', 'Select a competition or create a new one.', `${state.meets.map(item => `<button class="meet-choice" data-action="select-meet" data-id="${esc(item.id)}"><span class="meet-icon">✳</span><span><strong>${esc(item.name)}</strong><small>${dateLabel(item.date)} · ${esc(item.venue || 'No venue')}</small></span>${item.id === state.selectedMeetId ? '<span class="check">✓</span>' : ''}</button>`).join('')}<div class="modal-actions">${actionButton('new-meet', 'New competition')}</div>`);
  }
  function guide() {
    modal('A smoother meet day', 'A quick guide to getting started with Fieldhouse.', `<ol class="guide-list"><li>Create a competition using the button on the overview or switcher.</li><li>Add athletes to your roster and create timed or distance events.</li><li>Open an event to register athletes and record their performances or statuses.</li><li>Visit Results to see automatic rankings and print or save a PDF.</li></ol><p class="modal-note">Your data stays in this browser on this device. Clearing browser data will remove it.</p><div class="modal-actions"><button class="button primary" data-action="close-modal">Got it</button></div>`);
  }
  document.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button) return;
    if (button.dataset.page && isPage(button.dataset.page)) { page = button.dataset.page; render(); return; }
    const action = button.dataset.action;
    const eventId = button.dataset.id, athleteId = button.dataset.athlete;
    if (button.id === 'meet-switcher' || button.id === 'mobile-meet-switcher') return chooseMeet();
    if (button.id === 'help-button' || button.id === 'help-top') return guide();
    if (action === 'close-modal') return $('#modal').close();
    if (action === 'new-meet') return meetForm();
    if (action === 'new-athlete') return athleteForm();
    if (action === 'new-event') return eventForm();
    if (action === 'print') return window.print();
    if (!eventId) return;
    if (action === 'event-detail') return eventDetail(eventId);
    if (action === 'performance' && athleteId) return performanceForm(eventId, athleteId);
    if (action === 'select-meet') {
      if (update(next => { next.selectedMeetId = eventId; })) { page = 'overview'; render(); $('#modal').close(); }
    }
    if (action === 'delete-athlete' && confirm('Remove this athlete? Their event entries and performances will also be removed.')) {
      update((next, m) => { m.athletes = m.athletes.filter(a => a.id !== eventId); m.events.forEach(e => { e.entries = e.entries.filter(entry => entry.athleteId !== eventId); }); }, 'Athlete removed');
    }
    if (action === 'delete-event' && confirm('Remove this event and all of its entries and results?')) {
      if (update((next, m) => { m.events = m.events.filter(e => e.id !== eventId); }, 'Event removed')) $('#modal').close();
    }
    if (action === 'remove-entry' && athleteId && confirm('Remove this athlete and their performance from the event?')) {
      if (update((next, m) => { const e = requireEvent(m, eventId); e.entries = e.entries.filter(entry => entry.athleteId !== athleteId); }, 'Entry removed')) eventDetail(eventId);
    }
  });
  document.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (!form.dataset.form) return;
    event.preventDefault();
    const data: Record<string, string> = {};
    for (const [key, value] of new FormData(form)) {
      if (typeof value !== 'string') { alert('Invalid form data.'); return; }
      data[key] = value.trim();
    }
    if (['meet', 'athlete', 'event'].includes(form.dataset.form) && !data.name) return alert('Please enter a name.');
    let success = false;
    if (form.dataset.form === 'meet') {
      success = update(next => { const newMeet = { id: id(), name: data.name, date: data.date, venue: data.venue, athletes: [], events: [] }; next.meets.push(newMeet); next.selectedMeetId = newMeet.id; }, 'Competition created');
      if (success) { page = 'overview'; render(); }
    }
    if (form.dataset.form === 'athlete') success = update((next, m) => {
      if (data.bib && m.athletes.some(a => a.bib.toLowerCase() === data.bib.toLowerCase())) throw new Error('That bib number is already in use.');
      m.athletes.push({ id: id(), name: data.name, club: data.club, bib: data.bib });
    }, 'Athlete added');
    if (form.dataset.form === 'event') success = update((next, m) => {
      if (data.type !== 'time' && data.type !== 'distance') throw new Error('Invalid event type.');
      m.events.push(makeEvent(id(), data.name, data.category || (data.type === 'time' ? 'Track' : 'Field'), data.type, data.time));
    }, 'Event created');
    if (form.dataset.form === 'entry') {
      const eventId = form.dataset.id;
      if (!eventId) { alert('Event not found.'); return; }
      success = update((next, m) => {
        const e = requireEvent(m, eventId);
        if (!athlete(m, data.athleteId) || e.entries.some(entry => entry.athleteId === data.athleteId)) throw new Error('This athlete cannot be added to the event.');
        e.entries.push({ athleteId: data.athleteId });
      }, 'Athlete registered');
      if (success) return eventDetail(eventId);
    }
    if (form.dataset.form === 'performance') {
      const eventId = form.dataset.id, athleteId = form.dataset.athlete;
      if (!eventId || !athleteId) { alert('Event or athlete not found.'); return; }
      success = update((next, m) => {
        const e = requireEvent(m, eventId);
        const entry = e.entries.find(item => item.athleteId === athleteId);
        if (!entry) throw new Error('Entry not found.');
        if (data.status) { if (!isResultStatus(data.status)) throw new Error('Invalid result status.'); entry.status = data.status; delete entry.value; }
        else { entry.value = parsePerformance(data.value, e.type); delete entry.status; }
      }, 'Performance saved');
      if (success) return eventDetail(eventId);
    }
    if (success) $('#modal').close();
  });
  render();
})();
