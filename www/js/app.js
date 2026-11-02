'use strict';
/* IL OBD-II Scanner — UI controller. No feature gates: every function is
 * available on first launch. Generic SAE J1979 coverage works with every
 * OBD-II vehicle make; nothing here is brand-locked. */
(function () {
  const Cap = window.Capacitor || null;
  const ElmBridge = Cap && Cap.registerPlugin ? Cap.registerPlugin('ElmBridge') : null;
  const SharePlugin = Cap && Cap.registerPlugin ? Cap.registerPlugin('Share') : null;

  const $ = (id) => document.getElementById(id);
  const state = {
    elm: null, connected: false, isSim: false,
    devices: new Map(), polling: false,
    units: localStorage.getItem('obd-units') || 'metric',
    lastValues: {},
  };

  /* ---------- session log (on-device) ---------- */
  const LOG_KEY = 'obd-session-log';
  function loadLog() { try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch (e) { return []; } }
  function addLog(title, detail) {
    const log = loadLog();
    log.unshift({ ts: new Date().toISOString(), title, detail: detail || '' });
    localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(0, 200)));
    renderLog();
  }
  function renderLog() {
    const el = $('log-list');
    const log = loadLog();
    if (!log.length) { el.innerHTML = '<div class="empty">No entries yet. Connections, code reads and clears are recorded here, on this device only.</div>'; return; }
    el.innerHTML = log.map(e =>
      '<div class="log-entry"><div class="l-ts">' + new Date(e.ts).toLocaleString() + '</div>' +
      '<div class="l-title">' + esc(e.title) + '</div>' +
      (e.detail ? '<div class="l-detail">' + esc(e.detail) + '</div>' : '') + '</div>').join('');
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  let toastTimer = null;
  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), ms || 2800);
  }

  function confirmModal(title, body, okLabel) {
    return new Promise((resolve) => {
      $('modal-title').textContent = title;
      $('modal-body').textContent = body;
      $('modal-ok').textContent = okLabel || 'Confirm';
      $('modal').classList.remove('hidden');
      const done = (v) => { $('modal').classList.add('hidden'); $('modal-ok').onclick = null; $('modal-cancel').onclick = null; resolve(v); };
      $('modal-ok').onclick = () => done(true);
      $('modal-cancel').onclick = () => done(false);
    });
  }

  /* ---------- tabs ---------- */
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      tab.classList.add('active');
      $('view-' + tab.dataset.view).classList.add('active');
      /* Reset scroll on every view switch: the page is one shared scroller,
       * so a scroll offset earned on one view would otherwise strand the
       * next view's header controls above the visible viewport (their
       * accessibility bounds collapse to zero height there and scripted
       * taps miss). Every view starts at its top. */
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
  });

  /* ---------- connection UI ---------- */
  function setConnUI() {
    const pill = $('conn-pill');
    if (state.connected && state.isSim) { pill.textContent = 'SIMULATION'; pill.className = 'pill pill-sim'; }
    else if (state.connected) { pill.textContent = 'Connected'; pill.className = 'pill pill-on'; }
    else { pill.textContent = 'Disconnected'; pill.className = 'pill pill-off'; }
    $('sim-banner').classList.toggle('hidden', !(state.connected && state.isSim));
    $('btn-disconnect').classList.toggle('hidden', !state.connected);
    $('btn-demo').textContent = (state.connected && state.isSim) ? 'Restart SIMULATION demo' : 'Start SIMULATION demo';
    const live = state.connected;
    $('btn-poll').disabled = !live;
    $('btn-read-codes').disabled = !live;
    $('btn-clear-codes').disabled = !live;
    $('btn-read-vin').disabled = !live;
    $('dash-need-conn').classList.toggle('hidden', live);
    buildGauges();
  }

  function protoStatus(msg, isErr) {
    const el = $('proto-status');
    el.textContent = msg || '';
    el.classList.toggle('err', !!isErr);
  }

  function renderDevices() {
    const list = $('device-list');
    const devs = Array.from(state.devices.values());
    if (!devs.length) {
      list.innerHTML = '<div class="empty">No devices yet. Pair your ELM327 adapter in Android Bluetooth settings first, then scan.</div>';
      return;
    }
    list.innerHTML = '';
    devs.forEach(d => {
      const isElm = /obd|elm|v-?link|vgate|torque|scan|viecar|konnwei|bafx|lelink/i.test(d.name || '');
      const btn = document.createElement('button');
      btn.className = 'device';
      btn.innerHTML = '<span><span class="d-name">' + esc(d.name || 'Unknown device') + '</span><br>' +
        '<span class="d-meta">' + esc(d.address) + ' · ' + esc((d.transport || 'spp').toUpperCase()) +
        (d.paired ? ' · paired' : ' · found') + '</span></span>' +
        '<span class="d-tag' + (isElm ? ' elm' : '') + '">' + (isElm ? 'ELM327?' : 'Bluetooth') + '</span>';
      btn.addEventListener('click', () => connectToDevice(d));
      list.appendChild(btn);
    });
  }

  async function refreshBtState() {
    if (!ElmBridge) { $('bt-state').textContent = 'Native Bluetooth bridge unavailable in this context — demo mode still works.'; return; }
    try {
      const r = await ElmBridge.isEnabled();
      $('bt-state').textContent = r.enabled ? 'Bluetooth is ON' : 'Bluetooth is OFF — turn it on, then Refresh';
    } catch (e) { $('bt-state').textContent = 'Bluetooth state unknown'; }
  }

  async function ensurePermissions() {
    if (!ElmBridge) return false;
    try {
      let p = await ElmBridge.checkPermissions();
      if (p.bluetoothConnect !== 'granted' || p.bluetoothScan !== 'granted') {
        p = await ElmBridge.requestPermissions();
      }
      return p.bluetoothConnect === 'granted';
    } catch (e) { return false; }
  }

  async function loadPaired() {
    if (!ElmBridge) return;
    if (!(await ensurePermissions())) { toast('Bluetooth permission is needed to list adapters'); return; }
    try {
      const r = await ElmBridge.getPairedDevices();
      (r.devices || []).forEach(d => state.devices.set(d.address, Object.assign({}, d, { paired: true })));
      renderDevices();
    } catch (e) { toast('Could not list paired devices: ' + (e.message || e)); }
  }

  let scanListener = null;
  async function scan() {
    if (!ElmBridge) { toast('Bluetooth bridge unavailable here — try the demo'); return; }
    if (!(await ensurePermissions())) { toast('Bluetooth permission is needed to scan'); return; }
    await loadPaired();
    try {
      if (scanListener) { try { await scanListener.remove(); } catch (e) {} }
      scanListener = await ElmBridge.addListener('deviceFound', (d) => {
        const prev = state.devices.get(d.address) || {};
        state.devices.set(d.address, Object.assign({}, prev, d));
        renderDevices();
      });
      await ElmBridge.startScan();
      toast('Scanning for 12 s… tap your adapter when it appears');
      setTimeout(async () => { try { await ElmBridge.stopScan(); } catch (e) {} }, 12000);
    } catch (e) { toast('Scan failed: ' + (e.message || e)); }
  }

  async function connectToDevice(d) {
    if (state.connected) await disconnect();
    protoStatus('Connecting to ' + (d.name || d.address) + ' …');
    try {
      const transport = new window.NativeTransport(ElmBridge, d);
      const elm = new window.Elm327(transport);
      const info = await elm.init();
      state.elm = elm; state.connected = true; state.isSim = false;
      localStorage.setItem('obd-last-adapter', JSON.stringify({ name: d.name, address: d.address, transport: d.transport || 'spp' }));
      $('veh-adapter').textContent = (d.name || d.address) + ' · ' + info.adapterVersion;
      $('veh-proto').textContent = info.protocolName || '—';
      protoStatus('Connected · ' + info.adapterVersion + ' · ' + (info.protocolName || '') + ' · ' + elm.supported.size + ' live PIDs supported');
      addLog('Connected to ' + (d.name || d.address), info.adapterVersion + ' · ' + (info.protocolName || '') + (state.isSim ? ' · SIMULATION' : ''));
      toast('Connected');
    } catch (e) {
      protoStatus('Connection failed: ' + (e.message || e) + (e.code ? ' [' + e.code + ']' : ''), true);
      state.elm = null; state.connected = false;
    }
    setConnUI();
    updateReconnectCard();
  }

  async function startDemo() {
    if (state.connected) await disconnect();
    protoStatus('Starting SIMULATION demo …');
    try {
      const elm = new window.Elm327(new window.SimTransport());
      const info = await elm.init();
      state.elm = elm; state.connected = true; state.isSim = true;
      $('veh-adapter').textContent = 'SIMULATED adapter · ' + info.adapterVersion;
      $('veh-proto').textContent = info.protocolName || '—';
      protoStatus('SIMULATION running · ' + elm.supported.size + ' live PIDs · demo vehicle carries stored P0301 + P0171 and pending P0455 — try the Codes tab');
      addLog('SIMULATION demo started', 'All values are generated on-device. Not vehicle data.');
    } catch (e) {
      protoStatus('Demo failed: ' + (e.message || e), true);
      state.connected = false; state.isSim = false;
    }
    setConnUI();
  }

  async function disconnect() {
    stopPolling();
    if (state.elm) { try { await state.elm.disconnect(); } catch (e) {} }
    state.elm = null; state.connected = false; state.isSim = false;
    state.lastValues = {};
    protoStatus('Disconnected');
    setConnUI();
  }

  function updateReconnectCard() {
    let last = null;
    try { last = JSON.parse(localStorage.getItem('obd-last-adapter') || 'null'); } catch (e) {}
    if (last && !state.connected) {
      $('last-adapter').classList.remove('hidden');
      $('last-adapter-text').textContent = 'Last adapter: ' + (last.name || last.address);
      $('btn-reconnect').onclick = () => connectToDevice(last);
    } else {
      $('last-adapter').classList.add('hidden');
    }
  }

  /* ---------- dashboard ---------- */
  const HERO = [0x0C, 0x0D];
  const GRID = [0x05, 0x04, 0x11, 0x2F, 0x42, 0x0F];
  function fmtVal(def, v) {
    const x = window.obdConvert(def, v, state.units);
    return x.toFixed(def.fmt != null ? def.fmt : 1);
  }
  function buildGauges() {
    const grid = $('gauge-grid');
    if (!state.connected) { grid.innerHTML = ''; $('pid-list').innerHTML = ''; return; }
    const supported = state.elm ? state.elm.supported : new Set();
    const mk = (pid, hero) => {
      const def = window.OBD_PID_BY_ID[pid];
      if (!def || !supported.has(pid)) return '';
      return '<div class="gauge' + (hero ? ' hero' : '') + '" id="g-' + pid + '"><div class="g-label">' + esc(def.name) +
        '</div><div class="g-value"><span class="gv">—</span> <span class="g-unit">' + esc(def.unit[state.units]) + '</span></div></div>';
    };
    grid.innerHTML = HERO.map(p => mk(p, true)).join('') + GRID.map(p => mk(p, false)).join('');
    const rest = window.OBD_PIDS.filter(p => supported.has(p.pid) && !HERO.includes(p.pid) && !GRID.includes(p.pid));
    $('pid-list').innerHTML = rest.map(p =>
      '<div class="pid-row"><span>' + esc(p.name) + '</span><b id="p-' + p.pid + '">—</b></div>').join('') ||
      '<div class="empty">No further PIDs answered by this vehicle.</div>';
  }

  async function pollOnce() {
    if (!state.elm || !state.connected) return;
    const supported = Array.from(state.elm.supported);
    const order = HERO.concat(GRID, supported.filter(p => !HERO.includes(p) && !GRID.includes(p)));
    const seen = new Set();
    for (const pid of order) {
      if (!state.polling || seen.has(pid)) continue;
      seen.add(pid);
      try {
        const r = await state.elm.readPid(pid);
        if (r) {
          state.lastValues[pid] = r.value;
          const g = document.querySelector('#g-' + pid + ' .gv');
          if (g) g.textContent = fmtVal(r.def, r.value);
          const row = $('p-' + pid);
          if (row) row.textContent = fmtVal(r.def, r.value) + ' ' + r.def.unit[state.units];
          if (pid === 0x42) $('veh-voltage').textContent = r.value.toFixed(2) + ' V';
        }
      } catch (e) { /* transient NO_DATA etc — the next sweep retries */ }
    }
  }

  async function pollLoop() {
    while (state.polling) {
      await pollOnce();
      await new Promise(r => setTimeout(r, 150));
    }
  }
  function startPolling() {
    if (!state.connected) return;
    state.polling = true;
    $('btn-poll').textContent = 'Stop live';
    pollLoop();
  }
  function stopPolling() {
    state.polling = false;
    $('btn-poll').textContent = 'Start live';
  }

  /* ---------- codes ---------- */
  function codeCard(code, kind) {
    const desc = window.obdDtcDescription(code);
    const known = !!window.OBD_DTC[code];
    return '<div class="code-card' + (kind === 'Pending' ? ' pending' : '') + '"><span class="c-code">' + esc(code) +
      '</span><span class="c-kind">' + kind + '</span><div class="c-desc' + (known ? '' : ' unknown') + '">' + esc(desc) + '</div></div>';
  }

  async function readCodes() {
    if (!state.elm) return;
    const st = $('codes-status'); st.textContent = 'Reading codes …'; st.classList.remove('err');
    try {
      const stored = await state.elm.readDtcs('03');
      const pending = await state.elm.readDtcs('07');
      const ff = await state.elm.freezeFrame();
      let html = '';
      if (!stored.length && !pending.length) html = '<div class="empty">No stored or pending trouble codes reported by the vehicle.</div>';
      html += stored.map(c => codeCard(c, 'Stored')).join('');
      html += pending.filter(c => !stored.includes(c)).map(c => codeCard(c, 'Pending')).join('');
      $('codes-list').innerHTML = html;
      if (ff) {
        $('ff-box').classList.remove('hidden');
        $('ff-body').innerHTML = '<div class="kv"><span>Triggered by</span><strong>' + esc(ff.trigger) + ' — ' + esc(window.obdDtcDescription(ff.trigger)) + '</strong></div>' +
          Object.keys(ff.readings).map(k => '<div class="kv"><span>' + esc(k) + '</span><strong>' + esc(String(ff.readings[k])) + '</strong></div>').join('');
      } else { $('ff-box').classList.add('hidden'); }
      st.textContent = 'Read complete: ' + stored.length + ' stored, ' + pending.length + ' pending' + (ff ? ', freeze frame present' : '') + (state.isSim ? ' · SIMULATION' : '');
      addLog('Trouble codes read', 'Stored: ' + (stored.join(', ') || 'none') + '\nPending: ' + (pending.join(', ') || 'none') + (ff ? '\nFreeze frame: ' + ff.trigger : '') + (state.isSim ? '\n(SIMULATION)' : ''));
    } catch (e) {
      st.textContent = 'Read failed: ' + (e.message || e); st.classList.add('err');
    }
  }

  async function clearCodes() {
    if (!state.elm) return;
    const ok = await confirmModal('Clear trouble codes?',
      'This sends Mode 04 to the vehicle: stored and pending codes, the freeze frame and readiness monitors are reset by the ECU itself. The check-engine light will go out until the fault is detected again. This cannot fix the underlying fault.', 'Clear codes');
    if (!ok) return;
    const st = $('codes-status');
    try {
      await state.elm.clearDtcs();
      st.textContent = 'Clear sent. Re-reading to verify…';
      const stored = await state.elm.readDtcs('03');
      st.textContent = stored.length ? 'After clear, the vehicle still reports: ' + stored.join(', ') : 'Verified: no stored codes remain.' + (state.isSim ? ' (SIMULATION)' : '');
      addLog('Trouble codes cleared (Mode 04)', 'Remaining stored after clear: ' + (stored.join(', ') || 'none') + (state.isSim ? '\n(SIMULATION)' : ''));
      $('codes-list').innerHTML = stored.length ? stored.map(c => codeCard(c, 'Stored')).join('') : '<div class="empty">No stored codes.</div>';
      $('ff-box').classList.add('hidden');
    } catch (e) { st.textContent = 'Clear failed: ' + (e.message || e); st.classList.add('err'); }
  }

  /* ---------- vehicle ---------- */
  async function readVin() {
    if (!state.elm) return;
    try {
      const vin = await state.elm.readVin();
      $('veh-vin').textContent = vin || 'Not reported by this vehicle';
      const v = await state.elm.readVoltage();
      if (v != null) $('veh-voltage').textContent = v.toFixed(1) + ' V';
      addLog('Vehicle info read', 'VIN: ' + (vin || 'not reported') + (state.isSim ? '\n(SIMULATION)' : ''));
    } catch (e) { toast('VIN read failed: ' + (e.message || e)); }
  }

  /* ---------- log export ---------- */
  async function exportLog() {
    const log = loadLog();
    if (!log.length) { toast('Log is empty'); return; }
    const text = log.map(e => '[' + e.ts + '] ' + e.title + (e.detail ? '\n' + e.detail : '')).join('\n\n');
    const csvHeader = 'timestamp,title,detail\n';
    const csv = csvHeader + log.map(e => '"' + e.ts + '","' + e.title.replace(/"/g, '""') + '","' + (e.detail || '').replace(/"/g, '""').replace(/\n/g, ' | ') + '"').join('\n');
    const payload = 'IL OBD-II Scanner — session log export\n\n' + text + '\n\n--- CSV ---\n' + csv;
    if (SharePlugin) {
      try { await SharePlugin.share({ title: 'OBD-II session log', text: payload }); return; } catch (e) { /* user cancelled */ return; }
    }
    try {
      const blob = new Blob([payload], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'obd-session-log.txt'; a.click();
    } catch (e) { toast('Export unavailable here'); }
  }

  /* ---------- wire up ---------- */
  $('btn-bt-refresh').addEventListener('click', async () => { await refreshBtState(); await loadPaired(); });
  $('btn-scan').addEventListener('click', scan);
  $('btn-disconnect').addEventListener('click', disconnect);
  $('btn-demo').addEventListener('click', startDemo);
  $('btn-poll').addEventListener('click', () => { state.polling ? stopPolling() : startPolling(); });
  $('btn-read-codes').addEventListener('click', readCodes);
  $('btn-clear-codes').addEventListener('click', clearCodes);
  $('btn-read-vin').addEventListener('click', readVin);
  $('btn-log-export').addEventListener('click', exportLog);
  $('btn-log-clear').addEventListener('click', async () => {
    if (await confirmModal('Clear session log?', 'All on-device log entries will be removed.', 'Clear log')) {
      localStorage.removeItem(LOG_KEY); renderLog();
    }
  });
  $('btn-units').textContent = state.units === 'metric' ? 'Metric' : 'Imperial';
  $('btn-units').addEventListener('click', () => {
    state.units = state.units === 'metric' ? 'imperial' : 'metric';
    localStorage.setItem('obd-units', state.units);
    $('btn-units').textContent = state.units === 'metric' ? 'Metric' : 'Imperial';
    buildGauges();
  });

  setConnUI();
  renderLog();
  updateReconnectCard();
  refreshBtState();
  loadPaired();
})();
