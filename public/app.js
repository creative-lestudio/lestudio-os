// ============================================================================
// LE STUDIO · Social OS  v2.7.0
// Un solo fichero, sin dependencias. Supabase (Auth + PostgREST + Storage).
// ============================================================================
const VERSION = '3.0.2';
const SUPABASE_URL = 'https://ficuzbnlhyceatnjrnaj.supabase.co';
const ANON_KEY = 'sb_publishable_Y0xXglHtvsFTqXEBBpx3fg_qHZipxip';
const SKEY = 'ls-social-session-v25';
const PAGE = 1000;

// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = s => { try { const u = new URL(String(s || '')); return ['https:', 'http:'].includes(u.protocol) ? u.href : '#'; } catch { return '#'; } };
const num = v => Number(v) || 0;
const fNum = v => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(num(v));
const money = (n, c = 'EUR') => new Intl.NumberFormat('es-ES', { style: 'currency', currency: c || 'EUR' }).format(num(n));
const pad = n => String(n).padStart(2, '0');
// Fechas: "YYYY-MM-DD" locales (no UTC) para que un post a las 00:30 caiga en su día real.
const localISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localDay = s => (s ? localISO(new Date(s)) : '');
const asDate = s => new Date(s + 'T12:00:00Z');
const isoUTC = d => d.toISOString().slice(0, 10);
const fmtDay = d => (d ? asDate(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');
const fmtDateTime = s => (s ? new Date(s).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const daysBetween = (a, b) => Math.round((asDate(b) - asDate(a)) / 86400000);
const ago = s => { const d = Math.floor((Date.now() - new Date(s)) / 86400000); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };

const LBL = {
  idea: 'Idea', production: 'En producción', review: 'En revisión', approved: 'Aprobado', scheduled: 'Programado', published: 'Publicado',
  pending: 'Pendiente', in_progress: 'En curso', completed: 'Completado', cancelled: 'Cancelado', changes_requested: 'Cambios solicitados',
  low: 'Baja', medium: 'Media', high: 'Alta', included: 'Incluido', extra: 'Extra', adjustment: 'Ajuste', draft: 'Borrador', issued: 'Emitida',
  post: 'Post', reel: 'Reel', story: 'Story', carousel: 'Carrusel', video: 'Vídeo', other: 'Otro',
  instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', pinterest: 'Pinterest', open: 'Abierto', closed: 'Cerrado'
};
const lbl = k => LBL[k] || k || '—';
const TONE = { approved: 'ok', completed: 'ok', published: 'ok', scheduled: 'info', review: 'warn', pending: 'warn', changes_requested: 'bad', cancelled: 'muted', idea: 'muted', production: 'info', in_progress: 'info', high: 'bad', medium: 'warn', low: 'muted', closed: 'muted', open: 'info' };
const pill = (label, tone = '') => `<span class="pill ${tone}">${esc(label)}</span>`;
const sPill = k => pill(lbl(k), TONE[k] || '');

const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.5a3 3 0 010 5.5M18 14.3c2 .8 3.3 2.7 3.3 5.2"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  image: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 15l4-4 3 3 5-6"/>',
  plan: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
  logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  install: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M12 8v6M9.5 12l2.5 2.5 2.5-2.5"/>',
  content: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'
};
const ic = (n, size = 22) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

// ---------- estado ----------
const state = {
  session: null, orgs: [], members: [], clients: [], brands: [], refs: [], content: [], tasks: [], approvals: [], feedback: [],
  calView: 'month', calHidden: new Set(), tf: { sort: 'priority', client: 'all', brand: 'all', status: 'open' }, ff: { from: '', to: '', client: 'all', brand: 'all', status: 'all', bcv: (() => { try { return localStorage.getItem('ls-bcv') || ''; } catch { return ''; } })() }, notes: [], v3: false, org: null, page: 'home', section: 'overview', brand: 'all', month: new Date(), contentView: 'board',
  selPeriod: null, metricPlatform: 'instagram', activity: null, activityError: null
};
const fin = { plans: [], items: [], extras: [], periods: [], deliveries: [], invoices: [], payments: [], files: [], charges: [], cfiles: [], cobros: false, metrics: [], valuesTable: false, error: null };
let lastSync = 0;
let installPrompt = null;

const resetState = () => {
  Object.assign(state, { session: null, orgs: [], members: [], clients: [], brands: [], refs: [], content: [], tasks: [], approvals: [], feedback: [], notes: [], v3: false, org: null, page: 'home', section: 'overview', brand: 'all', selPeriod: null, activity: null, activityError: null });
  Object.assign(fin, { plans: [], items: [], extras: [], periods: [], deliveries: [], invoices: [], payments: [], metrics: [], valuesTable: false, error: null });
};

const show = s => {
  $('#loader').classList.add('hidden');
  $('#auth').classList.toggle('hidden', s !== 'auth');
  $('#app').classList.toggle('hidden', s !== 'app');
  $('#tabbar').classList.toggle('hidden', s !== 'app');
};
function message(text, tone = '') {
  const root = $('#toast-root');
  root.innerHTML = `<div class="toast ${tone}" role="status">${esc(text)}</div>`;
  clearTimeout(message.t);
  message.t = setTimeout(() => root.replaceChildren(), tone === 'bad' ? 6500 : 4000);
}

// ---------- API ----------
class ApiError extends Error { constructor(m, status) { super(m); this.status = status; } }
const friendly = e => {
  const m = String(e?.message || e || '');
  if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Sin conexión con el servidor. Revisa tu internet.';
  if (/Email not confirmed/i.test(m)) return 'Debes confirmar tu correo antes de entrar.';
  if (/JWT expired/i.test(m)) return 'Tu sesión ha caducado. Vuelve a entrar.';
  if (/row-level security|permission denied/i.test(m)) return 'No tienes permiso para esta acción.';
  if (/duplicate key/i.test(m)) return 'Ya existe un registro igual.';
  if (/media_url/i.test(m)) return 'Falta ejecutar el SQL de la v2.5 en Supabase (columna media_url de content_items).';
  if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera un minuto.';
  return m || 'Error inesperado.';
};

async function raw(path, { method = 'GET', body, auth = true, prefer, range, headers: extra } = {}) {
  const h = { apikey: ANON_KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (auth && state.session?.access_token ? state.session.access_token : ANON_KEY) };
  if (prefer) h.Prefer = prefer;
  if (range) { h.Range = range; h['Range-Unit'] = 'items'; }
  const r = await fetch(SUPABASE_URL + path, { method, headers: { ...h, ...extra }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let data = null;
  if (txt) { try { data = JSON.parse(txt); } catch { data = txt; } }
  if (!r.ok) throw new ApiError(data?.msg || data?.message || data?.error_description || data?.error || `Error HTTP ${r.status}`, r.status);
  return data;
}

// ---------- sesión (una sola renovación en vuelo) ----------
const readStored = () => { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch { return null; } };
function setSession(s) {
  state.session = { ...s, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600) };
  try { localStorage.setItem(SKEY, JSON.stringify(state.session)); } catch { /* modo privado */ }
}
function clearSession() { state.session = null; try { localStorage.removeItem(SKEY); } catch { /* */ } }
let refreshing = null;
function refreshSession() {
  refreshing ??= (async () => {
    // Otra pestaña ya pudo renovar el token: adóptalo en vez de gastar el refresh token (que rota).
    const stored = readStored();
    if (stored && stored.refresh_token !== state.session?.refresh_token && stored.expires_at > Date.now() / 1000 + 30) { state.session = stored; return; }
    if (!state.session?.refresh_token) throw new ApiError('La sesión ha caducado', 401);
    const r = await raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: state.session.refresh_token }, auth: false });
    setSession(r);
  })().finally(() => { refreshing = null; });
  return refreshing;
}
async function active() {
  if (state.session?.expires_at && Date.now() / 1000 > state.session.expires_at - 90) await refreshSession();
}
async function request(path, opts = {}) {
  if (opts.auth !== false) await active();
  try { return await raw(path, opts); } catch (e) {
    if (e.status === 401 && opts.auth !== false && !opts._r && state.session?.refresh_token) { await refreshSession(); return request(path, { ...opts, _r: true }); }
    throw e;
  }
}
// Lectura paginada: PostgREST corta en 1000 filas por defecto.
async function getAll(table, q = 'select=*') {
  const out = [];
  for (let from = 0; ; from += PAGE) {
    let rows;
    try { rows = await request(`/rest/v1/${table}?${q}`, { range: `${from}-${from + PAGE - 1}` }); } catch (e) { if (e.status === 416 && from > 0) break; throw e; }
    if (!Array.isArray(rows)) break;
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}
const write = (table, method, body, q = '', prefer = 'return=representation') => request(`/rest/v1/${table}${q ? '?' + q : ''}`, { method, body, prefer });
const rpc = (fn, args) => request('/rest/v1/rpc/' + fn, { method: 'POST', body: args });
const eq = (col, val) => `${col}=eq.${encodeURIComponent(val)}`;

// ---------- permisos / helpers de datos ----------
const isAdmin = () => state.members.some(m => m.organization_id === state.org && m.user_id === state.session?.user?.id && ['owner', 'admin'].includes(m.role));
const brandById = id => state.brands.find(b => b.id === id);
const nameBrand = id => brandById(id)?.name || 'Marca';
const currentBrand = () => brandById(state.brand) || null;
const byBrand = a => (state.brand === 'all' ? a : a.filter(x => x.brand_id === state.brand));
const colorSafe = s => (/^#[0-9a-fA-F]{6}$/.test(s || '') ? s : '#032167');
const contrastFor = hex => { const n = parseInt(hex.slice(1), 16); const L = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; return L > 0.62 ? '#14203a' : '#ffffff'; };
const pendingApprovals = () => state.approvals.filter(a => a.status === 'pending');

async function hydrate() {
  const [orgs, members] = await Promise.all([getAll('organizations', 'select=id,name,slug,logo_url'), getAll('organization_members', 'select=organization_id,role,user_id')]);
  state.orgs = orgs; state.members = members;
  const mine = members.filter(m => m.user_id === state.session?.user?.id);
  const pref = mine.find(m => ['owner', 'admin'].includes(m.role)) || mine[0];
  state.org = state.org && mine.some(m => m.organization_id === state.org) ? state.org : (pref?.organization_id || null);
  const admin = isAdmin();
  // Un cliente solo necesita el nombre de su empresa: no se piden notas internas ni contactos.
  state.clients = state.org ? await getAll('clients', (admin ? 'select=*' : 'select=id,name') + '&' + eq('organization_id', state.org) + '&order=name') : [];
  const brands = await getAll('brands', 'select=*&order=name');
  state.brands = brands.filter(x => (state.org ? (x.organization_id === state.org || (!x.organization_id && state.clients.some(c => c.id === x.client_id))) : true));
  const ids = new Set(state.brands.map(x => x.id));
  const [refs, content, tasks, approvals, feedback] = await Promise.all([
    getAll('content_references', 'select=*&order=created_at.desc'), getAll('content_items', 'select=*&order=created_at.desc'),
    admin ? getAll('tasks', 'select=*&order=created_at.desc') : Promise.resolve([]),
    getAll('content_approvals', 'select=*&order=created_at.desc'), getAll('approval_comments', 'select=*&order=created_at.asc')]);
  state.refs = refs.filter(x => ids.has(x.brand_id));
  state.content = content.filter(x => ids.has(x.brand_id));
  state.tasks = tasks.filter(x => ids.has(x.brand_id));
  const cids = new Set(state.content.map(x => x.id));
  state.approvals = approvals.filter(x => cids.has(x.content_id));
  const aids = new Set(state.approvals.map(a => a.id));
  state.feedback = feedback.filter(x => aids.has(x.approval_id));
  if (state.brand !== 'all' && !ids.has(state.brand)) state.brand = 'all';
  await loadFinance();
}

async function loadFinance() {
  try {
    const admin = isAdmin();
    const cols = 'id,plan_id,title,category,target_qty,unit_label,active,sort_order';
    const scoped = q => q.filter(x => state.brands.some(b => b.id === x.brand_id));
    let items, values = [];
    fin.valuesTable = false;
    if (admin) {
      // El valor interno (allocation) vive en una tabla solo-admin. Si aún no existe, se cae al esquema antiguo.
      try { [items, values] = await Promise.all([getAll('service_plan_items', `select=${cols}&order=sort_order.asc`), getAll('service_plan_item_values', 'select=item_id,allocation')]); fin.valuesTable = true; } catch { items = await getAll('service_plan_items', 'select=*&order=sort_order.asc'); }
    } else items = await getAll('service_plan_items', `select=${cols}&order=sort_order.asc`);
    const [plans, extras, periods, deliveries, invoices, payments, metrics] = await Promise.all([
      getAll('service_plans', 'select=*&order=started_on.desc'), getAll('service_plan_extras', 'select=*&order=title.asc'),
      getAll('plan_periods', 'select=*&order=starts_on.desc'), getAll('plan_deliveries', 'select=*&order=created_at.asc'),
      getAll('plan_invoices', 'select=*&order=created_at.desc'), getAll('plan_payments', 'select=*&order=paid_on.desc'), getAll('brand_metrics', 'select=*&order=measured_on.desc')]);
    let files = []; fin.cobros = false;
    try { files = await getAll('plan_invoice_files', 'select=*&order=created_at.asc'); fin.cobros = true; } catch { /* falta el SQL 10 */ }
    let charges = [], cfiles = []; state.v3 = false;
    try { [charges, cfiles] = await Promise.all([getAll('project_charges', 'select=*&order=issued_on.desc'), getAll('project_charge_files', 'select=*&order=created_at.asc')]); state.v3 = true; } catch { /* falta el SQL 11 */ }
    const vmap = new Map(values.map(v => [v.item_id, v.allocation]));
    fin.plans = scoped(plans);
    let ids = new Set(fin.plans.map(p => p.id));
    fin.items = items.filter(x => ids.has(x.plan_id)).map(i => (fin.valuesTable ? { ...i, allocation: vmap.has(i.id) ? vmap.get(i.id) : null } : i));
    fin.extras = extras.filter(x => ids.has(x.plan_id));
    fin.periods = periods.filter(x => ids.has(x.plan_id));
    ids = new Set(fin.periods.map(x => x.id));
    fin.deliveries = deliveries.filter(x => ids.has(x.period_id));
    fin.invoices = invoices.filter(x => ids.has(x.period_id));
    ids = new Set(fin.invoices.map(x => x.id));
    fin.payments = payments.filter(x => ids.has(x.invoice_id));
    fin.files = files.filter(x => ids.has(x.invoice_id));
    const bids = new Set(state.brands.map(b => b.id));
    fin.charges = charges.filter(x => bids.has(x.brand_id));
    const cids2 = new Set(fin.charges.map(x => x.id));
    fin.cfiles = cfiles.filter(x => cids2.has(x.charge_id));
    if (isAdmin() && state.v3) { try { state.notes = (await getAll('notes', 'select=*&order=created_at.desc')).filter(n => !n.brand_id || bids.has(n.brand_id)); } catch { state.notes = []; } } else state.notes = [];
    fin.metrics = scoped(metrics);
    fin.error = null;
  } catch (e) { fin.error = e.message; console.error('Error cargando plan/facturación', e); }
}

const snapshot = () => JSON.stringify([state.content, state.approvals, state.feedback, state.tasks, state.refs, state.brands, fin.plans, fin.items, fin.extras, fin.periods, fin.deliveries, fin.invoices, fin.payments, fin.files, fin.charges, fin.cfiles, state.notes, fin.metrics]);

// ---------- planes, periodos y facturas ----------
const brandPlan = id => fin.plans.find(p => p.brand_id === id);
const monthPeriods = id => { const p = brandPlan(id); return p ? fin.periods.filter(x => x.plan_id === p.id).sort((a, b) => b.starts_on.localeCompare(a.starts_on)) : []; };
const findPeriod = id => fin.periods.find(p => p.id === id);
const periodDeliveries = id => fin.deliveries.filter(d => d.period_id === id);
const linkedInvoice = id => fin.invoices.find(i => i.period_id === id);
const selectedPeriod = p => { const l = monthPeriods(p.brand_id); return l.find(x => x.id === state.selPeriod) || l.find(x => x.status !== 'closed') || l[0] || null; };
const hasVal = x => x.allocation !== null && x.allocation !== undefined;

// Ciclo mensual anclado al día de inicio del plan (recorta a fin de mes: 31 → 28/30).
function futureCycle(date, start) {
  const d = asDate(start), t = asDate(date), baseDay = d.getUTCDate();
  const lastDay = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const at = (y, m) => new Date(Date.UTC(y, m, Math.min(baseDay, lastDay(y, m))));
  let c = at(t.getUTCFullYear(), t.getUTCMonth());
  if (c > t) c = at(t.getUTCFullYear(), t.getUTCMonth() - 1);
  if (c < d) c = d;
  const next = at(c.getUTCFullYear(), c.getUTCMonth() + 1);
  next.setUTCDate(next.getUTCDate() - 1);
  return { start: isoUTC(c), end: isoUTC(next) };
}
function costSnapshot(p, per) {
  const lines = periodDeliveries(per?.id).filter(x => x.status === 'completed');
  const sum = k => lines.filter(x => x.kind === k).reduce((s, d) => s + num(d.unit_price) * num(d.quantity), 0);
  const ext = sum('extra'), adjust = sum('adjustment');
  const base = p?.base_fee === null || p?.base_fee === undefined ? null : num(p.base_fee);
  const subtotal = base === null ? null : base + ext + adjust;
  const tax = subtotal === null ? null : subtotal * num(p.tax_percent) / 100;
  return { base, ext, adjust, subtotal, tax, total: subtotal === null ? null : subtotal + tax };
}
function planProgress(p, per) {
  const deliveries = periodDeliveries(per.id);
  return fin.items.filter(x => x.plan_id === p.id && x.active !== false).map(x => {
    const qty = deliveries.filter(d => d.plan_item_id === x.id && d.status === 'completed').reduce((s, d) => s + num(d.quantity), 0);
    return { ...x, completed: qty, ratio: num(x.target_qty) > 0 ? Math.min(1, qty / num(x.target_qty)) : 0 };
  });
}
const executedValue = items => items.reduce((s, x) => s + (hasVal(x) ? num(x.allocation) * x.ratio : 0), 0);

const addDays = (iso, n) => { const d = asDate(iso); d.setUTCDate(d.getUTCDate() + n); return isoUTC(d); };
// Vencimiento: el indicado, o 5 días después del cierre del periodo.
const dueOf = (i, per) => i.due_on || (per?.closed_at ? addDays(String(per.closed_at).slice(0, 10), 5) : null);
function invoiceInfo(i) {
  const per = findPeriod(i.period_id), plan = fin.plans.find(p => p.id === per?.plan_id);
  const pays = fin.payments.filter(x => x.invoice_id === i.id);
  const paid = pays.reduce((s, x) => s + num(x.amount), 0);
  const total = num(i.total_amount), left = Math.max(0, total - paid), over = Math.max(0, paid - total), due = dueOf(i, per);
  let label, tone, code;
  if (i.status === 'cancelled') { label = 'Anulada'; tone = 'muted'; code = 'cancelled'; }
  else if (i.status === 'draft') { label = 'Borrador'; tone = 'muted'; code = 'draft'; }
  else if (total <= 0.004) { label = 'Sin importe'; tone = 'muted'; code = 'none'; }
  else if (left <= 0.004) { label = 'Pagado'; tone = 'ok'; code = 'paid'; }
  else if (due && due < localISO()) { label = 'Atrasado'; tone = 'bad'; code = 'overdue'; }
  else if (paid > 0) { label = 'Abonado'; tone = 'warn'; code = 'partial'; }
  else { label = 'Pendiente'; tone = 'warn'; code = 'pending'; }
  return { i, per, plan, pays, paid, total, left, over, due, label, tone, code, cur: plan?.currency || 'EUR', brand: plan?.brand_id };
}
const addTo = (m, c, v) => { m[c] = (m[c] || 0) + v; return m; };
const fmtMap = m => Object.entries(m).filter(([, v]) => Math.abs(v) > 0.004).map(([c, v]) => money(v, c)).join(' · ') || money(0);
function billingTotals(infos) {
  const billed = {}, paid = {}, left = {}, over = {}, overdue = {};
  for (const x of infos) {
    if (x.i.status !== 'issued') continue;
    addTo(billed, x.cur, x.total); addTo(paid, x.cur, x.paid); addTo(left, x.cur, x.left); if (x.over > 0.004) addTo(over, x.cur, x.over);
    if (x.code === 'overdue') addTo(overdue, x.cur, x.left);
  }
  return { billed, paid, left, over, overdue };
}

// ---------- proyectos (clientes de trabajo puntual) ----------
const isProject = b => b?.kind === 'project';
const PROJECT_STATUS = { proposal: 'Propuesta', active: 'En curso', paused: 'En pausa', delivered: 'Entregado' };
const PROJECT_TONE = { proposal: 'info', active: 'ok', paused: 'warn', delivered: 'muted' };
const brandCharges = id => fin.charges.filter(c => c.brand_id === id).sort((a, b) => (b.issued_on || '').localeCompare(a.issued_on || ''));
function chargeInfo(c) {
  const total = num(c.amount) * (1 + num(c.tax_percent) / 100), paid = num(c.paid_amount), left = Math.max(0, total - paid), due = c.due_on || addDays(c.issued_on, 5);
  let label, tone, code;
  if (c.status === 'cancelled') { label = 'Anulado'; tone = 'muted'; code = 'cancelled'; }
  else if (total <= 0.004) { label = 'Sin importe'; tone = 'muted'; code = 'none'; }
  else if (left <= 0.004) { label = 'Pagado'; tone = 'ok'; code = 'paid'; }
  else if (due < localISO()) { label = 'Atrasado'; tone = 'bad'; code = 'overdue'; }
  else if (paid > 0) { label = 'Abonado'; tone = 'warn'; code = 'partial'; }
  else { label = 'Pendiente'; tone = 'warn'; code = 'pending'; }
  return { c, total, paid, left, due, label, tone, code, cur: c.currency || 'EUR', brand: c.brand_id };
}
const taskProgress = id => { const t = state.tasks.filter(x => x.brand_id === id), d = t.filter(x => x.status === 'completed').length; return { total: t.length, done: d, pct: t.length ? Math.round(d / t.length * 100) : 0 }; };
const dueLabel = d => {
  if (!d) return { t: 'Sin fecha', tone: '' };
  const diff = Math.round((asDate(d) - asDate(localISO())) / 864e5);
  if (diff < 0) return { t: diff === -1 ? 'Ayer' : `Hace ${-diff} d`, tone: 'bad' };
  if (diff === 0) return { t: 'Hoy', tone: 'warn' };
  if (diff === 1) return { t: 'Mañana', tone: 'warn' };
  return { t: fmtDay(d), tone: diff <= 7 ? 'info' : '' };
};
const pickInfo = x => ({ total: x.total, paid: x.paid, left: x.left, due: x.due, label: x.label, tone: x.tone, code: x.code, cur: x.cur });
// Libro de cobros unificado: cierres de planes mensuales + cobros de proyectos.
function ledgerRows(admin = isAdmin()) {
  const rows = [];
  for (const i of fin.invoices) {
    const x = invoiceInfo(i); if (!x.plan || i.status === 'cancelled' || (i.status === 'draft' && !admin)) continue;
    const [yy, mm] = (x.per?.starts_on || '').split('-').map(Number);
    rows.push({ id: i.id, kind: 'plan', date: i.issued_on || x.per?.ends_on || String(i.created_at).slice(0, 10), brand: x.brand, title: mm ? `Servicios de ${MONTHS[mm - 1]} ${yy}` : 'Servicios', sub: `${fmtDay(x.per?.starts_on)} – ${fmtDay(x.per?.ends_on)}`, ...pickInfo(x), rate: num(i.exchange_rate) > 0 && x.plan?.local_currency ? num(i.exchange_rate) : 0, loc: x.plan?.local_currency || '', issued: i.status === 'issued', files: fin.files.some(f => f.invoice_id === i.id), manage: `data-act="f" data-f="manage-invoice" data-invoice="${esc(i.id)}"` });
  }
  for (const c of fin.charges) {
    const x = chargeInfo(c); if (x.code === 'cancelled') continue;
    rows.push({ id: c.id, kind: 'project', date: c.issued_on, brand: c.brand_id, title: c.title, sub: c.notes || 'Proyecto', ...pickInfo(x), rate: num(c.exchange_rate) > 0 && brandById(c.brand_id)?.local_currency ? num(c.exchange_rate) : 0, loc: brandById(c.brand_id)?.local_currency || '', issued: true, files: fin.cfiles.some(f => f.charge_id === c.id), manage: `data-act="f" data-f="edit-charge" data-charge="${esc(c.id)}"` });
  }
  return rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}
function ledgerTotals(rows) {
  const t = { billed: {}, paid: {}, left: {}, overdue: {} };
  for (const r of rows) { if (!r.issued) continue; addTo(t.billed, r.cur, r.total); addTo(t.paid, r.cur, Math.min(r.paid, r.total)); addTo(t.left, r.cur, r.left); if (r.code === 'overdue') addTo(t.overdue, r.cur, r.left); }
  return t;
}

// ---------- aviso de prioridades para el panel del admin ----------
function attentionItems() {
  const out = [], today = localISO();
  for (const i of fin.invoices) {
    const x = invoiceInfo(i); if (!x.plan) continue;
    const bn = nameBrand(x.brand);
    if (x.code === 'overdue') out.push({ w: 0, tone: 'bad', title: `Cobro atrasado · ${bn}`, sub: `${money(x.left, x.cur)} pendientes desde el ${fmtDay(x.due)}`, brand: x.brand, section: 'billing' });
    if (i.status === 'draft') out.push({ w: 2, tone: 'warn', title: `Borrador por emitir · ${bn}`, sub: `${fmtDay(x.per?.starts_on)} – ${fmtDay(x.per?.ends_on)} · ${money(i.total_amount, x.cur)}`, brand: x.brand, section: 'billing' });
  }
  for (const c of fin.charges) { const x = chargeInfo(c); if (x.code === 'overdue') out.push({ w: 0, tone: 'bad', title: `Cobro atrasado · ${nameBrand(c.brand_id)}`, sub: `${c.title} · ${money(x.left, x.cur)} desde el ${fmtDay(x.due)}`, brand: c.brand_id, section: 'charges' }); }
  for (const per of fin.periods) {
    if (per.status === 'closed') continue;
    const plan = fin.plans.find(p => p.id === per.plan_id); if (!plan) continue;
    const d = daysBetween(today, per.ends_on), bn = nameBrand(plan.brand_id);
    if (d < 0) out.push({ w: 1, tone: 'bad', title: `Periodo sin cerrar · ${bn}`, sub: `Terminó el ${fmtDay(per.ends_on)}. Ciérralo para generar el borrador.`, brand: plan.brand_id, section: 'plan' });
    else if (d <= 7) out.push({ w: 3, tone: 'warn', title: `Cierra ${d === 0 ? 'hoy' : 'en ' + d + ' días'} · ${bn}`, sub: `Periodo ${fmtDay(per.starts_on)} – ${fmtDay(per.ends_on)}`, brand: plan.brand_id, section: 'plan' });
  }
  for (const p of fin.plans) {
    if (p.base_fee === null || p.started_on > today) continue;
    if (!fin.periods.some(x => x.plan_id === p.id && x.status !== 'closed')) out.push({ w: 1, tone: 'warn', title: `Sin periodo abierto · ${nameBrand(p.brand_id)}`, sub: 'Abre el siguiente periodo para registrar entregas.', brand: p.brand_id, section: 'plan' });
  }
  for (const a of pendingApprovals()) {
    const days = Math.floor((Date.now() - new Date(a.created_at)) / 86400000);
    const post = state.content.find(c => c.id === a.content_id);
    if (days >= 3 && post) out.push({ w: 2, tone: 'warn', title: `Sin respuesta ${ago(a.created_at)} · ${post.title}`, sub: nameBrand(post.brand_id), approval: a.id, brand: post.brand_id, section: 'reviews' });
  }
  for (const t of state.tasks) if (t.status !== 'completed' && t.due_date && t.due_date < today) out.push({ w: 2, tone: 'bad', title: `Tarea vencida · ${t.title}`, sub: `${nameBrand(t.brand_id)} · era para el ${fmtDay(t.due_date)}`, brand: t.brand_id, section: 'tasks' });
  return out.sort((a, b) => a.w - b.w);
}

// ============================================================================
// VISTAS
// ============================================================================
const head = (t, s = '', act = '') => `<div class="header"><div><h1>${esc(t)}</h1>${s ? `<div class="subtle">${esc(s)}</div>` : ''}</div>${act ? `<div class="header-actions">${act}</div>` : ''}</div>`;
const secHead = (t, s = '', act = '') => `<div class="sec-head"><div><h2>${esc(t)}</h2>${s ? `<p class="subtle">${esc(s)}</p>` : ''}</div>${act ? `<div class="actions">${act}</div>` : ''}</div>`;
const empty = (s, extra = '') => `<div class="empty">${esc(s)}${extra}</div>`;
const stat = (v, l, tone = '') => `<div class="card stat ${tone}"><strong>${v}</strong><span>${esc(l)}</span></div>`;
const avatar = (b, cls = '') => `<span class="brand-avatar ${cls}">${b?.logo_url ? `<img src="${esc(safeUrl(b.logo_url))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : esc((b?.name || '?').slice(0, 2).toUpperCase())}</span>`;
const finError = () => `<div class="alert"><b>Faltan tablas del módulo Plan/Facturación.</b><br>${esc(fin.error)}<br>Ejecuta primero el SQL de la carpeta <code>sql/</code> en Supabase.</div>`;
const rowBtn = (attrs, inner) => `<button class="row" ${attrs}>${inner}<span class="row-go">${ic('chevron', 18)}</span></button>`;

// ---------- navegación ----------
const CLIENT_SECTIONS = ['overview', 'content', 'reviews', 'calendar', 'plan', 'metrics', 'billing'];

/* ---------- tema claro / oscuro ---------- */
const THEMES = ['auto', 'light', 'dark'];
const themePref = () => { try { const t = localStorage.getItem('ls-theme'); return THEMES.includes(t) ? t : 'auto'; } catch { return 'auto'; } };
const isDark = () => document.documentElement.dataset.theme === 'dark';
function applyTheme() {
  const p = themePref(), dark = p === 'dark' || (p === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const tc = document.querySelector('meta[name="theme-color"]'); if (tc && dark) tc.setAttribute('content', '#0e1424');
}
function cycleTheme() {
  const next = THEMES[(THEMES.indexOf(themePref()) + 1) % 3];
  try { localStorage.setItem('ls-theme', next); } catch { /* sin almacenamiento */ }
  applyTheme(); render({ keepScroll: true });
  message(next === 'auto' ? 'Tema: automático (según tu dispositivo).' : next === 'dark' ? 'Tema oscuro activado.' : 'Tema claro activado.');
}
const lighten = hex => { const n = parseInt(hex.slice(1), 16), m = c => Math.round(c + (255 - c) * 0.55).toString(16).padStart(2, '0'); const r = n >> 16, g = (n >> 8) & 255, b = n & 255; const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; return L > 0.45 ? hex : '#' + m(r) + m(g) + m(b); };
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (themePref() === 'auto') { applyTheme(); render({ keepScroll: true }); } });

/* ---------- buscador global (Cmd/Ctrl + K) ---------- */
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function searchIndex() {
  const out = [], admin = isAdmin();
  state.brands.forEach(b => out.push({ t: 'Marca', icon: 'layers', title: b.name, sub: b.description || '', run: () => go('workspace', 'overview', b.id), k: norm(b.name + ' ' + (b.description || '')) }));
  state.content.forEach(x => out.push({ t: 'Contenido', icon: 'content', title: x.title, sub: nameBrand(x.brand_id) + ' · ' + lbl(x.status), run: () => go('workspace', admin ? 'content' : 'reviews', x.brand_id), k: norm(x.title + ' ' + (x.caption || '') + ' ' + nameBrand(x.brand_id)) }));
  if (admin) {
    state.clients.forEach(c => out.push({ t: 'Cliente', icon: 'users', title: c.name, sub: c.email || '', run: () => go('clients'), k: norm(c.name + ' ' + (c.email || '')) }));
    state.tasks.forEach(x => out.push({ t: 'Tarea', icon: 'list', title: x.title, sub: nameBrand(x.brand_id), run: () => go('tasks'), k: norm(x.title) }));
    fin.invoices.forEach(i => { const per = fin.periods.find(p => p.id === i.period_id), pl = per && fin.plans.find(p => p.id === per.plan_id); out.push({ t: 'Factura', icon: 'wallet', title: 'Factura ' + (i.number || i.id.slice(0, 6)), sub: pl ? nameBrand(pl.brand_id) : '', run: () => go('workspace', 'billing', pl?.brand_id), k: norm('factura ' + (i.number || '') + ' ' + (pl ? nameBrand(pl.brand_id) : '')) }); });
  }
  return out;
}
let searchHits = [];
function openSearch() {
  const idx = searchIndex();
  openModal({
    title: 'Buscar', cls: 'search-modal',
    body: `<input class="input" id="gs-q" type="search" placeholder="Marcas, contenido, clientes, tareas…" autocomplete="off" aria-label="Buscar"><div class="list" id="gs-res" role="listbox"></div>`,
    onOpen: root => {
      const q = root.querySelector('#gs-q'), res = root.querySelector('#gs-res'); let sel = 0;
      const draw = () => {
        const w = norm(q.value).split(/\s+/).filter(Boolean);
        searchHits = (w.length ? idx.filter(x => w.every(t => x.k.includes(t))) : idx.filter(x => x.t === 'Marca')).slice(0, 12);
        sel = Math.min(sel, Math.max(0, searchHits.length - 1));
        res.innerHTML = searchHits.length ? searchHits.map((h, i) => `<button class="row ${i === sel ? 'sel' : ''}" role="option" data-gs="${i}"><span class="ico">${ic(h.icon, 20)}</span><span class="grow"><b>${esc(h.title)}</b><small>${esc(h.t)}${h.sub ? ' · ' + esc(h.sub) : ''}</small></span></button>`).join('') : '<p class="subtle" style="padding:14px 4px">Sin resultados.</p>';
      };
      q.addEventListener('input', () => { sel = 0; draw(); });
      q.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, searchHits.length - 1); draw(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); }
        else if (e.key === 'Enter') { e.preventDefault(); searchHits[sel]?.run(); }
      });
      res.addEventListener('click', e => { const b = e.target.closest('[data-gs]'); if (b) searchHits[+b.dataset.gs]?.run(); });
      draw();
    }
  });
}

function navModel() {
  const pend = pendingApprovals().length;
  if (isAdmin()) return [
    { id: 'home', icon: 'home', label: 'Inicio', page: 'home', tab: 1 },
    { id: 'calendar', icon: 'calendar', label: 'Calendario', page: 'calendar', tab: 1 },
    { id: 'tasks', icon: 'list', label: 'Tareas', page: 'tasks', tab: 1 },
    { id: 'finance', icon: 'wallet', label: 'Finanzas', page: 'finance', tab: 1 },
    { id: 'approvals', icon: 'check', label: 'Aprobaciones', page: 'approvals', badge: pend },
    { id: 'clients', icon: 'users', label: 'Clientes', page: 'clients' }];
  const sec = (id, icon, label, tab, badge) => ({ id, icon, label, page: 'workspace', section: id, tab, badge });
  const multi = state.brands.length > 1, out = [];
  if (multi) out.push({ id: 'home', icon: 'layers', label: 'Mis marcas', page: 'home', tab: state.brand === 'all' ? 1 : 0 });
  if (state.brand !== 'all' || !multi) out.push(sec('overview', 'home', 'Resumen', 1), sec('reviews', 'check', 'Aprobar', 1, pend), sec('calendar', 'calendar', 'Calendario', 1), sec('plan', 'plan', 'Plan', 1), sec('content', 'content', 'Contenido'), sec('metrics', 'chart', 'Métricas'), sec('billing', 'wallet', 'Facturación'));
  return out;
}
const isActiveNav = n => (n.section ? state.page === 'workspace' && state.section === n.section : (n.page === state.page || (n.id === 'clients' && ['workspace', 'brands'].includes(state.page))));
const TITLES = { home: 'Inicio', clients: 'Clientes', brands: 'Marcas', workspace: 'Marca', references: 'Biblioteca', calendar: 'Calendario', tasks: 'Tareas', approvals: 'Aprobaciones', finance: 'Finanzas', activity: 'Actividad' };

function renderChrome() {
  const nav = navModel(), admin = isAdmin(), b = currentBrand(), pend = pendingApprovals().length;
  const btn = (n, tab) => `<button data-act="nav" data-page="${n.page}" ${n.section ? `data-section="${n.section}"` : ''} class="${isActiveNav(n) ? 'active' : ''}" ${isActiveNav(n) ? 'aria-current="page"' : ''}><span class="ico">${ic(n.icon, tab ? 24 : 20)}${n.badge ? `<b class="badge">${n.badge}</b>` : ''}</span><span class="lb">${esc(tab ? n.label : (n.long || n.label))}</span></button>`;
  $('#nav').innerHTML = nav.map((n, i) => (admin && !n.tab && i && nav[i - 1].tab ? '<div class="nav-label">Gestión</div>' : '') + btn(n, false)).join('');
  $('#tabbar').innerHTML = nav.filter(n => n.tab).map(n => btn(n, true)).join('') + `<button data-act="more" class="${nav.some(n => !n.tab && isActiveNav(n)) ? 'active' : ''}"><span class="ico">${ic('more', 24)}${admin && pend ? `<b class="badge">${pend}</b>` : ''}</span><span class="lb">Más</span></button>`;
  if (admin && !$('#fab')) { const f = document.createElement('button'); f.id = 'fab'; f.className = 'fab'; f.dataset.act = 'quick-menu'; f.setAttribute('aria-label', 'Crear'); f.innerHTML = ic('plus', 26); document.body.appendChild(f); }
  $('#fab')?.classList.toggle('hidden', !admin);
  $('#theme-btn').innerHTML = ic(themePref() === 'dark' ? 'moon' : 'sun', 20); $('#theme-btn').title = 'Tema: ' + ({ auto: 'automático', light: 'claro', dark: 'oscuro' })[themePref()];
  $('#current-user').textContent = (state.session?.user?.email || '') + ' · v' + VERSION;
  const sel = $('#global-brand');
  sel.innerHTML = (admin || state.brands.length > 1 ? '<option value="all">Todas las marcas</option>' : '') + state.brands.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
  sel.value = state.brand;
  const single = !admin && state.brands.length <= 1;
  sel.classList.toggle('hidden', single);
  $('#active-brand-tag').classList.toggle('hidden', !single);
  $('#active-brand-tag').textContent = b ? b.name : 'LE STUDIO';
  const pageTitle = state.page === 'workspace' && b ? b.name : (TITLES[state.page] || 'Social OS');
  $('#top-title').textContent = pageTitle;
  document.title = `${pageTitle} · LE STUDIO`;
  const brandColor = colorSafe(b?.primary_color), color = isDark() ? lighten(brandColor) : brandColor, root = document.documentElement.style;
  root.setProperty('--accent', color);
  root.setProperty('--accent-contrast', isDark() ? (contrastFor(color) === '#ffffff' && (() => { const n = parseInt(color.slice(1), 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 > 0.5; })() ? '#0e1424' : contrastFor(color)) : contrastFor(color));
  root.setProperty('--accent-soft', b ? 'color-mix(in srgb, var(--accent) 11%, var(--surface))' : 'var(--accent-soft-d)');
  root.setProperty('--accent-border', b ? 'color-mix(in srgb, var(--accent) 20%, var(--surface))' : 'var(--accent-border-d)');
  $('meta[name="theme-color"]')?.setAttribute('content', b ? brandColor : '#032167');
}

function normalizeRoute() {
  if (state.brand !== 'all' && !brandById(state.brand)) state.brand = 'all';
  if (!isAdmin()) {
    if (state.brands.length === 1) state.brand = state.brands[0].id;
    const toSection = { approvals: 'reviews', calendar: 'calendar', content: 'content' };
    if (['approvals', 'calendar', 'content', 'brands', 'finance', 'tasks', 'references', 'clients', 'activity'].includes(state.page)) { if (toSection[state.page]) state.section = toSection[state.page]; state.page = 'home'; }
    if (!CLIENT_SECTIONS.includes(state.section)) state.section = 'overview';
  }
  if (state.page === 'home' && state.brand !== 'all') state.page = 'workspace';
  if (state.page === 'workspace' && state.brand === 'all') state.page = 'home';
}

function render(opts = {}) {
  normalizeRoute();
  const y = window.scrollY;
  try {
    renderChrome();
    $('#view').innerHTML = viewFor();
  } catch (e) {
    console.error(e);
    $('#view').innerHTML = `<div class="panel"><h3>Algo ha fallado al mostrar esta pantalla</h3><p class="subtle">${esc(e.message)}</p><button class="primary" data-act="nav" data-page="home">Volver al inicio</button></div>`;
  }
  window.scrollTo(0, opts.keepScroll ? y : 0);
  const bt = document.querySelector('.brand-tabs'), at = bt && bt.querySelector('button.active');
  if (at) bt.scrollLeft = Math.max(0, at.offsetLeft - (bt.clientWidth - at.offsetWidth) / 2);
}
function viewFor() {
  switch (state.page) {
    case 'clients': return viewClients();
    case 'brands': return viewClients();
    case 'workspace': return viewWorkspace();
    case 'approvals': return viewApprovals();
    case 'calendar': return head('Calendario', 'Publicaciones, tareas y cobros de todas tus marcas.') + calendarView(state.content);
    case 'tasks': return viewTasks();
    case 'references': return viewReferences();
    case 'finance': return viewFinance();
    case 'activity': return viewActivity();
    default: return viewHome();
  }
}

// ---------- inicio ----------
function viewHome() {
  if (!isAdmin()) return viewClientHome();
  const today = localISO(), week = localISO(new Date(Date.now() + 7 * 864e5));
  const att = attentionItems(), t = ledgerTotals(ledgerRows());
  const h = new Date().getHours(), hi = h < 6 ? 'Buenas noches.' : h < 13 ? 'Buenos días.' : h < 21 ? 'Buenas tardes.' : 'Buenas noches.';
  const due = sortTasks(state.tasks.filter(x => x.status !== 'completed' && x.due_date && x.due_date <= today), 'priority');
  const upcoming = calEvents(state.content, 'all').filter(e => e.date >= today && e.date <= week).slice(0, 8);
  const attRow = a => rowBtn(a.approval ? `data-act="open-approval" data-id="${esc(a.approval)}"` : `data-act="focus" data-brand="${esc(a.brand)}" data-section="${a.section}"`, `<span class="dot ${a.tone}"></span><span class="grow"><b>${esc(a.title)}</b><small>${esc(a.sub)}</small></span>`);
  const evRow = e => rowBtn(e.type === 'content' ? `data-act="open-content" data-id="${esc(e.id)}"` : e.type === 'task' ? `data-act="modal" data-type="task" data-id="${esc(e.id)}"` : `data-act="notice" data-charge="${esc(e.id)}"`, `<span class="date-chip"><b>${+e.date.slice(8)}</b><small>${esc(new Intl.DateTimeFormat('es-ES', { weekday: 'short' }).format(asDate(e.date)))}</small></span><span class="grow"><b>${e.type === 'task' ? '✓ ' : e.type === 'money' ? '€ ' : ''}${esc(e.title)}</b><small>${esc(nameBrand(e.brand))}${e.time ? ' · ' + esc(e.time) : ''}</small></span>`);
  const notes = sortNotes(state.notes).slice(0, 4);
  return head(hi, 'Tu día, de un vistazo.', '<button class="primary" data-act="quick-menu">+ Crear</button>')
    + `<div class="cards auto">${stat(due.length, 'Tareas para hoy y atrasadas', due.some(x => x.due_date < today) ? 'bad' : '')}${stat(fmtMap(t.left), 'Por cobrar', Object.keys(t.overdue).length && fmtMap(t.overdue) !== money(0) ? 'bad' : '')}${stat(pendingApprovals().length, 'Aprobaciones pendientes')}${stat(upcoming.length, 'Próximos 7 días')}</div>`
    + `<div class="grid-two"><section class="panel"><div class="toolbar" style="margin-bottom:8px"><h3 class="section-title" style="margin:0">Para hoy</h3><button class="muted-btn" data-act="nav" data-page="tasks">Ver todas</button></div>${quickTaskBar('')}<div class="task-list flat">${due.slice(0, 6).map(x => taskRow(x)).join('') || empty('Nada urgente. Buen ritmo.')}</div></section>`
    + `<section class="panel"><h3 class="section-title">Requiere tu atención</h3><div class="list">${att.slice(0, 6).map(attRow).join('') || empty('Todo al día.')}</div></section></div>`
    + `<div class="grid-two"><section class="panel"><h3 class="section-title">Próximos 7 días</h3><div class="list">${upcoming.map(evRow).join('') || empty('Nada programado esta semana.')}</div></section>`
    + `<section class="panel"><h3 class="section-title">Notas rápidas</h3>${state.v3 ? noteBar('', true) + notes.map(n => noteRow(n)).join('') : v3Banner()}</section></div>`
    + `<h3 class="section-title" style="margin:26px 0 12px">Clientes y proyectos</h3><div class="brand-grid">${state.brands.map(brandCard).join('') || empty('Todavía no hay marcas.', '<br><button class="primary" style="margin-top:14px" data-act="modal" data-type="client">+ Crear primer cliente</button>')}</div>`;
}
function brandCard(b) {
  const posts = state.content.filter(c => c.brand_id === b.id), ids = new Set(posts.map(c => c.id));
  const pend = pendingApprovals().filter(a => ids.has(a.content_id)).length, tasks = state.tasks.filter(t => t.brand_id === b.id && t.status !== 'completed').length;
  return `<button class="brand-card tap" data-act="focus" data-brand="${esc(b.id)}"><div class="brand-head">${avatar(b)}<div><strong>${esc(b.name)}</strong><small>${esc(state.clients.find(c => c.id === b.client_id)?.name || '')}</small></div></div><div class="chips">${isProject(b) ? pill('Proyecto', 'info') : ''}${pend ? pill(`${pend} por aprobar`, 'warn') : ''}${isAdmin() && tasks ? pill(`${tasks} tareas`, 'info') : ''}${!pend && !(isAdmin() && tasks) ? pill('Al día', 'ok') : ''}</div></button>`;
}
function viewClientHome() {
  return head('Bienvenido a tu espacio.', 'Elige una marca para ver propuestas, calendario y plan.') + `<div class="brand-grid">${state.brands.map(brandCard).join('') || empty('Todavía no tienes marcas asignadas. Escribe a LE STUDIO.')}</div>`;
}

// ---------- clientes y marcas ----------
function viewClients() {
  return head('Clientes', 'Empresas y sus espacios: redes mensuales o proyectos.', '<button class="primary" data-act="modal" data-type="client">+ Nuevo cliente</button>')
    + `<div class="brand-grid">${state.clients.map(c => {
      const owned = state.brands.filter(b => b.client_id === c.id);
      return `<article class="brand-card client-card"><div class="client-top"><div class="brand-avatar">${esc(c.name.slice(0, 2).toUpperCase())}</div>${pill(`${owned.length} ${owned.length === 1 ? 'espacio' : 'espacios'}`)}</div><strong>${esc(c.name)}</strong><small>${esc(c.contact_email || 'Sin correo de contacto')}</small>${c.phone ? `<small>${esc(c.phone)}</small>` : ''}${c.notes ? `<p class="subtle client-note">${esc(c.notes)}</p>` : ''}<div class="chips">${owned.map(b => `<button class="chip" data-act="focus" data-brand="${esc(b.id)}">${esc(b.name)}${isProject(b) ? ' · proyecto' : ''} →</button>`).join('') || '<span class="subtle">Sin marcas todavía</span>'}</div><div class="actions card-actions"><button class="muted-btn" data-act="modal" data-type="client" data-id="${esc(c.id)}">Editar</button><button class="muted-btn" data-act="modal" data-type="brand" data-client="${esc(c.id)}">+ Marca o proyecto</button></div></article>`;
    }).join('') || empty('Aún no hay clientes. Crea el primero y después añade sus marcas.')}</div>`;
}
function viewBrands() {
  return head('Marcas', 'Un espacio independiente para cada identidad.', '<button class="primary" data-act="modal" data-type="brand">+ Nueva marca</button>')
    + `<div class="brand-grid">${state.brands.map(x => `<div class="brand-card"><div class="brand-head">${avatar(x)}<div><strong>${esc(x.name)}</strong><small>${esc(state.clients.find(c => c.id === x.client_id)?.name || 'Marca')}</small></div></div><p class="subtle" style="font-size:13px">${esc(x.description || 'Espacio de marca')}</p><div class="actions card-actions"><button class="secondary" data-act="focus" data-brand="${esc(x.id)}">Abrir espacio</button><button class="muted-btn" data-act="invite" data-id="${esc(x.id)}">Invitar cliente</button><button class="muted-btn" data-act="modal" data-type="brand" data-id="${esc(x.id)}">Editar</button></div></div>`).join('') || empty('No hay marcas todavía. Crea primero un cliente y después su marca.')}</div>`;
}

// ---------- espacio de marca ----------
function viewWorkspace() {
  const b = currentBrand(), admin = isAdmin();
  if (!b) return head('Selecciona una marca', 'Elige una marca arriba o desde Marcas.');
  const posts = state.content.filter(x => x.brand_id === b.id), ids = new Set(posts.map(p => p.id));
  const pend = pendingApprovals().filter(a => ids.has(a.content_id)).length;
  const proj = isProject(b);
  const mainTabs = proj ? (admin ? [['overview', 'Resumen'], ['tasks', 'Tareas'], ['charges', 'Cobros'], ['notes', 'Notas'], ['references', 'Referencias']] : [['overview', 'Resumen'], ['charges', 'Cobros']])
    : [['overview', 'Resumen'], ['calendar', 'Calendario'], ['content', 'Contenido'], ['reviews', 'Aprobaciones', pend], ['plan', 'Plan'], ['metrics', 'Métricas'], ['billing', 'Facturación']];
  const moreTabs = admin ? (proj ? [['identity', 'Identidad']] : [['references', 'Referencias'], ['tasks', 'Tareas'], ['notes', 'Notas'], ['identity', 'Identidad']]) : [];
  if (![...mainTabs, ...moreTabs].some(t => t[0] === state.section)) state.section = 'overview';
  const inMore = moreTabs.find(t => t[0] === state.section);
  const tabs = [...mainTabs, ...(admin ? [inMore || ['__more', 'Más']] : [])];
  const c = state.clients.find(x => x.id === b.client_id);
  let body;
  switch (state.section) {
    case 'content': body = viewContent(b, posts); break;
    case 'reviews': body = approvalsBlock(state.approvals.filter(a => ids.has(a.content_id))); break;
    case 'calendar': body = calendarView(posts, b.id); break;
    case 'plan': body = fin.error ? finError() : viewPlan(b); break;
    case 'metrics': body = fin.error ? finError() : viewMetrics(b); break;
    case 'billing': body = fin.error ? finError() : viewBilling(b); break;
    case 'references': body = secHead('Referencias', 'Inspiración visual de la marca.', '<button class="secondary" data-act="modal" data-type="reference">+ Referencia</button>') + refCards(state.refs.filter(r => r.brand_id === b.id)); break;
    case 'tasks': body = brandTasksView(b); break;
    case 'notes': body = viewNotes(b); break;
    case 'charges': body = fin.error ? finError() : viewCharges(b); break;
    case 'identity': body = `<div class="brand-metadata"><div class="panel"><h3 class="section-title">Sistema de marca</h3><p>Color principal: <span class="swatch" style="background:${colorSafe(b.primary_color)}"></span> ${esc(b.primary_color || 'Sin definir')}</p><p>Color secundario: ${esc(b.secondary_color || 'Sin definir')}</p><p>Personalidad: ${esc(b.brand_voice || 'Sin definir')}</p></div><div class="panel"><h3 class="section-title">Información</h3><p>Cliente: ${esc(c?.name || '—')}</p><p>Web: ${b.website_url ? `<a href="${esc(safeUrl(b.website_url))}" target="_blank" rel="noopener noreferrer">Abrir sitio ↗</a>` : '—'}</p><p>Instagram: ${esc(b.instagram_url || '—')}</p><p><button class="secondary" data-act="invite" data-id="${esc(b.id)}">Invitar cliente</button></p></div></div>`; break;
    default: body = proj ? viewProjectOverview(b) : viewOverview(b, posts, pend);
  }
  return `<section class="workspace-hero"><div class="workspace-identity"><div class="workspace-logo">${b.logo_url ? `<img src="${esc(safeUrl(b.logo_url))}" alt="Logo ${esc(b.name)}" referrerpolicy="no-referrer">` : esc(b.name.slice(0, 2).toUpperCase())}</div><div><h1>${esc(b.name)}</h1><p>${proj ? pill('Proyecto', 'info') + ' ' : ''}${esc(c?.name || b.description || 'Espacio de marca')}</p></div></div>${admin ? `<div class="actions"><button class="secondary" data-act="modal" data-type="brand" data-id="${esc(b.id)}">Editar</button><button class="primary" data-act="new-menu">+ Nuevo</button></div>` : ''}</section>`
    + `<div class="tabs brand-tabs" role="tablist">${tabs.map(([id, label, n]) => `<button role="tab" data-act="${id === '__more' ? 'tabs-more' : 'section'}" data-id="${id}" class="${state.section === id ? 'active' : ''}" aria-selected="${state.section === id}">${label}${id === '__more' ? ' ▾' : ''}${n ? `<b class="badge">${n}</b>` : ''}</button>`).join('')}</div><div class="workspace-body">${body}</div>`;
}

function viewOverview(b, posts, pend) {
  const admin = isAdmin(), today = localISO();
  const p = brandPlan(b.id), per = p ? selectedPeriod(p) : null;
  let pct = '—';
  if (p && per && !fin.error) { const pr = planProgress(p, per); pct = pr.length ? Math.round(pr.reduce((s, v) => s + v.ratio, 0) / pr.length * 100) + '%' : '—'; }
  const next = posts.filter(x => x.scheduled_at && localDay(x.scheduled_at) >= today).sort((a, c) => a.scheduled_at.localeCompare(c.scheduled_at)).slice(0, 5);
  const pending = state.approvals.filter(a => a.status === 'pending' && posts.some(x => x.id === a.content_id));
  return ''
    + `<div class="cards auto">${stat(posts.length, 'Contenidos')}${stat(pend, 'Por aprobar', pend ? 'warn' : '')}${stat(posts.filter(x => x.scheduled_at).length, 'Planificados')}${stat(pct, 'Avance del plan')}</div>`
    + `<div class="grid-two"><section class="panel"><h3 class="section-title">Próximas publicaciones</h3><div class="list">${next.map(x => rowBtn(admin ? `data-act="modal" data-type="content" data-id="${esc(x.id)}"` : 'data-act="noop"', `<span class="grow"><b>${esc(x.title)}</b><small>${esc(fmtDateTime(x.scheduled_at))} · ${esc(lbl(x.platform))}</small></span>${sPill(x.status)}`)).join('') || empty('Sin contenido planificado.')}</div></section><section class="panel"><h3 class="section-title">Pendiente de tu respuesta</h3>${approvalsBlock(pending, true)}</section></div>`;
}

// ---------- contenido ----------
const STATUSES = ['idea', 'production', 'review', 'approved', 'scheduled', 'published'];
const thumb = x => (x.media_url ? `<img class="thumb" src="${esc(safeUrl(x.media_url))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '');
function viewContent(b, posts) {
  const admin = isAdmin();
  const tog = `<div class="seg" role="group" aria-label="Vista"><button data-act="content-view" data-id="board" class="${state.contentView === 'board' ? 'active' : ''}">Tablero</button><button data-act="content-view" data-id="list" class="${state.contentView === 'list' ? 'active' : ''}">Lista</button></div>`;
  const head2 = secHead('Contenido', 'Tu pipeline editorial. No se publica automáticamente en redes.', `${tog}${admin ? '<button class="primary" data-act="modal" data-type="content">+ Nueva</button>' : ''}`);
  if (state.contentView === 'list' || !admin) return head2 + contentTable(posts);
  return head2 + `<div class="kanban">${STATUSES.map(st => { const col = posts.filter(x => x.status === st); return `<section class="kcol"><h4>${lbl(st)} <span>${col.length}</span></h4>${col.map(kanbanCard).join('') || '<div class="kempty">—</div>'}</section>`; }).join('')}</div>`;
}
function kanbanCard(x) {
  return `<article class="kcard">${thumb(x)}<button class="ktitle" data-act="modal" data-type="content" data-id="${esc(x.id)}">${esc(x.title)}</button><div class="chips">${pill(lbl(x.platform))}${pill(lbl(x.content_type))}</div><small class="subtle">${x.scheduled_at ? esc(fmtDateTime(x.scheduled_at)) : 'Sin fecha'}</small><select class="input compact" data-change="content-status" data-id="${esc(x.id)}" aria-label="Estado de ${esc(x.title)}">${STATUSES.map(s => `<option value="${s}" ${s === x.status ? 'selected' : ''}>${lbl(s)}</option>`).join('')}</select></article>`;
}
function contentTable(items) {
  const admin = isAdmin();
  return `<div class="table-wrap"><table class="data-table stack"><thead><tr><th>Publicación</th><th>Plataforma</th><th>Estado</th><th>Fecha</th><th></th></tr></thead><tbody>${items.map(x => `<tr><td data-label="Publicación"><div class="cell-media">${thumb(x)}<div><b>${esc(x.title)}</b><br><small>${esc(lbl(x.content_type))} · ${esc(nameBrand(x.brand_id))}</small></div></div></td><td data-label="Plataforma">${esc(lbl(x.platform))}</td><td data-label="Estado">${sPill(x.status)}</td><td data-label="Fecha">${x.scheduled_at ? esc(fmtDateTime(x.scheduled_at)) : '—'}</td><td class="act"><div class="actions">${admin ? `<button class="muted-btn" data-act="modal" data-type="content" data-id="${esc(x.id)}">Editar</button><button class="secondary" data-act="send-approval" data-id="${esc(x.id)}">Solicitar aprobación</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="5">Todavía no hay contenido.</td></tr>'}</tbody></table></div>`;
}


// ---------- enlace de aprobación sin contraseña ----------
function openShareLink(approvalId) {
  const a = state.approvals.find(x => x.id === approvalId), post = state.content.find(x => x.id === a?.content_id); if (!post) return;
  let last = ''; try { last = localStorage.getItem('ls-link-email') || ''; } catch { /* sin almacenamiento */ }
  openModal({
    title: 'Enlace de aprobación', eyebrow: nameBrand(post.brand_id), submitLabel: 'Crear enlace',
    body: `<p class="subtle" style="grid-column:1/-1;margin:0">El cliente podrá ver la pieza y aprobarla o pedir cambios desde el móvil, sin contraseña. El enlace sirve una sola vez.</p>` + fld('email', 'Email de la cuenta del cliente', last, 'email', { req: 1, full: 1 }) + `<label class="label">Caduca en<select class="input" name="days"><option value="3">3 días</option><option value="7" selected>7 días</option><option value="14">14 días</option></select></label>`,
    onSubmit: async fd => {
      const email = String(fd.get('email')).trim();
      let tok; try { tok = await rpc('create_approval_link', { p_approval: approvalId, p_email: email, p_days: +fd.get('days') }); }
      catch (e) { throw Error(/create_approval_link/i.test(e.message || '') ? 'Falta ejecutar el SQL 05 (enlaces de aprobación) en Supabase.' : friendly(e)); }
      try { localStorage.setItem('ls-link-email', email); } catch { /* sin almacenamiento */ }
      state.__link = `${location.origin}/aprobar.html#t=${tok}`; state.__linkTitle = post.title;
    }
  });
}
function showLinkResult() {
  const url = state.__link, title = state.__linkTitle; state.__link = null; if (!url) return;
  const text = encodeURIComponent(`Hola, tienes una publicación lista para revisar: «${title}». Apruébala o pide cambios aquí: ${url}`);
  openModal({
    title: 'Enlace listo', cls: 'sheet-only',
    body: `<p class="subtle">Cópialo o envíalo ahora: por seguridad no se vuelve a mostrar.</p><input class="input" id="link-url" readonly value="${esc(url)}"><div class="modal-actions wrap-actions"><button class="primary" data-act="copy-link" data-url="${esc(url)}">Copiar enlace</button><a class="secondary" style="display:inline-grid;place-items:center;text-decoration:none;padding:0 16px" target="_blank" rel="noopener" href="https://wa.me/?text=${text}">WhatsApp</a><a class="secondary" style="display:inline-grid;place-items:center;text-decoration:none;padding:0 16px" href="mailto:?subject=${encodeURIComponent('Revisión: ' + title)}&body=${text}">Email</a></div>`
  });
  setTimeout(() => $('#link-url')?.select(), 50);
}

// ---------- aprobaciones ----------
function approvalRow(a) {
  const x = state.content.find(p => p.id === a.content_id);
  const waiting = a.status === 'pending';
  return rowBtn(`data-act="open-approval" data-id="${esc(a.id)}"`, `${thumb(x || {})}<span class="grow"><b>${esc(x?.title || 'Publicación')}</b><small>${esc(nameBrand(x?.brand_id))} · ${esc(lbl(x?.platform))} · ${esc(ago(a.created_at))}</small></span>${waiting ? pill('Revisar', 'warn') : sPill(a.status)}`);
}
function approvalsBlock(items, onlyPending = false) {
  const pend = items.filter(a => a.status === 'pending'), done = items.filter(a => a.status !== 'pending');
  if (onlyPending) return `<div class="list">${pend.map(approvalRow).join('') || empty('Todo revisado. No hay nada pendiente.')}</div>`;
  return `<div class="list">${pend.map(approvalRow).join('') || empty('No hay contenido pendiente de aprobación.')}</div>${done.length ? `<h3 class="section-title" style="margin:24px 0 10px">Historial</h3><div class="list">${done.slice(0, 30).map(approvalRow).join('')}</div>` : ''}`;
}
const viewApprovals = () => head('Aprobaciones', 'Propuestas pendientes de respuesta del cliente.') + approvalsBlock(state.approvals.filter(a => { const c = state.content.find(x => x.id === a.content_id); return c && (state.brand === 'all' || c.brand_id === state.brand); }));

// ---------- calendario ----------
// El cliente ve un calendario de solo lectura. El admin ve el planificador: bandeja «Sin fecha»
// + referencias, arrastrar y soltar (ratón o mantener pulsado en el móvil) y alta rápida por día.
// Eventos del calendario: publicaciones + (solo admin) tareas con fecha límite y cobros por vencer.
function calEvents(items, scope) {
  const admin = isAdmin(), all = scope === 'all', ok = id => (all ? !state.calHidden.has(id) : id === scope), ev = [];
  items.forEach(x => { if (x.scheduled_at && ok(x.brand_id)) ev.push({ type: 'content', id: x.id, date: localDay(x.scheduled_at), time: timeOf(x.scheduled_at), sort: x.scheduled_at, title: x.title, brand: x.brand_id, status: x.status, x }); });
  if (admin) {
    state.tasks.forEach(t => { if (t.due_date && t.status !== 'completed' && ok(t.brand_id) && (all || t.brand_id === scope)) ev.push({ type: 'task', id: t.id, date: t.due_date, time: '', sort: t.due_date + 'T99', title: t.title, brand: t.brand_id, status: t.priority }); });
    fin.charges.forEach(c => { const x = chargeInfo(c); if (x.left > 0.004 && x.code !== 'cancelled' && ok(c.brand_id)) ev.push({ type: 'money', id: c.id, date: x.due, time: '', sort: x.due + 'T98', title: `${c.title} · ${money(x.left, x.cur)}`, brand: c.brand_id, status: x.code }); });
  }
  return ev.sort((a, b) => a.sort.localeCompare(b.sort));
}
function calEventBtn(e, admin) {
  const color = colorSafe(brandById(e.brand)?.primary_color);
  if (e.type === 'task') return `<button class="event task" style="--b:${color}" data-act="modal" data-type="task" data-id="${esc(e.id)}" title="Tarea · ${esc(nameBrand(e.brand))}">${ic('tick', 12)} ${esc(e.title)}</button>`;
  if (e.type === 'money') return `<button class="event money ${e.status === 'overdue' ? 'late' : ''}" style="--b:${color}" data-act="notice" data-charge="${esc(e.id)}" title="Cobro · ${esc(nameBrand(e.brand))}">€ ${esc(e.title)}</button>`;
  return admin
    ? `<button class="event ${e.status === 'idea' ? 'tentative' : ''}" style="--b:${color}" data-act="open-content" data-id="${esc(e.id)}" data-drag="content" data-title="${esc(e.title)}">${e.time ? `<small>${esc(e.time)}</small> ` : ''}${esc(e.title)}</button>`
    : `<button class="event" style="--b:${color}" data-act="open-content" data-id="${esc(e.id)}">${esc(e.title)}</button>`;
}
const calAddCell = (admin, date) => (admin ? `data-act="cal-day" data-date="${date}" data-drop="${date}"` : '');
function calendarView(items, scope) {
  scope = scope || state.brand;
  const admin = isAdmin(), view = state.calView, d = state.month, y = d.getFullYear(), m = d.getMonth(), today = localISO(), ev = calEvents(items, scope), byDay = {};
  ev.forEach(e => { (byDay[e.date] ||= []).push(e); });
  const dateIso = (yy, mm, dd) => `${yy}-${pad(mm + 1)}-${pad(dd)}`;
  const monday = x => { const t = new Date(x.getFullYear(), x.getMonth(), x.getDate()); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t; };
  const fmt = (o, dt) => new Intl.DateTimeFormat('es-ES', o).format(dt);
  let title, body = '';
  if (view === 'day') {
    const date = localISO(d), list = byDay[date] || [];
    title = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, d);
    body = `<div class="day-view" ${calAddCell(false, date)}>${list.map(e => `<div class="dv-row"><span class="dv-time">${esc(e.time || (e.type === 'task' ? 'Tarea' : e.type === 'money' ? 'Cobro' : ''))}</span><div class="dv-main">${calEventBtn(e, admin)}<small>${esc(nameBrand(e.brand))}</small></div></div>`).join('') || empty('Nada para este día.')}${admin ? `<div class="actions" style="margin-top:12px"><button class="primary" data-act="cal-add" data-date="${date}">+ Idea para este día</button><button class="secondary" data-act="modal" data-type="task">+ Tarea</button></div>` : ''}</div>`;
  } else if (view === 'week') {
    const start = monday(d), days = [...Array(7)].map((_, i) => { const t = new Date(start); t.setDate(t.getDate() + i); return t; });
    title = `${fmt({ day: 'numeric', month: 'short' }, days[0])} – ${fmt({ day: 'numeric', month: 'short', year: 'numeric' }, days[6])}`;
    body = `<div class="week">${days.map(t => { const date = localISO(t), list = byDay[date] || []; return `<div class="wday ${date === today ? 'today' : ''}" ${admin ? `data-drop="${date}"` : ''}><button class="wday-head" data-act="cal-goto" data-view="day" data-date="${date}"><span>${esc(fmt({ weekday: 'short' }, t))}</span><b>${t.getDate()}</b></button><div class="wday-list">${list.map(e => calEventBtn(e, admin)).join('') || '<small class="wday-empty">—</small>'}</div>${admin ? `<button class="wday-add" data-act="cal-add" data-date="${date}" aria-label="Añadir idea el ${esc(date)}">+</button>` : ''}</div>`; }).join('')}</div>`;
  } else if (view === 'year') {
    title = String(y);
    body = `<div class="year">${[...Array(12)].map((_, mi) => {
      const first = (new Date(y, mi, 1).getDay() + 6) % 7, count = new Date(y, mi + 1, 0).getDate();
      let cells = ''; for (let i = 0; i < first; i++) cells += '<i class="yd blank"></i>';
      for (let day = 1; day <= count; day++) { const date = dateIso(y, mi, day), n = (byDay[date] || []).length; cells += `<button class="yd ${n ? 'has l' + Math.min(n, 3) : ''} ${date === today ? 'today' : ''}" data-act="cal-goto" data-view="day" data-date="${date}" aria-label="${day} de ${esc(MONTHS[mi])}${n ? ', ' + n + ' elementos' : ''}">${day}</button>`; }
      return `<section class="ymonth"><button class="ymonth-title" data-act="cal-goto" data-view="month" data-date="${dateIso(y, mi, 1)}">${esc(MONTHS[mi][0].toUpperCase() + MONTHS[mi].slice(1))}</button><div class="ygrid">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<b>${x}</b>`).join('')}${cells}</div></section>`;
    }).join('')}</div>`;
  } else {
    const start = (new Date(y, m, 1).getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate(), max = admin ? 4 : 3;
    title = fmt({ month: 'long', year: 'numeric' }, d);
    let cells = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<div class="day-head">${x}</div>`).join('');
    for (let i = 0; i < start; i++) cells += '<div class="day blank"></div>';
    for (let day = 1; day <= count; day++) {
      const date = dateIso(y, m, day), list = byDay[date] || [];
      const more = list.length > max ? (admin ? `<button class="more" data-act="cal-goto" data-view="day" data-date="${date}">+${list.length - max} más</button>` : `<small class="more">+${list.length - max}</small>`) : '';
      cells += `<div class="day ${date === today ? 'today' : ''} ${list.length ? 'has' : ''}" ${calAddCell(admin, date)}><span>${day}</span>${list.slice(0, max).map(e => calEventBtn(e, admin)).join('')}${more}${list.length ? `<i class="dots">${list.slice(0, 3).map(() => '<b></b>').join('')}</i>` : ''}</div>`;
    }
    body = `<div class="calendar">${cells}</div>`;
  }
  const brandsInScope = scope === 'all' ? state.brands : [];
  const chips = brandsInScope.length > 1 ? `<div class="cal-brands" role="group" aria-label="Filtrar por marca"><button class="cal-chip ${state.calHidden.size === 0 ? 'on' : ''}" data-act="cal-brand-all">Todas</button>${brandsInScope.map(b => `<button class="cal-chip ${state.calHidden.has(b.id) ? '' : 'on'}" style="--b:${colorSafe(b.primary_color)}" data-act="cal-brand" data-id="${esc(b.id)}"><i></i>${esc(b.name)}</button>`).join('')}</div>` : '';
  const views = [['day', 'Día'], ['week', 'Semana'], ['month', 'Mes'], ['year', 'Año']];
  const bar = `<div class="toolbar cal-bar"><b class="cal-title">${esc(title)}</b><div class="actions"><div class="seg cal-nav"><button data-act="month" data-id="-1" aria-label="Anterior">‹</button><button data-act="month" data-id="0">Hoy</button><button data-act="month" data-id="1" aria-label="Siguiente">›</button></div><div class="seg cal-views" role="tablist">${views.map(([id, l]) => `<button role="tab" class="${view === id ? 'active' : ''}" aria-selected="${view === id}" data-act="cal-view" data-id="${id}">${l}</button>`).join('')}</div>${admin ? '<button class="primary" data-act="cal-add" data-date="">+ Idea</button>' : ''}</div></div>${chips}`;
  const legend = admin ? '<div class="cal-legend"><span><i></i>En marcha</span><span><i class="dashed"></i>Idea tentativa</span><span>✓ Tarea · € Cobro por vencer · Ideas y producción no las ve el cliente.</span></div>' : '';
  const tray = admin && view === 'month';
  let out = bar + (tray ? `<div class="planner"><div class="planner-main">${body}${legend}</div>${plannerTray(items)}</div>` : body + legend);
  if (view === 'month') {
    const prefix = `${y}-${pad(m + 1)}-`, list = ev.filter(e => e.date.startsWith(prefix));
    const row = e => e.type === 'content'
      ? rowBtn(`data-act="open-content" data-id="${esc(e.id)}"`, `<span class="date-chip"><b>${+e.date.slice(8)}</b><small>${esc(fmt({ weekday: 'short' }, asDate(e.date)))}</small></span><span class="grow"><b>${esc(e.title)}</b><small>${esc(nameBrand(e.brand))} · ${esc(e.time)} · ${esc(lbl(e.x.platform))}</small></span>${sPill(e.status)}`)
      : rowBtn(e.type === 'task' ? `data-act="modal" data-type="task" data-id="${esc(e.id)}"` : `data-act="notice" data-charge="${esc(e.id)}"`, `<span class="date-chip"><b>${+e.date.slice(8)}</b><small>${esc(fmt({ weekday: 'short' }, asDate(e.date)))}</small></span><span class="grow"><b>${e.type === 'task' ? '✓ ' : '€ '}${esc(e.title)}</b><small>${esc(nameBrand(e.brand))} · ${e.type === 'task' ? 'Fecha límite' : 'Cobro por vencer'}</small></span>`);
    out += `<h3 class="section-title" style="margin:22px 0 10px">Este mes</h3><div class="list agenda">${list.map(row).join('') || empty('Nada planificado este mes.')}</div><p class="footnote">Solo representa fechas planificadas. No publica en las redes sociales.</p>`;
  }
  return out;
}
function plannerTray(items) {
  const loose = items.filter(x => !x.scheduled_at && x.status !== 'published');
  const refs = byBrand(state.refs), multi = state.brand === 'all';
  const card = (kind, x, img) => `<button class="tray-item" data-act="${kind === 'ref' ? 'ref-plan' : 'open-content'}" data-id="${esc(x.id)}" data-drag="${kind}" data-title="${esc(x.title)}">${img ? `<img src="${esc(safeUrl(img))}" alt="" draggable="false" loading="lazy" referrerpolicy="no-referrer">` : `<i class="tray-ico">${ic(kind === 'ref' ? 'image' : 'content', 16)}</i>`}<span><b>${esc(x.title)}</b><small>${esc((multi ? nameBrand(x.brand_id) + ' · ' : '') + lbl(x.content_type))}</small></span></button>`;
  return `<aside class="tray" aria-label="Bandeja de planificación"><section class="tray-sec" data-drop=""><h4>Sin fecha <span>${loose.length}</span></h4><div class="tray-list">${loose.map(x => card('content', x, x.media_url)).join('') || '<p class="tray-empty">Suelta aquí una publicación para quitarle la fecha.</p>'}</div></section>`
    + `<section class="tray-sec"><h4>Referencias <span>${refs.length}</span></h4><div class="tray-list">${refs.map(r => card('ref', r, r.image_url)).join('') || '<p class="tray-empty">Guarda referencias en la Biblioteca y aparecerán aquí.</p>'}</div></section>`
    + '<p class="tray-hint">Arrastra al día que quieras (en el móvil, mantén pulsado y arrastra). Toca para editar o programar.</p></aside>';
}

// ---------- planificador: alta rápida, desde referencia, mover ----------
const FORMATS = ['post', 'reel', 'story', 'carousel', 'video', 'other'];
const PLATFORMS = ['instagram', 'facebook', 'tiktok', 'linkedin', 'pinterest', 'other'];
const platformOf = s => { const v = String(s || '').trim().toLowerCase(); return PLATFORMS.includes(v) ? v : v ? 'other' : 'instagram'; };
const atLocal = (date, time = '10:00') => new Date(`${date}T${time}`).toISOString();
const timeOf = s => (s ? new Date(s).toTimeString().slice(0, 5) : '10:00');
const refById = id => state.refs.find(r => r.id === id);
const refBox = r => `<div class="ref-preview full-col">${r.image_url ? `<img src="${esc(safeUrl(r.image_url))}" alt="" referrerpolicy="no-referrer">` : ''}<div><small class="subtle">Referencia</small><b>${esc(r.title)}</b>${r.reference_url ? `<a target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(r.reference_url))}">Ver referencia ↗</a>` : ''}</div></div>`;
// reference_id es opcional (sql/08). Si la columna aún no existe, se guarda sin el vínculo.
async function createContent(row) {
  try { return await saveEntity('content_items', null, row); }
  catch (e) { if (row.reference_id && /reference_id/i.test(e.message || '')) { const { reference_id: _, ...rest } = row; return saveEntity('content_items', null, rest); } throw e; }
}
const ideaFromRef = (r, date) => ({ brand_id: r.brand_id, title: r.title, content_type: FORMATS.includes(r.content_type) ? r.content_type : 'other', platform: platformOf(r.platform), status: 'idea', scheduled_at: date ? atLocal(date) : null, reference_id: r.id });

function openPlanner({ date = '', refId = '' } = {}) {
  if (!isAdmin()) return;
  if (!state.brands.length) { message('Primero debes crear el cliente y su marca.', 'bad'); return; }
  const r = refId ? refById(refId) : null, brand = r?.brand_id || (state.brand !== 'all' ? state.brand : '');
  const opt = a => a.map(v => [v, lbl(v)]);
  const body = (r ? refBox(r) : '')
    + (brand ? `<input type="hidden" name="brand_id" value="${esc(brand)}">` : sel('brand_id', 'Marca', state.brands.map(b => [b.id, b.name]), '', { full: 1 }))
    + fld('title', 'Idea / título', r?.title || '', 'text', { req: 1, full: 1, ph: 'Ej.: Reel detrás de cámaras' })
    + sel('content_type', 'Formato', opt(FORMATS), r?.content_type || 'post') + sel('platform', 'Plataforma', opt(PLATFORMS), platformOf(r?.platform))
    + fld('date', 'Fecha (opcional)', date, 'date') + fld('time', 'Hora', '10:00', 'time')
    + sel('status', 'Estado', [['idea', 'Tentativo · idea'], ['production', 'En producción']], 'idea', { full: 1 })
    + '<p class="subtle full-col" style="margin:0;font-size:12px">Sin fecha, queda en la bandeja «Sin fecha». Después tócala en el calendario para añadir el copy, la pieza o cambiar la fecha.</p>';
  openModal({
    title: r ? 'Pasar al calendario' : 'Planificar idea', eyebrow: date ? fmtDay(date) : 'Planificador', submitLabel: date ? 'Añadir al calendario' : 'Guardar idea', body,
    onSubmit: async fd => {
      const v = Object.fromEntries(fd);
      const row = { brand_id: v.brand_id, title: String(v.title).trim(), content_type: v.content_type, platform: v.platform, status: v.status, scheduled_at: v.date ? atLocal(v.date, v.time || '10:00') : null };
      if (r) row.reference_id = r.id;
      await createContent(row);
    }
  });
}
function openDay(date) {
  const ev = byBrand(state.content).filter(x => x.scheduled_at && localDay(x.scheduled_at) === date).sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  openModal({
    title: fmtDay(date), eyebrow: 'Planificación del día',
    body: `<div class="list">${ev.map(e => rowBtn(`data-act="open-content" data-id="${esc(e.id)}"`, `<span class="grow"><b>${esc(e.title)}</b><small>${esc(nameBrand(e.brand_id))} · ${esc(timeOf(e.scheduled_at))} · ${esc(lbl(e.platform))}</small></span>${sPill(e.status)}`)).join('') || empty('Nada planificado este día.')}</div><div class="modal-actions"><span class="grow"></span><button class="muted-btn" data-act="close-modal">Cerrar</button><button class="primary" data-act="cal-add" data-date="${esc(date)}">+ Añadir aquí</button></div>`
  });
}
// Soltar en un día (date) o en la bandeja (date = '' → sin fecha).
async function dropOn(kind, id, date) {
  if (kind === 'ref') {
    const r = refById(id); if (!r) return;
    await createContent(ideaFromRef(r, date)); await refreshData();
    message(date ? `Idea creada el ${fmtDay(date)}. Tócala para completarla.` : 'Idea creada en «Sin fecha».');
    return;
  }
  const post = state.content.find(x => x.id === id); if (!post) return;
  if ((post.scheduled_at ? localDay(post.scheduled_at) : '') === date) return;
  const prev = post.scheduled_at, next = date ? atLocal(date, timeOf(prev)) : null;
  post.scheduled_at = next; render({ keepScroll: true }); // se ve al instante; si falla, se deshace
  try {
    const rows = await write('content_items', 'PATCH', { scheduled_at: next }, eq('id', id));
    if (!Array.isArray(rows) || rows.length !== 1) throw Error('No se pudo mover. Revisa los permisos de Supabase.');
    message(date ? `«${post.title}» movida al ${fmtDay(date)}.` : `«${post.title}» está ahora en «Sin fecha».`);
  } catch (e) { post.scheduled_at = prev; render({ keepScroll: true }); throw e; }
}

// Arrastrar y soltar con Pointer Events: ratón (al mover 6 px) y dedo (mantener pulsado 300 ms).
let drag = null, noClickUntil = 0;
function dragStart() {
  drag.on = true;
  const g = document.createElement('div'); g.className = 'drag-ghost'; g.textContent = drag.src.dataset.title || drag.src.textContent.trim();
  document.body.append(g); drag.ghost = g;
  drag.src.classList.add('drag-src'); document.body.classList.add('dragging');
  dragMove(drag.x, drag.y);
  navigator.vibrate?.(12);
}
function dragMove(x, y) {
  drag.ghost.style.transform = `translate(${x + 14}px, ${y + 10}px)`;
  const t = document.elementFromPoint(x, y)?.closest('[data-drop]') || null;
  if (t !== drag.over) { drag.over?.classList.remove('drop-over'); t?.classList.add('drop-over'); drag.over = t; }
  if (y < 70) scrollBy(0, -14); else if (y > innerHeight - 70) scrollBy(0, 14);
}
function dragEnd(commit) {
  const d = drag; drag = null;
  if (!d) return;
  clearTimeout(d.timer);
  if (!d.on) return;
  d.ghost.remove(); d.src.classList.remove('drag-src'); document.body.classList.remove('dragging'); d.over?.classList.remove('drop-over');
  noClickUntil = Date.now() + 300;
  if (commit && d.over) dropOn(d.kind, d.id, d.over.dataset.drop).catch(e => message(friendly(e), 'bad'));
}
document.addEventListener('pointerdown', e => {
  const src = e.target.closest('[data-drag]');
  if (!src || e.button > 0 || !isAdmin()) return;
  drag = { src, kind: src.dataset.drag, id: src.dataset.id, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType !== 'mouse' };
  if (drag.touch) drag.timer = setTimeout(() => { if (drag && !drag.on) dragStart(); }, 300);
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (drag.on) { dragMove(e.clientX, e.clientY); return; }
  const dist = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
  if (drag.touch) { if (dist > 10) dragEnd(false); } else if (dist > 6) dragStart();
});
document.addEventListener('pointerup', () => dragEnd(true));
document.addEventListener('pointercancel', () => dragEnd(false));
document.addEventListener('touchmove', e => { if (drag?.on) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (drag) e.preventDefault(); });
document.addEventListener('click', e => { if (Date.now() < noClickUntil) { e.preventDefault(); e.stopPropagation(); } }, true);

// ---------- tareas y referencias ----------
function taskTable(items) {
  const today = localISO();
  return `<div class="table-wrap"><table class="data-table stack"><thead><tr><th>Tarea</th><th>Marca</th><th>Prioridad</th><th>Estado</th><th>Entrega</th><th></th></tr></thead><tbody>${items.map(x => `<tr><td data-label="Tarea"><b>${esc(x.title)}</b><br><small>${esc(x.description || '')}</small></td><td data-label="Marca">${esc(nameBrand(x.brand_id))}</td><td data-label="Prioridad">${sPill(x.priority)}</td><td data-label="Estado"><select class="input compact" data-change="task-status" data-id="${esc(x.id)}" aria-label="Estado">${['pending', 'in_progress', 'completed'].map(s => `<option value="${s}" ${s === x.status ? 'selected' : ''}>${lbl(s)}</option>`).join('')}</select></td><td data-label="Entrega" class="${x.due_date && x.due_date < today && x.status !== 'completed' ? 'late' : ''}">${esc(x.due_date ? fmtDay(x.due_date) : '—')}</td><td class="act"><button class="muted-btn" data-act="modal" data-type="task" data-id="${esc(x.id)}">Editar</button></td></tr>`).join('') || '<tr><td colspan="6">Sin tareas todavía.</td></tr>'}</tbody></table></div>`;
}
const PRI = { high: ['Alta', 'bad'], medium: ['Media', 'warn'], low: ['Baja', ''] };
function taskRow(x, showBrand = true) {
  const done = x.status === 'completed', d = dueLabel(x.due_date), pr = PRI[x.priority] || PRI.medium;
  return `<div class="task-row ${done ? 'done' : ''}"><button class="check ${done ? 'on' : ''}" data-act="task-toggle" data-id="${esc(x.id)}" aria-label="${done ? 'Reabrir tarea' : 'Completar tarea'}">${done ? ic('tick', 16) : ''}</button><button class="task-main" data-act="modal" data-type="task" data-id="${esc(x.id)}"><b>${esc(x.title)}</b><small>${showBrand ? esc(nameBrand(x.brand_id)) : ''}${showBrand && x.status === 'in_progress' ? ' · ' : ''}${x.status === 'in_progress' ? 'En curso' : ''}</small></button><span class="task-meta">${x.due_date && !done ? `<em class="due ${d.tone}">${esc(d.t)}</em>` : ''}<i class="pri ${x.priority}" title="Prioridad ${esc(pr[0].toLowerCase())}"></i></span></div>`;
}
function sortTasks(items, mode) {
  const rank = { high: 0, medium: 1, low: 2 }, dd = x => x.due_date || '9999-12-31', open = x => (x.status === 'completed' ? 1 : 0);
  const cmp = {
    priority: (p, q) => rank[p.priority] - rank[q.priority] || dd(p).localeCompare(dd(q)),
    due_asc: (p, q) => dd(p).localeCompare(dd(q)) || rank[p.priority] - rank[q.priority],
    due_desc: (p, q) => (p.due_date ? 0 : 1) - (q.due_date ? 0 : 1) || (q.due_date || '').localeCompare(p.due_date || '') || rank[p.priority] - rank[q.priority],
    recent: (p, q) => String(q.created_at).localeCompare(String(p.created_at))
  }[mode] || (() => 0);
  return [...items].sort((p, q) => open(p) - open(q) || cmp(p, q));
}
function taskFilters() {
  const tf = state.tf, clientBrands = tf.client === 'all' ? state.brands : state.brands.filter(b => b.client_id === tf.client);
  const chip = (id, label, n) => `<button class="chip-btn ${tf.status === id ? 'on' : ''}" data-act="tf-status" data-id="${id}">${label}${n !== undefined ? ` <small>${n}</small>` : ''}</button>`;
  const base = byBrand(state.tasks), open = base.filter(t => t.status !== 'completed').length;
  return `<div class="task-filters"><div class="chips-row">${chip('open', 'Pendientes', open)}${chip('done', 'Hechas', base.length - open)}${chip('all', 'Todas', base.length)}</div><div class="filter-row"><label class="label">Ordenar por<select class="input compact" data-change="tf" data-k="sort"><option value="priority" ${tf.sort === 'priority' ? 'selected' : ''}>Prioridad</option><option value="due_asc" ${tf.sort === 'due_asc' ? 'selected' : ''}>Fecha: más próxima</option><option value="due_desc" ${tf.sort === 'due_desc' ? 'selected' : ''}>Fecha: más lejana</option><option value="recent" ${tf.sort === 'recent' ? 'selected' : ''}>Recientes</option></select></label></div><details class="more-filters" ${!matchMedia('(max-width:860px)').matches || state.tfOpen || tf.client !== 'all' || tf.brand !== 'all' ? 'open' : ''}><summary data-act="tf-more">Filtrar por cliente o marca</summary><div class="filter-row"><label class="label">Cliente<select class="input compact" data-change="tf" data-k="client"><option value="all">Todos</option>${state.clients.map(c => `<option value="${esc(c.id)}" ${tf.client === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><label class="label">Marca<select class="input compact" data-change="tf" data-k="brand"><option value="all">Todas</option>${clientBrands.map(b => `<option value="${esc(b.id)}" ${tf.brand === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label></div></details></div>`;
}
function quickTaskBar(brandId) {
  const multi = !brandId;
  return `<div class="quick-add"><input class="input" id="qt-title" placeholder="Nueva tarea… (Enter para añadir)" maxlength="140" autocomplete="off">${multi ? `<select class="input compact" id="qt-brand" aria-label="Marca">${state.brands.map(b => `<option value="${esc(b.id)}" ${state.brand === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>` : `<input type="hidden" id="qt-brand" value="${esc(brandId)}">`}<input class="input compact" id="qt-date" type="date" aria-label="Fecha límite"><button class="primary" data-act="quick-task">Añadir</button></div>`;
}
function filteredTasks() {
  const tf = state.tf; let items = byBrand(state.tasks);
  if (tf.client !== 'all') { const ids = new Set(state.brands.filter(b => b.client_id === tf.client).map(b => b.id)); items = items.filter(t => ids.has(t.brand_id)); }
  if (tf.brand !== 'all') items = items.filter(t => t.brand_id === tf.brand);
  if (tf.status === 'open') items = items.filter(t => t.status !== 'completed'); else if (tf.status === 'done') items = items.filter(t => t.status === 'completed');
  return sortTasks(items, tf.sort);
}
function viewTasks() {
  const items = filteredTasks();
  return head('Tareas', 'Lo que tienes que hacer, ordenado a tu manera.', '<button class="primary" data-act="modal" data-type="task">+ Nueva tarea</button>')
    + quickTaskBar('') + taskFilters()
    + `<div class="task-list">${items.map(x => taskRow(x)).join('') || empty(state.tf.status === 'open' ? 'Nada pendiente. Disfruta el momento.' : 'No hay tareas con estos filtros.')}</div>`;
}
const brandTasksView = b => secHead('Tareas', '', '<button class="secondary" data-act="modal" data-type="task">+ Tarea</button>') + quickTaskBar(b.id) + `<div class="task-list">${sortTasks(state.tasks.filter(t => t.brand_id === b.id), 'priority').map(x => taskRow(x, false)).join('') || empty('Sin tareas. Escribe la primera arriba.')}</div>`;

// ---------- notas rápidas ----------
const noteRow = (n, showBrand = true) => `<div class="note-row ${n.pinned ? 'pinned' : ''}"><div class="grow"><p>${esc(n.body).replace(/\n/g, '<br>')}</p><small>${showBrand && n.brand_id ? esc(nameBrand(n.brand_id)) + ' · ' : ''}${esc(fmtDateTime(n.created_at))}</small></div><button class="muted-btn" data-act="note-pin" data-id="${esc(n.id)}" aria-label="Fijar">${n.pinned ? 'Quitar fijado' : 'Fijar'}</button><button class="muted-btn danger" data-act="note-del" data-id="${esc(n.id)}" aria-label="Eliminar nota">${ic('trash', 16)}</button></div>`;
const noteBar = (brandId, withBrand) => `<div class="quick-add notes"><textarea class="input" id="note-body" rows="2" placeholder="Escribe una nota…" maxlength="2000"></textarea>${withBrand ? `<select class="input compact" id="note-brand" aria-label="Marca"><option value="">Sin marca</option>${state.brands.map(b => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}</select>` : `<input type="hidden" id="note-brand" value="${esc(brandId)}">`}<button class="primary" data-act="note-add">Guardar</button></div>`;
const sortNotes = l => [...l].sort((p, q) => Number(q.pinned) - Number(p.pinned) || String(q.created_at).localeCompare(String(p.created_at)));
const viewNotes = b => secHead('Notas', 'Apuntes rápidos de este espacio. Solo los ves tú.') + (state.v3 ? noteBar(b.id, false) + `<div class="note-list">${sortNotes(state.notes.filter(n => n.brand_id === b.id)).map(n => noteRow(n, false)).join('') || empty('Sin notas todavía.')}</div>` : v3Banner());
const v3Banner = () => '<div class="banner warn"><div><b>Falta un paso en Supabase.</b> Ejecuta el SQL <code>11-proyectos.sql</code> (guía: ACTUALIZAR-v3.0.md).</div></div>';

// ---------- proyectos: resumen y cobros ----------
function ledgerRow(r, showBrand = true) {
  const b = brandById(r.brand), attr = r.kind === 'plan' ? 'data-invoice' : 'data-charge';
  return `<button class="ledger-row" data-act="notice" ${attr}="${esc(r.id)}">${avatar(b, 'sm')}<span class="grow"><b>${esc(r.title)}</b><small>${showBrand ? esc(b?.name || '') + ' · ' : ''}${esc(r.sub)}${r.files ? ' · adjunto' : ''}</small></span><span class="ledger-amt"><b>${money(r.total, r.cur)}</b>${pill(r.label, r.tone)}</span></button>`;
}
function chargeSummary(rows) { const t = ledgerTotals(rows); return `<div class="cards auto">${stat(fmtMap(t.billed), 'Facturado')}${stat(fmtMap(t.paid), 'Cobrado')}${stat(fmtMap(t.left), 'Pendiente de pago', Object.keys(t.overdue).length && fmtMap(t.overdue) !== money(0) ? 'bad' : '')}</div>`; }
function viewCharges(b) {
  const admin = isAdmin(), rows = ledgerRows().filter(r => r.brand === b.id && r.kind === 'project');
  if (!state.v3) return secHead('Cobros') + v3Banner();
  return secHead('Cobros', 'Anticipos, entregas y pagos de este proyecto.', admin ? '<button class="primary" data-act="f" data-f="new-charge">+ Cobro</button>' : '')
    + (b.project_budget ? `<p class="subtle" style="margin:0 0 12px">Presupuesto acordado: <b>${money(b.project_budget, rows[0]?.cur || 'EUR')}</b></p>` : '')
    + chargeSummary(rows) + `<div class="ledger" style="margin-top:14px">${rows.map(r => ledgerRow(r, false)).join('') || empty(admin ? 'Aún no hay cobros. Crea el primero (por ejemplo, el anticipo).' : 'Todavía no hay cobros emitidos.')}</div>`;
}
function viewProjectOverview(b) {
  const admin = isAdmin(), rows = ledgerRows().filter(r => r.brand === b.id && r.kind === 'project'), t = ledgerTotals(rows), tp = taskProgress(b.id), cur = rows[0]?.cur || 'EUR';
  const dl = b.project_deadline ? dueLabel(b.project_deadline) : null, st = b.project_status || 'active';
  const open = sortTasks(state.tasks.filter(x => x.brand_id === b.id && x.status !== 'completed'), 'due_asc').slice(0, 6);
  const notes = sortNotes(state.notes.filter(n => n.brand_id === b.id)).slice(0, 3);
  return `<div class="cards auto">${stat(admin ? `<select class="input compact plain" data-change="project-status" aria-label="Estado del proyecto">${Object.entries(PROJECT_STATUS).map(([k, v]) => `<option value="${k}" ${k === st ? 'selected' : ''}>${v}</option>`).join('')}</select>` : esc(PROJECT_STATUS[st]), 'Estado del proyecto')}${stat(dl ? esc(fmtDay(b.project_deadline)) : 'Sin fecha', (() => { if (!dl || st === 'delivered') return 'Fecha de entrega'; const n = Math.round((asDate(b.project_deadline) - asDate(localISO())) / 864e5); return n < 0 ? `Entrega · hace ${-n} d` : n === 0 ? 'Entrega · hoy' : `Entrega · faltan ${n} d`; })(), dl && dl.tone === 'bad' && st !== 'delivered' ? 'bad' : '')}${admin ? stat(tp.total ? tp.pct + '%' : '—', `Avance · ${tp.done}/${tp.total} tareas`) : ''}${b.project_budget ? stat(money(b.project_budget, cur), 'Presupuesto') : ''}</div>`
    + (b.project_brief ? `<section class="panel" style="margin-top:14px"><h3 class="section-title">Brief del proyecto</h3><p style="white-space:pre-line;margin:0">${esc(b.project_brief)}</p></section>` : '')
    + (rows.length || admin ? `<section class="panel" style="margin-top:14px"><div class="toolbar" style="margin-bottom:8px"><h3 class="section-title" style="margin:0">Cobros</h3>${admin ? '<button class="secondary" data-act="f" data-f="new-charge">+ Cobro</button>' : ''}</div>${chargeSummary(rows)}<div class="ledger" style="margin-top:12px">${rows.slice(0, 4).map(r => ledgerRow(r, false)).join('') || empty('Sin cobros todavía.')}</div></section>` : '')
    + (admin ? `<div class="grid-two" style="margin-top:14px"><section class="panel"><div class="toolbar" style="margin-bottom:8px"><h3 class="section-title" style="margin:0">Próximas tareas</h3><button class="secondary" data-act="modal" data-type="task">+ Tarea</button></div><div class="task-list flat">${open.map(x => taskRow(x, false)).join('') || empty('Sin tareas abiertas.')}</div></section><section class="panel"><h3 class="section-title">Notas</h3>${state.v3 ? noteBar(b.id, false) + notes.map(n => noteRow(n, false)).join('') : v3Banner()}</section></div>` : '');
}

function refCards(refs) {
  return `<div class="ref-grid">${refs.map(r => `<article class="brand-card">${r.image_url ? `<img class="ref-image" src="${esc(safeUrl(r.image_url))}" loading="lazy" referrerpolicy="no-referrer" alt="Referencia ${esc(r.title)}">` : ''}<strong>${esc(r.title)}</strong><p class="subtle" style="font-size:13px">${esc(r.description || r.notes || '')}</p><div class="chips">${pill(nameBrand(r.brand_id))}${pill(lbl(r.content_type))}${pill(r.platform || 'Otros')}${isAdmin() && state.content.some(c => c.reference_id === r.id) ? pill('En calendario', 'ok') : ''}</div>${r.reference_url ? `<p><a target="_blank" rel="noopener noreferrer" href="${esc(safeUrl(r.reference_url))}">Ver referencia ↗</a></p>` : ''}${isAdmin() ? `<div class="actions card-actions"><button class="primary" data-act="ref-plan" data-id="${esc(r.id)}">→ Calendario</button><button class="secondary" data-act="modal" data-type="reference" data-id="${esc(r.id)}">Editar</button><button class="muted-btn danger" data-act="delete-ref" data-id="${esc(r.id)}">Eliminar</button></div>` : ''}</article>`).join('') || empty('Sin referencias guardadas.')}</div>`;
}
const viewReferences = () => head('Biblioteca de inspiración', 'Referencias visuales por marca.', '<button class="primary" data-act="modal" data-type="reference">+ Guardar referencia</button>') + refCards(byBrand(state.refs));

// ---------- PLAN ----------
function viewPlan(b) {
  const admin = isAdmin(), p = brandPlan(b.id), today = localISO();
  let h = secHead('Tu plan', 'Acuerdo, entregables y trabajos realizados.', admin ? `<button class="secondary" data-act="f" data-f="config-plan">${p ? 'Editar plan' : 'Configurar plan'}</button>` : '');
  if (!p) return h + `<section class="panel"><h3>Plan pendiente de configuración</h3><p class="subtle">LE STUDIO debe definir primero el importe mensual, la fecha de inicio y los entregables acordados. No mostramos precios inventados.</p></section>`;
  const per = selectedPeriod(p), cur = p.currency || 'EUR', periods = monthPeriods(b.id), openPer = periods.find(x => x.status !== 'closed');
  h += `<section class="panel plan-cover"><div><div class="eyebrow">${esc(b.name)} · ${esc(p.title)}</div><h2>Tu servicio, claro y transparente.</h2><div class="subtle">Desde el ${fmtDay(p.started_on)} · ciclos de facturación según la fecha de inicio</div></div><div class="plan-cover-price">${p.base_fee === null ? 'Por definir' : money(p.base_fee, cur)}<small>Cuota por ciclo · ${esc(cur)}</small></div></section>`;
  if (admin && p.started_on <= today) {
    if (!openPer) { const c = futureCycle(today, p.started_on); h += `<div class="banner warn"><div><b>No hay un periodo abierto.</b> El siguiente ciclo va del ${fmtDay(c.start)} al ${fmtDay(c.end)}.</div><button class="primary" data-act="f" data-f="create-period">Abrir periodo</button></div>`; }
    else if (openPer.ends_on < today) h += `<div class="banner bad"><div><b>El periodo terminó el ${fmtDay(openPer.ends_on)}.</b> Revisa las entregas y ciérralo para generar el borrador de factura.</div></div>`;
  }
  h += `<div class="toolbar" style="margin-top:20px"><h3 class="section-title" style="margin:0">Periodo de trabajo</h3><div class="actions">${periods.length ? `<select class="input compact" id="period-choice" data-change="period" aria-label="Periodo">${periods.map(x => `<option value="${esc(x.id)}" ${x.id === per?.id ? 'selected' : ''}>${fmtDay(x.starts_on)} → ${fmtDay(x.ends_on)}${x.status === 'closed' ? ' · Cerrado' : ''}</option>`).join('')}</select>` : '<span class="subtle">Todavía no hay periodos</span>'}${admin && per && per.status !== 'closed' ? '<button class="secondary" data-act="f" data-f="edit-period">Editar fechas</button>' : ''}${admin ? '<button class="secondary" data-act="f" data-f="create-period">+ Abrir periodo</button>' : ''}</div></div>`;
  if (!per) return h + empty('LE STUDIO debe abrir el primer periodo para registrar avances y extras.');
  const lines = periodDeliveries(per.id), progress = planProgress(p, per), c = costSnapshot(p, per), isClosed = per.status === 'closed';
  const pct = progress.length ? progress.reduce((s, v) => s + v.ratio, 0) / progress.length * 100 : 0;
  const inv = linkedInvoice(per.id);
  h += `<div class="cards auto">${stat(Math.round(pct) + '%', 'Avance de entregables')}${admin ? stat(progress.some(hasVal) ? money(executedValue(progress), cur) : 'Sin valorar', 'Valor ejecutado estimado*') : ''}${stat(isClosed && inv ? money(inv.total_amount, cur) : (c.total === null ? 'Por definir' : money(c.total, cur)), isClosed && inv ? 'Importe facturado del ciclo' : 'Importe previsto del ciclo')}</div>`;
  h += `<div class="grid-two"><section class="panel"><h3 class="section-title">Qué incluye tu plan</h3>${progress.length ? progress.map(x => `<div class="plan-item"><div class="plan-item-head"><b>${esc(x.title)}</b><span>${fNum(x.completed)} / ${fNum(x.target_qty)} ${esc(x.unit_label)}</span></div><div class="meter" role="progressbar" aria-valuenow="${Math.round(x.ratio * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.round(x.ratio * 100)}%"></i></div><div class="actions"><small class="subtle">${esc(x.category || '')}</small>${admin && !isClosed ? `<button class="muted-btn" data-act="f" data-f="log-delivery" data-item="${esc(x.id)}">+ Entrega</button><button class="muted-btn" data-act="f" data-f="edit-item" data-item="${esc(x.id)}">Editar</button>` : ''}</div></div>`).join('') : empty('Aún no se han definido los servicios incluidos.')}${admin ? '<div class="actions" style="margin-top:12px"><button class="secondary" data-act="f" data-f="new-item">+ Servicio del plan</button></div>' : ''}</section>`
    + `<section class="panel"><h3 class="section-title">Balance del periodo</h3><div class="sum-row"><span>Cuota del plan</span><b>${c.base === null ? 'Por definir' : money(c.base, cur)}</b></div><div class="sum-row"><span>Extras completados</span><b>${money(c.ext, cur)}</b></div><div class="sum-row"><span>Ajustes completados</span><b>${money(c.adjust, cur)}</b></div>${c.subtotal === null ? '' : `<div class="sum-row"><span>Impuestos (${fNum(p.tax_percent)}%)</span><b>${money(c.tax, cur)}</b></div>`}<div class="sum-row major"><span>Total estimado</span><b>${c.total === null ? 'Por definir' : money(c.total, cur)}</b></div><p class="footnote">${admin ? '* El valor ejecutado es orientativo y solo cuenta entregables con valor asignado. ' : ''}La cuota se factura completa salvo acuerdo distinto; las tareas pendientes no se descuentan automáticamente. ${isClosed ? 'Periodo cerrado: el importe definitivo es el de la factura.' : 'El importe definitivo lo fija el cierre del periodo.'}</p><div class="actions">${admin && !isClosed ? '<button class="secondary" data-act="f" data-f="new-extra">+ Extra</button><button class="secondary" data-act="f" data-f="close-period">Cerrar periodo</button>' : pill(isClosed ? 'Periodo cerrado' : 'En curso', isClosed ? 'muted' : 'info')}<button class="muted-btn" data-act="report">${ic('download', 16)} Informe</button></div></section></div>`;
  if (admin || fin.extras.some(x => x.plan_id === p.id && x.active !== false)) h += `<section class="panel" style="margin-top:16px"><div class="toolbar" style="margin-bottom:6px"><h3 class="section-title" style="margin:0">Tarifas de extras</h3>${admin ? '<button class="secondary" data-act="f" data-f="new-extra-price">+ Definir tarifa</button>' : ''}</div>${fin.extras.filter(x => x.plan_id === p.id && x.active !== false).map(x => `<div class="sum-row"><span>${esc(x.title)} · ${esc(x.unit_label)}</span><b>${money(x.unit_price, cur)} ${admin ? `<button class="muted-btn" data-act="f" data-f="edit-extra-price" data-catalog="${esc(x.id)}">Editar</button>` : ''}</b></div>`).join('') || empty('Sin tarifas predefinidas. Puedes registrar extras con precio manual.')}</section>`;
  h += `<section class="panel" style="margin-top:16px"><h3 class="section-title">Historial de entregas y extras</h3>${lines.length ? `<div class="table-wrap"><table class="data-table stack"><thead><tr><th>Trabajo</th><th>Tipo</th><th>Estado</th><th>Cant.</th><th>Importe</th><th></th></tr></thead><tbody>${lines.map(d => `<tr><td data-label="Trabajo">${esc(d.title)}</td><td data-label="Tipo">${esc(lbl(d.kind))}</td><td data-label="Estado">${admin && !isClosed ? `<select class="input compact" data-change="delivery-status" data-id="${esc(d.id)}" aria-label="Estado del trabajo">${[['pending', 'Pendiente'], ['completed', 'Hecho'], ['cancelled', 'No se hizo']].map(([v, t]) => `<option value="${v}" ${d.status === v ? 'selected' : ''}>${t}</option>`).join('')}</select>` : sPill(d.status)}</td><td data-label="Cant.">${fNum(d.quantity)}</td><td data-label="Importe">${d.kind === 'included' ? 'Incluido' : money(num(d.unit_price) * num(d.quantity), cur)}</td><td class="act">${admin && !isClosed ? `<button class="muted-btn" data-act="f" data-f="edit-delivery" data-delivery="${esc(d.id)}">Editar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : empty('Todavía no hay entregas registradas.')}</section>`;
  return h;
}

// ---------- FACTURACIÓN ----------
function invoiceRows(infos, withBrand) {
  const admin = isAdmin();
  return infos.map(x => `<tr>${withBrand ? `<td data-label="Marca">${esc(nameBrand(x.brand))}</td>` : ''}<td data-label="Periodo">${fmtDay(x.per?.starts_on)} – ${fmtDay(x.per?.ends_on)}</td><td data-label="Documento">${esc(x.i.number || 'Borrador')}${fin.files.some(f => f.invoice_id === x.i.id) ? ` <span class="subtle" title="Tiene adjuntos">${ic('download', 14)}</span>` : ''}</td><td data-label="Total">${money(x.total, x.cur)}</td><td data-label="Pagado">${money(x.paid, x.cur)}</td><td data-label="Pendiente">${x.i.status === 'issued' ? money(x.left, x.cur) : '—'}</td><td data-label="Vence">${x.due ? fmtDay(x.due) : '—'}</td><td data-label="Estado">${pill(x.label, x.tone)}</td><td class="act"><button class="secondary" data-act="notice" data-invoice="${esc(x.i.id)}">Ver cobro</button>${admin ? `<button class="muted-btn" data-act="f" data-f="manage-invoice" data-invoice="${esc(x.i.id)}">Gestionar</button>` : ''}</td></tr>`).join('');
}
const totalsCards = t => `<div class="cards auto">${stat(fmtMap(t.billed), 'Facturado')}${stat(fmtMap(t.paid), 'Cobrado')}${stat(fmtMap(t.left), 'Pendiente de pago', Object.keys(t.overdue).length && fmtMap(t.overdue) !== money(0) ? 'bad' : '')}</div>${fmtMap(t.over) !== money(0) ? `<p class="footnote">Hay pagos por encima del importe facturado (${esc(fmtMap(t.over))}). Revísalos.</p>` : ''}`;
function viewBilling(b) {
  const p = brandPlan(b.id);
  let h = secHead('Facturación', 'Historial de cierres y control de pagos.', `<button class="muted-btn" data-act="export" data-id="billing">${ic('download', 16)} CSV</button>`);
  if (!p) return h + empty('No se ha definido el plan de esta marca.');
  const infos = fin.invoices.map(invoiceInfo).filter(x => x.plan?.id === p.id && (isAdmin() || x.i.status === 'issued'));
  if (isAdmin() && !fin.cobros) h += `<div class="banner warn"><div><b>Falta un paso en Supabase.</b> Ejecuta el SQL <code>10-cobros.sql</code> para activar adjuntos y datos fiscales (guía: ACTUALIZAR-v2.9.md).</div></div>`;
  return h + totalsCards(billingTotals(infos)) + `<section class="panel" style="margin-top:16px"><p class="subtle" style="font-size:13px;margin-top:0">Al cerrar un periodo se genera su notificación de cobro. Los importes cerrados no cambian aunque se modifique el plan. Es un documento informativo; no sustituye una factura legal.</p><div class="table-wrap"><table class="data-table stack"><thead><tr><th>Periodo</th><th>Documento</th><th>Total</th><th>Pagado</th><th>Pendiente</th><th>Vence</th><th>Estado</th><th></th></tr></thead><tbody>${invoiceRows(infos, false) || '<tr><td colspan="8">Sin periodos cerrados todavía.</td></tr>'}</tbody></table></div></section>`;
}
function financeCards(rows) {
  const bcv = num(state.ff.bcv), B = { EUR: { b: 0, p: 0, l: 0, o: 0 }, USD: { b: 0, p: 0, l: 0, o: 0 }, VES: { b: 0, p: 0, l: 0, o: 0, loc: 'Bs' } };
  for (const r of rows) {
    if (!r.issued) continue;
    const k = r.rate > 0 ? 'VES' : r.cur === 'USD' ? 'USD' : 'EUR', f = k === 'VES' ? r.rate : 1, g = B[k];
    if (k === 'VES') g.loc = r.loc || g.loc;
    g.b += r.total * f; g.p += Math.min(r.paid, r.total) * f; g.l += r.left * f; if (r.code === 'overdue') g.o += r.left * f;
  }
  const fmtV = (k, v) => (k === 'VES' ? `${B.VES.loc} ${fmtNum(v)}` : money(v, k)), usd = v => (bcv > 0 ? `<small class="cur-eq">≈ ${esc(money(v / bcv, 'USD'))}</small>` : '');
  const grp = (k, title, flag) => {
    const g = B[k], row = (label, v, tone = '') => `<div class="cur-row ${tone}"><span>${label}</span><b>${esc(fmtV(k, v))}${k === 'VES' ? usd(v) : ''}</b></div>`;
    return `<section class="cur-card"><h4><span class="cur-flag">${flag}</span>${title}</h4>${row('Facturado', g.b)}${row('Cobrado', g.p)}${row('Pendiente', g.l, g.o > 0.004 ? 'bad' : '')}${k === 'VES' && !bcv ? '<p class="footnote" style="margin:6px 0 0">Escribe la tasa BCV arriba para ver el equivalente en $.</p>' : ''}</section>`;
  };
  return `<div class="cur-grid">${grp('EUR', 'Euros', '€')}${grp('USD', 'Dólares', '$')}${grp('VES', 'Bolívares', 'Bs')}</div>`;
}
const monthName = key => { const [y, m] = key.split('-').map(Number); const n = MONTHS[m - 1]; return `${n[0].toUpperCase()}${n.slice(1)} ${y}`; };
function financeRows() {
  const ff = state.ff; let rows = byBrand(ledgerRows());
  if (ff.client !== 'all') { const ids = new Set(state.brands.filter(b => b.client_id === ff.client).map(b => b.id)); rows = rows.filter(r => ids.has(r.brand)); }
  if (ff.brand !== 'all') rows = rows.filter(r => r.brand === ff.brand);
  if (ff.from) rows = rows.filter(r => r.date >= ff.from);
  if (ff.to) rows = rows.filter(r => r.date <= ff.to);
  if (ff.status === 'open') rows = rows.filter(r => r.issued && (r.code === 'pending' || r.code === 'partial'));
  else if (ff.status !== 'all') rows = rows.filter(r => r.code === ff.status);
  return rows;
}
function monthChart(groups) {
  const keys = Object.keys(groups).sort().slice(-12), cur = new Set(keys.flatMap(k => groups[k].filter(r => r.issued).map(r => r.cur)));
  if (!keys.length || cur.size !== 1) return '';
  const c = [...cur][0], tot = k => groups[k].filter(r => r.issued).reduce((a, r) => ({ b: a.b + r.total, p: a.p + Math.min(r.paid, r.total) }), { b: 0, p: 0 }), max = Math.max(1, ...keys.map(k => tot(k).b));
  return `<section class="panel chart-panel"><h3 class="section-title">Facturación por mes</h3><div class="mchart" role="img" aria-label="Facturado y cobrado por mes">${keys.map(k => { const t = tot(k); return `<div class="mcol" title="${esc(monthName(k))}: ${esc(money(t.b, c))} facturado, ${esc(money(t.p, c))} cobrado"><div class="mbar"><i class="bill" style="height:${Math.round(t.b / max * 100)}%"></i><i class="paid" style="height:${Math.round(t.p / max * 100)}%"></i></div><small>${esc(MONTHS[+k.slice(5) - 1].slice(0, 3))}</small></div>`; }).join('')}</div><p class="footnote" style="margin:6px 0 0"><span class="lg bill"></span> Facturado <span class="lg paid"></span> Cobrado</p></section>`;
}
function viewFinance() {
  if (fin.error) return head('Finanzas') + finError();
  const ff = state.ff, rows = financeRows(), groups = {};
  rows.forEach(r => { (groups[(r.date || '0000-00').slice(0, 7)] ||= []).push(r); });
  const keys = Object.keys(groups).sort().reverse(), t = ledgerTotals(rows), clientBrands = ff.client === 'all' ? state.brands : state.brands.filter(b => b.client_id === ff.client);
  const att = attentionItems().filter(a => ['billing', 'plan', 'charges'].includes(a.section));
  const rng = (id, label) => `<button class="chip-btn" data-act="ff-range" data-id="${id}">${label}</button>`;
  return head('Finanzas', 'Toda tu facturación en un sitio, mes a mes.', `<button class="muted-btn" data-act="export" data-id="finance">${ic('download', 16)} CSV</button><button class="primary" data-act="pick-project">+ Cobro de proyecto</button>`)
    + `<div class="task-filters"><div class="chips-row">${rng('month', 'Este mes')}${rng('last', 'Mes pasado')}${rng('year', 'Este año')}${rng('all', 'Todo')}</div><div class="filter-row"><label class="label">Desde<input class="input compact" type="date" value="${esc(ff.from)}" data-change="ff" data-k="from"></label><label class="label">Hasta<input class="input compact" type="date" value="${esc(ff.to)}" data-change="ff" data-k="to"></label><label class="label">Cliente<select class="input compact" data-change="ff" data-k="client"><option value="all">Todos</option>${state.clients.map(c => `<option value="${esc(c.id)}" ${ff.client === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><label class="label">Marca / proyecto<select class="input compact" data-change="ff" data-k="brand"><option value="all">Todos</option>${clientBrands.map(b => `<option value="${esc(b.id)}" ${ff.brand === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>${rows.some(r => r.rate > 0) ? `<label class="label">Tasa BCV (Bs por 1 US$)<input class="input compact" type="number" step="0.0001" min="0" inputmode="decimal" placeholder="ej. 40,50" value="${esc(ff.bcv)}" data-change="ff" data-k="bcv"></label>` : ''}<label class="label">Estado<select class="input compact" data-change="ff" data-k="status">${[['all', 'Todos'], ['open', 'Por cobrar'], ['overdue', 'Atrasados'], ['paid', 'Pagados']].map(([v, l]) => `<option value="${v}" ${ff.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div></div>`
    + financeCards(rows)
    + (att.length && ff.status === 'all' && !ff.from && !ff.to && ff.client === 'all' && ff.brand === 'all' ? `<section class="panel" style="margin-top:16px"><h3 class="section-title">Pendiente de hacer</h3><div class="list">${att.map(a => rowBtn(`data-act="focus" data-brand="${esc(a.brand)}" data-section="${a.section}"`, `<span class="dot ${a.tone}"></span><span class="grow"><b>${esc(a.title)}</b><small>${esc(a.sub)}</small></span>`)).join('')}</div></section>` : '')
    + monthChart(groups)
    + (keys.length ? keys.map(k => { const mt = ledgerTotals(groups[k]); return `<section class="month-block"><div class="month-head"><h3>${esc(monthName(k))}</h3><span class="subtle">Facturado <b>${esc(fmtMap(mt.billed))}</b> · Cobrado <b>${esc(fmtMap(mt.paid))}</b>${fmtMap(mt.left) !== money(0) ? ` · Pendiente <b>${esc(fmtMap(mt.left))}</b>` : ''}</span></div><div class="ledger">${groups[k].map(r => ledgerRow(r, true)).join('')}</div></section>`; }).join('') : `<div style="margin-top:16px">${empty('No hay cobros con estos filtros.')}</div>`);
}

// ---------- ACTIVIDAD (registro de cambios; requiere el SQL v2.5) ----------
const ENT = { plan_deliveries: 'Entrega', plan_invoices: 'Factura', plan_payments: 'Pago', service_plans: 'Plan', plan_periods: 'Periodo', content_approvals: 'Aprobación', brands: 'Marca', clients: 'Cliente' };
const ACT = { insert: 'creó', update: 'modificó', delete: 'eliminó' };
async function loadActivity() {
  try { state.activity = await request('/rest/v1/activity_log?select=*&order=created_at.desc&limit=200'); state.activityError = null; }
  catch (e) { state.activity = []; state.activityError = e.message; }
}
function viewActivity() {
  const h = head('Actividad', 'Quién cambió qué y cuándo (últimos 200 movimientos).');
  if (state.activity === null) return h + empty('Cargando…');
  if (state.activityError) return h + `<div class="alert">No se pudo leer el registro: ${esc(state.activityError)}.<br>Ejecuta el SQL v2.5 en Supabase para activarlo.</div>`;
  return h + `<div class="panel"><div class="list">${state.activity.map(r => {
    const d = r.detail || {}, o = d.new || d.old || {}, name = o.title || o.number || o.name || (o.amount !== undefined ? money(o.amount) : '') || '';
    const changed = r.action === 'update' && d.new && d.old ? Object.keys(d.new).filter(k => k !== 'updated_at' && JSON.stringify(d.new[k]) !== JSON.stringify(d.old[k])).slice(0, 4).join(', ') : '';
    return `<div class="row static"><span class="dot"></span><span class="grow"><b>${esc(ENT[r.entity] || r.entity)} ${esc(ACT[r.action] || r.action)}${name ? ': ' + esc(name) : ''}</b><small>${r.actor_id === state.session?.user?.id ? 'Tú' : 'Otro miembro'} · ${esc(fmtDateTime(r.created_at))}${changed ? ' · cambió: ' + esc(changed) : ''}</small></span></div>`;
  }).join('') || empty('Todavía no hay movimientos registrados.')}</div></div>`;
}

// ---------- MÉTRICAS ----------
const PLATFORM_LABELS = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', google_business: 'Google Maps / Business Profile', website: 'Sitio web', other: 'Otros' };
const METRIC_LABELS = { followers: 'Seguidores', reach: 'Alcance', views: 'Visualizaciones', engagements: 'Interacciones', profile_visits: 'Visitas al perfil', posts: 'Publicaciones', rating: 'Valoración (estrellas)', reviews: 'Reseñas', calls: 'Llamadas', directions: 'Solicitudes de cómo llegar', clicks: 'Clics en web', impressions: 'Impresiones', other: 'Indicador personalizado' };
function metricSpark(data) {
  if (data.length < 2) return '';
  const pts = [...data].sort((a, b) => a.measured_on.localeCompare(b.measured_on)), v = pts.map(p => num(p.value)), lo = Math.min(...v), hi = Math.max(...v), df = Math.max(1e-9, hi - lo);
  const xy = v.map((n, i) => `${(i / (v.length - 1) * 250).toFixed(1)},${(45 - (n - lo) / df * 36).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 250 50" class="metric-spark" role="img" aria-label="Evolución de ${pts.length} mediciones"><polyline points="${xy}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function viewMetrics(b) {
  const admin = isAdmin(), all = fin.metrics.filter(x => x.brand_id === b.id);
  let platform = state.metricPlatform;
  if (!all.some(x => x.platform === platform) && all.length) platform = all[0].platform;
  const rows = all.filter(x => x.platform === platform), keys = [...new Set(rows.map(r => r.metric_key))];
  let h = secHead('Métricas y evolución', 'Punto de partida frente a cada actualización.', `${all.length ? `<button class="muted-btn" data-act="export" data-id="metrics">${ic('download', 16)} CSV</button>` : ''}${admin ? '<button class="primary" data-act="f" data-f="new-metric">+ Registrar</button>' : ''}`);
  h += `<div class="metric-tabs">${Object.entries(PLATFORM_LABELS).map(([k, l]) => `<button data-act="metric-platform" data-id="${k}" class="${k === platform ? 'active' : ''}">${l}${all.some(x => x.platform === k) ? '' : ''}</button>`).join('')}</div>`;
  h += `<div class="panel"><div class="toolbar"><h3 class="section-title" style="margin:0">${esc(PLATFORM_LABELS[platform])} · Antes y ahora</h3><span class="subtle">Datos introducidos por LE STUDIO</span></div>${keys.length ? `<div class="brand-grid">${keys.map(key => {
    const sorted = rows.filter(x => x.metric_key === key).sort((a, c) => a.measured_on.localeCompare(c.measured_on));
    const init = sorted.find(x => x.period_type === 'baseline') || sorted[0], curr = sorted[sorted.length - 1], diff = num(curr.value) - num(init.value);
    const cls = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat', arrow = diff > 0 ? '▲' : diff < 0 ? '▼' : '■', pctTxt = num(init.value) !== 0 ? ` (${diff > 0 ? '+' : ''}${fNum(diff / num(init.value) * 100)}%)` : '';
    return `<div class="brand-card metric-card"><small>${esc(curr.metric_label || key)}</small><strong>${fNum(curr.value)}</strong>${metricSpark(sorted)}<div class="metric-diff ${cls}">${arrow} ${diff > 0 ? '+' : ''}${fNum(diff)}${pctTxt} desde el inicio</div><div class="subtle">Antes: ${fNum(init.value)} · ${fmtDay(init.measured_on)}</div><div class="subtle">Último: ${fmtDay(curr.measured_on)}</div></div>`;
  }).join('')}</div>` : empty('Aún no hay métricas para esta plataforma. LE STUDIO puede introducir la línea base y los resultados mensuales.')}</div>`;
  h += `<section class="panel" style="margin-top:16px"><h3 class="section-title">Historial de mediciones</h3><div class="table-wrap"><table class="data-table stack"><thead><tr><th>Fecha</th><th>Indicador</th><th>Valor</th><th>Tipo</th><th>Fuente</th><th></th></tr></thead><tbody>${[...rows].sort((a, c) => c.measured_on.localeCompare(a.measured_on)).map(x => `<tr><td data-label="Fecha">${fmtDay(x.measured_on)}</td><td data-label="Indicador">${esc(x.metric_label)}</td><td data-label="Valor">${fNum(x.value)}</td><td data-label="Tipo">${pill(x.period_type === 'baseline' ? 'Antes' : x.period_type === 'month' ? 'Mensual' : 'Actualización')}</td><td data-label="Fuente">${esc(x.source || '')}</td><td class="act">${admin ? `<button class="muted-btn" data-act="f" data-f="edit-metric" data-metric="${esc(x.id)}">Editar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6">Sin mediciones.</td></tr>'}</tbody></table></div><p class="footnote">Cifras introducidas manualmente por LE STUDIO. No son estadísticas extraídas en directo de Instagram ni Google.</p></section>`;
  return h;
}

// ============================================================================
// MODALES, FORMULARIOS Y ACCIONES
// ============================================================================
let modalPrev = null;
function closeModal() {
  const root = $('#modal-root');
  if (!root.firstChild) return;
  root.replaceChildren();
  document.body.classList.remove('modal-open');
  modalPrev?.focus?.({ preventScroll: true }); modalPrev = null;
}
function openModal({ title, eyebrow = '', body, onSubmit, submitLabel = 'Guardar', cls = '', extra = '', onOpen }) {
  const root = $('#modal-root');
  if (!root.firstChild) modalPrev = document.activeElement;
  root.innerHTML = `<div class="modal-backdrop" id="mbd"><div class="modal ${cls}" role="dialog" aria-modal="true" aria-labelledby="m-title" tabindex="-1"><div class="grip"></div>${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}<h2 id="m-title">${esc(title)}</h2>${onSubmit ? `<form id="modal-form" autocomplete="off"><div class="modal-grid">${body}</div><p class="form-error" id="form-error" role="alert"></p><div class="modal-actions">${extra}<span class="grow"></span><button type="button" class="muted-btn" data-act="close-modal">Cancelar</button><button type="submit" class="primary">${esc(submitLabel)}</button></div></form>` : body}</div></div>`;
  document.body.classList.add('modal-open');
  $('#mbd').addEventListener('mousedown', e => { if (e.target.id === 'mbd') closeModal(); });
  const form = $('#modal-form');
  if (form) form.onsubmit = async e => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; $('#form-error').textContent = '';
    try { await onSubmit(new FormData(form), form); closeModal(); await refreshData(); if (state.__link) showLinkResult(); else message('Cambios guardados correctamente.'); }
    catch (err) { $('#form-error').textContent = friendly(err); btn.disabled = false; }
  };
  onOpen?.(root);
  const m = root.querySelector('.modal');
  if (matchMedia('(pointer:fine)').matches) (root.querySelector('input:not([type=hidden]):not([type=file]),select,textarea') || m).focus({ preventScroll: true });
  else m.focus({ preventScroll: true });
}
function confirmBox(text, { title = '¿Confirmas?', ok = 'Confirmar', danger = false } = {}) {
  return new Promise(res => {
    const root = $('#confirm-root'), prev = document.activeElement;
    root.innerHTML = `<div class="modal-backdrop top"><div class="modal small" role="alertdialog" aria-modal="true" aria-labelledby="c-title"><h2 id="c-title">${esc(title)}</h2><p class="subtle" style="white-space:pre-line">${esc(text)}</p><div class="modal-actions"><span class="grow"></span><button class="muted-btn" data-c="0">Cancelar</button><button class="primary ${danger ? 'danger-btn' : ''}" data-c="1">${esc(ok)}</button></div></div></div>`;
    const done = v => { root.replaceChildren(); confirmBox.cancel = null; prev?.focus?.({ preventScroll: true }); res(v); };
    root.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => done(b.dataset.c === '1'); });
    root.querySelector('[data-c="1"]').focus();
    confirmBox.cancel = () => done(false);
  });
}
async function refreshData(keep = true) { await hydrate(); lastSync = Date.now(); render({ keepScroll: keep }); }

// ---------- campos ----------
const fld = (name, label, value = '', type = 'text', o = {}) => `<label class="label ${o.full ? 'full-col' : ''}">${esc(label)}<input class="input" name="${name}" type="${type}" value="${esc(value ?? '')}" ${o.req ? 'required' : ''} ${type === 'number' ? `step="${o.step || 'any'}" inputmode="decimal" ${o.min !== undefined ? `min="${o.min}"` : ''}` : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.attrs || ''}></label>`;
const area = (name, label, value = '') => `<label class="label full-col">${esc(label)}<textarea class="input" name="${name}" rows="3">${esc(value ?? '')}</textarea></label>`;
const sel = (name, label, options, selected, o = {}) => `<label class="label ${o.full ? 'full-col' : ''}">${esc(label)}<select name="${name}" class="input" ${o.attrs || ''}>${options.map(([v, t]) => `<option value="${esc(v)}" ${String(selected ?? '') === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const fileFld = (name, label) => `<label class="label full-col">${esc(label)}<input name="${name}" type="file" accept="image/png,image/jpeg,image/webp" class="input"></label>`;

async function uploadPublicImage(file, folder) {
  if (!file || !file.size) return null;
  if (file.size > 5 * 1024 * 1024) throw Error('La imagen debe pesar menos de 5 MB.');
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[file.type];
  if (!ext) throw Error('Formato de imagen no admitido (usa PNG, JPG o WebP).');
  await active();
  const key = `${folder}/${crypto.randomUUID()}.${ext}`;
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/brand-public/${key}`, { method: 'POST', headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + state.session.access_token, 'Content-Type': file.type, 'x-upsert': 'false' }, body: file });
  if (!r.ok) { const d = await r.json().catch(() => ({})); throw Error(d.message || d.error || 'No se pudo subir la imagen. Comprueba el bucket en Supabase.'); }
  return `${SUPABASE_URL}/storage/v1/object/public/brand-public/${key}`;
}
async function uploadInvoiceFile(file, folder) {
  const ext = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[file.type];
  if (!ext) throw Error('Formato no admitido (usa PDF, PNG o JPG).');
  await active();
  const key = `${folder}/${crypto.randomUUID()}.${ext}`;
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/invoice-files/${key}`, { method: 'POST', headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + state.session.access_token, 'Content-Type': file.type, 'x-upsert': 'false' }, body: file });
  if (!r.ok) { const d = await r.json().catch(() => ({})); throw Error(d.message || d.error || 'No se pudo subir el archivo. Ejecuta el SQL 10 en Supabase.'); }
  return `${SUPABASE_URL}/storage/v1/object/public/invoice-files/${key}`;
}

// ---------- notificación de cobro (documento informativo) ----------
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fmtNum = n => new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num(n));
function planDoc(info) {
  const { i, per, plan, cur } = info; if (!plan || !per) return null;
  const [yy, mm] = per.starts_on.split('-').map(Number), month = MONTHS[mm - 1];
  const deliveries = periodDeliveries(per.id).filter(d => d.kind !== 'included' && d.status === 'completed');
  const extras = deliveries.map(d => ({ t: d.title, s: d.notes || lbl(d.kind), v: num(d.unit_price) * num(d.quantity) }));
  // El plan puede haber cambiado desde el cierre: la cuota real sale del subtotal guardado.
  const lines = [{ t: plan.title || 'Plan mensual', s: `Ciclo ${fmtDay(per.starts_on)} – ${fmtDay(per.ends_on)}`, v: num(i.subtotal) - extras.reduce((x, e) => x + e.v, 0) }, ...extras];
  return { info, brand: nameBrand(info.brand), kicker: 'Resumen de servicios', titleHtml: `Servicios de <b>${esc(month)}</b>`, client: plan.billing_name || nameBrand(info.brand), taxId: plan.tax_id, address: plan.billing_address, issued: i.issued_on || String(i.created_at).slice(0, 10), ref: `${month} ${yy}`, lines, subtotal: num(i.subtotal), tax: num(i.tax_amount), taxPct: plan.tax_percent, total: num(i.total_amount), cur, rate: num(i.exchange_rate) > 0 && plan.local_currency ? num(i.exchange_rate) : 0, loc: plan.local_currency || '', methods: plan.payment_methods, note: i.pay_note, files: fin.files.filter(f => f.invoice_id === i.id), payDate: info.pays[0]?.paid_on, manage: `data-act="f" data-f="manage-invoice" data-invoice="${esc(i.id)}"`, title: `${nameBrand(info.brand)} · ${fmtDay(per.starts_on)} – ${fmtDay(per.ends_on)}`, code: info.code };
}
function chargeDoc(info) {
  const { c, cur } = info, b = brandById(c.brand_id) || {}, words = String(c.title).trim().split(/\s+/), last = words.pop();
  const sub = num(c.amount);
  return { info, brand: b.name || 'Proyecto', kicker: 'Cobro de proyecto', titleHtml: `${esc(words.join(' '))}${words.length ? ' ' : ''}<b>${esc(last || '')}</b>`, client: b.billing_name || b.name, taxId: b.tax_id, address: b.billing_address, issued: c.issued_on, ref: b.name || 'Proyecto', lines: [{ t: c.title, s: c.notes || 'Servicio de proyecto', v: sub }], subtotal: sub, tax: sub * num(c.tax_percent) / 100, taxPct: c.tax_percent, total: info.total, cur, rate: num(c.exchange_rate) > 0 && b.local_currency ? num(c.exchange_rate) : 0, loc: b.local_currency || '', methods: b.payment_methods, note: c.pay_note, files: fin.cfiles.filter(f => f.charge_id === c.id), payDate: c.paid_on, manage: `data-act="f" data-f="edit-charge" data-charge="${esc(c.id)}"`, title: `${b.name || 'Proyecto'} · ${c.title}`, code: info.code };
}
function noticeDocOf(id) {
  const i = fin.invoices.find(x => x.id === id); if (i) return planDoc(invoiceInfo(i));
  const c = fin.charges.find(x => x.id === id); return c ? chargeDoc(chargeInfo(c)) : null;
}
function noticeHtml(d) {
  if (!d) return '';
  const { info, cur, rate, loc } = d;
  const dual = v => (rate ? `<small class="n-loc">${esc(loc)} ${fmtNum(v * rate)}</small>` : '');
  const note = d.note || (info.code === 'paid' ? `Recibimos ${money(info.paid, cur)}${d.payDate ? ' el ' + fmtDay(d.payDate) : ''}. ¡Gracias!` : info.code === 'partial' ? `Recibimos ${money(info.paid, cur)}. Falta ${money(info.left, cur)}.` : info.code === 'overdue' ? `Pago atrasado desde el ${fmtDay(info.due)}.${d.methods ? ' Medios de pago: ' + d.methods : ''}` : d.methods ? `Medios de pago: ${d.methods}` : `Vence el ${fmtDay(info.due)}`);
  const tcls = { ok: 'ok', bad: 'bad', warn: 'warn', muted: '' }[info.tone] || '';
  return `<article class="notice" id="notice-sheet"><header class="n-top"><div class="n-logo">LE<br>STUDIO.</div><span class="n-chip">Notificación de cobro</span></header>
<p class="n-kicker">${esc(d.brand)} · ${esc(d.kicker)}</p><h1 class="n-title">${d.titleHtml}</h1>
<div class="n-meta"><div><span>Cliente</span><b>${esc(d.client)}</b></div>${d.taxId ? `<div><span>RIF / NIF</span><b>${esc(d.taxId)}</b></div>` : ''}<div><span>Emitido</span><b>${fmtDay(d.issued)}</b></div><div><span>Referente a</span><b>${esc(d.ref)}</b></div></div>
${d.address ? `<p class="n-addr">${esc(d.address)}</p>` : ''}
<div class="n-lines">${d.lines.map((l, k) => `<div class="n-line"><span class="n-num">${k + 1}</span><div class="n-desc"><b>${esc(l.t)}</b><small>${esc(l.s)}</small></div><div class="n-amt"><b>${money(l.v, cur)}</b>${dual(l.v)}</div></div>`).join('')}</div>
${d.tax > 0.004 ? `<div class="n-sum"><div><span>Subtotal</span><div><b>${money(d.subtotal, cur)}</b>${dual(d.subtotal)}</div></div><div><span>Impuestos ${fNum(d.taxPct)}%</span><div><b>${money(d.tax, cur)}</b>${dual(d.tax)}</div></div></div>` : ''}
<div class="n-total"><span>Total a pagar</span><div><b>${money(d.total, cur)}</b>${dual(d.total)}</div></div>
<div class="n-status"><span class="n-pill ${tcls}">${esc(info.label)}</span><p>${esc(note)}</p></div>
${rate ? `<p class="n-foot-note">Equivalente en ${esc(loc)} calculado a la tasa indicada (${fmtNum(rate)} ${esc(loc)}/${esc(cur)}).</p>` : ''}
<footer class="n-foot"><span>LE STUDIO.</span><span>${d.files.length ? (d.files.length > 1 ? 'Facturas adjuntas' : 'Factura adjunta') : esc(d.brand)}</span><span>Documento informativo · No es factura legal</span></footer></article>`;
}
function openNotice(id) {
  const d = noticeDocOf(id); if (!d) return;
  openModal({
    title: 'Notificación de cobro', eyebrow: d.title, cls: 'wide notice-modal',
    body: noticeHtml(d) + (d.files.length ? `<div class="n-files"><b>Adjuntos</b>${d.files.map(f => `<a class="secondary" href="${esc(safeUrl(f.url))}" target="_blank" rel="noopener">${ic('download', 14)} ${esc(f.name)}</a>`).join('')}</div>` : '')
      + `<div class="modal-actions"><span class="grow"></span>${isAdmin() ? `<button class="muted-btn" ${d.manage}>Gestionar cobro</button>` : ''}<button class="muted-btn" data-act="close-modal">Cerrar</button><button class="primary" data-act="print-notice" data-invoice="${esc(id)}">${ic('download', 16)} Imprimir / PDF</button></div>`
  });
}
function printNotice(id) {
  const d = noticeDocOf(id); if (!d) return;
  const w = window.open('', '_blank');
  if (!w) { message('Permite las ventanas emergentes para imprimir el cobro.', 'bad'); return; }
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Cobro · ${esc(d.title)}</title><link rel="stylesheet" href="${new URL('/notice.css?v=' + VERSION, location.href).href}"></head><body class="notice-page">${noticeHtml(d)}</body></html>`);
  w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 700);
}
async function saveEntity(table, id, vals) {
  const rows = id ? await write(table, 'PATCH', vals, eq('id', id)) : await write(table, 'POST', vals);
  if (!Array.isArray(rows) || rows.length !== 1) throw Error(id ? 'No se actualizó el registro. Revisa los permisos de Supabase.' : 'No se pudo crear el registro.');
  return rows[0];
}
async function deleteRow(table, id, text, title = 'Eliminar') {
  if (!(await confirmBox(text, { title, ok: 'Eliminar', danger: true }))) return false;
  const rows = await write(table, 'DELETE', undefined, eq('id', id));
  if (!Array.isArray(rows) || rows.length !== 1) throw Error('No se pudo eliminar. Comprueba los permisos en Supabase.');
  return true;
}

// ---------- entidades (cliente, marca, referencia, contenido, tarea) ----------
function openEntity(type, id, clientDefault) {
  if (!isAdmin()) return;
  if ((type === 'brand' && !state.clients.length) || (!['brand', 'client'].includes(type) && !state.brands.length)) { message('Primero debes crear el cliente y su marca.', 'bad'); return; }
  const defBrand = state.brand !== 'all' ? state.brand : undefined;
  const brandSel = s0 => sel('brand_id', 'Marca', state.brands.map(b => [b.id, b.name]), s0 || defBrand);
  let x = {}, body = '', title = '', table = '';
  const opt = a => a.map(v => [v, lbl(v)]);
  switch (type) {
    case 'client': x = state.clients.find(v => v.id === id) || {}; title = id ? 'Editar cliente' : 'Nuevo cliente'; table = 'clients';
      body = fld('name', 'Empresa / cliente', x.name, 'text', { req: 1, full: 1 }) + fld('contact_email', 'Correo de contacto', x.contact_email, 'email') + fld('phone', 'Teléfono', x.phone, 'tel') + area('notes', 'Notas internas', x.notes); break;
    case 'brand': x = state.brands.find(v => v.id === id) || {}; title = id ? 'Editar marca' : 'Nueva marca'; table = 'brands';
      body = fld('name', 'Nombre de la marca', x.name, 'text', { req: 1 }) + sel('client_id', 'Cliente / empresa', state.clients.map(c => [c.id, c.name]), x.client_id || clientDefault)
        + fld('logo_url', 'URL del logo (https://)', x.logo_url, 'url') + fileFld('logo_file', 'O sube un logo (PNG, JPG o WebP)')
        + fld('primary_color', 'Color principal', x.primary_color || '#032167', 'text', { ph: '#032167', attrs: 'pattern="#[0-9a-fA-F]{6}" title="Formato #RRGGBB"' }) + fld('secondary_color', 'Color secundario', x.secondary_color, 'text', { ph: '#FB72A5', attrs: 'pattern="#[0-9a-fA-F]{6}" title="Formato #RRGGBB"' })
        + fld('website_url', 'Sitio web', x.website_url, 'url') + fld('instagram_url', 'Instagram', x.instagram_url) + fld('brand_voice', 'Personalidad / tono de marca', x.brand_voice, 'text', { full: 1 }) + area('description', 'Descripción', x.description)
        + (state.v3 ? `<div class="full-col sep"></div>` + sel('kind', 'Tipo de trabajo', [['social', 'Redes sociales · plan mensual'], ['project', 'Proyecto puntual (web, branding…)']], x.kind || 'social', { full: 1 })
          + `<div class="proj-only full-col">` + `<div class="modal-grid" style="padding:0">` + sel('project_status', 'Estado del proyecto', Object.entries(PROJECT_STATUS), x.project_status || 'active') + fld('project_deadline', 'Fecha de entrega', x.project_deadline, 'date') + fld('project_budget', 'Presupuesto acordado', x.project_budget ?? '', 'number', { min: 0 }) + fld('local_currency', 'Moneda local (ej. Bs)', x.local_currency)
          + area('project_brief', 'Brief: qué se va a hacer', x.project_brief) + `<p class="subtle full-col" style="margin:0">Datos para el documento de cobro (opcionales)</p>` + fld('billing_name', 'Razón social', x.billing_name, 'text', { full: 1 }) + fld('tax_id', 'RIF / NIF', x.tax_id) + fld('payment_methods', 'Medios de pago', x.payment_methods) + fld('billing_address', 'Dirección fiscal', x.billing_address, 'text', { full: 1 }) + `</div></div>` : ''); break;
    case 'reference': x = state.refs.find(v => v.id === id) || {}; title = id ? 'Editar referencia' : 'Guardar referencia'; table = 'content_references';
      body = brandSel(x.brand_id) + fld('title', 'Título', x.title, 'text', { req: 1 }) + sel('content_type', 'Formato', opt(['reel', 'story', 'carousel', 'post', 'video', 'other']), x.content_type) + fld('platform', 'Plataforma (Instagram, Pinterest…)', x.platform)
        + fld('reference_url', 'Enlace de referencia', x.reference_url, 'url', { full: 1 }) + fld('image_url', 'URL de la imagen (opcional)', x.image_url, 'url', { full: 1 }) + fileFld('image_file', 'O sube una imagen de referencia') + area('description', 'Descripción', x.description) + area('notes', 'Notas', x.notes); break;
    case 'content': x = state.content.find(v => v.id === id) || {}; title = id ? 'Editar publicación' : 'Nueva publicación'; table = 'content_items';
      body = (x.reference_id && refById(x.reference_id) ? refBox(refById(x.reference_id)) : '') + brandSel(x.brand_id) + fld('title', 'Título', x.title, 'text', { req: 1 }) + area('caption', 'Copy (texto de la publicación)', x.caption)
        + sel('content_type', 'Formato', opt(['post', 'reel', 'story', 'carousel', 'video', 'other']), x.content_type) + sel('platform', 'Plataforma', opt(['instagram', 'facebook', 'tiktok', 'linkedin', 'pinterest', 'other']), x.platform)
        + sel('status', 'Estado', opt(STATUSES), x.status || 'idea') + fld('scheduled_at', 'Fecha y hora de publicación', x.scheduled_at ? localISO(new Date(x.scheduled_at)) + 'T' + new Date(x.scheduled_at).toTimeString().slice(0, 5) : '', 'datetime-local')
        + fld('media_url', 'Imagen / pieza (URL)', x.media_url, 'url', { full: 1 }) + fileFld('media_file', 'O sube la pieza (PNG, JPG o WebP · máx. 5 MB)'); break;
    case 'task': x = state.tasks.find(v => v.id === id) || {}; title = id ? 'Editar tarea' : 'Nueva tarea'; table = 'tasks';
      body = brandSel(x.brand_id) + fld('title', 'Título', x.title, 'text', { req: 1 }) + area('description', 'Descripción', x.description) + sel('priority', 'Prioridad', opt(['low', 'medium', 'high']), x.priority || 'medium') + sel('status', 'Estado', opt(['pending', 'in_progress', 'completed']), x.status || 'pending') + fld('due_date', 'Fecha límite', x.due_date, 'date'); break;
    default: return;
  }
  const extra = (type === 'content' && id ? `<button type="button" class="secondary" data-act="send-approval" data-id="${esc(id)}">Solicitar aprobación</button>` : '')
    + ((type === 'content' || type === 'task') && id ? `<button type="button" class="muted-btn danger" data-act="delete-entity" data-table="${table}" data-id="${esc(id)}">Eliminar</button>` : '');
  openModal({
    title, body, extra, onOpen: type === 'brand' ? root => { const k = root.querySelector('[name=kind]'), box = root.querySelector('.proj-only'); if (!k || !box) return; const sync = () => { box.style.display = k.value === 'project' ? '' : 'none'; if (k.value !== 'project') box.querySelectorAll('input,select,textarea').forEach(el => { el.disabled = true; }); else box.querySelectorAll('input,select,textarea').forEach(el => { el.disabled = false; }); }; k.onchange = sync; sync(); } : undefined,
    onSubmit: async fd => {
      const logoFile = fd.get('logo_file'), imageFile = fd.get('image_file'), mediaFile = fd.get('media_file');
      ['logo_file', 'image_file', 'media_file'].forEach(k => fd.delete(k));
      const vals = Object.fromEntries(fd); Object.keys(vals).forEach(k => { if (vals[k] === '') vals[k] = null; });
      for (const k of ['primary_color', 'secondary_color']) if (vals[k] && !/^#[0-9a-fA-F]{6}$/.test(vals[k])) throw Error('Los colores deben tener formato #RRGGBB.');
      if (table === 'clients' || table === 'brands') vals.organization_id = state.org;
      if (table === 'content_references' && !id) vals.created_by = state.session.user.id;
      if (table === 'content_items' && vals.scheduled_at) vals.scheduled_at = new Date(vals.scheduled_at).toISOString();
      const saved = await saveEntity(table, id, vals);
      if (table === 'brands' && logoFile?.size) await write('brands', 'PATCH', { logo_url: await uploadPublicImage(logoFile, saved.id) }, eq('id', saved.id));
      if (table === 'content_references' && imageFile?.size) await write(table, 'PATCH', { image_url: await uploadPublicImage(imageFile, vals.brand_id) }, eq('id', saved.id));
      if (table === 'content_items' && mediaFile?.size) await write(table, 'PATCH', { media_url: await uploadPublicImage(mediaFile, vals.brand_id) }, eq('id', saved.id));
    }
  });
}

// ---------- aprobaciones ----------
async function submitReview(contentId) {
  if (!isAdmin()) return;
  const post = state.content.find(x => x.id === contentId); if (!post) return;
  if (state.approvals.some(x => x.content_id === contentId && x.status === 'pending')) { message('Ya existe una revisión pendiente de este contenido.'); return; }
  await write('content_approvals', 'POST', { content_id: contentId, organization_id: state.org, status: 'pending', requested_by: state.session.user.id });
  if (['idea', 'production'].includes(post.status)) { try { await write('content_items', 'PATCH', { status: 'review' }, eq('id', contentId)); } catch { /* no crítico */ } }
  closeModal(); await refreshData(); message('Solicitud de aprobación creada.');
}
function openReview(id) {
  const a = state.approvals.find(x => x.id === id), post = state.content.find(x => x.id === a?.content_id);
  if (!a || !post) return;
  const notes = state.feedback.filter(f => f.approval_id === a.id);
  const who = uid => (uid === state.session?.user?.id ? 'Tú' : state.members.some(m => m.user_id === uid && ['owner', 'admin'].includes(m.role)) ? 'LE STUDIO' : 'Cliente');
  const body = `<p class="subtle" style="margin:6px 0 0">${esc(lbl(post.platform))} · ${esc(lbl(post.content_type))}${post.scheduled_at ? ' · ' + esc(fmtDateTime(post.scheduled_at)) : ''} · ${sPill(a.status)}</p>`
    + (post.media_url ? `<img class="review-media" src="${esc(safeUrl(post.media_url))}" alt="Pieza propuesta" referrerpolicy="no-referrer">` : '')
    + `<div class="approval-preview"><div class="eyebrow">TEXTO PROPUESTO</div><p>${esc(post.caption || 'Sin texto adjunto.')}</p></div>`
    + `<div class="review-chat"><b>Comentarios (${notes.length})</b>${notes.map(n => `<div class="comment"><small>${esc(who(n.author_id))} · ${esc(fmtDateTime(n.created_at))}</small><p>${esc(n.body)}</p></div>`).join('') || '<p class="subtle">Todavía no hay comentarios.</p>'}</div>`
    + `<form id="comment-form"><label class="label">${a.status === 'pending' ? 'Comentario o cambios que necesitas' : 'Añadir comentario'}<textarea class="input" name="body" rows="3" placeholder="Escribe aquí…"></textarea></label><p class="form-error" id="review-error" role="alert"></p><div class="modal-actions wrap-actions"><button class="muted-btn" type="button" data-act="close-modal">Cerrar</button><button class="secondary" type="submit">Enviar comentario</button>${a.status === 'pending' ? '<button class="secondary" type="button" data-review="changes_requested">Solicitar cambios</button><button class="primary" type="button" data-review="approved">Aprobar</button>' : ''}</div></form>`;
  openModal({
    title: post.title, eyebrow: `APROBACIÓN · ${nameBrand(post.brand_id)}`, cls: 'review-modal', body,
    onOpen: root => {
      if (isAdmin() && a.status === 'pending') { const bx = document.createElement('button'); bx.type = 'button'; bx.className = 'secondary'; bx.textContent = 'Enviar enlace al cliente'; bx.onclick = () => openShareLink(id); root.querySelector('.modal-actions')?.prepend(bx); }
      const err = m => { $('#review-error').textContent = m; };
      const sendComment = async text => { await write('approval_comments', 'POST', { approval_id: a.id, body: text, author_id: state.session.user.id }); };
      $('#comment-form').onsubmit = async e => { e.preventDefault(); const t = new FormData(e.currentTarget).get('body')?.trim(); if (!t) return; try { await sendComment(t); await hydrate(); openReview(id); } catch (x) { err(friendly(x)); } };
      $$('[data-review]', root).forEach(b => { b.onclick = async () => {
        const decision = b.dataset.review, text = ($('#comment-form textarea').value || '').trim();
        if (decision === 'changes_requested' && !text && !notes.some(n => n.author_id === state.session?.user?.id)) { err('Cuéntanos qué cambios necesitas en el cuadro de comentario.'); return; }
        if (decision === 'approved' && !(await confirmBox('Al aprobar, LE STUDIO podrá programar esta publicación tal como está.', { title: '¿Aprobar la propuesta?', ok: 'Aprobar' }))) return;
        b.disabled = true;
        try { if (text) await sendComment(text); await rpc('decide_approval', { p_approval: id, p_decision: decision }); closeModal(); await refreshData(); message(decision === 'approved' ? 'Propuesta aprobada. ¡Gracias!' : 'Cambios solicitados. Lo revisaremos.'); }
        catch (x) { err(friendly(x)); b.disabled = false; }
      }; });
    }
  });
}

// ---------- invitar cliente ----------
function openInvite(id) {
  const brand = brandById(id); if (!isAdmin() || !brand) return;
  openModal({
    title: `Invitar a ${brand.name}`, eyebrow: 'ACCESO DE CLIENTE', submitLabel: 'Enviar invitación',
    body: `<p class="subtle full-col">La persona verá únicamente las marcas que tenga asignadas.</p>${fld('email', 'Correo del cliente', '', 'email', { req: 1, full: 1 })}`,
    onSubmit: async fd => {
      const email = String(fd.get('email') || '').trim().toLowerCase();
      try { await request('/functions/v1/invite-brand-client', { method: 'POST', body: { email, brand_id: id, organization_id: state.org } }); }
      catch (e) { throw Error(`No se pudo enviar: ${friendly(e)} (verifica que la función Edge «invite-brand-client» esté instalada).`); }
    }
  });
}

// ---------- PLAN / FACTURACIÓN / MÉTRICAS: acciones ----------
const planCtx = () => { const b = currentBrand(), plan = b && brandPlan(b.id), per = plan && selectedPeriod(plan); return { b, plan, per }; };
const finVal = v => { if (v === null || v === '' || v === undefined) return null; const n = Number(v); if (!Number.isFinite(n)) throw Error('Importe inválido'); return n; };

const F = {
  'config-plan': ({ b, plan }) => openModal({
    title: 'Configurar plan de ' + b.name,
    body: fld('title', 'Nombre del plan', plan?.title || 'Plan mensual', 'text', { req: 1 }) + fld('started_on', 'Fecha de inicio', plan?.started_on || localISO(), 'date', { req: 1 }) + sel('currency', 'Moneda', [['EUR', 'EUR (€)'], ['USD', 'USD ($)']], plan?.currency || 'EUR')
      + fld('base_fee', 'Cuota por ciclo (vacío si no está acordada)', plan?.base_fee ?? '', 'number', { min: 0 }) + fld('tax_percent', 'Impuestos (%) · según factura real', plan?.tax_percent ?? 0, 'number', { min: 0 }) + fld('notes', 'Condiciones y notas (visibles para el cliente)', plan?.notes || '', 'text', { full: 1 })
      + (fin.cobros ? `<div class="full-col sep"></div><p class="subtle full-col" style="margin:0">Datos para la notificación de cobro (opcionales)</p>` + fld('billing_name', 'Nombre o razón social del cliente', plan?.billing_name || '', 'text', { full: 1 }) + fld('tax_id', 'RIF / NIF', plan?.tax_id || '') + fld('local_currency', 'Moneda local para equivalente (ej. Bs)', plan?.local_currency || '') + fld('billing_address', 'Dirección fiscal', plan?.billing_address || '', 'text', { full: 1 }) + fld('payment_methods', 'Medios de pago (se muestran en el cobro)', plan?.payment_methods || '', 'text', { full: 1 }) : ''),
    onSubmit: async fd => {
      const v = Object.fromEntries(fd), body = { title: v.title, started_on: v.started_on, currency: v.currency, base_fee: finVal(v.base_fee), tax_percent: num(v.tax_percent), notes: v.notes };
      if (fin.cobros) Object.assign(body, { billing_name: v.billing_name.trim() || null, tax_id: v.tax_id.trim() || null, local_currency: v.local_currency.trim() || null, billing_address: v.billing_address.trim() || null, payment_methods: v.payment_methods.trim() || null });
      if (body.base_fee !== null && body.base_fee < 0) throw Error('La cuota no puede ser negativa.');
      if (plan?.id) await write('service_plans', 'PATCH', body, eq('id', plan.id)); else await write('service_plans', 'POST', { ...body, brand_id: b.id, organization_id: b.organization_id || state.org });
    }
  }),
  'create-period': ({ plan }) => {
    const c = futureCycle(localISO(), plan.started_on);
    openModal({
      title: 'Abrir periodo', body: fld('starts_on', 'Inicio del periodo', c.start, 'date', { req: 1 }) + fld('ends_on', 'Fecha final', c.end, 'date', { req: 1 }),
      onSubmit: async fd => {
        const v = Object.fromEntries(fd); if (v.ends_on < v.starts_on) throw Error('La fecha final debe ser posterior a la inicial.');
        const clash = fin.periods.find(x => x.plan_id === plan.id && x.starts_on <= v.ends_on && x.ends_on >= v.starts_on);
        if (clash) throw Error(`Se solapa con el periodo ${fmtDay(clash.starts_on)} → ${fmtDay(clash.ends_on)}.`);
        const rows = await write('plan_periods', 'POST', { plan_id: plan.id, starts_on: v.starts_on, ends_on: v.ends_on }); state.selPeriod = rows?.[0]?.id || null;
      }
    });
  },
  'edit-period': ({ plan, per }) => openModal({
    title: 'Editar fechas del periodo', eyebrow: `${fmtDay(per.starts_on)} → ${fmtDay(per.ends_on)}`,
    body: fld('starts_on', 'Inicio del periodo', per.starts_on, 'date', { req: 1 }) + fld('ends_on', 'Fecha final', per.ends_on, 'date', { req: 1 }),
    extra: `<button type="button" class="muted-btn danger" data-act="delete-period" data-id="${esc(per.id)}">Eliminar periodo</button>`,
    onSubmit: async fd => {
      const v = Object.fromEntries(fd); if (v.ends_on < v.starts_on) throw Error('La fecha final debe ser posterior a la inicial.');
      const clash = fin.periods.find(x => x.id !== per.id && x.plan_id === plan.id && x.starts_on <= v.ends_on && x.ends_on >= v.starts_on);
      if (clash) throw Error(`Se solapa con el periodo ${fmtDay(clash.starts_on)} → ${fmtDay(clash.ends_on)}.`);
      await write('plan_periods', 'PATCH', { starts_on: v.starts_on, ends_on: v.ends_on }, eq('id', per.id));
    }
  }),
  'new-charge': ctx => F['edit-charge'](ctx, true),
  'edit-charge': ({ b }, isNew, el) => {
    const c = isNew ? null : fin.charges.find(x => x.id === el?.dataset.charge), brand = c ? brandById(c.brand_id) : b;
    if (!brand) return;
    const info = c ? chargeInfo(c) : null, files = c ? fin.cfiles.filter(f => f.charge_id === c.id) : [], curDef = c?.currency || (brandCharges(brand.id)[0]?.currency) || 'EUR';
    openModal({
      title: c ? 'Editar cobro' : 'Nuevo cobro', eyebrow: brand.name,
      extra: c ? `<button type="button" class="muted-btn danger" data-act="delete-charge" data-id="${esc(c.id)}">Eliminar</button>` : '',
      body: fld('title', 'Concepto (ej. Anticipo 50%)', c?.title || '', 'text', { req: 1, full: 1 }) + fld('notes', 'Detalle (aparece bajo el concepto)', c?.notes || '', 'text', { full: 1 })
        + fld('amount', 'Importe sin impuestos', c?.amount ?? '', 'number', { req: 1, min: 0 }) + fld('tax_percent', 'Impuestos (%)', c?.tax_percent ?? 0, 'number', { min: 0 }) + sel('currency', 'Moneda', [['EUR', 'EUR (€)'], ['USD', 'USD ($)']], curDef)
        + fld('issued_on', 'Fecha de emisión', c?.issued_on || localISO(), 'date', { req: 1 }) + fld('due_on', 'Vence (vacío = 5 días tras la emisión)', c?.due_on || '', 'date')
        + `<div class="full-col sep"></div>` + sel('pay_status', 'Estado del cobro', [['pending', 'Pendiente'], ['partial', 'Abonado (pago parcial)'], ['paid', 'Pagado']], info ? (info.code === 'paid' ? 'paid' : info.paid > 0 ? 'partial' : 'pending') : 'pending')
        + fld('paid_amount', 'Recibido hasta ahora', c?.paid_amount ?? 0, 'number', { min: 0 }) + fld('paid_on', 'Fecha del último pago', c?.paid_on || localISO(), 'date') + fld('exchange_rate', `Tasa de cambio ${brand.local_currency ? '(' + brand.local_currency + ' por moneda)' : '(opcional)'}`, c?.exchange_rate ?? '', 'number', { min: 0 })
        + fld('pay_note', 'Nota visible en el cobro', c?.pay_note || '', 'text', { full: 1 }) + sel('status', 'Documento', [['issued', 'Emitido'], ['cancelled', 'Anulado']], c?.status || 'issued')
        + `<div class="full-col sep"></div><b class="full-col" style="font-size:12px">Archivos adjuntos (visibles para el cliente)</b>${files.map(f => `<div class="sum-row full-col"><a href="${esc(safeUrl(f.url))}" target="_blank" rel="noopener">${esc(f.name)}</a><button type="button" class="muted-btn danger" data-act="delete-file" data-table="project_charge_files" data-id="${esc(f.id)}">Quitar</button></div>`).join('')}<label class="label full-col">Añadir factura o archivo (PDF, PNG, JPG · máx. 10 MB)<input name="attach" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" class="input"></label>` + fld('attach_name', 'Nombre del archivo (ej. Factura dominio)', '', 'text', { full: 1 }),
      onOpen: root => {
        const st = root.querySelector('[name=pay_status]'), paid = root.querySelector('[name=paid_amount]'), amt = root.querySelector('[name=amount]'), tax = root.querySelector('[name=tax_percent]');
        const total = () => num(amt.value) * (1 + num(tax.value) / 100);
        st.onchange = () => { if (st.value === 'paid') paid.value = total().toFixed(2); else if (st.value === 'pending') paid.value = 0; };
      },
      onSubmit: async fd => {
        const v = Object.fromEntries(fd), amount = num(v.amount), taxp = num(v.tax_percent), total = amount * (1 + taxp / 100);
        let paid = num(v.paid_amount);
        if (amount < 0) throw Error('El importe no puede ser negativo.');
        if (v.pay_status === 'paid') paid = total; else if (v.pay_status === 'pending') paid = 0;
        else if (!(paid > 0 && paid < total - 0.005)) throw Error('Para «Abonado» indica un importe recibido mayor que cero y menor que el total.');
        const file = fd.get('attach'), hasFile = file && file.size;
        if (hasFile && file.size > 10 * 1024 * 1024) throw Error('El archivo debe pesar menos de 10 MB.');
        const body = { brand_id: brand.id, title: v.title.trim(), notes: v.notes.trim() || null, amount, tax_percent: taxp, currency: v.currency, issued_on: v.issued_on, due_on: v.due_on || null, paid_amount: paid, paid_on: paid > 0 ? v.paid_on || localISO() : null, pay_note: v.pay_note.trim() || null, exchange_rate: v.exchange_rate === '' ? null : num(v.exchange_rate), status: v.status };
        const rows = await write('project_charges', c ? 'PATCH' : 'POST', body, c ? eq('id', c.id) : '');
        const id = c?.id || rows?.[0]?.id;
        if (hasFile && id) await write('project_charge_files', 'POST', { charge_id: id, name: v.attach_name.trim() || file.name, url: await uploadInvoiceFile(file, id) });
      }
    });
  },
  'new-item': ctx => F['edit-item'](ctx, true),
  'edit-item': ({ plan }, isNew, el) => {
    const id = isNew ? null : el?.dataset.item, x = fin.items.find(y => y.id === id) || {};
    openModal({
      title: id ? 'Editar servicio incluido' : 'Añadir servicio incluido',
      body: fld('title', 'Entregable o servicio', x.title || '', 'text', { req: 1, full: 1 }) + fld('category', 'Categoría', x.category || 'social') + fld('target_qty', 'Cantidad comprometida', x.target_qty ?? 1, 'number', { req: 1, min: 0 }) + fld('unit_label', 'Unidad', x.unit_label || 'entregas') + fld('allocation', 'Valor interno asignado (opcional, solo equipo)', x.allocation ?? '', 'number', { min: 0 }),
      onSubmit: async fd => {
        const v = Object.fromEntries(fd), alloc = finVal(v.allocation), body = { plan_id: plan.id, title: v.title, category: v.category, target_qty: num(v.target_qty), unit_label: v.unit_label };
        if (body.target_qty <= 0) throw Error('La cantidad debe ser mayor que cero.');
        if (alloc !== null && alloc < 0) throw Error('El valor asignado no puede ser negativo.');
        if (!id) body.sort_order = fin.items.filter(i => i.plan_id === plan.id).length + 1;
        if (!fin.valuesTable) body.allocation = alloc;
        const rows = await write('service_plan_items', id ? 'PATCH' : 'POST', body, id ? eq('id', id) : '');
        if (fin.valuesTable) {
          const itemId = id || rows?.[0]?.id;
          if (alloc === null) await write('service_plan_item_values', 'DELETE', undefined, eq('item_id', itemId)).catch(() => { });
          else await write('service_plan_item_values', 'POST', { item_id: itemId, allocation: alloc }, 'on_conflict=item_id', 'resolution=merge-duplicates,return=minimal');
        }
      }
    });
  },
  'log-delivery': (ctx, _n, el) => F.delivery(ctx, 'log', el),
  'new-extra': (ctx, _n, el) => F.delivery(ctx, 'extra', el),
  'edit-delivery': (ctx, _n, el) => F.delivery(ctx, 'edit', el),
  delivery: ({ plan, per }, mode, el) => {
    const itemId = el?.dataset.item, deliveryId = el?.dataset.delivery;
    const item = fin.items.find(x => x.id === itemId), d = fin.deliveries.find(x => x.id === deliveryId) || {};
    const included = mode === 'log' || d.kind === 'included';
    const catalog = fin.extras.filter(x => x.plan_id === plan.id && x.active !== false);
    const cat = !included && mode === 'extra' && catalog.length ? sel('catalog_id', 'Tarifa acordada (opcional)', [['', 'Personalizado'], ...catalog.map(x => [x.id, `${x.title} · ${money(x.unit_price, plan.currency)}`])], '', { full: 1 }) : '';
    openModal({
      title: mode === 'edit' ? 'Editar trabajo' : included ? 'Registrar entrega del plan' : 'Registrar extra o ajuste',
      extra: mode === 'edit' ? `<button type="button" class="muted-btn danger" data-act="delete-delivery" data-id="${esc(deliveryId)}">Eliminar</button>` : '',
      body: cat + fld('title', 'Trabajo realizado', d.title || item?.title || '', 'text', { req: 1, full: 1 }) + sel('kind', 'Tipo', [['included', 'Incluido en el plan'], ['extra', 'Extra fuera de plan'], ['adjustment', 'Ajuste pactado (admite importes negativos)']], d.kind || (included ? 'included' : 'extra'))
        + fld('quantity', 'Cantidad', d.quantity || 1, 'number', { req: 1, min: 0 }) + fld('unit_price', 'Precio unitario (extras y ajustes; en ajustes puede ser negativo)', d.unit_price || 0, 'number') + sel('status', 'Estado', [['pending', 'Pendiente'], ['completed', 'Completado'], ['cancelled', 'Cancelado']], d.status || 'completed') + fld('notes', 'Notas', d.notes || '', 'text', { full: 1 }),
      onOpen: root => { const c = root.querySelector('[name=catalog_id]'); if (c) c.onchange = () => { const t = catalog.find(x => x.id === c.value); if (t) { root.querySelector('[name=title]').value = t.title; root.querySelector('[name=unit_price]').value = t.unit_price; root.querySelector('[name=kind]').value = 'extra'; } }; },
      onSubmit: async fd => {
        const v = Object.fromEntries(fd), price = fin.extras.find(x => x.id === v.catalog_id);
        const body = { period_id: per.id, plan_item_id: mode === 'log' ? item?.id || null : d.plan_item_id || null, title: price?.title || v.title, kind: v.kind, quantity: num(v.quantity), unit_price: v.kind === 'included' ? 0 : price ? num(price.unit_price) : num(v.unit_price), status: v.status, completed_at: v.status === 'completed' ? (d.completed_at || new Date().toISOString()) : null, notes: v.notes };
        if (body.quantity <= 0) throw Error('La cantidad debe ser mayor que cero.');
        if (v.kind === 'extra' && body.unit_price < 0) throw Error('Un extra no puede tener precio negativo. Para un descuento usa «Ajuste pactado».');
        await write('plan_deliveries', deliveryId ? 'PATCH' : 'POST', body, deliveryId ? eq('id', deliveryId) : '');
      }
    });
  },
  'new-extra-price': ctx => F['edit-extra-price'](ctx),
  'edit-extra-price': ({ plan }, _n, el) => {
    const cat = fin.extras.find(x => x.id === el?.dataset.catalog) || {};
    openModal({
      title: cat.id ? 'Editar tarifa de extra' : 'Nueva tarifa de extra', body: fld('title', 'Nombre del extra', cat.title || '', 'text', { req: 1, full: 1 }) + fld('unit_price', 'Precio unitario', cat.unit_price ?? 0, 'number', { req: 1, min: 0 }) + fld('unit_label', 'Unidad', cat.unit_label || 'unidad'),
      onSubmit: async fd => { const v = Object.fromEntries(fd); await write('service_plan_extras', cat.id ? 'PATCH' : 'POST', { plan_id: plan.id, title: v.title, unit_price: num(v.unit_price), unit_label: v.unit_label }, cat.id ? eq('id', cat.id) : ''); }
    });
  },
  'close-period': async ({ plan, per }) => {
    if (plan.base_fee === null) { message('Define la cuota del plan antes de cerrar el periodo.', 'bad'); return; }
    const c = costSnapshot(plan, per);
    if (!(await confirmBox(`Periodo ${fmtDay(per.starts_on)} → ${fmtDay(per.ends_on)}\nTotal estimado: ${money(c.total, plan.currency)}\n\nSe generará la notificación de cobro (el importe definitivo lo calcula el servidor), vencerá a los 5 días y los trabajos quedarán bloqueados.`, { title: '¿Cerrar el periodo?', ok: 'Cerrar periodo' }))) return;
    await rpc('close_plan_period', { p_period: per.id });
    await hydrate(); state.page = 'workspace'; state.section = 'billing'; render();
    const inv = linkedInvoice(per.id), diff = inv && Math.abs(num(inv.total_amount) - num(c.total)) > 0.005;
    if (inv) openNotice(inv.id);
    message(diff ? `Periodo cerrado. El servidor calculó ${money(inv.total_amount, plan.currency)} (estimado ${money(c.total, plan.currency)}). Revísalo.` : 'Periodo cerrado. Cobro generado.', diff ? 'bad' : '');
  },
  'manage-invoice': (_c, _n, el) => {
    const invoice = fin.invoices.find(x => x.id === el?.dataset.invoice); if (!invoice) return;
    const info = invoiceInfo(invoice), cur = info.cur, files = fin.files.filter(f => f.invoice_id === invoice.id);
    openModal({
      title: 'Cobro del periodo', eyebrow: `${nameBrand(info.brand)} · ${fmtDay(info.per?.starts_on)} – ${fmtDay(info.per?.ends_on)}`,
      body: `<p class="subtle full-col" style="margin:0">Total ${money(info.total, cur)} · Recibido ${money(info.paid, cur)} · Falta ${money(info.left, cur)} · ${pill(info.label, info.tone)}</p>`
        + sel('pay_status', 'Estado del cobro', [['pending', 'Pendiente'], ['partial', 'Abonado (pago parcial)'], ['paid', 'Pagado']], info.code === 'paid' ? 'paid' : info.paid > 0 ? 'partial' : 'pending', { full: 1 })
        + fld('payment', 'Importe recibido ahora (vacío = lo que falte, si lo marcas Pagado)', '', 'number', { min: 0 }) + fld('paid_on', 'Fecha del pago', localISO(), 'date') + fld('method', 'Medio de pago', 'Transferencia', 'text', { full: 1 })
        + fld('pay_note', 'Nota visible en el cobro (ej. «Recibimos 540 € el 11 de noviembre»)', invoice.pay_note || '', 'text', { full: 1 })
        + (info.pays.length ? `<div class="full-col"><b style="font-size:12px">Pagos registrados</b>${info.pays.map(p => `<div class="sum-row"><span>${fmtDay(p.paid_on)} · ${esc(p.method || '')}</span><b>${money(p.amount, cur)} <button type="button" class="muted-btn danger" data-act="delete-payment" data-id="${esc(p.id)}">Quitar</button></b></div>`).join('')}</div>` : '')
        + `<div class="full-col sep"></div>` + fld('due_on', 'Vence (por defecto 5 días tras el cierre)', info.due || '', 'date') + fld('exchange_rate', fin.cobros ? `Tasa de cambio ${info.plan?.local_currency ? '(' + info.plan.local_currency + ' por ' + cur + ')' : '(opcional)'}` : 'Tasa de cambio', invoice.exchange_rate ?? '', 'number', { min: 0 })
        + fld('number', 'Referencia del documento', invoice.number || '') + sel('status', 'Estado del documento', [['issued', 'Emitido'], ['draft', 'Borrador'], ['cancelled', 'Anulado']], invoice.status)
        + (fin.cobros ? `<div class="full-col sep"></div><b class="full-col" style="font-size:12px">Archivos adjuntos (visibles para el cliente)</b>${files.map(f => `<div class="sum-row full-col"><a href="${esc(safeUrl(f.url))}" target="_blank" rel="noopener">${esc(f.name)}</a><button type="button" class="muted-btn danger" data-act="delete-file" data-id="${esc(f.id)}">Quitar</button></div>`).join('')}` + `<label class="label full-col">Añadir factura o archivo (PDF, PNG, JPG · máx. 10 MB)<input name="attach" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" class="input"></label>` + fld('attach_name', 'Nombre del archivo (ej. Factura dominios)', '', 'text', { full: 1 }) : ''),
      onSubmit: async fd => {
        const v = Object.fromEntries(fd), st = v.pay_status, typed = v.payment === '' ? null : num(v.payment);
        let pay = typed;
        if (st === 'paid') { if (pay === null) pay = info.left; }
        else if (st === 'partial') { if (!pay) throw Error('Para «Abonado» indica el importe recibido.'); }
        else pay = null;
        if (pay !== null && pay <= 0 && st !== 'paid') throw Error('El importe recibido debe ser mayor que cero.');
        if (st === 'partial' && pay >= info.left - 0.005) throw Error('El abono cubre todo lo pendiente: márcalo como Pagado.');
        if (v.status !== 'issued' && pay) throw Error('Marca el documento como emitido antes de registrar pagos.');
        const file = fd.get('attach'), hasFile = file && file.size;
        if (hasFile && file.size > 10 * 1024 * 1024) throw Error('El archivo debe pesar menos de 10 MB.');
        const body = { number: v.number.trim() || null, status: v.status, due_on: v.due_on || null, pay_note: v.pay_note.trim() || null };
        if (fin.cobros) body.exchange_rate = v.exchange_rate === '' ? null : num(v.exchange_rate);
        const fileUrl = hasFile ? await uploadInvoiceFile(file, invoice.id) : null;
        await write('plan_invoices', 'PATCH', body, eq('id', invoice.id));
        if (pay && pay > 0) await write('plan_payments', 'POST', { invoice_id: invoice.id, amount: pay, paid_on: v.paid_on, method: v.method });
        if (fileUrl) await write('plan_invoice_files', 'POST', { invoice_id: invoice.id, name: v.attach_name.trim() || file.name, url: fileUrl });
      }
    });
  },
  'new-metric': ctx => F['edit-metric'](ctx),
  'edit-metric': ({ b }, _n, el) => {
    const m = fin.metrics.find(x => x.id === el?.dataset.metric) || {};
    openModal({
      title: m.id ? 'Editar medición' : 'Registrar métrica', extra: m.id ? `<button type="button" class="muted-btn danger" data-act="delete-metric" data-id="${esc(m.id)}">Eliminar</button>` : '',
      body: sel('platform', 'Plataforma', Object.entries(PLATFORM_LABELS), m.platform || state.metricPlatform) + sel('metric_key', 'Indicador', Object.entries(METRIC_LABELS), m.metric_key || 'followers') + fld('metric_label', 'Nombre visible de la métrica', m.metric_label || 'Seguidores', 'text', { req: 1, full: 1 })
        + fld('value', 'Valor numérico', m.value ?? '', 'number', { req: 1 }) + fld('measured_on', 'Fecha de medición', m.measured_on || localISO(), 'date', { req: 1 }) + sel('period_type', 'Tipo de medición', [['baseline', 'Antes · Inicio'], ['month', 'Cierre mensual'], ['snapshot', 'Actualización']], m.period_type || 'month') + fld('source', 'Fuente de la cifra', m.source || 'manual') + fld('notes', 'Notas / contexto', m.notes || '', 'text', { full: 1 }),
      onOpen: root => { const k = root.querySelector('[name=metric_key]'), l = root.querySelector('[name=metric_label]'); if (k && !m.id) k.onchange = () => { l.value = METRIC_LABELS[k.value] || l.value; }; },
      onSubmit: async fd => {
        const v = Object.fromEntries(fd), body = { brand_id: b.id, platform: v.platform, metric_key: v.metric_key, metric_label: v.metric_label, value: Number(v.value), measured_on: v.measured_on, period_type: v.period_type, source: v.source, notes: v.notes };
        if (!Number.isFinite(body.value)) throw Error('Valor inválido.');
        await write('brand_metrics', m.id ? 'PATCH' : 'POST', body, m.id ? eq('id', m.id) : ''); state.metricPlatform = v.platform;
      }
    });
  }
};

// ---------- exportaciones ----------
function downloadCSV(name, rows) {
  const q = v => { if (typeof v === 'number') return String(v).replace('.', ','); let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const url = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function exportData(kind) {
  const b = currentBrand(), slug = s => String(s || 'marca').toLowerCase().replace(/[^a-z0-9]+/g, '-'), day = localISO();
  if (kind === 'metrics' && b) return downloadCSV(`metricas-${slug(b.name)}-${day}.csv`, [['Plataforma', 'Indicador', 'Valor', 'Fecha', 'Tipo', 'Fuente'], ...fin.metrics.filter(x => x.brand_id === b.id).sort((a, c) => a.measured_on.localeCompare(c.measured_on)).map(x => [PLATFORM_LABELS[x.platform] || x.platform, x.metric_label, num(x.value), x.measured_on, x.period_type, x.source || ''])]);
  if (kind === 'finance') return downloadCSV(`finanzas-${day}.csv`, [['Marca', 'Tipo', 'Concepto', 'Fecha', 'Estado', 'Total', 'Cobrado', 'Pendiente', 'Moneda', 'Vence'], ...financeRows().map(r => [nameBrand(r.brand), r.kind === 'plan' ? 'Plan mensual' : 'Proyecto', r.title, r.date, r.label, num(r.total), num(Math.min(r.paid, r.total)), r.issued ? num(r.left) : 0, r.cur, r.due || ''])]);
  const infos = fin.invoices.map(invoiceInfo).filter(x => x.plan && x.brand === b?.id);
  downloadCSV(`facturacion-${slug(b?.name)}-${day}.csv`, [['Marca', 'Periodo inicio', 'Periodo fin', 'Documento', 'Estado emisión', 'Estado cobro', 'Total', 'Pagado', 'Pendiente', 'Moneda', 'Vencimiento'], ...infos.map(x => [nameBrand(x.brand), x.per?.starts_on, x.per?.ends_on, x.i.number || '', x.i.status, x.label, num(x.total), num(x.paid), x.i.status === 'issued' ? num(x.left) : 0, x.cur, x.due || ''])]);
}
function printReport() {
  const { b, plan, per } = planCtx();
  if (!b || !plan || !per) { message('No hay un periodo para generar el informe.', 'bad'); return; }
  const cur = plan.currency || 'EUR', progress = planProgress(plan, per), c = costSnapshot(plan, per), lines = periodDeliveries(per.id).filter(x => x.kind !== 'included' && x.status === 'completed');
  const mets = fin.metrics.filter(x => x.brand_id === b.id), groups = {};
  mets.forEach(m => { (groups[m.platform + '|' + m.metric_key] ||= []).push(m); });
  const mrows = Object.values(groups).map(g => { g.sort((a, z) => a.measured_on.localeCompare(z.measured_on)); const i = g.find(x => x.period_type === 'baseline') || g[0], l = g[g.length - 1], d = num(l.value) - num(i.value); return `<tr><td>${esc(PLATFORM_LABELS[l.platform] || l.platform)}</td><td>${esc(l.metric_label)}</td><td>${fNum(i.value)}</td><td>${fNum(l.value)}</td><td>${d > 0 ? '+' : ''}${fNum(d)}</td></tr>`; }).join('');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe · ${esc(b.name)}</title><style>
body{font:14px/1.5 -apple-system,Segoe UI,Arial,sans-serif;color:#17223c;max-width:780px;margin:30px auto;padding:0 22px}h1{font-size:26px;margin:4px 0 2px;letter-spacing:-.03em}h2{font-size:15px;margin:26px 0 8px;border-bottom:2px solid #032167;padding-bottom:4px;color:#032167}.k{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#7b8bad;font-weight:700}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:7px 8px;border-bottom:1px solid #e4e8f0;font-size:13px}th{font-size:11px;color:#7b8bad}.bar{height:7px;background:#e9edf5;border-radius:9px;overflow:hidden}.bar i{display:block;height:100%;background:#032167}.tot{font-weight:700;font-size:15px}.f{margin-top:30px;font-size:11px;color:#8e9aaa}@media print{body{margin:0}}</style></head><body>
<div class="k">LE STUDIO · Informe del periodo</div><h1>${esc(b.name)}</h1><div>${esc(plan.title)} · ${fmtDay(per.starts_on)} – ${fmtDay(per.ends_on)}</div>
<h2>Entregables</h2><table><tr><th>Servicio</th><th>Hecho / acordado</th><th style="width:30%">Avance</th></tr>${progress.map(x => `<tr><td>${esc(x.title)}</td><td>${fNum(x.completed)} / ${fNum(x.target_qty)} ${esc(x.unit_label)}</td><td><div class="bar"><i style="width:${Math.round(x.ratio * 100)}%"></i></div></td></tr>`).join('') || '<tr><td colspan="3">Sin servicios definidos.</td></tr>'}</table>
${lines.length ? `<h2>Extras y ajustes</h2><table>${lines.map(d => `<tr><td>${esc(d.title)}</td><td>${esc(lbl(d.kind))}</td><td>${fNum(d.quantity)}</td><td>${money(num(d.unit_price) * num(d.quantity), cur)}</td></tr>`).join('')}</table>` : ''}
<h2>Balance</h2><table><tr><td>Cuota del plan</td><td>${c.base === null ? 'Por definir' : money(c.base, cur)}</td></tr><tr><td>Extras</td><td>${money(c.ext, cur)}</td></tr><tr><td>Ajustes</td><td>${money(c.adjust, cur)}</td></tr>${c.subtotal === null ? '' : `<tr><td>Impuestos (${fNum(plan.tax_percent)}%)</td><td>${money(c.tax, cur)}</td></tr>`}<tr class="tot"><td>Total estimado</td><td>${c.total === null ? 'Por definir' : money(c.total, cur)}</td></tr></table>
${mrows ? `<h2>Métricas: antes y ahora</h2><table><tr><th>Plataforma</th><th>Indicador</th><th>Inicio</th><th>Último</th><th>Cambio</th></tr>${mrows}</table>` : ''}
<div class="f">Cifras de métricas introducidas manualmente por LE STUDIO. Este documento es un resumen informativo y no sustituye a una factura. Generado el ${fmtDay(localISO())}.</div></body></html>`;
  const w = window.open('', '_blank');
  if (!w) { message('Permite las ventanas emergentes para ver el informe.', 'bad'); return; }
  w.document.write(html); w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 400);
}

// ---------- menú «Más» ----------
function openMore() {
  const items = navModel().filter(n => !n.tab);
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;
  openModal({
    title: 'Más', cls: 'sheet-only',
    body: `<div class="list">${items.map(n => `<button class="row" data-act="nav" data-page="${n.page}" ${n.section ? `data-section="${n.section}"` : ''}><span class="ico">${ic(n.icon)}</span><span class="grow"><b>${esc(n.long || n.label)}</b></span><span class="row-go">${ic('chevron', 18)}</span></button>`).join('')}${installPrompt ? `<button class="row" data-act="install"><span class="ico">${ic('install')}</span><span class="grow"><b>Instalar como app</b><small>Acceso directo en tu pantalla de inicio</small></span></button>` : ''}<button class="row" data-act="theme"><span class="ico">${ic(themePref() === 'dark' ? 'moon' : 'sun')}</span><span class="grow"><b>Tema</b><small>${({ auto: 'Automático', light: 'Claro', dark: 'Oscuro' })[themePref()]} · toca para cambiar</small></span></button>${ios ? `<div class="row static"><span class="ico">${ic('install')}</span><span class="grow"><b>Instalar en iPhone</b><small>Compartir → «Añadir a pantalla de inicio»</small></span></div>` : ''}<button class="row" data-act="logout"><span class="ico">${ic('logout')}</span><span class="grow"><b>Cerrar sesión</b><small>${esc(state.session?.user?.email || '')}</small></span></button></div><p class="footnote" style="text-align:center">Social OS v${VERSION}</p>`
  });
}

// ---------- navegación ----------
function pushUrl() { const h = `#/${state.page}/${state.section}/${state.brand}`; if (location.hash !== h) history.pushState(null, '', h); }
function applyHash() {
  const m = location.hash.match(/^#\/([a-z]+)\/([a-z]+)\/([\w-]+)$/); if (!m) return false;
  const [, page, section, brand] = m;
  if (!['home', 'clients', 'brands', 'workspace', 'references', 'calendar', 'tasks', 'approvals', 'finance', 'activity'].includes(page)) return false;
  state.page = page; state.section = section; state.brand = brand === 'all' || brandById(brand) ? brand : 'all';
  return true;
}
function go(page, section, brand) {
  if (brand !== undefined) state.brand = brand;
  state.page = page;
  if (page === 'home') state.brand = 'all';
  if (section) state.section = section; else if (page === 'workspace') state.section = 'overview';
  closeModal(); pushUrl(); render();
  if (page === 'activity') loadActivity().then(() => { if (state.page === 'activity') render({ keepScroll: true }); });
}

// ---------- tabla de acciones (delegación de eventos) ----------
const ACTIONS = {
  noop: () => { },
  nav: el => go(el.dataset.page, el.dataset.section),
  focus: el => go('workspace', el.dataset.section || 'overview', el.dataset.brand),
  section: el => { closeModal(); state.section = el.dataset.id; pushUrl(); render(); },
  'quick-menu': () => openModal({ title: 'Crear', cls: 'sheet-only', body: `<div class="list">${[['task', 'Tarea', 'Algo por hacer, con fecha y prioridad'], ['note', 'Nota rápida', 'Apúntalo antes de que se te olvide'], ['content', 'Publicación', 'Idea o pieza para el calendario'], ['charge', 'Cobro de proyecto', 'Anticipo, entrega final…'], ['brand', 'Cliente o proyecto nuevo', 'Redes mensuales o trabajo puntual']].map(([t, n, d]) => `<button class="row" data-act="${t === 'note' ? 'note-modal' : t === 'charge' ? 'pick-project' : t === 'brand' ? 'new-space' : 'modal'}" data-type="${t}"><span class="grow"><b>${n}</b><small>${d}</small></span><span class="row-go">${ic('chevron', 18)}</span></button>`).join('')}</div>` }),
  'new-space': () => { closeModal(); if (!state.clients.length) openEntity('client'); else openEntity('brand'); },
  'note-modal': () => { if (!state.v3) { message('Ejecuta primero el SQL 11 en Supabase.', 'bad'); return; } openModal({ title: 'Nota rápida', body: area('body', 'Nota', '') + sel('brand_id', 'Marca o proyecto (opcional)', [['', 'Sin marca'], ...state.brands.map(b => [b.id, b.name])], state.brand !== 'all' ? state.brand : '', { full: 1 }), submitLabel: 'Guardar', onSubmit: async fd => { const v = Object.fromEntries(fd); if (!v.body.trim()) throw Error('Escribe la nota.'); await write('notes', 'POST', { organization_id: state.org, brand_id: v.brand_id || null, body: v.body.trim() }); } }); },
  'pick-project': () => {
    const ps = state.brands.filter(isProject);
    if (!state.v3) { message('Ejecuta primero el SQL 11 en Supabase.', 'bad'); return; }
    if (!ps.length) { message('Aún no tienes proyectos. Crea un cliente o proyecto nuevo.', 'bad'); return; }
    openModal({ title: '¿De qué proyecto es el cobro?', cls: 'sheet-only', body: `<div class="list">${ps.map(b => `<button class="row" data-act="charge-for" data-id="${esc(b.id)}"><span class="grow"><b>${esc(b.name)}</b><small>${esc(state.clients.find(c => c.id === b.client_id)?.name || '')}</small></span><span class="row-go">${ic('chevron', 18)}</span></button>`).join('')}</div>` });
  },
  'charge-for': el => { closeModal(); F['edit-charge']({ b: brandById(el.dataset.id) }, true); },
  'tabs-more': () => { const b = currentBrand(), proj = isProject(b), all = { references: ['Referencias', 'image'], tasks: ['Tareas', 'list'], notes: ['Notas', 'content'], identity: ['Identidad de marca', 'layers'] }, ids = proj ? ['identity'] : ['references', 'tasks', 'notes', 'identity']; openModal({ title: 'Más', cls: 'sheet-only', body: `<div class="list">${ids.map(id => `<button class="row" data-act="section" data-id="${id}"><span class="ico">${ic(all[id][1])}</span><span class="grow"><b>${all[id][0]}</b></span><span class="row-go">${ic('chevron', 18)}</span></button>`).join('')}</div>` }); },
  'new-menu': () => openModal({ title: 'Crear', cls: 'sheet-only', body: `<div class="list">${[['content', 'Publicación', 'Idea o pieza para el calendario'], ['task', 'Tarea', 'Algo por hacer para esta marca'], ['reference', 'Referencia', 'Inspiración visual'], ['metric', 'Métrica', 'Registrar una medición']].map(([t, n, d]) => `<button class="row" ${t === 'metric' ? 'data-act="f" data-f="new-metric"' : `data-act="modal" data-type="${t}"`}><span class="grow"><b>${n}</b><small>${d}</small></span><span class="row-go">${ic('chevron', 18)}</span></button>`).join('')}</div>` }),
  more: () => openMore(),
  search: () => openSearch(),
  'copy-link': async el => { try { await navigator.clipboard.writeText(el.dataset.url); message('Enlace copiado.'); } catch { $('#link-url')?.select(); message('Selecciónalo y cópialo (Ctrl/Cmd+C).'); } },
  theme: () => cycleTheme(),
  'close-modal': () => closeModal(),
  modal: el => openEntity(el.dataset.type, el.dataset.id, el.dataset.client),
  invite: el => openInvite(el.dataset.id),
  'open-approval': el => openReview(el.dataset.id),
  'send-approval': el => submitReview(el.dataset.id),
  'open-content': el => {
    const id = el.dataset.id;
    if (isAdmin()) return openEntity('content', id);
    const a = state.approvals.find(x => x.content_id === id && x.status === 'pending') || state.approvals.find(x => x.content_id === id);
    if (a) openReview(a.id); else { const post = state.content.find(x => x.id === id); if (post) openModal({ title: post.title, eyebrow: nameBrand(post.brand_id), body: `<p class="subtle">${esc(lbl(post.platform))} · ${sPill(post.status)}${post.scheduled_at ? ' · ' + esc(fmtDateTime(post.scheduled_at)) : ''}</p>${post.media_url ? `<img class="review-media" src="${esc(safeUrl(post.media_url))}" alt="" referrerpolicy="no-referrer">` : ''}<div class="approval-preview"><p>${esc(post.caption || 'Sin texto.')}</p></div><div class="modal-actions"><span class="grow"></span><button class="primary" data-act="close-modal">Cerrar</button></div>` }); }
  },
  'cal-day': el => {
    const d = el.dataset.date, has = byBrand(state.content).some(x => x.scheduled_at && localDay(x.scheduled_at) === d);
    if (has && matchMedia('(max-width:860px)').matches) openDay(d); else openPlanner({ date: d });
  },
  'cal-more': el => openDay(el.dataset.date),
  'cal-add': el => openPlanner({ date: el.dataset.date || '' }),
  'ref-plan': el => openPlanner({ refId: el.dataset.id }),
  month: el => {
    const d = Number(el.dataset.id), v = state.calView, c = state.month;
    state.month = d === 0 ? new Date() : v === 'day' ? new Date(c.getFullYear(), c.getMonth(), c.getDate() + d) : v === 'week' ? new Date(c.getFullYear(), c.getMonth(), c.getDate() + 7 * d) : v === 'year' ? new Date(c.getFullYear() + d, c.getMonth(), 1) : new Date(c.getFullYear(), c.getMonth() + d, 1);
    render({ keepScroll: true });
  },
  'cal-view': el => { state.calView = el.dataset.id; render({ keepScroll: true }); },
  'cal-goto': el => { state.month = new Date(el.dataset.date + 'T12:00:00'); state.calView = el.dataset.view; render({ keepScroll: true }); },
  'cal-brand': el => { const id = el.dataset.id; if (state.calHidden.has(id)) state.calHidden.delete(id); else state.calHidden.add(id); render({ keepScroll: true }); },
  'cal-brand-all': () => { state.calHidden.clear(); render({ keepScroll: true }); },
  'content-view': el => { state.contentView = el.dataset.id; render({ keepScroll: true }); },
  'metric-platform': el => { state.metricPlatform = el.dataset.id; render({ keepScroll: true }); },
  'delete-entity': async el => {
    const t = el.dataset.table, isC = t === 'content_items';
    try { if (await deleteRow(t, el.dataset.id, isC ? 'Se eliminará esta publicación y sus comentarios. No se puede deshacer.' : 'Se eliminará esta tarea.', isC ? '¿Eliminar la publicación?' : '¿Eliminar la tarea?')) { closeModal(); await refreshData(); message(isC ? 'Publicación eliminada.' : 'Tarea eliminada.'); } }
    catch (e) { message(/permis|policy|violat|foreign/i.test(e.message) ? 'No se pudo eliminar: falta ejecutar el SQL 07 en Supabase (permiso de borrado).' : friendly(e), 'bad'); }
  },
  'delete-ref': async el => { if (await deleteRow('content_references', el.dataset.id, 'Esta acción no se puede deshacer.', '¿Eliminar la referencia?')) { await refreshData(); message('Referencia eliminada.'); } },
  'delete-delivery': async el => { if (await deleteRow('plan_deliveries', el.dataset.id, 'Se quitará este trabajo del periodo.', '¿Eliminar el trabajo?')) { closeModal(); await refreshData(); message('Trabajo eliminado.'); } },
  'delete-period': async el => { if (await deleteRow('plan_periods', el.dataset.id, 'Se eliminará el periodo y sus trabajos registrados. No se puede deshacer.', '¿Eliminar el periodo?')) { state.selPeriod = null; closeModal(); await refreshData(); message('Periodo eliminado.'); } },
  'delete-payment': async el => { if (await deleteRow('plan_payments', el.dataset.id, 'Se quitará este pago del cobro.', '¿Quitar el pago?')) { closeModal(); await refreshData(); message('Pago eliminado.'); } },
  'delete-charge': async el => { if (await deleteRow('project_charges', el.dataset.id, 'Se eliminará este cobro y sus adjuntos. No se puede deshacer.', '¿Eliminar el cobro?')) { closeModal(); await refreshData(); message('Cobro eliminado.'); } },
  'task-toggle': async el => { const t = state.tasks.find(x => x.id === el.dataset.id); if (!t) return; const done = t.status !== 'completed'; await write('tasks', 'PATCH', { status: done ? 'completed' : 'pending' }, eq('id', t.id)); await refreshData(); message(done ? 'Tarea hecha ✓' : 'Tarea reabierta.'); },
  'ff-range': el => { const n = new Date(), y = n.getFullYear(), m = n.getMonth(), iso = d => localISO(d), id = el.dataset.id; state.ff.from = id === 'month' ? iso(new Date(y, m, 1)) : id === 'last' ? iso(new Date(y, m - 1, 1)) : id === 'year' ? `${y}-01-01` : ''; state.ff.to = id === 'month' ? iso(new Date(y, m + 1, 0)) : id === 'last' ? iso(new Date(y, m, 0)) : id === 'year' ? `${y}-12-31` : ''; render({ keepScroll: true }); },
  'tf-more': (el, e) => { e.preventDefault(); state.tfOpen = !state.tfOpen; render({ keepScroll: true }); },
  'tf-status': el => { state.tf.status = el.dataset.id; render({ keepScroll: true }); },
  'quick-task': async () => { const title = $('#qt-title')?.value.trim(), brand = $('#qt-brand')?.value; if (!title) { message('Escribe qué hay que hacer.', 'bad'); return; } if (!brand) { message('Elige una marca.', 'bad'); return; } await write('tasks', 'POST', { brand_id: brand, title, priority: 'medium', status: 'pending', due_date: $('#qt-date')?.value || null }); await refreshData(); message('Tarea añadida.'); },
  'note-add': async () => { const body = $('#note-body')?.value.trim(); if (!body) { message('Escribe la nota.', 'bad'); return; } await write('notes', 'POST', { organization_id: state.org, brand_id: $('#note-brand')?.value || null, body }); await refreshData(); message('Nota guardada.'); },
  'note-pin': async el => { const n = state.notes.find(x => x.id === el.dataset.id); if (!n) return; await write('notes', 'PATCH', { pinned: !n.pinned }, eq('id', n.id)); await refreshData(); },
  'note-del': async el => { if (await deleteRow('notes', el.dataset.id, 'Se borrará esta nota.', '¿Eliminar la nota?')) { await refreshData(); message('Nota eliminada.'); } },
  'delete-file': async el => { if (await deleteRow(el.dataset.table || 'plan_invoice_files', el.dataset.id, 'Se quitará el adjunto del cobro.', '¿Quitar el archivo?')) { closeModal(); await refreshData(); message('Archivo quitado.'); } },
  notice: el => openNotice(el.dataset.invoice || el.dataset.charge),
  'print-notice': el => printNotice(el.dataset.invoice || el.dataset.charge),
  'delete-metric': async el => { if (await deleteRow('brand_metrics', el.dataset.id, 'Se borrará esta medición del historial.', '¿Eliminar la medición?')) { closeModal(); await refreshData(); message('Medición eliminada.'); } },
  f: async el => {
    if (!isAdmin()) { message('Acceso de solo lectura para clientes.'); return; }
    const ctx = planCtx(), name = el.dataset.f, fn = F[name];
    if (!fn) return;
    if (name === 'manage-invoice') return fn(ctx, false, el);
    if (name === 'new-charge' || name === 'edit-charge') { if (name === 'new-charge' && !ctx.b) { message('Abre primero un proyecto.', 'bad'); return; } return fn(ctx, name === 'new-charge', el); }
    if (!ctx.b) { message('Abre primero una marca.', 'bad'); return; }
    if (name === 'config-plan') return fn(ctx, false, el);
    if (name === 'new-metric' || name === 'edit-metric') return fn(ctx, false, el);
    if (!ctx.plan) { message('Configura primero el plan de esta marca.', 'bad'); return; }
    if (['create-period', 'new-item', 'edit-item', 'new-extra-price', 'edit-extra-price'].includes(name)) return fn(ctx, name === 'new-item', el);
    if (!ctx.per) { message('Abre primero un periodo del plan.', 'bad'); return; }
    if (ctx.per.status === 'closed') { message('Este periodo está cerrado y no puede modificarse.', 'bad'); return; }
    return fn(ctx, name === 'new-extra' ? 'extra' : name === 'log-delivery' ? 'log' : 'edit', el);
  },
  export: el => exportData(el.dataset.id),
  report: () => printReport(),
  install: async () => { if (!installPrompt) return; installPrompt.prompt(); await installPrompt.userChoice.catch(() => { }); installPrompt = null; closeModal(); },
  logout: async () => { closeModal(); try { await raw('/auth/v1/logout', { method: 'POST' }); } catch { /* sin red */ } clearSession(); resetState(); history.replaceState(null, '', location.pathname); show('auth'); },
  retry: () => enter(),
  forgot: () => { $('#login-form').classList.add('hidden'); $('#forgot-form').classList.remove('hidden'); $('#forgot-form input')?.focus(); },
  'back-login': () => { $('#forgot-form').classList.add('hidden'); $('#login-form').classList.remove('hidden'); },
  'toggle-pass': el => { const i = el.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; el.textContent = i.type === 'password' ? 'Mostrar' : 'Ocultar'; }
};

const CHANGES = {
  'content-status': async (el) => { await write('content_items', 'PATCH', { status: el.value }, eq('id', el.dataset.id)); await refreshData(); message('Estado actualizado.'); },
  'task-status': async (el) => { await write('tasks', 'PATCH', { status: el.value }, eq('id', el.dataset.id)); await refreshData(); message('Tarea actualizada.'); },
  period: el => { state.selPeriod = el.value; render({ keepScroll: true }); },
  ff: el => { state.ff[el.dataset.k] = el.value; if (el.dataset.k === 'bcv') { try { localStorage.setItem('ls-bcv', el.value); } catch { /* sin almacenamiento */ } } if (el.dataset.k === 'client') state.ff.brand = 'all'; render({ keepScroll: true }); },
  tf: el => { state.tf[el.dataset.k] = el.value; if (el.dataset.k === 'client') state.tf.brand = 'all'; render({ keepScroll: true }); },
  'project-status': async el => { const b = currentBrand(); if (!b) return; await write('brands', 'PATCH', { project_status: el.value }, eq('id', b.id)); await refreshData(); message('Estado actualizado.'); },
  'delivery-status': async el => { if (!isAdmin()) return; await write('plan_deliveries', 'PATCH', { status: el.value, completed_at: el.value === 'completed' ? new Date().toISOString() : null }, eq('id', el.dataset.id)); await refreshData(); message('Trabajo actualizado.'); }
};

// ============================================================================
// AUTENTICACIÓN, EVENTOS Y ARRANQUE
// ============================================================================
const showAuthMessage = (text, tone = '') => { $('#login-msg').innerHTML = text ? `<div class="message ${tone}">${esc(text)}</div>` : ''; };
async function login(email, password) { setSession(await raw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password }, auth: false })); }

async function acceptAuthLink() {
  const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
  if (hash.get('error_description')) {
    history.replaceState(null, '', location.pathname + location.search); show('auth');
    showAuthMessage(/expired|invalid/i.test(hash.get('error_description')) ? 'El enlace ha caducado o ya se usó. Solicita uno nuevo.' : hash.get('error_description'), 'error');
    return false;
  }
  const type = hash.get('type');
  if (!['invite', 'recovery'].includes(type) || !hash.get('access_token')) return false;
  state.session = { access_token: hash.get('access_token'), refresh_token: hash.get('refresh_token'), expires_at: Math.floor(Date.now() / 1000) + Number(hash.get('expires_in') || 3600) };
  history.replaceState(null, '', location.pathname + location.search);
  show('auth'); $('#login-form').classList.add('hidden'); $('#forgot-form').classList.add('hidden');
  const f = $('#setup-form'); f.classList.remove('hidden');
  f.querySelector('.eyebrow').textContent = type === 'invite' ? 'INVITACIÓN A SOCIAL OS' : 'RECUPERAR ACCESO';
  f.querySelector('h2').textContent = type === 'invite' ? 'Crea tu contraseña' : 'Elige una nueva contraseña';
  f.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(f), pw = String(fd.get('password')), pw2 = String(fd.get('password2')), out = $('#setup-error'), btn = f.querySelector('[type=submit]');
    out.textContent = '';
    if (pw !== pw2) { out.textContent = 'Las contraseñas no coinciden.'; return; }
    btn.disabled = true;
    try {
      await raw('/auth/v1/user', { method: 'PUT', body: { password: pw } });
      state.session.user = await raw('/auth/v1/user'); setSession(state.session);
      f.classList.add('hidden'); $('#login-form').classList.remove('hidden'); await enter();
    } catch (err) { out.textContent = friendly(err); btn.disabled = false; }
  };
  return true;
}

async function enter() {
  try {
    await active(); await hydrate(); lastSync = Date.now();
    show('app');
    if (!applyHash()) { state.page = 'home'; }
    render();
    history.replaceState(null, '', `#/${state.page}/${state.section}/${state.brand}`);
  } catch (e) {
    console.warn(e);
    if (e.status === 401 || e.status === 403 || /caducado|refresh_token|JWT/i.test(e.message)) { clearSession(); resetState(); show('auth'); showAuthMessage('Tu sesión ha caducado. Vuelve a entrar.', 'error'); }
    else { show('app'); $('#view').innerHTML = `<div class="panel center"><h3>No pudimos cargar tus datos</h3><p class="subtle">${esc(friendly(e))}</p><button class="primary" data-act="retry">Reintentar</button></div>`; }
  }
}

// ---------- eventos globales ----------
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  try { await fn(el, e); } catch (err) { console.error(err); message(friendly(err), 'bad'); }
});
document.addEventListener('change', async e => {
  const el = e.target.closest('[data-change]');
  if (el) { try { await CHANGES[el.dataset.change](el); } catch (err) { message(friendly(err), 'bad'); render({ keepScroll: true }); } return; }
  if (e.target.id === 'global-brand') {
    const id = e.target.value;
    if (id !== 'all' && !brandById(id)) { message('La marca no está disponible para esta cuenta.', 'bad'); return; }
    const wasWs = state.page === 'workspace';
    state.brand = id;
    if (id === 'all') { if (state.page === 'workspace') state.page = 'home'; }
    else if (['home', 'workspace', 'brands'].includes(state.page)) { state.page = 'workspace'; if (!wasWs) state.section = 'overview'; }
    pushUrl(); render();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'qt-title') { e.preventDefault(); ACTIONS['quick-task'](); return; }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && state.session) { e.preventDefault(); if ($('#modal-root').firstChild) closeModal(); else openSearch(); return; }
  if (e.key === 'Escape') { if ($('#confirm-root').firstChild) { confirmBox.cancel?.(); return; } if ($('#modal-root').firstChild) closeModal(); }
  if (e.key === 'Tab') {
    const root = $('#confirm-root').firstChild ? $('#confirm-root') : $('#modal-root');
    if (!root.firstChild) return;
    const f = $$('button:not([disabled]),input:not([disabled]),select,textarea,a[href]', root).filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
window.addEventListener('popstate', () => { if (state.session && !$('#app').classList.contains('hidden')) { applyHash(); closeModal(); render(); } });

// ---------- formularios de acceso ----------
$('#login-form').onsubmit = async e => {
  e.preventDefault();
  const f = e.currentTarget, b = f.querySelector('[type=submit]');
  b.disabled = true; showAuthMessage('');
  try { await login(f.elements.email.value.trim(), f.elements.password.value); f.elements.password.value = ''; await enter(); }
  catch (err) { showAuthMessage(friendly(err), 'error'); }
  b.disabled = false;
};
$('#forgot-form').onsubmit = async e => {
  e.preventDefault();
  const f = e.currentTarget, b = f.querySelector('[type=submit]'), out = $('#forgot-msg');
  b.disabled = true; out.textContent = '';
  try { await raw('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin), { method: 'POST', body: { email: f.elements.email.value.trim() }, auth: false }); out.className = 'message'; out.textContent = 'Si el correo está registrado, recibirás un enlace para elegir una nueva contraseña.'; }
  catch (err) { out.className = 'message error'; out.textContent = friendly(err); }
  b.disabled = false;
};

// ---------- red, sincronización y PWA ----------
const setNet = () => $('#net-banner').classList.toggle('hidden', navigator.onLine);
window.addEventListener('online', () => { setNet(); silentRefresh(); }); window.addEventListener('offline', setNet); setNet();

async function silentRefresh() {
  if (!state.session || $('#app').classList.contains('hidden') || $('#modal-root').firstChild || $('#confirm-root').firstChild) return;
  const ae = document.activeElement;
  if (ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName) && $('#view').contains(ae)) return;
  const before = snapshot();
  try { await hydrate(); lastSync = Date.now(); if (snapshot() !== before) render({ keepScroll: true }); else renderChrome(); }
  catch (e) {
    console.warn('Sincronización demorada:', e.message);
    if (e.status === 401) { clearSession(); resetState(); show('auth'); showAuthMessage('Tu sesión ha caducado. Vuelve a entrar.', 'error'); }
  }
}
setInterval(() => { if (document.visibilityState === 'visible') silentRefresh(); }, 90000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - lastSync > 60000) silentRefresh(); });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
window.addEventListener('appinstalled', () => { installPrompt = null; });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => { }));

applyTheme();
(async function init() {
  try {
    if (await acceptAuthLink()) return;
    state.session = readStored();
    if (state.session) await enter(); else show('auth');
  } catch (e) { console.warn(e); show('auth'); }
})();
