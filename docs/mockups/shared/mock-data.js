// Shared sample data and chart helpers for the three Accountable mockups.
// Today is Dec 15, 2026. All names are fictional.
(function () {
  const M = (window.MOCK = {});

  M.money = (n) =>
    '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  M.short = (n) =>
    n >= 1e6 ? '$' + +(n / 1e6).toFixed(1) + 'M' : n >= 1000 ? '$' + Math.round(n / 1000) + 'K' : '$' + n;

  // Stage colors from docs/spec.md 5.2: open stages are a Cerulean scale, Won Sea Green, Lost Raspberry.
  M.stages = [
    { key: 'new', name: 'New', color: '#9FD2E3', tint: '#E5F2F7', prob: 10, open: true },
    { key: 'qualified', name: 'Qualified', color: '#4FA9C8', tint: '#E5F2F7', prob: 25, open: true },
    { key: 'proposal', name: 'Proposal', color: '#127FA5', tint: '#E5F2F7', prob: 50, open: true },
    { key: 'negotiation', name: 'Negotiation', color: '#0A4D66', tint: '#E5F2F7', prob: 75, open: true },
    { key: 'won', name: 'Won', color: '#06D6A0', tint: '#E6FBF5', prob: 100, open: false },
    { key: 'lost', name: 'Lost', color: '#EF476F', tint: '#FDE9EE', prob: 0, open: false },
  ];
  M.stage = (k) => M.stages.find((s) => s.key === k);

  M.range = 'Jan 2026 – Dec 2026';
  M.months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  M.monthsLong = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  M.revenue = [24500, 61200, 18750, 72400, 35900, 84300, 29600, 66150, 91800, 47250, 108400, 39500];
  M.wonCount = [1, 2, 1, 2, 1, 2, 1, 2, 2, 1, 2, 1];
  M.lostCount = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0];

  const D = (stage, name, org, contact, value, close, late) => ({
    stage, name, org, contact, value, close, late: late || 0, prob: M.stage(stage).prob,
  });
  M.deals = [
    D('new', 'Fleet tracking pilot', 'Brightline Logistics', 'Maria Chen', 18000, 'Jan 29, 2027'),
    D('new', 'Patient portal', 'Harbor & Pine Dental', 'Aisha Patel', 24500, 'Feb 12, 2027'),
    D('new', 'Data warehouse audit', 'Kestrel Analytics', 'David Okafor', 32000, 'Feb 26, 2027'),
    D('new', 'Menu analytics', 'Meadowlark Foods', 'Hannah Lee', 12500, 'Mar 5, 2027'),
    D('new', 'Solar monitoring', 'Sunfield Energy', 'Sam Ortiz', 41000, 'Mar 19, 2027'),
    D('new', 'Crop yield dashboard', 'Bluestem Farms', 'Ben Carter', 20000, 'Mar 31, 2027'),
    D('qualified', 'Member onboarding', 'Solano Credit Union', 'Priya Raman', 46000, 'Jan 22, 2027'),
    D('qualified', 'Campus Wi-Fi survey', 'Tidewater Academy', 'Grace Kim', 15500, 'Dec 4, 2026', 11),
    D('qualified', 'Shop floor sensors', 'Ironwood Fabrication', 'Tom Becker', 58000, 'Feb 9, 2027'),
    D('qualified', 'Booking engine upgrade', 'Copperleaf Hotels', 'Elena Rossi', 39000, 'Jan 15, 2027'),
    D('qualified', 'Ad inventory sync', 'Northgate Media', 'Lucas Moreau', 28000, 'Feb 2, 2027'),
    D('proposal', 'Website redesign', 'Brightline Logistics', 'Maria Chen', 36000, 'Dec 22, 2026'),
    D('proposal', 'Site safety app', 'Granite Peak Builders', 'James Whitfield', 52500, 'Jan 8, 2027'),
    D('proposal', 'Loyalty program', 'Meadowlark Foods', 'Hannah Lee', 44000, 'Nov 30, 2026', 15),
    D('proposal', 'Grid forecasting', 'Sunfield Energy', 'Sam Ortiz', 68500, 'Jan 27, 2027'),
    D('proposal', 'Learning platform', 'Tidewater Academy', 'Grace Kim', 30000, 'Feb 18, 2027'),
    D('negotiation', 'Analytics retainer 2027', 'Kestrel Analytics', 'David Okafor', 72000, 'Dec 31, 2026'),
    D('negotiation', 'Fraud alerts', 'Solano Credit Union', 'Priya Raman', 54500, 'Dec 10, 2026', 5),
    D('negotiation', 'Guest Wi-Fi rollout', 'Copperleaf Hotels', 'Elena Rossi', 33000, 'Dec 19, 2026'),
    D('negotiation', 'ERP integration', 'Ironwood Fabrication', 'Tom Becker', 45000, 'Jan 12, 2027'),
    D('won', 'Dispatch dashboard', 'Brightline Logistics', 'Maria Chen', 39500, 'Dec 3, 2026'),
    D('won', 'Annual license', 'Northgate Media', 'Lucas Moreau', 64000, 'Nov 24, 2026'),
    D('won', 'Reservation kiosk', 'Copperleaf Hotels', 'Elena Rossi', 44400, 'Nov 6, 2026'),
    D('won', 'Payroll migration', 'Granite Peak Builders', 'James Whitfield', 47250, 'Oct 21, 2026'),
    D('won', 'Inventory scanners', 'Meadowlark Foods', 'Hannah Lee', 52800, 'Sep 28, 2026'),
    D('won', 'Data team training', 'Kestrel Analytics', 'David Okafor', 39000, 'Sep 16, 2026'),
    D('won', 'Irrigation alerts', 'Bluestem Farms', 'Ben Carter', 27900, 'Aug 27, 2026'),
    D('won', 'Bid tracker', 'Granite Peak Builders', 'James Whitfield', 38250, 'Aug 6, 2026'),
    D('won', 'Podcast analytics', 'Northgate Media', 'Lucas Moreau', 29600, 'Jul 15, 2026'),
    D('won', 'Meter data pipeline', 'Sunfield Energy', 'Sam Ortiz', 37500, 'Jun 26, 2026'),
    D('won', 'Inventory forecasting', 'Meadowlark Foods', 'Hannah Lee', 46800, 'Jun 10, 2026'),
    D('won', 'Course catalog', 'Tidewater Academy', 'Grace Kim', 35900, 'May 21, 2026'),
    D('won', 'Mobile banking review', 'Solano Credit Union', 'Priya Raman', 30500, 'Apr 29, 2026'),
    D('won', 'Quality checks app', 'Ironwood Fabrication', 'Tom Becker', 41900, 'Apr 8, 2026'),
    D('won', 'Front desk tablets', 'Copperleaf Hotels', 'Elena Rossi', 18750, 'Mar 18, 2026'),
    D('won', 'BI starter pack', 'Kestrel Analytics', 'David Okafor', 32500, 'Feb 25, 2026'),
    D('won', 'Clinic scheduling', 'Harbor & Pine Dental', 'Aisha Patel', 28700, 'Feb 11, 2026'),
    D('won', 'Warehouse labels', 'Brightline Logistics', 'Maria Chen', 24500, 'Jan 20, 2026'),
    D('lost', 'Telehealth add-on', 'Harbor & Pine Dental', 'Aisha Patel', 22000, 'Nov 18, 2026'),
    D('lost', 'Drone survey', 'Bluestem Farms', 'Ben Carter', 31500, 'Oct 30, 2026'),
    D('lost', 'Content CMS', 'Northgate Media', 'Lucas Moreau', 26800, 'Sep 22, 2026'),
    D('lost', 'Alumni portal', 'Tidewater Academy', 'Grace Kim', 18000, 'Jul 14, 2026'),
    D('lost', 'Battery storage study', 'Sunfield Energy', 'Sam Ortiz', 42000, 'Jun 3, 2026'),
    D('lost', 'Card rewards app', 'Solano Credit Union', 'Priya Raman', 25500, 'Apr 15, 2026'),
    D('lost', 'Event booking site', 'Copperleaf Hotels', 'Elena Rossi', 14500, 'Mar 9, 2026'),
    D('lost', 'Fleet telematics', 'Brightline Logistics', 'Maria Chen', 16000, 'Jan 27, 2026'),
  ];
  M.dealsIn = (k) => M.deals.filter((d) => d.stage === k);
  M.totals = (list) => ({
    count: list.length,
    value: list.reduce((a, d) => a + d.value, 0),
    expected: list.reduce((a, d) => a + (d.value * d.prob) / 100, 0),
  });
  M.openTotals = () => M.totals(M.deals.filter((d) => M.stage(d.stage).open));

  // Deals created in the range, by the furthest stage they reached (spec DASH-6).
  M.funnel = [
    { stage: 'new', count: 38, value: 1411750 },
    { stage: 'qualified', count: 29, value: 1207750 },
    { stage: 'proposal', count: 23, value: 1006750 },
    { stage: 'negotiation', count: 18, value: 775750 },
    { stage: 'won', count: 14, value: 571250 },
  ];

  M.followUps = {
    overdue: [
      { text: 'Confirm the site visit date', rel: 'James Whitfield', date: 'Dec 9, 2026', when: '6 days overdue' },
      { text: 'Send the revised quote', rel: 'Fraud alerts', date: 'Dec 10, 2026', when: '5 days overdue' },
      { text: 'Call back about the survey scope', rel: 'Grace Kim', date: 'Dec 12, 2026', when: '3 days overdue' },
      { text: 'Chase the legal review', rel: 'Loyalty program', date: 'Dec 14, 2026', when: '1 day overdue' },
    ],
    upcoming: [
      { text: 'Prepare the renewal terms', rel: 'Analytics retainer 2027', date: 'Dec 15, 2026', when: 'Today' },
      { text: 'Follow up on the proposal', rel: 'Website redesign', date: 'Dec 17, 2026', when: 'In 2 days' },
      { text: 'Intro call with the CFO', rel: 'Priya Raman', date: 'Dec 18, 2026', when: 'In 3 days' },
      { text: 'Send the contract draft', rel: 'Guest Wi-Fi rollout', date: 'Dec 21, 2026', when: 'In 6 days' },
      { text: 'Demo for the operations team', rel: 'Tom Becker', date: 'Dec 23, 2026', when: 'In 8 days' },
      { text: 'Check budget approval', rel: 'Site safety app', date: 'Dec 28, 2026', when: 'In 13 days' },
    ],
  };

  M.activity = [
    { kind: 'stage', title: 'Moved from Proposal to Negotiation', from: 'proposal', to: 'negotiation', rel: 'Guest Wi-Fi rollout', time: 'Today, 11:40 AM' },
    { kind: 'call', title: 'Call with Maria Chen', text: 'Wants a phased launch, starting with the tracking page.', rel: 'Website redesign', time: 'Today, 10:15 AM' },
    { kind: 'email', title: 'Email to David Okafor', text: 'Sent the 2027 retainer terms.', rel: 'Analytics retainer 2027', time: 'Yesterday, 4:05 PM' },
    { kind: 'note', title: 'Note', text: 'Prefers calls after 3 PM Eastern.', rel: 'Elena Rossi', time: 'Yesterday, 1:30 PM' },
    { kind: 'stage', title: 'Moved from Qualified to Proposal', from: 'qualified', to: 'proposal', rel: 'Learning platform', time: 'Dec 12, 2026, 3:20 PM' },
    { kind: 'call', title: 'Call with James Whitfield', text: 'Budget confirmed for Q1. Board sign-off due in January.', rel: 'Site safety app', time: 'Dec 11, 2026, 9:45 AM' },
    { kind: 'email', title: 'Email to Maria Chen', text: 'Shared two case studies from other logistics firms.', rel: 'Fleet tracking pilot', time: 'Dec 10, 2026, 2:10 PM' },
    { kind: 'note', title: 'Note', text: 'Security review passed. Pricing is the last open point.', rel: 'Fraud alerts', time: 'Dec 9, 2026, 11:00 AM' },
    { kind: 'call', title: 'Call with Hannah Lee', text: 'On hold until their legal team signs off.', rel: 'Loyalty program', time: 'Dec 8, 2026, 4:30 PM' },
    { kind: 'stage', title: 'Moved from Negotiation to Won', from: 'negotiation', to: 'won', rel: 'Dispatch dashboard', time: 'Dec 3, 2026, 5:00 PM' },
  ];

  // Lucide-style icons, 24 x 24, stroked.
  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    organizations: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    deals: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    pipeline: '<path d="M6 5v11"/><path d="M12 5v6"/><path d="M18 5v14"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    note: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    stage: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  };
  M.icon = (name, size = 18, stroke = 2) =>
    `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  // Base styles for the shared chart pieces. Each mockup can override them.
  const css = `
  .mk-axis{font:12px/1 'Instrument Sans',system-ui,sans-serif;fill:#4F6B75}
  .mk-axis-num{font:11.5px/1 'JetBrains Mono',ui-monospace,monospace;fill:#4F6B75}
  .mk-tip{position:absolute;pointer-events:none;background:#fff;border-radius:10px;box-shadow:0 10px 28px rgba(7,59,76,.16),0 1px 3px rgba(7,59,76,.10);padding:10px 12px;font:13px/1.4 'Instrument Sans',system-ui,sans-serif;color:#073B4C;white-space:nowrap;z-index:5}
  .mk-tip strong{display:block;font-weight:600;margin-bottom:4px}
  .mk-tip .r{display:flex;align-items:center;gap:14px;justify-content:space-between}
  .mk-tip .r span{display:inline-flex;align-items:center;gap:6px;color:#4F6B75}
  .mk-tip .r b{font:500 12.5px 'JetBrains Mono',ui-monospace,monospace;color:#073B4C}
  .mk-key{width:8px;height:8px;border-radius:50%;display:inline-block;flex:none}
  .mk-sbar{display:flex;gap:2px;border-radius:6px;overflow:hidden}
  .mk-sbar span{display:block;min-width:4px}
  .mk-slegend{display:flex;flex-wrap:wrap;gap:6px 16px;list-style:none;margin:10px 0 0;padding:0;font-size:12.5px;color:#4F6B75}
  .mk-slegend li{display:inline-flex;align-items:center;gap:6px}
  .mk-slegend .v{font:500 12px 'JetBrains Mono',ui-monospace,monospace;color:#073B4C}
  .mk-funnel{list-style:none;margin:0;padding:0;display:grid;gap:6px}
  .mk-f-row{display:grid;grid-template-columns:96px 1fr 176px;align-items:center;gap:14px}
  .mk-f-name{font-weight:500}
  .mk-f-track{display:flex;height:30px}
  .mk-funnel--centered .mk-f-track{justify-content:center}
  .mk-f-bar{display:block;height:100%;border-radius:6px}
  .mk-f-figs b{display:block;font:500 13px 'JetBrains Mono',ui-monospace,monospace}
  .mk-f-figs small{display:block;font-size:12px;color:#4F6B75;margin-top:2px}
  `;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  // Line chart: one series over the months, with a crosshair tooltip.
  M.lineChart = function (el, o) {
    const W = Math.floor(el.clientWidth), H = o.height || 240;
    const p = Object.assign({ l: 52, r: 14, t: 14, b: 28 }, o.pad || {});
    const n = o.values.length, steps = o.steps || 3, max = o.max;
    const iw = W - p.l - p.r, ih = H - p.t - p.b;
    const x = (i) => p.l + (iw * i) / (n - 1);
    const y = (v) => p.t + ih * (1 - v / max);
    let g = '';
    for (let k = 0; k <= steps; k++) {
      const v = (max * k) / steps;
      g += `<line x1="${p.l}" x2="${W - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="${o.grid || '#DCE5E8'}" stroke-width="1"/>`;
      g += `<text x="${p.l - 10}" y="${y(v) + 4}" text-anchor="end" class="mk-axis-num">${M.short(v)}</text>`;
    }
    o.labels.forEach((m, i) => (g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="mk-axis">${m}</text>`));
    const line = o.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const area = o.fill ? `<path d="${line} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z" fill="${o.fill}"/>` : '';
    const dots = o.values
      .map((v, i) => `<circle class="mk-dot" data-i="${i}" cx="${x(i)}" cy="${y(v)}" r="4" fill="${o.dot || o.color}" stroke="${o.ring || '#fff'}" stroke-width="2"/>`)
      .join('');
    el.innerHTML = `<div style="position:relative"><svg width="${W}" height="${H}" role="img" aria-label="${o.label}">${g}${area}<line class="mk-cross" y1="${p.t}" y2="${y(0)}" stroke="${o.cross || '#7D959C'}" stroke-width="1" stroke-dasharray="3 3" visibility="hidden"/><path d="${line}" fill="none" stroke="${o.color}" stroke-width="${o.width || 2.5}" stroke-linejoin="round" stroke-linecap="round"/>${dots}<rect class="mk-hit" x="${p.l - 8}" y="${p.t}" width="${iw + 16}" height="${ih}" fill="transparent"/></svg><div class="mk-tip" hidden></div></div>`;
    const svg = el.querySelector('svg'), tip = el.querySelector('.mk-tip'), cross = svg.querySelector('.mk-cross');
    const show = (i) => {
      cross.setAttribute('x1', x(i));
      cross.setAttribute('x2', x(i));
      cross.setAttribute('visibility', 'visible');
      svg.querySelectorAll('.mk-dot').forEach((d) => d.setAttribute('r', +d.dataset.i === i ? 6 : 4));
      tip.innerHTML = o.tip(i);
      tip.hidden = false;
      const tw = tip.offsetWidth;
      let left = x(i) + 14;
      if (left + tw > W) left = x(i) - tw - 14;
      tip.style.left = left + 'px';
      tip.style.top = Math.max(0, y(o.values[i]) - tip.offsetHeight - 12) + 'px';
    };
    const hide = () => {
      cross.setAttribute('visibility', 'hidden');
      svg.querySelectorAll('.mk-dot').forEach((d) => d.setAttribute('r', 4));
      tip.hidden = true;
    };
    const hit = svg.querySelector('.mk-hit');
    hit.addEventListener('mousemove', (e) => {
      const r = svg.getBoundingClientRect();
      const i = Math.round(((e.clientX - r.left - p.l) / iw) * (n - 1));
      show(Math.max(0, Math.min(n - 1, i)));
    });
    hit.addEventListener('mouseleave', () => (o.pin != null ? show(o.pin) : hide()));
    if (o.pin != null) show(o.pin);
  };

  const barPath = (x, y, w, h, r) => {
    r = Math.min(r, w / 2, h);
    return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`;
  };

  // Grouped bar chart: several series per month, 2px gap between bars, rounded data ends.
  M.barChart = function (el, o) {
    const W = Math.floor(el.clientWidth), H = o.height || 200;
    const p = Object.assign({ l: 52, r: 14, t: 14, b: 28 }, o.pad || {});
    const n = o.labels.length, k = o.series.length;
    const iw = W - p.l - p.r, ih = H - p.t - p.b, gw = iw / n;
    const bw = Math.min(o.barMax || 14, (gw * 0.6 - 2 * (k - 1)) / k);
    const steps = o.steps || 3;
    const y = (v) => p.t + ih * (1 - v / o.max);
    let g = '', bars = '', hits = '';
    for (let s = 0; s <= steps; s++) {
      const v = (o.max * s) / steps;
      g += `<line x1="${p.l}" x2="${W - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="${o.grid || '#DCE5E8'}" stroke-width="1"/>`;
      if (!o.hideY) g += `<text x="${p.l - 10}" y="${y(v) + 4}" text-anchor="end" class="mk-axis-num">${v}</text>`;
    }
    for (let i = 0; i < n; i++) {
      const cx = p.l + gw * (i + 0.5);
      if (!o.hideX) g += `<text x="${cx}" y="${H - 6}" text-anchor="middle" class="mk-axis">${o.labels[i]}</text>`;
      const start = cx - (k * bw + 2 * (k - 1)) / 2;
      o.series.forEach((se, si) => {
        const v = se.values[i];
        if (v > 0) bars += `<path d="${barPath(start + si * (bw + 2), y(v), bw, y(0) - y(v), 4)}" fill="${se.color}"/>`;
      });
      hits += `<rect class="mk-band" data-i="${i}" x="${p.l + gw * i + 2}" y="${p.t}" width="${gw - 4}" height="${ih}" rx="6" fill="${o.band || '#F0F4F5'}" opacity="0"/>`;
    }
    el.innerHTML = `<div style="position:relative"><svg width="${W}" height="${H}" role="img" aria-label="${o.label}">${g}<g class="bands">${hits}</g>${bars}</svg><div class="mk-tip" hidden></div></div>`;
    const svg = el.querySelector('svg'), tip = el.querySelector('.mk-tip');
    const bands = [...svg.querySelectorAll('.mk-band')];
    // Move the hover bands behind the bars but keep them as hit targets on top via a clone layer.
    const layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    bands.forEach((b) => {
      const h = b.cloneNode();
      h.setAttribute('opacity', '0');
      h.addEventListener('mouseenter', () => show(+b.dataset.i));
      h.addEventListener('mouseleave', () => (o.pin != null ? show(o.pin) : hide()));
      layer.appendChild(h);
    });
    svg.appendChild(layer);
    const show = (i) => {
      bands.forEach((b) => b.setAttribute('opacity', +b.dataset.i === i ? 1 : 0));
      tip.innerHTML = o.tip(i);
      tip.hidden = false;
      const cx = p.l + gw * (i + 0.5), tw = tip.offsetWidth;
      let left = cx + gw / 2 + 6;
      if (left + tw > W) left = cx - gw / 2 - tw - 6;
      tip.style.left = left + 'px';
      tip.style.top = p.t + 'px';
    };
    const hide = () => {
      bands.forEach((b) => b.setAttribute('opacity', 0));
      tip.hidden = true;
    };
    if (o.pin != null) show(o.pin);
  };

  M.lineTip = (i) =>
    `<strong>${M.monthsLong[i]} 2026</strong><div class="r"><span><i class="mk-key" style="background:#06D6A0"></i>Revenue won</span><b>${M.money(M.revenue[i])}</b></div><div class="r"><span>Deals won</span><b>${M.wonCount[i]}</b></div>`;
  M.barTip = (i) =>
    `<strong>${M.monthsLong[i]} 2026</strong><div class="r"><span><i class="mk-key" style="background:#06D6A0"></i>Won</span><b>${M.wonCount[i]}</b></div><div class="r"><span><i class="mk-key" style="background:#EF476F"></i>Lost</span><b>${M.lostCount[i]}</b></div>`;

  M.funnelHTML = function (variant) {
    const max = M.funnel[0].value;
    return (
      `<ol class="mk-funnel mk-funnel--${variant}">` +
      M.funnel
        .map((f, i) => {
          const s = M.stage(f.stage), prev = M.funnel[i - 1];
          const share = prev ? `${f.count} deals, ${Math.round((f.count / prev.count) * 100)}% of ${M.stage(prev.stage).name}` : `${f.count} deals created`;
          return `<li class="mk-f-row"><span class="mk-f-name">${s.name}</span><span class="mk-f-track"><span class="mk-f-bar" style="width:${((f.value / max) * 100).toFixed(1)}%;background:${s.color}"></span></span><span class="mk-f-figs"><b>${M.money(f.value)}</b><small>${share}</small></span></li>`;
        })
        .join('') +
      '</ol>'
    );
  };

  // Open pipeline split by stage: one bar, 2px gaps, with a legend.
  M.stageBarHTML = function (o = {}) {
    const rows = M.stages.filter((s) => s.open).map((s) => ({ s, t: M.totals(M.dealsIn(s.key)) }));
    const bar =
      `<div class="mk-sbar" style="height:${o.height || 10}px" role="img" aria-label="Open pipeline by stage">` +
      rows.map(({ s, t }) => `<span style="flex:${t.value} 1 0;background:${s.color}" title="${s.name}: ${M.money(t.value)}"></span>`).join('') +
      '</div>';
    if (o.legend === false) return bar;
    const legend =
      `<ul class="mk-slegend ${o.legendClass || ''}">` +
      rows
        .map(
          ({ s, t }) =>
            `<li${o.aligned ? ` style="flex:${t.value} 1 0"` : ''}><i class="mk-key" style="background:${s.color}"></i><span class="n">${s.name}</span><span class="v">${o.compact ? M.short(t.value) : M.money(t.value)}</span>${o.counts ? `<span class="c">${t.count} deals</span>` : ''}</li>`
        )
        .join('') +
      '</ul>';
    return bar + legend;
  };

  // Shows the screen named in the address (#dashboard or #pipeline) and draws it.
  M.boot = function (renderers) {
    const go = () => {
      const name = location.hash.replace('#', '') in renderers ? location.hash.replace('#', '') : 'dashboard';
      document.querySelectorAll('[data-screen]').forEach((s) => (s.hidden = s.dataset.screen !== name));
      document.querySelectorAll('[data-nav]').forEach((a) => {
        if (a.dataset.nav === name) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      renderers[name]();
    };
    window.addEventListener('hashchange', go);
    let t;
    window.addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(go, 120);
    });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(go);
  };
})();
