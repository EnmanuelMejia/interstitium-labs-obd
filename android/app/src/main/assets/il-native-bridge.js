/*!
 * ILNative — agent-capability bridge for Noah AI / Genesis AI (v1.0.3)
 * ---------------------------------------------------------------------------
 * Doctrine (owner order 2026-10-27 00:12 EDT): Noah and Genesis are
 * decompiled clones of Hana, mobile first. This bridge is the twins'
 * AGENT-capability surface on mobile — notifications, location, sensors,
 * device, network, camera, haptics, filesystem, preferences, share and
 * app lifecycle exposed as agent-callable tools with queryable permission
 * state and live readings. Extension points for the rest of the agent
 * surface (memory, messaging) report "not yet wired" honestly.
 *
 * Injected by the IL app shell (MainActivity WebViewListener) after each
 * page load. In a plain browser nothing injects it; if this file is ever
 * included by the site directly, every call feature-detects and degrades
 * to a web fallback or an honest { ok:false } — it never throws.
 */
(function () {
  'use strict';
  if (window.ILNative && window.ILNative.version) return;

  var Cap = window.Capacitor || null;
  var isNative = !!(Cap && typeof Cap.isNativePlatform === 'function' && Cap.isNativePlatform());
  var P = (isNative && Cap.Plugins) || {};

  function has(name) { return !!P[name]; }
  function call(plugin, method, args) {
    if (!has(plugin)) return Promise.resolve({ ok: false, error: 'unavailable:' + plugin });
    try {
      return Promise.resolve(P[plugin][method](args || {})).then(
        function (data) { return { ok: true, data: data }; },
        function (e) { return { ok: false, error: String((e && e.message) || e) }; }
      );
    } catch (e) {
      return Promise.resolve({ ok: false, error: String((e && e.message) || e) });
    }
  }
  function stub(name) {
    return function () { return Promise.resolve({ ok: false, error: 'not yet wired: ' + name }); };
  }

  var api = {
    version: '1.0.3',
    isNative: isNative,
    plugins: function () { return Object.keys(P); },

    /* ---------- permissions (queryable by the agent) ---------- */
    permissions: function () {
      return Promise.all([
        call('PushNotifications', 'checkPermissions'),
        call('LocalNotifications', 'checkPermissions'),
        call('Geolocation', 'checkPermissions'),
        call('Camera', 'checkPermissions')
      ]).then(function (r) {
        return {
          push: r[0], localNotifications: r[1], location: r[2], camera: r[3],
          motion: { ok: true, data: { note: 'no runtime permission gate on Android; iOS motion prompt handled by the plugin' } }
        };
      });
    },
    requestPermissions: function () {
      return Promise.all([
        call('PushNotifications', 'requestPermissions'),
        call('LocalNotifications', 'requestPermissions'),
        call('Geolocation', 'requestPermissions'),
        call('Camera', 'requestPermissions')
      ]).then(function (r) {
        return { push: r[0], localNotifications: r[1], location: r[2], camera: r[3] };
      });
    },

    /* ---------- notifications (agent tool) ---------- */
    notify: function (o) {
      o = o || {};
      var n = {
        id: Math.floor(Math.random() * 2000000000),
        title: o.title || 'Interstitium Labs',
        body: o.body || '',
        schedule: { at: new Date(Date.now() + (o.delayMs || 400)) }
      };
      if (o.largeBody) n.extra = { largeBody: o.largeBody };
      return call('LocalNotifications', 'schedule', { notifications: [n] });
    },
    pushRegister: function () { return call('PushNotifications', 'register'); },

    /* ---------- location + sensors (agent tools) ---------- */
    locate: function () {
      if (!isNative && navigator.geolocation) {
        return new Promise(function (res) {
          navigator.geolocation.getCurrentPosition(
            function (p) { res({ ok: true, data: { coords: { latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy } } }); },
            function (e) { res({ ok: false, error: String(e.message || e) }); },
            { enableHighAccuracy: true, timeout: 15000 }
          );
        });
      }
      return call('Geolocation', 'getCurrentPosition', { enableHighAccuracy: true, timeout: 15000 });
    },
    motionOnce: function (timeoutMs) {
      if (!has('Motion')) return Promise.resolve({ ok: false, error: 'unavailable:Motion' });
      return new Promise(function (resolve) {
        var done = false, handles = [];
        var to = setTimeout(function () { finish({ ok: false, error: 'motion timeout (device still?)' }); }, timeoutMs || 6000);
        function finish(r) {
          if (done) return; done = true; clearTimeout(to);
          handles.forEach(function (h) { try { h.remove(); } catch (e) {} });
          resolve(r);
        }
        try {
          var sample = {};
          handles.push(P.Motion.addListener('accel', function (v) { sample.accel = v; if (sample.orientation) finish({ ok: true, data: sample }); }));
          handles.push(P.Motion.addListener('orientation', function (v) { sample.orientation = v; if (sample.accel) finish({ ok: true, data: sample }); }));
        } catch (e) { finish({ ok: false, error: String((e && e.message) || e) }); }
      });
    },

    /* ---------- device / network (agent tools) ---------- */
    device: function () {
      if (!isNative) return Promise.resolve({ ok: true, data: { model: navigator.userAgent, platform: 'web' } });
      return call('Device', 'getInfo');
    },
    battery: function () {
      if (!isNative && navigator.getBattery) {
        return navigator.getBattery().then(function (b) { return { ok: true, data: { batteryLevel: b.level, isCharging: b.charging } }; });
      }
      return call('Device', 'getBatteryInfo');
    },
    network: function () {
      if (!isNative) return Promise.resolve({ ok: true, data: { connected: navigator.onLine, connectionType: 'web' } });
      return call('Network', 'getStatus');
    },

    /* ---------- capture / actuation / IO (agent tools) ---------- */
    photo: function (source) { return call('Camera', 'getPhoto', { quality: 80, resultType: 'uri', source: source || 'prompt' }); },
    haptic: function (style) { return call('Haptics', 'impact', { style: style || 'MEDIUM' }); },
    share: function (o) { return call('Share', 'share', o || {}); },
    store: {
      get: function (k) { return call('Preferences', 'get', { key: k }); },
      set: function (k, v) { return call('Preferences', 'set', { key: k, value: String(v) }); },
      remove: function (k) { return call('Preferences', 'remove', { key: k }); }
    },
    files: {
      write: function (path, data) { return call('Filesystem', 'writeFile', { path: path, data: data, directory: 'DATA', encoding: 'utf8' }); },
      read: function (path) { return call('Filesystem', 'readFile', { path: path, directory: 'DATA', encoding: 'utf8' }); }
    },
    app: {
      info: function () { return call('App', 'getInfo'); },
      state: function () { return call('App', 'getState'); }
    },

    /* ---------- census: one call, every live reading ---------- */
    census: function () {
      var self = this;
      return Promise.all([
        self.device(), self.battery(), self.network(), self.permissions(), self.motionOnce(5000)
      ]).then(function (r) {
        var c = {
          at: new Date().toISOString(), native: isNative, plugins: self.plugins(),
          device: r[0], battery: r[1], network: r[2], permissions: r[3], motion: r[4]
        };
        window.__IL_CENSUS__ = c;
        return c;
      });
    },

    /* ---------- agent surface beyond device capabilities ----------
       Clone-parity extension points. Honest stubs: the twins' agent
       layer can feature-detect these today; wiring lands per surface. */
    agent: {
      memoryRead: stub('agent.memory (twin memory store lives server-side; mobile bridge wiring pending)'),
      memoryWrite: stub('agent.memory (twin memory store lives server-side; mobile bridge wiring pending)'),
      message: stub('agent.messaging (no messaging hook wired in the shell yet)'),
      scheduleReminder: function (o) {
        // Scheduling/reminders ARE wired — through local notifications.
        return api.notify({ title: (o && o.title) || 'Reminder', body: (o && o.body) || '', delayMs: (o && o.delayMs) || 60000 });
      }
    }
  };

  window.ILNative = api;

  /* ---------- first-run: permissions + census + one proof notify ---- */
  function pill(text) {
    try {
      var d = document.createElement('div');
      d.id = 'il-native-pill';
      d.textContent = text;
      d.style.cssText = 'position:fixed;left:10px;bottom:96px;z-index:2147483000;background:rgba(5,10,20,.88);color:#ffd98a;font:11px/1.45 system-ui;padding:6px 9px;border-radius:8px;max-width:78vw;pointer-events:none;';
      document.body.appendChild(d);
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 14000);
    } catch (e) {}
  }

  function boot() {
    if (window.__IL_NATIVE_BOOTED__ || !document.body) return;
    window.__IL_NATIVE_BOOTED__ = true;
    if (!isNative) return; // browser: API surface only, no prompts, no pill
    api.store.get('il_perms_requested_v103').then(function (r) {
      var asked = r.ok && r.data && r.data.value === '1';
      var seq = asked ? Promise.resolve() : api.requestPermissions().then(function () {
        return api.store.set('il_perms_requested_v103', '1');
      });
      return seq.then(function () { return api.census(); }).then(function (c) {
        var b = c.battery.ok ? Math.round((c.battery.data.batteryLevel || 0) * 100) + '%' : '?';
        var n = c.network.ok ? (c.network.data.connectionType || '?') : '?';
        var m = c.motion.ok ? 'motion ok' : 'motion n/a';
        pill('IL Native \u00B7 batt ' + b + ' \u00B7 net ' + n + ' \u00B7 ' + m);
        return api.store.get('il_proof_notified_v103').then(function (g) {
          if (g.ok && g.data && g.data.value === '1') return;
          return api.permissions().then(function (pm) {
            var granted = pm.localNotifications.ok && pm.localNotifications.data &&
              (pm.localNotifications.data.display === 'granted' || pm.localNotifications.data.receive === 'granted');
            if (granted) {
              return api.notify({
                title: 'Noah AI \u00B7 native link live',
                body: 'Notifications, location, sensors, device + network bridge are online in the IL app.',
                delayMs: 800
              }).then(function () { return api.store.set('il_proof_notified_v103', '1'); });
            }
          });
        });
      });
    }).catch(function () {});
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
