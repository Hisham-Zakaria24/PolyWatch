const list = document.getElementById('list');
const banner = document.getElementById('banner');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function refresh() {
  try {
    const res = await fetch('/api/targets');
    const targets = await res.json();
    const down = targets.filter((t) => t.last_ok === 0).length;
    banner.textContent = !targets.length ? 'No services yet'
      : down === 0 ? 'All systems operational' : `${down} service${down > 1 ? 's' : ''} having issues`;
    banner.className = 'banner ' + (down === 0 ? 'ok' : 'bad');

    list.innerHTML = targets.map((t) => {
      const state = t.last_ok === null ? 'unknown' : t.last_ok ? 'up' : 'down';
      const latency = t.last_latency != null ? `${Math.round(t.last_latency)} ms` : '—';
      const uptime = t.uptime_24h != null ? `${t.uptime_24h}%` : '—';
      return `<article class="row">
        <span class="dot ${state}"></span>
        <div class="info"><strong>${esc(t.name)}</strong><small>${esc(t.url)}</small></div>
        <div class="meta"><b>${latency}</b><small>${uptime} uptime (24h)</small></div>
      </article>`;
    }).join('');
  } catch {
    banner.textContent = 'Cannot reach API';
    banner.className = 'banner bad';
  }
}
refresh();
setInterval(refresh, 10000);
