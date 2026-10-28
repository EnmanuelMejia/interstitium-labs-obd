'use strict';
/*
 * SIMULATED ELM327 adapter + virtual ECU.
 * Implements the exact transport interface the ELM327 engine uses, answering
 * AT commands and SAE J1979 requests with plausible, drifting values.
 * This exists so every screen is testable without hardware. It is ALWAYS
 * labelled SIMULATION in the UI, and its values are never vehicle data.
 * Simulated fault state: stored P0301 + P0171, pending P0455, freeze frame
 * captured for P0301. Mode 04 clears them (until the demo is restarted).
 */
class SimTransport {
  constructor() {
    this.kind = 'sim';
    this.name = 'SIMULATED ELM327 v1.5';
    this.address = 'SIM-00-00-00';
    this._data = null; this._close = null;
    this._buf = '';
    this._t0 = Date.now();
    this._cleared = false;
    this._runtimeBase = 0;
  }
  setDataHandler(fn) { this._data = fn; }
  setCloseHandler(fn) { this._close = fn; }
  async open() { /* virtual link is instant */ }
  async close() { if (this._close) this._close(); }

  async write(str) {
    this._buf += str;
    if (!this._buf.includes('\r')) return;
    const cmd = this._buf.replace(/[\r\n]/g, '').trim().toUpperCase();
    this._buf = '';
    const latency = 40 + Math.random() * 160;
    setTimeout(() => this._respond(cmd), latency);
  }

  _emit(text) {
    if (!this._data) return;
    // Emit in small chunks like a real serial link.
    let i = 0;
    const step = () => {
      if (i >= text.length) return;
      const chunk = text.slice(i, i + 7);
      i += chunk.length;
      this._data(chunk);
      if (i < text.length) setTimeout(step, 6);
    };
    step();
  }

  _hex(n, width) { return Math.round(n).toString(16).toUpperCase().padStart(width, '0'); }

  _vehicle() {
    const t = (Date.now() - this._t0) / 1000;
    const throttle = Math.max(0, Math.min(78, 16 + 13 * Math.sin(t / 7.3) + 5 * Math.sin(t / 2.1)));
    const speed = Math.max(0, 34 + 31 * Math.sin(t / 17) - 6); // 0..~62 km/h cruise cycle
    const rpm = Math.round(Math.max(760, Math.min(4300, 790 + speed * 33 + throttle * 7 + 22 * Math.sin(t / 1.7))));
    const warm = Math.min(1, t / 170);
    const coolant = Math.round(21 + (90 - 21) * warm + Math.sin(t / 23));
    const load = Math.round(Math.max(12, Math.min(94, 18 + throttle * 0.7 + speed * 0.18)));
    const voltage = 14.1 + 0.25 * Math.sin(t / 5.5);
    const fuel = Math.max(4, 68 - t * 0.004);
    const stft = 6 + 4 * Math.sin(t / 3.7); // biased lean — matches sim P0171
    return { t, throttle, speed, rpm, coolant, load, voltage, fuel, stft };
  }

  _pidBytes(pid) {
    const v = this._vehicle();
    const H = (n, w) => this._hex(n, w);
    switch (pid) {
      case 0x04: return [Math.round(v.load * 255 / 100)];
      case 0x05: return [v.coolant + 40];
      case 0x06: return [Math.round(v.stft * 128 / 100) + 128];
      case 0x07: return [139]; // LTFT +8.6%
      case 0x08: return [128 + Math.round(2 * Math.sin(v.t / 4.3) * 1.28)];
      case 0x09: return [130];
      case 0x0A: return [88]; // 264 kPa
      case 0x0B: return [Math.round(34 + v.throttle * 0.8)];
      case 0x0C: { const r = v.rpm * 4; return [Math.floor(r / 256), r % 256]; }
      case 0x0D: return [Math.round(v.speed)];
      case 0x0E: return [Math.round((11 + 2 * Math.sin(v.t / 6)) * 2 + 128)];
      case 0x0F: return [24 + 40];
      case 0x10: { const maf = Math.round((2.4 + v.throttle * 0.42) * 100); return [Math.floor(maf / 256), maf % 256]; }
      case 0x11: return [Math.round(v.throttle * 255 / 100)];
      case 0x1F: { const s = Math.floor(v.t); return [Math.floor(s / 256), s % 256]; }
      case 0x21: return [0, 42];
      case 0x2F: return [Math.round(v.fuel * 255 / 100)];
      case 0x33: return [101];
      case 0x42: { const mv = Math.round(v.voltage * 1000); return [Math.floor(mv / 256), mv % 256]; }
      case 0x46: return [23 + 40];
      case 0x5C: return [Math.min(255, v.coolant + 9 + 40)];
      case 0x5E: { const fr = Math.round((1.1 + v.throttle * 0.09) * 20); return [Math.floor(fr / 256), fr % 256]; }
      default: return null;
    }
  }

  _respond(cmd) {
    const H = (n, w) => this._hex(n, w);
    const out = (s) => this._emit(s + '\r>');
    if (cmd === '') { this._emit('>'); return; }
    if (cmd.startsWith('AT')) {
      const at = cmd.slice(2);
      if (at === 'Z') { setTimeout(() => this._emit('\rELM327 v1.5\r\r>'), 420); return; }
      if (at === 'I' || at === '@1') { out('\rELM327 v1.5 (SIMULATED)'); return; }
      if (at === 'RV') { out('\r' + this._vehicle().voltage.toFixed(1) + 'V'); return; }
      if (at === 'DPN') { out('\rA6'); return; }
      if (at === 'DP') { out('\rAUTO, CAN (11 bit ID, 500 kbaud)'); return; }
      if (/^(E0|E1|L0|L1|S0|S1|H0|H1|SP0|SP6|AT1|AT2|ST|D|RD|WS|PC|CV|PP|IGN|V)/.test(at) || at.length <= 3) { out('\rOK'); return; }
      out('\r?'); return;
    }
    // OBD request: hex string like 010C, 03, 0902
    if (!/^[0-9A-F]+$/.test(cmd) || cmd.length % 2 !== 0) { out('\r?'); return; }
    const mode = cmd.slice(0, 2);
    if (mode === '01' || mode === '02') {
      const pid = parseInt(cmd.slice(2, 4), 16);
      if (mode === '01') {
        if (pid === 0x00) { out('\r41 00 1F BF 80 03'); return; }
        if (pid === 0x20) { out('\r41 20 80 02 20 01'); return; }
        if (pid === 0x40) { out('\r41 40 44 00 00 14'); return; }
        const b = this._pidBytes(pid);
        if (!b) { out('\rNO DATA'); return; }
        out('\r41 ' + H(pid, 2) + ' ' + b.map(x => H(x, 2)).join(' '));
        return;
      }
      // Mode 02 freeze frame
      if (pid === 0x02) { out(this._cleared ? '\rNO DATA' : '\r42 02 00 03 01'); return; }
      const b = this._pidBytes(pid);
      if (!b || this._cleared) { out('\rNO DATA'); return; }
      out('\r42 ' + H(pid, 2) + ' ' + b.map(x => H(x, 2)).join(' '));
      return;
    }
    if (mode === '03') { out(this._cleared ? '\r43 00 00 00 00 00 00' : '\r43 03 01 01 71 00 00'); return; }
    if (mode === '07') { out(this._cleared ? '\r47 00 00 00 00 00 00' : '\r47 04 55 00 00 00 00'); return; }
    if (mode === '04') { this._cleared = true; out('\r44'); return; }
    if (mode === '09') {
      const pid = parseInt(cmd.slice(2, 4), 16);
      if (pid === 0x02) {
        const vin = 'SIMVIN00000000001';
        const bytes = Array.from(vin).map(c => H(c.charCodeAt(0), 2));
        const lines = [];
        for (let i = 0; i < bytes.length; i += 6) {
          lines.push('49 02 ' + H(lines.length + 1, 2) + ' ' + bytes.slice(i, i + 6).join(' '));
        }
        out('\r' + lines.join('\r'));
        return;
      }
      out('\rNO DATA'); return;
    }
    out('\rNO DATA');
  }
}
window.SimTransport = SimTransport;
