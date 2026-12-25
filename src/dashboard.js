import Chart from 'chart.js/auto';
import {
  createIcons,
  ArrowDown,
  ArrowRight,
  Bell,
  BookOpen,
  ChartColumn,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  CircleAlert,
  CircleCheck,
  CircleX,
  CreditCard,
  Crown,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Flame,
  Info,
  LayoutDashboard,
  Menu,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Save,
  Search,
  SearchX,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  TriangleAlert,
  UserCog,
  UserPlus,
  UserRoundCheck,
  Users,
  X,
} from 'lucide';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/inter/wght-italic.css';
import './styles/dashboard.css';
import { getDefaultData, IMG_ASSETS } from './data/demo.js';

const dashboardIcons = {
  ArrowDown,
  ArrowRight,
  Bell,
  BookOpen,
  ChartColumn,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  CircleAlert,
  CircleCheck,
  CircleX,
  CreditCard,
  Crown,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Flame,
  Info,
  LayoutDashboard,
  Menu,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Save,
  Search,
  SearchX,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  TriangleAlert,
  UserCog,
  UserPlus,
  UserRoundCheck,
  Users,
  X,
};

function renderIcons() {
  createIcons({ icons: dashboardIcons });
}

// =========================================================================
// 1. IMAGE ASSETS & SAFE FALLBACKS
// =========================================================================
window.FALLBACK_AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#E0E7FF"/><circle cx="40" cy="31" r="14" fill="#4F46E5"/><path d="M16 70c4-14 14-20 24-20s20 6 24 20" fill="#4F46E5"/></svg>'
  );

window.FALLBACK_PRODUCT =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="14" fill="#EEF2FF"/><rect x="20" y="20" width="40" height="40" rx="10" fill="#6366F1" opacity="0.25"/><circle cx="40" cy="40" r="10" fill="#4F46E5"/></svg>'
  );

// =========================================================================
// 2. LOCAL STORAGE & APP STATE
// =========================================================================
const STORAGE_KEY = 'heroes_dashboard_state_v2';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultData();
    const parsed = JSON.parse(raw);
    const def = getDefaultData();
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.products)) {
      return def;
    }
    return {
      brand: Object.assign({}, def.brand, parsed.brand || {}),
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : def.notifications,
      products: parsed.products,
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : def.campaigns,
      customers: Array.isArray(parsed.customers) ? parsed.customers : def.customers,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : def.invoices,
      reports: Array.isArray(parsed.reports) ? parsed.reports : def.reports,
      team: Array.isArray(parsed.team) ? parsed.team : def.team,
    };
  } catch (e) {
    return getDefaultData();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    const syncEl = document.getElementById('lastSyncedLabel');
    if (syncEl) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      syncEl.textContent = 'Tersimpan otomatis ' + hh + ':' + mm;
    }
  } catch (e) {
    // Ignore storage quota / sandbox restrictions gracefully
  }
}

// Global App State
let appData = loadState();
const uiState = {
  activeTab: 'overview',
  season: '2026 Season',
  channel: 'All',
  globalSearch: '',
  analyticsRange: '30D',
  tables: {
    products: { search: '', status: 'All', sortBy: 'date', sortDir: 'desc', page: 1, pageSize: 5, selected: new Set() },
    campaigns: { search: '', status: 'All', sortBy: 'revenue', sortDir: 'desc', page: 1, pageSize: 5, selected: new Set() },
    customers: { search: '', status: 'All', sortBy: 'ltv', sortDir: 'desc', page: 1, pageSize: 5, selected: new Set() },
    invoices: { search: '', status: 'All', sortBy: 'dueDate', sortDir: 'desc', page: 1, pageSize: 5, selected: new Set() },
    reports: { search: '', status: 'All', sortBy: 'updated', sortDir: 'desc', page: 1, pageSize: 5, selected: new Set() },
    team: { search: '', status: 'All', sortBy: 'name', sortDir: 'asc', page: 1, pageSize: 5, selected: new Set() },
  },
};

const SEASON_MULT = {
  '2026 Season': 1.0,
  '2025 Season': 0.86,
  'Q4 2026': 1.14,
  'Last 30 Days': 0.94,
  'Last 7 Days': 0.72,
};

// Chart.js Registry (Zero "Canvas already in use" errors!)
const chartInstances = {};
function destroyChart(id) {
  if (chartInstances[id]) {
    try {
      chartInstances[id].destroy();
    } catch (e) {}
    delete chartInstances[id];
  }
}
function destroyAllCharts() {
  Object.keys(chartInstances).forEach(destroyChart);
}

// =========================================================================
// 3. UTILITIES (XSS-Safe Escaping, Formatting, Count-Up, Toast, CSV)
// =========================================================================
function escHtml(val) {
  return String(val == null ? '' : val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtCurrency(num, decimals = 2) {
  const n = Number(num);
  if (!Number.isFinite(n)) return '$0.00';
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function fmtEuroStyle(num) {
  // Matches screenshot's crisp $87.410 / $3.150 dot-separator style for hero KPIs
  const n = Math.round(Number(num) || 0);
  return '$' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function fmtDatePretty(iso) {
  if (!iso) return '-';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return escHtml(iso);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function animateCountUp(el, endVal, formatter, duration = 520) {
  if (!el) return;
  const start = performance.now();
  const from = 0;
  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = from + (endVal - from) * eased;
    el.textContent = formatter(current);
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const colors = {
    success: 'bg-gray-900 text-white border-emerald-500/40',
    info: 'bg-brand-900 text-white border-brand-400/40',
    warning: 'bg-amber-950 text-amber-50 border-amber-400/40',
    error: 'bg-rose-950 text-rose-50 border-rose-400/40',
  };
  const icons = {
    success: 'circle-check',
    info: 'info',
    warning: 'circle-alert',
    error: 'circle-x',
  };
  const toast = document.createElement('div');
  toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-xs font-medium modal-pop ${colors[type] || colors.success}`;
  toast.innerHTML = `<i data-lucide="${icons[type] || 'circle-check'}" class="w-4 h-4 shrink-0"></i><span>${escHtml(message)}</span>`;
  container.appendChild(toast);
  renderIcons();
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'all 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 3000);
}

function exportCSV(filename, headers, rows) {
  const escapeCell = (c) => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"';
  const lines = [headers.map(escapeCell).join(',')].concat(
    rows.map((r) => r.map(escapeCell).join(','))
  );
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
  showToast(`Berhasil mengekspor ${filename}`, 'success');
}

function getStatusBadgeClass(status) {
  const s = String(status || '').toLowerCase();
  if (['paid', 'active', 'ready', 'completed'].includes(s)) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100';
  }
  if (['waiting for payment', 'pending', 'scheduled', 'invited', 'at risk'].includes(s)) {
    return 'bg-amber-50 text-amber-700 border-amber-200/80 hover:bg-amber-100';
  }
  if (['shipped', 'paused'].includes(s)) {
    return 'bg-brand-50 text-brand-700 border-brand-200/80 hover:bg-brand-100';
  }
  return 'bg-rose-50 text-rose-700 border-rose-200/80 hover:bg-rose-100';
}

function getPlatformIcon(platform) {
  const p = String(platform || '').toLowerCase();
  if (p.includes('tiktok')) return '<span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-gray-900 text-white text-[10px] font-bold">♪</span>';
  if (p.includes('shopify')) return '<span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">S</span>';
  if (p.includes('amazon')) return '<span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-amber-500 text-white text-[10px] font-bold">a</span>';
  return '<span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-brand-600 text-white text-[10px] font-bold">H</span>';
}

// =========================================================================
// 4. REAL-TIME KPI COMPUTATIONS (SYNCED WITH CRUD + SEASON + CHANNEL)
// =========================================================================
function getFilteredProductsBase() {
  return appData.products.filter((p) => {
    if (uiState.channel !== 'All' && p.platform !== uiState.channel) return false;
    return true;
  });
}

function computeKPIs() {
  const mult = SEASON_MULT[uiState.season] || 1.0;
  const prods = getFilteredProductsBase();
  const prodRevenue = prods.reduce((sum, p) => sum + (p.status === 'Cancelled' ? 0 : Number(p.price) || 0), 0);
  const invoicePaid = appData.invoices.reduce((sum, i) => sum + (i.status === 'Paid' ? Number(i.amount) || 0 : 0), 0);

  // Scale base MRR smoothly so CRUD additions/deletions visibly update all numbers immediately
  const baseMrr = 74850 + prodRevenue * 7.2 + invoicePaid * 0.25;
  const mrr = Math.round(baseMrr * mult);
  const newRev = Math.round((10800 + prodRevenue * 0.95) * mult);
  const expansion = Math.round((3650 + invoicePaid * 0.05) * mult);
  const cancelledCount = prods.filter((p) => p.status === 'Cancelled').length;
  const churnRate = Math.max(5, Math.min(48, Math.round(21 + cancelledCount * 2)));

  const netGrowth = Math.round((2450 + prodRevenue * 0.42) * mult);
  const activeCustomers = appData.customers.filter((c) => c.status === 'Active').length;
  const totalCustomers = Math.max(1, appData.customers.length);
  const activePct = Math.min(99, Math.max(62, Math.round(80 + (activeCustomers / totalCustomers) * 20)));

  const targetMax = 4000;
  const currentProgressVal = Math.min(3600, Math.round((1850 + prodRevenue * 0.36) * mult));
  const progressPct = Math.min(82, Math.max(18, Math.round((currentProgressVal / targetMax) * 100)));

  return {
    mrr,
    newRev,
    expansion,
    churnRate,
    netGrowth,
    activePct,
    currentProgressVal,
    progressPct,
    highlightVal: Math.round((112500 + prodRevenue * 6.4) * mult),
    mult,
  };
}

// =========================================================================
// 5. NOTIFICATIONS & HEADER SYNC
// =========================================================================
function renderNotifications() {
  const list = document.getElementById('notifList');
  const dot = document.getElementById('notifDot');
  const badge = document.getElementById('notifCountBadge');
  if (!list) return;
  const unread = appData.notifications.filter((n) => !n.read).length;
  if (dot) dot.classList.toggle('hidden', unread === 0);
  if (badge) {
    badge.textContent = unread > 0 ? `${unread} baru` : 'Semua dibaca';
    badge.className = unread > 0
      ? 'text-[11px] font-semibold bg-brand-50 text-brand-600 px-2 py-0.5 rounded-full'
      : 'text-[11px] font-medium bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full';
  }
  list.innerHTML = appData.notifications
    .map((n) => `
      <div data-notif-id="${escHtml(n.id)}" class="notif-item px-4 py-3 hover:bg-gray-50 transition cursor-pointer flex items-start gap-3 ${n.read ? 'opacity-65' : 'bg-brand-50/30'}">
        <span class="mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.read ? 'bg-gray-300' : 'bg-brand-600'}"></span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs font-semibold text-gray-900 truncate">${escHtml(n.title)}</p>
            <span class="text-[10px] text-gray-400 shrink-0">${escHtml(n.time)}</span>
          </div>
          <p class="text-[11px] text-gray-500 mt-0.5 leading-relaxed">${escHtml(n.desc)}</p>
        </div>
      </div>
    `)
    .join('');
}

function syncBrandHeader() {
  const titleEl = document.getElementById('brandTitleText');
  if (titleEl) titleEl.textContent = appData.brand.name || 'Heroes';
  document.title = `${appData.brand.name || 'Heroes'} — Revenue & Commerce Analytics Dashboard`;
  const crumb = document.getElementById('headerBreadcrumb');
  const mapName = {
    overview: 'Overview',
    analytics: 'Analytics',
    customers: 'Customers',
    billing: 'Billing',
    reports: 'Reports',
    settings: 'Settings',
  };
  if (crumb) crumb.textContent = mapName[uiState.activeTab] || 'Overview';
  const mobLabel = document.getElementById('mobileActiveTabLabel');
  if (mobLabel) mobLabel.textContent = mapName[uiState.activeTab] || 'Overview';

  document.querySelectorAll('#desktopNavTabs .hero-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === uiState.activeTab);
  });
  document.querySelectorAll('#mobileNavList .mobile-nav-item').forEach((btn) => {
    const isAct = btn.dataset.tab === uiState.activeTab;
    btn.classList.toggle('bg-brand-50', isAct);
    btn.classList.toggle('text-brand-600', isAct);
    btn.classList.toggle('font-semibold', isAct);
  });
}

// =========================================================================
// 6. GENERIC INTERACTIVE TABLE ENGINE (Search, Filter, Sort, Paginate, Bulk)
// =========================================================================
function processTableData(rows, tableKey, searchFields, statusField, extraFilterFn) {
  const st = uiState.tables[tableKey];
  const q = (uiState.globalSearch || st.search || '').trim().toLowerCase();

  let filtered = rows.filter((row) => {
    if (extraFilterFn && !extraFilterFn(row)) return false;
    if (statusField && st.status !== 'All' && row[statusField] !== st.status) return false;
    if (q) {
      return searchFields.some((f) => String(row[f] || '').toLowerCase().includes(q));
    }
    return true;
  });

  filtered.sort((a, b) => {
    const va = a[st.sortBy];
    const vb = b[st.sortBy];
    let cmp = 0;
    if (typeof va === 'number' && typeof vb === 'number') {
      cmp = va - vb;
    } else {
      cmp = String(va || '').localeCompare(String(vb || ''));
    }
    return st.sortDir === 'asc' ? cmp : -cmp;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / st.pageSize));
  if (st.page > totalPages) st.page = totalPages;
  const startIdx = (st.page - 1) * st.pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + st.pageSize);
  return { filtered, pageRows, total, totalPages, startIdx };
}

function renderSortIcon(tableKey, col) {
  const st = uiState.tables[tableKey];
  if (st.sortBy !== col) {
    return '<i data-lucide="chevrons-up-down" class="w-3 h-3 text-gray-300 inline ml-1"></i>';
  }
  return st.sortDir === 'asc'
    ? '<i data-lucide="chevron-up" class="w-3.5 h-3.5 text-brand-600 inline ml-1"></i>'
    : '<i data-lucide="chevron-down" class="w-3.5 h-3.5 text-brand-600 inline ml-1"></i>';
}

function renderPaginationBar(tableKey, total, totalPages, startIdx, pageCount) {
  const st = uiState.tables[tableKey];
  const from = total === 0 ? 0 : startIdx + 1;
  const to = Math.min(total, startIdx + pageCount);
  let pageButtons = '';
  for (let p = 1; p <= totalPages; p++) {
    pageButtons += `
      <button type="button" data-page-key="${tableKey}" data-page-num="${p}"
        class="w-7 h-7 rounded-lg text-xs font-medium transition cursor-pointer ${
          p === st.page ? 'bg-brand-600 text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
        }">${p}</button>`;
  }
  return `
    <div class="flex flex-wrap items-center justify-between gap-3 pt-4 mt-2 border-t border-gray-100 text-xs text-gray-500">
      <div class="flex items-center gap-3">
        <span>Menampilkan <strong class="text-gray-800">${from}–${to}</strong> dari <strong class="text-gray-800">${total}</strong> data</span>
        <select data-pagesize-key="${tableKey}" class="bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700 focus:outline-none focus:border-brand-500 cursor-pointer">
          <option value="5" ${st.pageSize === 5 ? 'selected' : ''}>5 / hal</option>
          <option value="10" ${st.pageSize === 10 ? 'selected' : ''}>10 / hal</option>
          <option value="20" ${st.pageSize === 20 ? 'selected' : ''}>20 / hal</option>
        </select>
      </div>
      <div class="flex items-center gap-1">
        <button type="button" data-page-key="${tableKey}" data-page-num="${Math.max(1, st.page - 1)}" ${st.page <= 1 ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer">Prev</button>
        ${pageButtons}
        <button type="button" data-page-key="${tableKey}" data-page-num="${Math.min(totalPages, st.page + 1)}" ${st.page >= totalPages ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer">Next</button>
      </div>
    </div>
  `;
}

function renderBulkBar(tableKey, statusOptions) {
  const count = uiState.tables[tableKey].selected.size;
  if (count === 0) return '';
  return `
    <div class="mb-3 px-4 py-2.5 rounded-xl bg-brand-50 border border-brand-200/80 flex flex-wrap items-center justify-between gap-3 animate-in">
      <div class="flex items-center gap-2 text-xs font-semibold text-brand-900">
        <span class="w-5 h-5 rounded-full bg-brand-600 text-white inline-flex items-center justify-center text-[11px]">${count}</span>
        <span>baris terpilih</span>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        ${
          statusOptions && statusOptions.length
            ? `<select data-bulk-status="${tableKey}" class="bg-white border border-brand-200 rounded-full px-3 py-1 text-xs font-medium text-gray-700 focus:outline-none cursor-pointer">
                <option value="">Ubah Status Masal...</option>
                ${statusOptions.map((s) => `<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('')}
              </select>`
            : ''
        }
        <button type="button" data-bulk-delete="${tableKey}" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Hapus Terpilih
        </button>
      </div>
    </div>
  `;
}

function renderEmptyRow(colSpan, tableKey) {
  return `
    <tr>
      <td colspan="${colSpan}" class="py-12 text-center">
        <div class="inline-flex flex-col items-center">
          <div class="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
            <i data-lucide="search-x" class="w-6 h-6"></i>
          </div>
          <p class="text-sm font-semibold text-gray-800">Tidak ada data ditemukan</p>
          <p class="text-xs text-gray-400 mt-1">Coba ubah kata kunci pencarian atau filter aktif Anda.</p>
          <button type="button" data-reset-filter="${tableKey}" class="mt-3 px-4 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium cursor-pointer transition">
            Reset Filter
          </button>
        </div>
      </td>
    </tr>
  `;
}

// =========================================================================
// 7. VIEW RENDERERS FOR ALL 6 TABS
// =========================================================================

// ---------- TAB 1: OVERVIEW (1:1 PIXEL-PERFECT CLONE) ----------
function renderOverviewView() {
  const kpi = computeKPIs();
  const st = uiState.tables.products;
  const { pageRows, total, totalPages, startIdx } = processTableData(
    appData.products,
    'products',
    ['product', 'order', 'status', 'platform'],
    'status',
    (r) => uiState.channel === 'All' || r.platform === uiState.channel
  );

  const allPageSelected = pageRows.length > 0 && pageRows.every((r) => st.selected.has(r.id));

  return `
    <!-- ROW 1: 3-COLUMN KPI & CHART GRID (EXACT 1:1 STRUCTURE) -->
    <section class="grid grid-cols-1 lg:grid-cols-3 gap-5">

      <!-- CARD 1: Monthly Recurring Revenue -->
      <div class="dash-card p-5 flex flex-col justify-between animate-in stagger-1">
        <div>
          <div class="flex items-center justify-between text-[12px] mb-3.5">
            <div class="flex items-center gap-1.5 text-gray-500 font-medium">
              <i data-lucide="flame" class="w-3.5 h-3.5 text-gray-800"></i>
              <span>Monthly Recurring Revenue</span>
            </div>
            <div class="text-gray-400">
              Avg <span class="text-gray-800 font-semibold">0,07%</span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <span id="kpiMrrVal" class="text-[32px] font-bold text-gray-950 tracking-tight leading-none">${fmtEuroStyle(kpi.mrr)}</span>
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">0,13%</span>
            </div>
            <!-- Radial Sunburst Ring Icon (Rebranded to Royal Indigo) -->
            <svg class="w-9 h-9 shrink-0" viewBox="0 0 36 36" fill="none">
              <g stroke="#4F46E5" stroke-width="1.8" stroke-linecap="round">
                <line x1="18" y1="3" x2="18" y2="8"/>
                <line x1="18" y1="28" x2="18" y2="33"/>
                <line x1="3" y1="18" x2="8" y2="18"/>
                <line x1="28" y1="18" x2="33" y2="18"/>
                <line x1="7.4" y1="7.4" x2="10.9" y2="10.9"/>
                <line x1="25.1" y1="25.1" x2="28.6" y2="28.6"/>
                <line x1="28.6" y1="7.4" x2="25.1" y2="10.9"/>
                <line x1="10.9" y1="25.1" x2="7.4" y2="28.6"/>
                <line x1="12.2" y1="4.1" x2="14.2" y2="8.7" opacity="0.6"/>
                <line x1="21.8" y1="27.3" x2="23.8" y2="31.9" opacity="0.6"/>
                <line x1="23.8" y1="4.1" x2="21.8" y2="8.7" opacity="0.6"/>
                <line x1="14.2" y1="27.3" x2="12.2" y2="31.9" opacity="0.6"/>
              </g>
              <circle cx="18" cy="18" r="5" fill="#EEF2FF" stroke="#8B5CF6" stroke-width="1.5"/>
            </svg>
          </div>

          <p class="text-[12px] text-gray-400 mt-2">
            Earnings increase <span class="text-gray-800 font-semibold">+10%</span> than last month
          </p>

          <!-- Interactive Segmented Target Progress Bar (1:1 Clone) -->
          <div class="mt-5">
            <div id="mrrProgressBar" class="relative h-6 w-full rounded-lg bg-gray-100 overflow-hidden flex cursor-pointer group" title="Klik untuk melihat rincian target MRR">
              <div
                style="width: ${kpi.progressPct}%"
                class="h-full bg-gradient-to-r from-brand-700 via-brand-600 to-violetx-500 transition-all duration-500"
              ></div>
              <div
                style="width: 14%"
                class="h-full hatched-bar transition-all duration-500"
              ></div>
            </div>
            <!-- Scale Ticks -->
            <div class="grid grid-cols-5 text-[10px] text-gray-400 mt-1.5 font-medium">
              <span>0</span>
              <span>1.000</span>
              <span>2.000</span>
              <span>3.000</span>
              <span class="text-right">4.000</span>
            </div>
            <!-- Floating Callout Pill -->
            <div class="flex justify-end mt-2 pr-4">
              <button type="button" id="mrrCalloutBtn" class="inline-flex items-center gap-2 bg-white border border-gray-200/90 shadow-sm hover:shadow-md rounded-full px-3 py-1 transition cursor-pointer">
                <span class="text-xs font-bold text-gray-900">${fmtEuroStyle(kpi.currentProgressVal)}</span>
                <span class="text-[10px] font-semibold bg-brand-600 text-white px-2 py-0.5 rounded-full">4,02%</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Bottom 3 Mini-Stats Row -->
        <div class="grid grid-cols-3 gap-2 pt-4 mt-4 border-t border-gray-100">
          <div>
            <p class="text-[11px] text-gray-400 font-medium">New Revenue</p>
            <p class="text-[14px] font-bold text-gray-900 mt-0.5">${fmtCurrency(kpi.newRev, 0)}</p>
          </div>
          <div>
            <p class="text-[11px] text-gray-400 font-medium">Expansion</p>
            <p class="text-[14px] font-bold text-gray-900 mt-0.5">${fmtCurrency(kpi.expansion, 0)}</p>
          </div>
          <div>
            <p class="text-[11px] text-gray-400 font-medium">Churn</p>
            <div class="flex items-center gap-1.5 mt-0.5">
              <span class="text-[14px] font-bold text-gray-900">${kpi.churnRate}%</span>
              <span class="w-7 h-2 rounded-full bg-gray-100 overflow-hidden inline-flex">
                <span style="width: ${kpi.churnRate}%" class="h-full bg-gradient-to-r from-brand-600 to-amberx-500 rounded-full"></span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- CARD 2: Net Revenue Growth -->
      <div class="dash-card p-5 flex flex-col justify-between animate-in stagger-2">
        <div>
          <div class="flex items-center justify-between text-[12px] mb-3.5">
            <div class="flex items-center gap-1.5 text-gray-500 font-medium">
              <i data-lucide="crown" class="w-3.5 h-3.5 text-gray-800"></i>
              <span>Net Revenue Growth</span>
            </div>
            <div class="text-gray-400">
              Avg <span class="text-gray-800 font-semibold">1.01%</span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <span id="kpiNetVal" class="text-[32px] font-bold text-gray-950 tracking-tight leading-none">${fmtEuroStyle(kpi.netGrowth)}</span>
              <span class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">
                <i data-lucide="arrow-down" class="w-3 h-3 text-gray-600"></i>0,21%
              </span>
            </div>
            <!-- Dot-Matrix Starburst Icon -->
            <svg class="w-8 h-8 shrink-0" viewBox="0 0 32 32" fill="#4F46E5">
              <circle cx="16" cy="4" r="1.6"/><circle cx="16" cy="10" r="1.6"/><circle cx="16" cy="22" r="1.6"/><circle cx="16" cy="28" r="1.6"/>
              <circle cx="4" cy="16" r="1.6"/><circle cx="10" cy="16" r="1.6"/><circle cx="22" cy="16" r="1.6"/><circle cx="28" cy="16" r="1.6"/>
              <circle cx="8" cy="8" r="1.4" fill="#8B5CF6"/><circle cx="24" cy="8" r="1.4" fill="#8B5CF6"/>
              <circle cx="8" cy="24" r="1.4" fill="#8B5CF6"/><circle cx="24" cy="24" r="1.4" fill="#8B5CF6"/>
              <circle cx="16" cy="16" r="2.2" fill="#F59E0B"/>
            </svg>
          </div>

          <p class="text-[12px] text-gray-400 mt-2">
            Earnings increase <span class="text-gray-800 font-semibold">+2,19%</span> than last month
          </p>
        </div>

        <!-- Interactive Chart.js Line Chart -->
        <div class="relative mt-4">
          <!-- Floating Metric Highlight Pill (Matches Screenshot Overlay) -->
          <div class="absolute right-2 top-3 z-10 pointer-events-none flex items-center gap-1.5 bg-white/95 backdrop-blur-xs border border-indigo-100 shadow-md rounded-full px-2.5 py-1">
            <span class="text-[11px] font-bold text-gray-900">${fmtEuroStyle(kpi.highlightVal)}</span>
            <span class="text-[10px] font-semibold bg-violetx-500 text-white px-1.5 py-0.5 rounded-full">4,02%</span>
          </div>
          <div class="relative h-[142px] w-full">
            <canvas id="netGrowthChart"></canvas>
          </div>
        </div>
      </div>

      <!-- CARD 3: Active Users -->
      <div class="dash-card p-5 flex flex-col justify-between animate-in stagger-3">
        <div>
          <div class="flex items-center justify-between text-[12px] mb-2.5">
            <div class="flex items-center gap-1.5 text-gray-500 font-medium">
              <i data-lucide="user-round-check" class="w-3.5 h-3.5 text-gray-800"></i>
              <span>Active Users</span>
            </div>
            <div class="text-gray-400">
              Avg <span class="text-gray-800 font-semibold">2.01%</span>
            </div>
          </div>

          <div class="flex items-center justify-between mb-1">
            <span class="text-[14px] font-medium text-gray-700">Avg User</span>
            <button type="button" data-jump-tab="customers" class="p-1 rounded-full hover:bg-brand-50 text-gray-700 hover:text-brand-600 transition cursor-pointer" title="Buka halaman Customers">
              <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </button>
          </div>

          <!-- Split Row: Big 97% Left + Interactive Capsule Bar Chart Right -->
          <div class="flex items-end justify-between gap-3">
            <div class="pb-1">
              <div class="flex items-center gap-2">
                <span id="kpiActivePct" class="text-[32px] font-bold text-gray-950 tracking-tight leading-none">${kpi.activePct}%</span>
                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">4,02%</span>
              </div>
              <p class="text-[11px] text-gray-400 mt-3">
                New User <span class="text-gray-900 font-semibold">814%</span>
                <span class="text-brand-600 font-bold">↑</span>
              </p>
            </div>
            <div class="relative h-[96px] w-[170px] shrink-0">
              <canvas id="activeUsersBarChart"></canvas>
            </div>
          </div>
        </div>

        <!-- Inner Summary Box (Exact 1:1 Layout) -->
        <div class="bg-[#F6F7FB] rounded-2xl p-3.5 mt-4 border border-gray-100">
          <div class="grid grid-cols-3 gap-2 pb-2.5 border-b border-gray-200/70">
            <div>
              <p class="text-[11px] text-gray-400">Golden Hour</p>
              <p class="text-[13px] font-bold text-gray-900 mt-0.5">2:00 PM</p>
            </div>
            <div>
              <p class="text-[11px] text-gray-400">Quality</p>
              <p class="text-[13px] font-bold text-gray-900 mt-0.5">Excellent</p>
            </div>
            <div>
              <p class="text-[11px] text-gray-400">Churned</p>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="text-[13px] font-bold text-gray-900">13%</span>
                <span class="w-6 h-2 rounded-full bg-gray-200 overflow-hidden inline-flex">
                  <span class="w-3/5 h-full bg-violetx-500 rounded-full"></span>
                </span>
              </div>
            </div>
          </div>
          <div class="pt-2.5 text-[11px] text-gray-500 flex items-center justify-between gap-2">
            <span>See user details more clearly.</span>
            <button type="button" data-jump-tab="customers" class="text-brand-600 hover:text-brand-700 font-semibold hover:underline cursor-pointer shrink-0">
              View user insights
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- ROW 2: PRODUCT OVERVIEW INTERACTIVE CRUD TABLE (EXACT 1:1 CLONE) -->
    <section class="dash-card p-5 mt-5 animate-in stagger-4">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div class="flex items-center gap-2.5">
          <h2 class="text-[17px] font-semibold text-gray-950 tracking-tight">Product Overview</h2>
          <span class="text-[11px] font-semibold bg-brand-50 text-brand-600 px-2.5 py-0.5 rounded-full">${total} item</span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Inline Table Search -->
          <div class="relative">
            <i data-lucide="search" class="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"></i>
            <input
              type="text"
              data-table-search="products"
              value="${escHtml(st.search)}"
              placeholder="Cari produk / order..."
              class="pl-8 pr-3 py-1.5 rounded-full border border-gray-200 bg-gray-50/70 focus:bg-white text-xs text-gray-800 w-44 focus:outline-none focus:border-brand-500 transition"
            />
          </div>

          <!-- Filter Pill -->
          <select
            data-table-status="products"
            class="px-3.5 py-1.5 rounded-full border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:border-gray-300 focus:outline-none focus:border-brand-500 cursor-pointer"
          >
            <option value="All" ${st.status === 'All' ? 'selected' : ''}>Filter: Semua Status</option>
            <option value="Waiting for payment" ${st.status === 'Waiting for payment' ? 'selected' : ''}>Waiting for payment</option>
            <option value="Paid" ${st.status === 'Paid' ? 'selected' : ''}>Paid</option>
            <option value="Shipped" ${st.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="Cancelled" ${st.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>

          <!-- Add Product Button -->
          <button
            type="button"
            data-open-create="products"
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Add Product
          </button>

          <!-- Export CSV Button (Exact Black Pill Match) -->
          <button
            type="button"
            id="exportProductsCsvBtn"
            class="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gray-950 hover:bg-gray-800 text-white text-xs font-medium shadow-xs transition cursor-pointer"
          >
            <i data-lucide="download" class="w-3.5 h-3.5"></i> Export CSV
          </button>
        </div>
      </div>

      ${renderBulkBar('products', ['Waiting for payment', 'Paid', 'Shipped', 'Cancelled'])}

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr class="bg-[#F7F8FB] text-[11px] font-medium text-gray-400">
              <th class="py-3 pl-3 pr-2 rounded-l-xl w-9">
                <input type="checkbox" data-select-all="products" ${allPageSelected ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 focus:ring-brand-500 cursor-pointer" />
              </th>
              <th class="py-3 px-3 cursor-pointer select-none hover:text-gray-700" data-sort-table="products" data-sort-col="product">Product ${renderSortIcon('products', 'product')}</th>
              <th class="py-3 px-3 cursor-pointer select-none hover:text-gray-700" data-sort-table="products" data-sort-col="order">Order ${renderSortIcon('products', 'order')}</th>
              <th class="py-3 px-3 cursor-pointer select-none hover:text-gray-700" data-sort-table="products" data-sort-col="status">Status ${renderSortIcon('products', 'status')}</th>
              <th class="py-3 px-3 cursor-pointer select-none hover:text-gray-700" data-sort-table="products" data-sort-col="price">Price ${renderSortIcon('products', 'price')}</th>
              <th class="py-3 px-3 cursor-pointer select-none hover:text-gray-700" data-sort-table="products" data-sort-col="date">Date ${renderSortIcon('products', 'date')}</th>
              <th class="py-3 px-3 cursor-pointer select-none hover:text-gray-700" data-sort-table="products" data-sort-col="platform">Platform ${renderSortIcon('products', 'platform')}</th>
              <th class="py-3 px-3 cursor-pointer select-none hover:text-gray-700" data-sort-table="products" data-sort-col="tax">Tax ${renderSortIcon('products', 'tax')}</th>
              <th class="py-3 px-3 cursor-pointer select-none hover:text-gray-700" data-sort-table="products" data-sort-col="discount">Discount ${renderSortIcon('products', 'discount')}</th>
              <th class="py-3 pl-2 pr-3 rounded-r-xl text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-[13px]">
            ${
              pageRows.length === 0
                ? renderEmptyRow(10, 'products')
                : pageRows
                    .map(
                      (item) => `
                  <tr class="table-row-interactive">
                    <td class="py-3.5 pl-3 pr-2">
                      <input type="checkbox" data-select-row="products" data-id="${escHtml(item.id)}" ${st.selected.has(item.id) ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 focus:ring-brand-500 cursor-pointer" />
                    </td>
                    <td class="py-3.5 px-3">
                      <div class="flex items-center gap-2.5">
                        <img src="${escHtml(item.img || IMG_ASSETS.watch)}" alt="${escHtml(item.product)}" onerror="this.src=window.FALLBACK_PRODUCT" class="w-8 h-8 rounded-lg object-cover border border-gray-100 shrink-0 bg-gray-50" />
                        <button type="button" data-view-detail="products" data-id="${escHtml(item.id)}" class="font-semibold text-gray-900 hover:text-brand-600 text-left cursor-pointer">
                          ${escHtml(item.product)}
                        </button>
                      </div>
                    </td>
                    <td class="py-3.5 px-3 font-medium text-gray-600">${escHtml(item.order)}</td>
                    <td class="py-3.5 px-3">
                      <button
                        type="button"
                        data-cycle-status="products"
                        data-id="${escHtml(item.id)}"
                        title="Klik untuk ubah status cepat"
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${getStatusBadgeClass(item.status)}"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-current opacity-75"></span>
                        ${escHtml(item.status)}
                      </button>
                    </td>
                    <td class="py-3.5 px-3 font-semibold text-gray-900">${fmtCurrency(item.price)}</td>
                    <td class="py-3.5 px-3 text-gray-600 whitespace-nowrap">${fmtDatePretty(item.date)}</td>
                    <td class="py-3.5 px-3">
                      <div class="inline-flex items-center gap-1.5 font-medium text-gray-800">
                        ${getPlatformIcon(item.platform)}
                        <span>${escHtml(item.platform)}</span>
                      </div>
                    </td>
                    <td class="py-3.5 px-3 text-gray-600">${fmtCurrency(item.tax)}</td>
                    <td class="py-3.5 px-3 text-gray-600">${fmtCurrency(item.discount)}</td>
                    <td class="py-3.5 pl-2 pr-3 text-right whitespace-nowrap">
                      <button type="button" data-view-detail="products" data-id="${escHtml(item.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition cursor-pointer" title="Lihat Detail">
                        <i data-lucide="eye" class="w-4 h-4"></i>
                      </button>
                      <button type="button" data-open-edit="products" data-id="${escHtml(item.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer" title="Edit">
                        <i data-lucide="pencil" class="w-4 h-4"></i>
                      </button>
                      <button type="button" data-delete-item="products" data-id="${escHtml(item.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer" title="Hapus">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                      </button>
                    </td>
                  </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>

      ${renderPaginationBar('products', total, totalPages, startIdx, pageRows.length)}
    </section>
  `;
}

// ---------- TAB 2: ANALYTICS ----------
function renderAnalyticsView() {
  const st = uiState.tables.campaigns;
  const { pageRows, total, totalPages, startIdx } = processTableData(
    appData.campaigns,
    'campaigns',
    ['name', 'channel', 'status'],
    'status'
  );
  const totalSpend = appData.campaigns.reduce((s, c) => s + Number(c.spend || 0), 0);
  const totalRev = appData.campaigns.reduce((s, c) => s + Number(c.revenue || 0), 0);
  const totalConv = appData.campaigns.reduce((s, c) => s + Number(c.conversions || 0), 0);
  const roas = totalSpend > 0 ? (totalRev / totalSpend).toFixed(2) : '0.00';
  const allSelected = pageRows.length > 0 && pageRows.every((r) => st.selected.has(r.id));

  return `
    <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in stagger-1">
      <div class="dash-card p-5">
        <p class="text-xs font-medium text-gray-500">Total Campaign Revenue</p>
        <p class="text-2xl font-bold text-gray-950 mt-2">${fmtCurrency(totalRev, 0)}</p>
        <p class="text-[11px] text-emerald-600 font-semibold mt-1">+14.2% vs periode lalu</p>
      </div>
      <div class="dash-card p-5">
        <p class="text-xs font-medium text-gray-500">Total Ad Spend</p>
        <p class="text-2xl font-bold text-gray-950 mt-2">${fmtCurrency(totalSpend, 0)}</p>
        <p class="text-[11px] text-gray-500 mt-1">Efisiensi anggaran optimal</p>
      </div>
      <div class="dash-card p-5">
        <p class="text-xs font-medium text-gray-500">Blended ROAS</p>
        <p class="text-2xl font-bold text-brand-600 mt-2">${roas}x</p>
        <p class="text-[11px] text-emerald-600 font-semibold mt-1">Target benchmark ≥ 4.0x</p>
      </div>
      <div class="dash-card p-5">
        <p class="text-xs font-medium text-gray-500">Total Conversions</p>
        <p class="text-2xl font-bold text-gray-950 mt-2">${totalConv.toLocaleString('en-US')}</p>
        <p class="text-[11px] text-violetx-600 font-semibold mt-1">CTR rata-rata 3.84%</p>
      </div>
    </section>

    <section class="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5">
      <div class="dash-card p-5 lg:col-span-2 animate-in stagger-2">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 class="text-sm font-semibold text-gray-900">Revenue vs Target Performance</h3>
            <p class="text-xs text-gray-400">Klik legend untuk menampilkan/menyembunyikan seri data</p>
          </div>
          <div class="inline-flex bg-gray-100 rounded-full p-1 text-xs font-medium">
            ${['7D', '30D', '1Y']
              .map(
                (rng) => `
              <button type="button" data-analytics-range="${rng}" class="px-3 py-1 rounded-full transition cursor-pointer ${
                  uiState.analyticsRange === rng ? 'bg-white text-brand-600 shadow-xs font-semibold' : 'text-gray-500 hover:text-gray-800'
                }">${rng}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="relative h-64">
          <canvas id="analyticsAreaChart"></canvas>
        </div>
      </div>

      <div class="dash-card p-5 animate-in stagger-3">
        <h3 class="text-sm font-semibold text-gray-900">Revenue Share by Platform</h3>
        <p class="text-xs text-gray-400 mb-4">Klik segmen untuk filter channel global</p>
        <div class="relative h-64">
          <canvas id="analyticsDonutChart"></canvas>
        </div>
      </div>
    </section>

    <section class="dash-card p-5 mt-5 animate-in stagger-4">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 class="text-base font-semibold text-gray-900">Campaign Performance</h2>
          <p class="text-xs text-gray-400">Kelola kampanye pemasaran dan pantau ROAS secara real-time</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <input type="text" data-table-search="campaigns" value="${escHtml(st.search)}" placeholder="Cari kampanye..." class="px-3.5 py-1.5 rounded-full border border-gray-200 bg-gray-50 text-xs w-40 focus:outline-none focus:border-brand-500" />
          <select data-table-status="campaigns" class="px-3 py-1.5 rounded-full border border-gray-200 bg-white text-xs font-medium text-gray-700 cursor-pointer">
            <option value="All" ${st.status === 'All' ? 'selected' : ''}>Semua Status</option>
            <option value="Active" ${st.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Paused" ${st.status === 'Paused' ? 'selected' : ''}>Paused</option>
            <option value="Completed" ${st.status === 'Completed' ? 'selected' : ''}>Completed</option>
          </select>
          <button type="button" data-open-create="campaigns" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Tambah Kampanye
          </button>
        </div>
      </div>

      ${renderBulkBar('campaigns', ['Active', 'Paused', 'Completed'])}

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr class="bg-[#F7F8FB] text-[11px] font-medium text-gray-400">
              <th class="py-3 pl-3 pr-2 rounded-l-xl w-9"><input type="checkbox" data-select-all="campaigns" ${allSelected ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="campaigns" data-sort-col="name">Campaign ${renderSortIcon('campaigns', 'name')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="campaigns" data-sort-col="channel">Channel ${renderSortIcon('campaigns', 'channel')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="campaigns" data-sort-col="spend">Spend ${renderSortIcon('campaigns', 'spend')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="campaigns" data-sort-col="revenue">Revenue ${renderSortIcon('campaigns', 'revenue')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="campaigns" data-sort-col="conversions">Conversions ${renderSortIcon('campaigns', 'conversions')}</th>
              <th class="py-3 px-3">Status</th>
              <th class="py-3 pl-2 pr-3 rounded-r-xl text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-[13px]">
            ${
              pageRows.length === 0
                ? renderEmptyRow(8, 'campaigns')
                : pageRows
                    .map(
                      (c) => `
                  <tr class="table-row-interactive">
                    <td class="py-3.5 pl-3 pr-2"><input type="checkbox" data-select-row="campaigns" data-id="${escHtml(c.id)}" ${st.selected.has(c.id) ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></td>
                    <td class="py-3.5 px-3 font-semibold text-gray-900">
                      <button type="button" data-view-detail="campaigns" data-id="${escHtml(c.id)}" class="hover:text-brand-600 cursor-pointer">${escHtml(c.name)}</button>
                    </td>
                    <td class="py-3.5 px-3"><div class="inline-flex items-center gap-1.5">${getPlatformIcon(c.channel)}<span>${escHtml(c.channel)}</span></div></td>
                    <td class="py-3.5 px-3 text-gray-600">${fmtCurrency(c.spend, 0)}</td>
                    <td class="py-3.5 px-3 font-semibold text-gray-900">${fmtCurrency(c.revenue, 0)}</td>
                    <td class="py-3.5 px-3 text-gray-700">${Number(c.conversions).toLocaleString('en-US')}</td>
                    <td class="py-3.5 px-3">
                      <button type="button" data-cycle-status="campaigns" data-id="${escHtml(c.id)}" class="px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${getStatusBadgeClass(c.status)}">${escHtml(c.status)}</button>
                    </td>
                    <td class="py-3.5 pl-2 pr-3 text-right whitespace-nowrap">
                      <button type="button" data-view-detail="campaigns" data-id="${escHtml(c.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 cursor-pointer"><i data-lucide="eye" class="w-4 h-4"></i></button>
                      <button type="button" data-open-edit="campaigns" data-id="${escHtml(c.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                      <button type="button" data-delete-item="campaigns" data-id="${escHtml(c.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                    </td>
                  </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
      ${renderPaginationBar('campaigns', total, totalPages, startIdx, pageRows.length)}
    </section>
  `;
}

// ---------- TAB 3: CUSTOMERS ----------
function renderCustomersView() {
  const st = uiState.tables.customers;
  const { pageRows, total, totalPages, startIdx } = processTableData(
    appData.customers,
    'customers',
    ['name', 'email', 'company', 'plan'],
    'status'
  );
  const totalLtv = appData.customers.reduce((s, c) => s + Number(c.ltv || 0), 0);
  const activeCount = appData.customers.filter((c) => c.status === 'Active').length;
  const allSelected = pageRows.length > 0 && pageRows.every((r) => st.selected.has(r.id));

  return `
    <section class="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-in stagger-1">
      <div class="dash-card p-5 flex flex-col justify-between">
        <div>
          <span class="text-xs font-medium text-gray-500">Total Customers</span>
          <p class="text-3xl font-bold text-gray-950 mt-2">${appData.customers.length}</p>
          <p class="text-xs text-emerald-600 font-semibold mt-1">${activeCount} pelanggan aktif saat ini</p>
        </div>
        <div class="pt-4 mt-4 border-t border-gray-100 flex justify-between text-xs">
          <span class="text-gray-400">Akumulasi LTV</span>
          <span class="font-bold text-brand-600">${fmtCurrency(totalLtv, 0)}</span>
        </div>
      </div>
      <div class="dash-card p-5 lg:col-span-2">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h3 class="text-sm font-semibold text-gray-900">Customer LTV by Plan Tier</h3>
            <p class="text-xs text-gray-400">Otomatis ter-update saat Anda menambah atau mengedit pelanggan</p>
          </div>
        </div>
        <div class="relative h-44">
          <canvas id="customersBarChart"></canvas>
        </div>
      </div>
    </section>

    <section class="dash-card p-5 mt-5 animate-in stagger-2">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 class="text-base font-semibold text-gray-900">Customer Directory</h2>
        <div class="flex flex-wrap items-center gap-2">
          <input type="text" data-table-search="customers" value="${escHtml(st.search)}" placeholder="Cari pelanggan..." class="px-3.5 py-1.5 rounded-full border border-gray-200 bg-gray-50 text-xs w-44 focus:outline-none focus:border-brand-500" />
          <select data-table-status="customers" class="px-3 py-1.5 rounded-full border border-gray-200 bg-white text-xs font-medium text-gray-700 cursor-pointer">
            <option value="All" ${st.status === 'All' ? 'selected' : ''}>Semua Status</option>
            <option value="Active" ${st.status === 'Active' ? 'selected' : ''}>Active</option>
            <option value="At Risk" ${st.status === 'At Risk' ? 'selected' : ''}>At Risk</option>
            <option value="Churned" ${st.status === 'Churned' ? 'selected' : ''}>Churned</option>
          </select>
          <button type="button" data-open-create="customers" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer">
            <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Add Customer
          </button>
        </div>
      </div>

      ${renderBulkBar('customers', ['Active', 'At Risk', 'Churned'])}

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[740px]">
          <thead>
            <tr class="bg-[#F7F8FB] text-[11px] font-medium text-gray-400">
              <th class="py-3 pl-3 pr-2 rounded-l-xl w-9"><input type="checkbox" data-select-all="customers" ${allSelected ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="customers" data-sort-col="name">Customer ${renderSortIcon('customers', 'name')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="customers" data-sort-col="company">Company ${renderSortIcon('customers', 'company')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="customers" data-sort-col="plan">Plan ${renderSortIcon('customers', 'plan')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="customers" data-sort-col="ltv">Lifetime Value ${renderSortIcon('customers', 'ltv')}</th>
              <th class="py-3 px-3">Status</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="customers" data-sort-col="joined">Joined ${renderSortIcon('customers', 'joined')}</th>
              <th class="py-3 pl-2 pr-3 rounded-r-xl text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-[13px]">
            ${
              pageRows.length === 0
                ? renderEmptyRow(8, 'customers')
                : pageRows
                    .map(
                      (c) => `
                  <tr class="table-row-interactive">
                    <td class="py-3.5 pl-3 pr-2"><input type="checkbox" data-select-row="customers" data-id="${escHtml(c.id)}" ${st.selected.has(c.id) ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></td>
                    <td class="py-3.5 px-3">
                      <div class="flex items-center gap-2.5">
                        <img src="${escHtml(c.avatar || window.FALLBACK_AVATAR)}" alt="${escHtml(c.name)}" onerror="this.src=window.FALLBACK_AVATAR" class="w-8 h-8 rounded-full object-cover border border-gray-100" />
                        <div>
                          <button type="button" data-view-detail="customers" data-id="${escHtml(c.id)}" class="font-semibold text-gray-900 hover:text-brand-600 cursor-pointer block text-left">${escHtml(c.name)}</button>
                          <span class="text-[11px] text-gray-400">${escHtml(c.email)}</span>
                        </div>
                      </div>
                    </td>
                    <td class="py-3.5 px-3 text-gray-700">${escHtml(c.company)}</td>
                    <td class="py-3.5 px-3"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-50 text-brand-700">${escHtml(c.plan)}</span></td>
                    <td class="py-3.5 px-3 font-semibold text-gray-900">${fmtCurrency(c.ltv, 0)}</td>
                    <td class="py-3.5 px-3">
                      <button type="button" data-cycle-status="customers" data-id="${escHtml(c.id)}" class="px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${getStatusBadgeClass(c.status)}">${escHtml(c.status)}</button>
                    </td>
                    <td class="py-3.5 px-3 text-gray-500">${fmtDatePretty(c.joined)}</td>
                    <td class="py-3.5 pl-2 pr-3 text-right whitespace-nowrap">
                      <button type="button" data-view-detail="customers" data-id="${escHtml(c.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 cursor-pointer"><i data-lucide="eye" class="w-4 h-4"></i></button>
                      <button type="button" data-open-edit="customers" data-id="${escHtml(c.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                      <button type="button" data-delete-item="customers" data-id="${escHtml(c.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                    </td>
                  </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
      ${renderPaginationBar('customers', total, totalPages, startIdx, pageRows.length)}
    </section>
  `;
}

// ---------- TAB 4: BILLING ----------
function renderBillingView() {
  const st = uiState.tables.invoices;
  const { pageRows, total, totalPages, startIdx } = processTableData(
    appData.invoices,
    'invoices',
    ['number', 'customer', 'method'],
    'status'
  );
  const paidSum = appData.invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + Number(i.amount || 0), 0);
  const pendSum = appData.invoices.filter((i) => i.status === 'Pending').reduce((s, i) => s + Number(i.amount || 0), 0);
  const overSum = appData.invoices.filter((i) => i.status === 'Overdue').reduce((s, i) => s + Number(i.amount || 0), 0);
  const allSelected = pageRows.length > 0 && pageRows.every((r) => st.selected.has(r.id));

  return `
    <section class="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-in stagger-1">
      <div class="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="dash-card p-5">
          <span class="text-xs font-medium text-gray-500">Collected (Paid)</span>
          <p class="text-2xl font-bold text-emerald-600 mt-2">${fmtCurrency(paidSum, 0)}</p>
          <p class="text-[11px] text-gray-400 mt-1">Lunas & terverifikasi</p>
        </div>
        <div class="dash-card p-5">
          <span class="text-xs font-medium text-gray-500">Pending Invoices</span>
          <p class="text-2xl font-bold text-amber-600 mt-2">${fmtCurrency(pendSum, 0)}</p>
          <p class="text-[11px] text-gray-400 mt-1">Menunggu jatuh tempo</p>
        </div>
        <div class="dash-card p-5">
          <span class="text-xs font-medium text-gray-500">Overdue Balance</span>
          <p class="text-2xl font-bold text-rose-600 mt-2">${fmtCurrency(overSum, 0)}</p>
          <p class="text-[11px] text-gray-400 mt-1">Perlu tindak lanjut</p>
        </div>
      </div>
      <div class="dash-card p-5">
        <h3 class="text-sm font-semibold text-gray-900 mb-2">Status Tagihan</h3>
        <div class="relative h-36">
          <canvas id="billingDonutChart"></canvas>
        </div>
      </div>
    </section>

    <section class="dash-card p-5 mt-5 animate-in stagger-2">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 class="text-base font-semibold text-gray-900">Invoices & Payouts</h2>
        <div class="flex flex-wrap items-center gap-2">
          <input type="text" data-table-search="invoices" value="${escHtml(st.search)}" placeholder="Cari invoice..." class="px-3.5 py-1.5 rounded-full border border-gray-200 bg-gray-50 text-xs w-40 focus:outline-none focus:border-brand-500" />
          <select data-table-status="invoices" class="px-3 py-1.5 rounded-full border border-gray-200 bg-white text-xs font-medium text-gray-700 cursor-pointer">
            <option value="All" ${st.status === 'All' ? 'selected' : ''}>Semua Status</option>
            <option value="Paid" ${st.status === 'Paid' ? 'selected' : ''}>Paid</option>
            <option value="Pending" ${st.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Overdue" ${st.status === 'Overdue' ? 'selected' : ''}>Overdue</option>
          </select>
          <button type="button" data-open-create="invoices" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Create Invoice
          </button>
          <button type="button" id="exportInvoicesCsvBtn" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gray-950 hover:bg-gray-800 text-white text-xs font-medium cursor-pointer">
            <i data-lucide="download" class="w-3.5 h-3.5"></i> Export CSV
          </button>
        </div>
      </div>

      ${renderBulkBar('invoices', ['Paid', 'Pending', 'Overdue'])}

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr class="bg-[#F7F8FB] text-[11px] font-medium text-gray-400">
              <th class="py-3 pl-3 pr-2 rounded-l-xl w-9"><input type="checkbox" data-select-all="invoices" ${allSelected ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="invoices" data-sort-col="number">Invoice # ${renderSortIcon('invoices', 'number')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="invoices" data-sort-col="customer">Customer ${renderSortIcon('invoices', 'customer')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="invoices" data-sort-col="amount">Amount ${renderSortIcon('invoices', 'amount')}</th>
              <th class="py-3 px-3">Payment Method</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="invoices" data-sort-col="dueDate">Due Date ${renderSortIcon('invoices', 'dueDate')}</th>
              <th class="py-3 px-3">Status</th>
              <th class="py-3 pl-2 pr-3 rounded-r-xl text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-[13px]">
            ${
              pageRows.length === 0
                ? renderEmptyRow(8, 'invoices')
                : pageRows
                    .map(
                      (inv) => `
                  <tr class="table-row-interactive">
                    <td class="py-3.5 pl-3 pr-2"><input type="checkbox" data-select-row="invoices" data-id="${escHtml(inv.id)}" ${st.selected.has(inv.id) ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></td>
                    <td class="py-3.5 px-3 font-semibold text-gray-900">
                      <button type="button" data-view-detail="invoices" data-id="${escHtml(inv.id)}" class="hover:text-brand-600 cursor-pointer">${escHtml(inv.number)}</button>
                    </td>
                    <td class="py-3.5 px-3 text-gray-700">${escHtml(inv.customer)}</td>
                    <td class="py-3.5 px-3 font-semibold text-gray-900">${fmtCurrency(inv.amount)}</td>
                    <td class="py-3.5 px-3 text-gray-600">${escHtml(inv.method)}</td>
                    <td class="py-3.5 px-3 text-gray-500">${fmtDatePretty(inv.dueDate)}</td>
                    <td class="py-3.5 px-3">
                      <button type="button" data-cycle-status="invoices" data-id="${escHtml(inv.id)}" class="px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${getStatusBadgeClass(inv.status)}">${escHtml(inv.status)}</button>
                    </td>
                    <td class="py-3.5 pl-2 pr-3 text-right whitespace-nowrap">
                      <button type="button" data-view-detail="invoices" data-id="${escHtml(inv.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 cursor-pointer"><i data-lucide="eye" class="w-4 h-4"></i></button>
                      <button type="button" data-open-edit="invoices" data-id="${escHtml(inv.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                      <button type="button" data-delete-item="invoices" data-id="${escHtml(inv.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                    </td>
                  </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
      ${renderPaginationBar('invoices', total, totalPages, startIdx, pageRows.length)}
    </section>
  `;
}

// ---------- TAB 5: REPORTS ----------
function renderReportsView() {
  const st = uiState.tables.reports;
  const { pageRows, total, totalPages, startIdx } = processTableData(
    appData.reports,
    'reports',
    ['title', 'category', 'owner'],
    'status'
  );
  const allSelected = pageRows.length > 0 && pageRows.every((r) => st.selected.has(r.id));

  return `
    <section class="dash-card p-5 animate-in stagger-1">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 class="text-sm font-semibold text-gray-900">Quarterly Growth & Margin Trend</h3>
          <p class="text-xs text-gray-400">Ringkasan eksekutif performa pendapatan kotor dan margin bersih Heroes</p>
        </div>
        <button type="button" id="exportReportsCsvBtn" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gray-950 hover:bg-gray-800 text-white text-xs font-medium cursor-pointer">
          <i data-lucide="download" class="w-3.5 h-3.5"></i> Export All Reports
        </button>
      </div>
      <div class="relative h-56">
        <canvas id="reportsTrendChart"></canvas>
      </div>
    </section>

    <section class="dash-card p-5 mt-5 animate-in stagger-2">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 class="text-base font-semibold text-gray-900">Saved & Scheduled Reports</h2>
        <div class="flex flex-wrap items-center gap-2">
          <input type="text" data-table-search="reports" value="${escHtml(st.search)}" placeholder="Cari laporan..." class="px-3.5 py-1.5 rounded-full border border-gray-200 bg-gray-50 text-xs w-40 focus:outline-none focus:border-brand-500" />
          <select data-table-status="reports" class="px-3 py-1.5 rounded-full border border-gray-200 bg-white text-xs font-medium text-gray-700 cursor-pointer">
            <option value="All" ${st.status === 'All' ? 'selected' : ''}>Semua Status</option>
            <option value="Ready" ${st.status === 'Ready' ? 'selected' : ''}>Ready</option>
            <option value="Scheduled" ${st.status === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
          </select>
          <button type="button" data-open-create="reports" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer">
            <i data-lucide="file-plus-2" class="w-3.5 h-3.5"></i> New Report
          </button>
        </div>
      </div>

      ${renderBulkBar('reports', ['Ready', 'Scheduled'])}

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr class="bg-[#F7F8FB] text-[11px] font-medium text-gray-400">
              <th class="py-3 pl-3 pr-2 rounded-l-xl w-9"><input type="checkbox" data-select-all="reports" ${allSelected ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="reports" data-sort-col="title">Report Title ${renderSortIcon('reports', 'title')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="reports" data-sort-col="category">Category ${renderSortIcon('reports', 'category')}</th>
              <th class="py-3 px-3">Owner</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="reports" data-sort-col="rows">Records ${renderSortIcon('reports', 'rows')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="reports" data-sort-col="updated">Updated ${renderSortIcon('reports', 'updated')}</th>
              <th class="py-3 px-3">Status</th>
              <th class="py-3 pl-2 pr-3 rounded-r-xl text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-[13px]">
            ${
              pageRows.length === 0
                ? renderEmptyRow(8, 'reports')
                : pageRows
                    .map(
                      (r) => `
                  <tr class="table-row-interactive">
                    <td class="py-3.5 pl-3 pr-2"><input type="checkbox" data-select-row="reports" data-id="${escHtml(r.id)}" ${st.selected.has(r.id) ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></td>
                    <td class="py-3.5 px-3 font-semibold text-gray-900">
                      <button type="button" data-view-detail="reports" data-id="${escHtml(r.id)}" class="hover:text-brand-600 cursor-pointer">${escHtml(r.title)}</button>
                    </td>
                    <td class="py-3.5 px-3"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">${escHtml(r.category)}</span></td>
                    <td class="py-3.5 px-3 text-gray-600">${escHtml(r.owner)}</td>
                    <td class="py-3.5 px-3 text-gray-700">${Number(r.rows).toLocaleString('en-US')}</td>
                    <td class="py-3.5 px-3 text-gray-500">${fmtDatePretty(r.updated)}</td>
                    <td class="py-3.5 px-3">
                      <button type="button" data-cycle-status="reports" data-id="${escHtml(r.id)}" class="px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${getStatusBadgeClass(r.status)}">${escHtml(r.status)}</button>
                    </td>
                    <td class="py-3.5 pl-2 pr-3 text-right whitespace-nowrap">
                      <button type="button" data-view-detail="reports" data-id="${escHtml(r.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 cursor-pointer"><i data-lucide="eye" class="w-4 h-4"></i></button>
                      <button type="button" data-open-edit="reports" data-id="${escHtml(r.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                      <button type="button" data-delete-item="reports" data-id="${escHtml(r.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                    </td>
                  </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
      ${renderPaginationBar('reports', total, totalPages, startIdx, pageRows.length)}
    </section>
  `;
}

// ---------- TAB 6: SETTINGS ----------
function renderSettingsView() {
  const st = uiState.tables.team;
  const { pageRows, total, totalPages, startIdx } = processTableData(
    appData.team,
    'team',
    ['name', 'role', 'email'],
    'status'
  );
  const allSelected = pageRows.length > 0 && pageRows.every((r) => st.selected.has(r.id));

  return `
    <section class="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-in stagger-1">
      <!-- Workspace Brand Form -->
      <div class="dash-card p-5 lg:col-span-2">
        <h2 class="text-base font-semibold text-gray-900">Workspace & Brand Settings</h2>
        <p class="text-xs text-gray-400 mb-4">Perubahan identitas brand langsung diterapkan ke header dan disimpan di browser</p>
        <form id="brandSettingsForm" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Nama Brand / Workspace</label>
            <input type="text" name="name" value="${escHtml(appData.brand.name)}" required class="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-brand-500" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Tagline</label>
            <input type="text" name="tagline" value="${escHtml(appData.brand.tagline)}" class="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-brand-500" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Mata Uang Default</label>
            <select name="currency" class="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:border-brand-500">
              <option value="USD" ${appData.brand.currency === 'USD' ? 'selected' : ''}>USD ($)</option>
              <option value="EUR" ${appData.brand.currency === 'EUR' ? 'selected' : ''}>EUR (€)</option>
              <option value="IDR" ${appData.brand.currency === 'IDR' ? 'selected' : ''}>IDR (Rp)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Zona Waktu</label>
            <input type="text" name="timezone" value="${escHtml(appData.brand.timezone)}" class="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-brand-500" />
          </div>
          <div class="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <button type="button" id="settingsResetDataBtn" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer">
              <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Reset Data Default
            </button>
            <button type="submit" class="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer shadow-xs">
              <i data-lucide="save" class="w-3.5 h-3.5"></i> Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>

      <!-- Notification Toggles -->
      <div class="dash-card p-5 flex flex-col justify-between">
        <div>
          <h3 class="text-sm font-semibold text-gray-900">Preferensi Notifikasi</h3>
          <p class="text-xs text-gray-400 mb-4">Atur peringatan real-time untuk aktivitas bisnis</p>
          <div class="space-y-3.5">
            <label class="flex items-center justify-between gap-3 cursor-pointer">
              <span class="text-xs text-gray-700 font-medium">Peringatan Pesanan Baru</span>
              <input type="checkbox" data-pref-toggle="notifOrder" ${appData.brand.notifOrder ? 'checked' : ''} class="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 cursor-pointer" />
            </label>
            <label class="flex items-center justify-between gap-3 cursor-pointer">
              <span class="text-xs text-gray-700 font-medium">Deteksi Risiko Churn</span>
              <input type="checkbox" data-pref-toggle="notifChurn" ${appData.brand.notifChurn ? 'checked' : ''} class="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 cursor-pointer" />
            </label>
            <label class="flex items-center justify-between gap-3 cursor-pointer">
              <span class="text-xs text-gray-700 font-medium">Ringkasan Mingguan Otomatis</span>
              <input type="checkbox" data-pref-toggle="notifWeekly" ${appData.brand.notifWeekly ? 'checked' : ''} class="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 cursor-pointer" />
            </label>
          </div>
        </div>
        <div class="mt-5 p-3.5 rounded-xl bg-brand-50/70 border border-brand-100">
          <p class="text-[11px] font-semibold text-brand-900">Tema Aktif: Royal Indigo & Violet</p>
          <div class="flex items-center gap-2 mt-2">
            <span class="w-5 h-5 rounded-full bg-[#4F46E5] ring-2 ring-white shadow-xs"></span>
            <span class="w-5 h-5 rounded-full bg-[#8B5CF6] ring-2 ring-white shadow-xs"></span>
            <span class="w-5 h-5 rounded-full bg-[#F59E0B] ring-2 ring-white shadow-xs"></span>
            <span class="w-5 h-5 rounded-full bg-[#111827] ring-2 ring-white shadow-xs"></span>
          </div>
        </div>
      </div>
    </section>

    <!-- Team Members CRUD Table -->
    <section class="dash-card p-5 mt-5 animate-in stagger-2">
      <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 class="text-base font-semibold text-gray-900">Team Members & Access</h2>
        <div class="flex flex-wrap items-center gap-2">
          <input type="text" data-table-search="team" value="${escHtml(st.search)}" placeholder="Cari anggota..." class="px-3.5 py-1.5 rounded-full border border-gray-200 bg-gray-50 text-xs w-40 focus:outline-none focus:border-brand-500" />
          <button type="button" data-open-create="team" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer">
            <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Invite Member
          </button>
        </div>
      </div>

      ${renderBulkBar('team', ['Active', 'Invited'])}

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr class="bg-[#F7F8FB] text-[11px] font-medium text-gray-400">
              <th class="py-3 pl-3 pr-2 rounded-l-xl w-9"><input type="checkbox" data-select-all="team" ${allSelected ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="team" data-sort-col="name">Name ${renderSortIcon('team', 'name')}</th>
              <th class="py-3 px-3 cursor-pointer" data-sort-table="team" data-sort-col="role">Role ${renderSortIcon('team', 'role')}</th>
              <th class="py-3 px-3">Email</th>
              <th class="py-3 px-3">Status</th>
              <th class="py-3 pl-2 pr-3 rounded-r-xl text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-[13px]">
            ${
              pageRows.length === 0
                ? renderEmptyRow(6, 'team')
                : pageRows
                    .map(
                      (m) => `
                  <tr class="table-row-interactive">
                    <td class="py-3.5 pl-3 pr-2"><input type="checkbox" data-select-row="team" data-id="${escHtml(m.id)}" ${st.selected.has(m.id) ? 'checked' : ''} class="rounded border-gray-300 text-brand-600 cursor-pointer" /></td>
                    <td class="py-3.5 px-3 font-semibold text-gray-900">${escHtml(m.name)}</td>
                    <td class="py-3.5 px-3 text-gray-600">${escHtml(m.role)}</td>
                    <td class="py-3.5 px-3 text-gray-500">${escHtml(m.email)}</td>
                    <td class="py-3.5 px-3">
                      <button type="button" data-cycle-status="team" data-id="${escHtml(m.id)}" class="px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${getStatusBadgeClass(m.status)}">${escHtml(m.status)}</button>
                    </td>
                    <td class="py-3.5 pl-2 pr-3 text-right whitespace-nowrap">
                      <button type="button" data-open-edit="team" data-id="${escHtml(m.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                      <button type="button" data-delete-item="team" data-id="${escHtml(m.id)}" class="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                    </td>
                  </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
      ${renderPaginationBar('team', total, totalPages, startIdx, pageRows.length)}
    </section>
  `;
}

// =========================================================================
// 8. INTERACTIVE CHART.JS BUILDERS (WITH SAFE DESTROY & CROSSHAIR)
// =========================================================================
const verticalCrosshairPlugin = {
  id: 'verticalCrosshair',
  afterDraw(chart) {
    if (chart.tooltip && chart.tooltip._active && chart.tooltip._active.length) {
      const activePoint = chart.tooltip._active[0];
      const ctx = chart.ctx;
      const x = activePoint.element.x;
      const topY = chart.scales.y.top;
      const bottomY = chart.scales.y.bottom;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(x, topY);
      ctx.lineTo(x, bottomY);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(79, 70, 229, 0.35)';
      ctx.stroke();
      ctx.restore();
    }
  },
};

function initChartsForTab(tab) {
  destroyAllCharts();

  const kpi = computeKPIs();

  if (tab === 'overview') {
    // 1. Net Revenue Growth Dual-Line Chart (1:1 Match)
    const netCanvas = document.getElementById('netGrowthChart');
    if (netCanvas) {
      const ctx = netCanvas.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 0, 140);
      grad.addColorStop(0, 'rgba(79, 70, 229, 0.22)');
      grad.addColorStop(1, 'rgba(79, 70, 229, 0.0)');

      const m = kpi.mult;
      const labels = ['Aug 1', 'Aug 6', 'Aug 11', 'Aug 16', 'Aug 21', 'Aug 26', 'Aug 31'];
      const currentSeries = [420, 1280, 1490, 2510, 2790, 3680, 4420].map((v) => Math.round(v * m));
      const baselineSeries = [380, 1020, 1850, 2120, 2290, 3210, 4880].map((v) => Math.round(v * m));

      chartInstances.netGrowthChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Current Period',
              data: currentSeries,
              borderColor: '#4F46E5',
              backgroundColor: grad,
              fill: true,
              borderWidth: 2.2,
              tension: 0.22,
              pointRadius: [0, 0, 0, 0, 4, 0, 0],
              pointHoverRadius: 5,
              pointBackgroundColor: '#4F46E5',
              pointBorderColor: '#FFFFFF',
              pointBorderWidth: 2,
            },
            {
              label: 'Previous Baseline',
              data: baselineSeries,
              borderColor: '#CBD5E1',
              borderWidth: 1.7,
              tension: 0.25,
              pointRadius: 0,
              pointHoverRadius: 4,
              pointBackgroundColor: '#94A3B8',
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          onClick: (_evt, elements) => {
            if (elements.length > 0) {
              const idx = elements[0].index;
              showToast(`Detail ${labels[idx]}: Net Revenue ${fmtCurrency(currentSeries[idx], 0)}`, 'info');
            }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#111827',
              titleFont: { size: 11, weight: '600' },
              bodyFont: { size: 11 },
              padding: 10,
              cornerRadius: 10,
              callbacks: {
                label: (c) => ` ${c.dataset.label}: ${fmtCurrency(c.parsed.y, 0)}`,
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: {
                color: '#9CA3AF',
                font: { size: 10 },
                maxRotation: 0,
                callback: function (val, idx) {
                  return idx === 0 || idx === 6 ? this.getLabelForValue(val) : '';
                },
              },
            },
            y: {
              min: 0,
              max: 5500,
              border: { display: false },
              grid: { color: '#F1F5F9', borderDash: [4, 4] },
              ticks: {
                stepSize: 2625,
                color: '#6B7280',
                font: { size: 10 },
                callback: (v) => (v === 0 ? '$0.00' : v >= 5000 ? '$5.250,00' : ''),
              },
            },
          },
        },
        plugins: [verticalCrosshairPlugin],
      });
    }

    // 2. Active Users Capsule Bar Chart (1:1 Match)
    const usersCanvas = document.getElementById('activeUsersBarChart');
    if (usersCanvas) {
      const ctx = usersCanvas.getContext('2d');
      const barData = [22, 34, 48, 62, 82, 74, 52, 68, 86, 98, 44].map((v) =>
        Math.min(100, Math.round(v * kpi.mult))
      );
      const barColors = barData.map((_, i) => {
        if (i >= 6 && i <= 9) {
          const shades = ['#A5B4FC', '#818CF8', '#6366F1', '#4F46E5'];
          return shades[i - 6];
        }
        return '#E5E7EB';
      });

      chartInstances.activeUsersBarChart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'],
          datasets: [
            {
              label: 'Active Ratio',
              data: barData,
              backgroundColor: barColors,
              hoverBackgroundColor: '#4338CA',
              borderRadius: 999,
              borderSkipped: false,
              barPercentage: 0.72,
              categoryPercentage: 0.85,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onClick: (_e, els) => {
            if (els.length > 0) {
              const idx = els[0].index;
              showToast(`Jam ${['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00'][idx]}: ${barData[idx]}% pengguna aktif`, 'info');
            }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#111827',
              padding: 8,
              cornerRadius: 8,
              callbacks: { label: (c) => ` Aktivitas: ${c.parsed.y}%` },
            },
          },
          scales: {
            x: { display: false },
            y: { display: false, min: 0, max: 105 },
          },
        },
      });
    }
  } else if (tab === 'analytics') {
    const areaEl = document.getElementById('analyticsAreaChart');
    if (areaEl) {
      const ctx = areaEl.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 0, 240);
      grad.addColorStop(0, 'rgba(79, 70, 229, 0.25)');
      grad.addColorStop(1, 'rgba(79, 70, 229, 0.0)');
      const rangeSets = {
        '7D': {
          labels: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
          rev: [8400, 10200, 9600, 12800, 15100, 14200, 16900],
          tgt: [8000, 9000, 9500, 11000, 12500, 13000, 14000],
        },
        '30D': {
          labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'],
          rev: [14200, 18900, 17400, 24100, 28600, 32400],
          tgt: [15000, 17000, 19000, 21000, 24000, 27000],
        },
        '1Y': {
          labels: ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'],
          rev: [48000, 56000, 64000, 72500, 81200, 94800],
          tgt: [45000, 52000, 60000, 68000, 75000, 85000],
        },
      };
      const set = rangeSets[uiState.analyticsRange] || rangeSets['30D'];
      chartInstances.analyticsAreaChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: set.labels,
          datasets: [
            {
              label: 'Actual Revenue',
              data: set.rev,
              borderColor: '#4F46E5',
              backgroundColor: grad,
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointRadius: 3.5,
              pointBackgroundColor: '#4F46E5',
            },
            {
              label: 'Target',
              data: set.tgt,
              borderColor: '#F59E0B',
              borderDash: [5, 5],
              tension: 0.3,
              borderWidth: 2,
              pointRadius: 2.5,
              pointBackgroundColor: '#F59E0B',
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
          },
          scales: {
            x: { grid: { display: false }, border: { display: false } },
            y: { border: { display: false }, grid: { color: '#F1F5F9' }, ticks: { callback: (v) => '$' + v / 1000 + 'k' } },
          },
        },
        plugins: [verticalCrosshairPlugin],
      });
    }

    const donutEl = document.getElementById('analyticsDonutChart');
    if (donutEl) {
      const grouped = {};
      appData.campaigns.forEach((c) => {
        grouped[c.channel] = (grouped[c.channel] || 0) + Number(c.revenue || 0);
      });
      const labels = Object.keys(grouped);
      const values = Object.values(grouped);
      chartInstances.analyticsDonutChart = new Chart(donutEl.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels,
          datasets: [
            {
              data: values,
              backgroundColor: ['#4F46E5', '#8B5CF6', '#F59E0B', '#10B981', '#06B6D4'],
              borderWidth: 0,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          onClick: (_e, els) => {
            if (els.length > 0) {
              const ch = labels[els[0].index];
              uiState.channel = ch;
              document.getElementById('channelLabel').textContent = ch;
              showToast(`Filter channel aktif: ${ch}`, 'info');
            }
          },
          plugins: {
            legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
          },
        },
      });
    }
  } else if (tab === 'customers') {
    const el = document.getElementById('customersBarChart');
    if (el) {
      const tiers = ['Enterprise', 'Pro', 'Starter'];
      const vals = tiers.map((t) =>
        appData.customers.filter((c) => c.plan === t).reduce((s, c) => s + Number(c.ltv || 0), 0)
      );
      chartInstances.customersBarChart = new Chart(el.getContext('2d'), {
        type: 'bar',
        data: {
          labels: tiers,
          datasets: [
            {
              label: 'Total LTV ($)',
              data: vals,
              backgroundColor: ['#4F46E5', '#8B5CF6', '#F59E0B'],
              borderRadius: 10,
              barThickness: 36,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { grid: { display: false }, border: { display: false } },
            y: { border: { display: false }, grid: { color: '#F1F5F9' }, ticks: { callback: (v) => '$' + v / 1000 + 'k' } },
          },
        },
      });
    }
  } else if (tab === 'billing') {
    const el = document.getElementById('billingDonutChart');
    if (el) {
      const statuses = ['Paid', 'Pending', 'Overdue'];
      const counts = statuses.map((s) => appData.invoices.filter((i) => i.status === s).length);
      chartInstances.billingDonutChart = new Chart(el.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: statuses,
          datasets: [{ data: counts, backgroundColor: ['#10B981', '#F59E0B', '#EF4444'], borderWidth: 0 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } } },
        },
      });
    }
  } else if (tab === 'reports') {
    const el = document.getElementById('reportsTrendChart');
    if (el) {
      chartInstances.reportsTrendChart = new Chart(el.getContext('2d'), {
        type: 'bar',
        data: {
          labels: ['Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025', 'Q1 2026', 'Q2 2026'],
          datasets: [
            { label: 'Gross Revenue ($k)', data: [142, 168, 195, 238, 264, 298], backgroundColor: '#4F46E5', borderRadius: 8 },
            { label: 'Net Margin ($k)', data: [48, 59, 71, 92, 108, 126], backgroundColor: '#8B5CF6', borderRadius: 8 },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } } },
          scales: {
            x: { grid: { display: false }, border: { display: false } },
            y: { border: { display: false }, grid: { color: '#F1F5F9' } },
          },
        },
      });
    }
  }
}

// =========================================================================
// 9. MASTER RENDER & COUNT-UP ORCHESTRATOR
// =========================================================================
function renderApp(animateNumbers = false) {
  syncBrandHeader();
  renderNotifications();
  const main = document.getElementById('mainContent');
  if (!main) return;

  if (uiState.activeTab === 'overview') main.innerHTML = renderOverviewView();
  else if (uiState.activeTab === 'analytics') main.innerHTML = renderAnalyticsView();
  else if (uiState.activeTab === 'customers') main.innerHTML = renderCustomersView();
  else if (uiState.activeTab === 'billing') main.innerHTML = renderBillingView();
  else if (uiState.activeTab === 'reports') main.innerHTML = renderReportsView();
  else if (uiState.activeTab === 'settings') main.innerHTML = renderSettingsView();

  renderIcons();
  initChartsForTab(uiState.activeTab);

  if (animateNumbers && uiState.activeTab === 'overview') {
    const kpi = computeKPIs();
    animateCountUp(document.getElementById('kpiMrrVal'), kpi.mrr, fmtEuroStyle);
    animateCountUp(document.getElementById('kpiNetVal'), kpi.netGrowth, fmtEuroStyle);
    animateCountUp(document.getElementById('kpiActivePct'), kpi.activePct, (v) => Math.round(v) + '%');
  }
}

// =========================================================================
// 10. CRUD FORM SCHEMAS, MODAL, DETAIL DRAWER & DELETE CONFIRMATION
// =========================================================================
const ENTITY_SCHEMAS = {
  products: {
    label: 'Produk & Pesanan',
    statusCycle: ['Waiting for payment', 'Paid', 'Shipped', 'Cancelled'],
    fields: [
      { name: 'product', label: 'Nama Produk', type: 'text', required: true, placeholder: 'misal: Heroes Watch Pro' },
      { name: 'order', label: 'Kode Order', type: 'text', required: true, placeholder: 'misal: W82099XX' },
      { name: 'status', label: 'Status', type: 'select', options: ['Waiting for payment', 'Paid', 'Shipped', 'Cancelled'], required: true },
      { name: 'price', label: 'Harga ($)', type: 'number', step: '0.01', required: true },
      { name: 'date', label: 'Tanggal', type: 'date', required: true },
      { name: 'platform', label: 'Platform', type: 'select', options: ['TikTok Shop', 'Shopify', 'Amazon', 'Direct Web'], required: true },
      { name: 'tax', label: 'Pajak ($)', type: 'number', step: '0.01', required: true },
      { name: 'discount', label: 'Diskon ($)', type: 'number', step: '0.01', required: true },
      { name: 'img', label: 'URL Gambar Produk (opsional)', type: 'image', placeholder: 'Kosongkan untuk gambar default' },
      { name: 'notes', label: 'Catatan', type: 'textarea', placeholder: 'Detail tambahan pesanan...' },
    ],
  },
  campaigns: {
    label: 'Kampanye',
    statusCycle: ['Active', 'Paused', 'Completed'],
    fields: [
      { name: 'name', label: 'Nama Kampanye', type: 'text', required: true },
      { name: 'channel', label: 'Channel', type: 'select', options: ['TikTok Shop', 'Shopify', 'Amazon', 'Direct Web'], required: true },
      { name: 'spend', label: 'Ad Spend ($)', type: 'number', required: true },
      { name: 'revenue', label: 'Revenue ($)', type: 'number', required: true },
      { name: 'conversions', label: 'Conversions', type: 'number', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Paused', 'Completed'], required: true },
    ],
  },
  customers: {
    label: 'Pelanggan',
    statusCycle: ['Active', 'At Risk', 'Churned'],
    fields: [
      { name: 'name', label: 'Nama Lengkap', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'company', label: 'Perusahaan', type: 'text', required: true },
      { name: 'plan', label: 'Paket Langganan', type: 'select', options: ['Enterprise', 'Pro', 'Starter'], required: true },
      { name: 'ltv', label: 'Lifetime Value ($)', type: 'number', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'At Risk', 'Churned'], required: true },
      { name: 'joined', label: 'Tanggal Bergabung', type: 'date', required: true },
      { name: 'avatar', label: 'URL Avatar (opsional)', type: 'image' },
    ],
  },
  invoices: {
    label: 'Invoice',
    statusCycle: ['Paid', 'Pending', 'Overdue'],
    fields: [
      { name: 'number', label: 'Nomor Invoice', type: 'text', required: true, placeholder: 'INV-2026-0410' },
      { name: 'customer', label: 'Nama Pelanggan', type: 'text', required: true },
      { name: 'amount', label: 'Nominal ($)', type: 'number', step: '0.01', required: true },
      { name: 'method', label: 'Metode Pembayaran', type: 'select', options: ['Stripe Card', 'Bank Transfer', 'Wire Transfer', 'PayPal'], required: true },
      { name: 'dueDate', label: 'Jatuh Tempo', type: 'date', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['Paid', 'Pending', 'Overdue'], required: true },
    ],
  },
  reports: {
    label: 'Laporan',
    statusCycle: ['Ready', 'Scheduled'],
    fields: [
      { name: 'title', label: 'Judul Laporan', type: 'text', required: true },
      { name: 'category', label: 'Kategori', type: 'select', options: ['Financial', 'Marketing', 'Retention', 'Compliance'], required: true },
      { name: 'owner', label: 'Penanggung Jawab', type: 'text', required: true },
      { name: 'rows', label: 'Jumlah Baris Data', type: 'number', required: true },
      { name: 'updated', label: 'Tanggal Update', type: 'date', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['Ready', 'Scheduled'], required: true },
    ],
  },
  team: {
    label: 'Anggota Tim',
    statusCycle: ['Active', 'Invited'],
    fields: [
      { name: 'name', label: 'Nama Lengkap', type: 'text', required: true },
      { name: 'role', label: 'Jabatan / Peran', type: 'text', required: true },
      { name: 'email', label: 'Email Kerja', type: 'email', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Invited'], required: true },
    ],
  },
};

let activeCrudCtx = null; // { entity, mode: 'create'|'edit', id }
let activeConfirmCallback = null;

function openCrudModal(entity, mode, id = null) {
  const schema = ENTITY_SCHEMAS[entity];
  if (!schema) return;
  activeCrudCtx = { entity, mode, id };
  const existing = mode === 'edit' ? appData[entity].find((x) => x.id === id) : null;

  document.getElementById('crudModalTitle').textContent =
    mode === 'edit' ? `Edit ${schema.label}` : `Tambah ${schema.label}`;
  document.getElementById('crudModalSubtitle').textContent =
    mode === 'edit' ? 'Perbarui informasi dan simpan perubahan secara real-time' : 'Data baru akan langsung menyinkronkan grafik & tabel';

  const container = document.getElementById('crudModalFields');
  container.innerHTML = schema.fields
    .map((f) => {
      const val = existing ? existing[f.name] ?? '' : f.type === 'date' ? '2026-04-18' : '';
      if (f.type === 'select') {
        return `
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">${escHtml(f.label)} ${f.required ? '<span class="text-rose-500">*</span>' : ''}</label>
            <select name="${escHtml(f.name)}" class="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-xs text-gray-800 focus:outline-none focus:border-brand-500">
              ${f.options.map((opt) => `<option value="${escHtml(opt)}" ${val === opt ? 'selected' : ''}>${escHtml(opt)}</option>`).join('')}
            </select>
            <p data-err="${escHtml(f.name)}" class="hidden text-[11px] text-rose-600 mt-1"></p>
          </div>`;
      }
      if (f.type === 'textarea') {
        return `
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">${escHtml(f.label)}</label>
            <textarea name="${escHtml(f.name)}" rows="2" placeholder="${escHtml(f.placeholder || '')}" class="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-800 focus:outline-none focus:border-brand-500">${escHtml(val)}</textarea>
          </div>`;
      }
      if (f.type === 'image') {
        return `
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">${escHtml(f.label)}</label>
            <div class="flex items-center gap-3">
              <img id="preview_${escHtml(f.name)}" src="${escHtml(val || (entity === 'customers' ? window.FALLBACK_AVATAR : IMG_ASSETS.watch))}" onerror="this.src=window.FALLBACK_PRODUCT" class="w-10 h-10 rounded-xl object-cover border border-gray-200 shrink-0" />
              <input type="text" name="${escHtml(f.name)}" value="${escHtml(val)}" placeholder="${escHtml(f.placeholder || 'https://...')}" data-img-preview="preview_${escHtml(f.name)}" class="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-800 focus:outline-none focus:border-brand-500" />
            </div>
          </div>`;
      }
      return `
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">${escHtml(f.label)} ${f.required ? '<span class="text-rose-500">*</span>' : ''}</label>
          <input type="${escHtml(f.type)}" name="${escHtml(f.name)}" value="${escHtml(val)}" ${f.step ? `step="${escHtml(f.step)}"` : ''} placeholder="${escHtml(f.placeholder || '')}" class="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-800 focus:outline-none focus:border-brand-500" />
          <p data-err="${escHtml(f.name)}" class="hidden text-[11px] text-rose-600 mt-1"></p>
        </div>`;
    })
    .join('');

  document.getElementById('crudModalBackdrop').classList.remove('hidden');
  renderIcons();
}

function closeCrudModal() {
  document.getElementById('crudModalBackdrop').classList.add('hidden');
  activeCrudCtx = null;
}

function openDetailDrawer(entity, id) {
  const schema = ENTITY_SCHEMAS[entity];
  const item = appData[entity] && appData[entity].find((x) => x.id === id);
  if (!schema || !item) return;

  document.getElementById('detailDrawerBadge').textContent = schema.label;
  document.getElementById('detailDrawerTitle').textContent = item.product || item.name || item.number || item.title || 'Detail';

  const imgUrl = item.img || item.avatar;
  const body = document.getElementById('detailDrawerBody');
  body.innerHTML = `
    ${
      imgUrl
        ? `<div class="rounded-2xl overflow-hidden border border-gray-100 bg-gray-50 h-44 flex items-center justify-center">
            <img src="${escHtml(imgUrl)}" alt="Preview" onerror="this.src=window.FALLBACK_PRODUCT" class="w-full h-full object-cover" />
          </div>`
        : ''
    }
    <div class="grid grid-cols-1 gap-3">
      ${schema.fields
        .filter((f) => f.type !== 'image')
        .map((f) => {
          let displayVal = item[f.name];
          if (['price', 'tax', 'discount', 'spend', 'revenue', 'ltv', 'amount'].includes(f.name)) {
            displayVal = fmtCurrency(displayVal);
          } else if (['date', 'joined', 'dueDate', 'updated'].includes(f.name)) {
            displayVal = fmtDatePretty(displayVal);
          }
          return `
            <div class="flex items-start justify-between gap-4 py-2.5 border-b border-gray-100 text-xs">
              <span class="text-gray-400 font-medium">${escHtml(f.label)}</span>
              <span class="text-gray-900 font-semibold text-right">${escHtml(displayVal || '-')}</span>
            </div>`;
        })
        .join('')}
    </div>
  `;

  document.getElementById('detailDrawerFooter').innerHTML = `
    <button type="button" id="drawerEditBtn" class="px-4 py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer">Edit Item</button>
    <button type="button" id="drawerDeleteBtn" class="px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold cursor-pointer">Hapus</button>
  `;
  document.getElementById('drawerEditBtn').onclick = () => {
    closeDetailDrawer();
    openCrudModal(entity, 'edit', id);
  };
  document.getElementById('drawerDeleteBtn').onclick = () => {
    closeDetailDrawer();
    confirmAction('Hapus Data Ini?', 'Data yang dihapus akan langsung memperbarui statistik dan grafik.', () => {
      appData[entity] = appData[entity].filter((x) => x.id !== id);
      uiState.tables[entity].selected.delete(id);
      saveState();
      renderApp(true);
      showToast('Data berhasil dihapus', 'success');
    });
  };

  document.getElementById('detailDrawerBackdrop').classList.remove('hidden');
  renderIcons();
}

function closeDetailDrawer() {
  document.getElementById('detailDrawerBackdrop').classList.add('hidden');
}

function confirmAction(title, desc, onConfirm) {
  document.getElementById('confirmModalTitle').textContent = title;
  document.getElementById('confirmModalDesc').textContent = desc;
  activeConfirmCallback = onConfirm;
  document.getElementById('confirmModalBackdrop').classList.remove('hidden');
}

function closeConfirmModal() {
  document.getElementById('confirmModalBackdrop').classList.add('hidden');
  activeConfirmCallback = null;
}

function closeAllPopovers() {
  ['notifDropdown', 'profileDropdown', 'seasonMenu', 'channelMenu'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

// =========================================================================
// 11. EVENT LISTENERS (DELEGATED & ZERO DEAD CONTROLS)
// =========================================================================
function bindGlobalEvents() {
  // Tab switching (Desktop & Mobile)
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.activeTab = btn.dataset.tab;
      document.getElementById('mobileDrawerBackdrop').classList.add('hidden');
      closeAllPopovers();
      renderApp(uiState.activeTab === 'overview');
    });
  });

  // Mobile Drawer
  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    document.getElementById('mobileDrawerBackdrop').classList.remove('hidden');
  });
  document.getElementById('closeMobileDrawerBtn').addEventListener('click', () => {
    document.getElementById('mobileDrawerBackdrop').classList.add('hidden');
  });
  document.getElementById('mobileDrawerBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'mobileDrawerBackdrop') e.target.classList.add('hidden');
  });

  // Header Quick Icon Buttons
  document.getElementById('topSettingsBtn').addEventListener('click', () => {
    uiState.activeTab = 'settings';
    renderApp(false);
  });
  document.getElementById('topReportsBtn').addEventListener('click', () => {
    uiState.activeTab = 'reports';
    renderApp(false);
  });
  document.getElementById('pillStableBtn').addEventListener('click', () => {
    showToast('Indeks Stabilitas 1,21%: Volatilitas MRR berada di zona sehat.', 'info');
  });
  document.getElementById('pillGrowingBtn').addEventListener('click', () => {
    uiState.activeTab = 'analytics';
    renderApp(false);
    showToast('Membuka analisis pertumbuhan +5,30%', 'info');
  });

  // Popovers: Notifications, Profile, Season, Channel
  const toggleMenu = (btnId, menuId) => {
    document.getElementById(btnId).addEventListener('click', (e) => {
      e.stopPropagation();
      const menu = document.getElementById(menuId);
      const wasHidden = menu.classList.contains('hidden');
      closeAllPopovers();
      if (wasHidden) menu.classList.remove('hidden');
    });
  };
  toggleMenu('notifBtn', 'notifDropdown');
  toggleMenu('profileBtn', 'profileDropdown');
  toggleMenu('seasonBtn', 'seasonMenu');
  toggleMenu('channelBtn', 'channelMenu');

  // Mark notifications read
  document.getElementById('markAllReadBtn').addEventListener('click', () => {
    appData.notifications.forEach((n) => (n.read = true));
    saveState();
    renderNotifications();
    showToast('Semua notifikasi ditandai sudah dibaca', 'info');
  });
  document.getElementById('notifList').addEventListener('click', (e) => {
    const item = e.target.closest('.notif-item');
    if (!item) return;
    const n = appData.notifications.find((x) => x.id === item.dataset.notifId);
    if (n) {
      n.read = true;
      saveState();
      renderNotifications();
    }
  });

  // Profile menu items
  document.querySelectorAll('[data-profile-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.activeTab = btn.dataset.profileNav;
      closeAllPopovers();
      renderApp(false);
    });
  });
  document.getElementById('profileExportBtn').addEventListener('click', () => {
    closeAllPopovers();
    exportCSV(
      'heroes-products.csv',
      ['Product', 'Order', 'Status', 'Price', 'Date', 'Platform', 'Tax', 'Discount'],
      appData.products.map((p) => [p.product, p.order, p.status, p.price, p.date, p.platform, p.tax, p.discount])
    );
  });
  const triggerReset = () => {
    closeAllPopovers();
    confirmAction(
      'Reset Data Default?',
      'Seluruh perubahan CRUD dan pengaturan akan dikembalikan ke data awal Heroes.',
      () => {
        appData = getDefaultData();
        Object.values(uiState.tables).forEach((t) => {
          t.search = '';
          t.status = 'All';
          t.page = 1;
          t.selected.clear();
        });
        uiState.channel = 'All';
        uiState.season = '2026 Season';
        uiState.globalSearch = '';
        document.getElementById('channelLabel').textContent = 'All';
        document.getElementById('seasonLabel').textContent = '2026 Season';
        document.getElementById('globalSearchInput').value = '';
        saveState();
        renderApp(true);
        showToast('Data berhasil dikembalikan ke default', 'success');
      }
    );
  };
  document.getElementById('profileResetBtn').addEventListener('click', triggerReset);
  document.getElementById('footerResetBtn').addEventListener('click', triggerReset);

  // Season selector
  document.querySelectorAll('[data-season]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.season = btn.dataset.season;
      document.getElementById('seasonLabel').textContent = uiState.season;
      closeAllPopovers();
      renderApp(true);
      showToast(`Periode diubah ke ${uiState.season}`, 'info');
    });
  });

  // Channel selector
  document.querySelectorAll('[data-channel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.channel = btn.dataset.channel;
      document.getElementById('channelLabel').textContent = uiState.channel;
      uiState.tables.products.page = 1;
      closeAllPopovers();
      renderApp(true);
      showToast(`Filter platform: ${uiState.channel}`, 'info');
    });
  });

  // Global search
  const gSearch = document.getElementById('globalSearchInput');
  const gClear = document.getElementById('clearGlobalSearchBtn');
  gSearch.addEventListener('input', () => {
    uiState.globalSearch = gSearch.value;
    gClear.classList.toggle('hidden', !gSearch.value);
    renderApp(false);
  });
  gClear.addEventListener('click', () => {
    gSearch.value = '';
    uiState.globalSearch = '';
    gClear.classList.add('hidden');
    renderApp(false);
  });

  // Click outside popovers
  document.addEventListener('click', (e) => {
    if (
      !e.target.closest('#notifWrapper') &&
      !e.target.closest('#profileWrapper') &&
      !e.target.closest('#seasonDropdownWrap') &&
      !e.target.closest('#channelDropdownWrap')
    ) {
      closeAllPopovers();
    }
  });

  // Escape key closes all modals, drawers & dropdowns
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllPopovers();
      closeCrudModal();
      closeDetailDrawer();
      closeConfirmModal();
      document.getElementById('mobileDrawerBackdrop').classList.add('hidden');
    }
  });

  // Modal & Drawer close triggers
  document.getElementById('closeCrudModalBtn').addEventListener('click', closeCrudModal);
  document.getElementById('cancelCrudModalBtn').addEventListener('click', closeCrudModal);
  document.getElementById('crudModalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'crudModalBackdrop') closeCrudModal();
  });
  document.getElementById('closeDetailDrawerBtn').addEventListener('click', closeDetailDrawer);
  document.getElementById('detailDrawerBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'detailDrawerBackdrop') closeDetailDrawer();
  });
  document.getElementById('cancelConfirmBtn').addEventListener('click', closeConfirmModal);
  document.getElementById('confirmModalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'confirmModalBackdrop') closeConfirmModal();
  });
  document.getElementById('proceedConfirmBtn').addEventListener('click', () => {
    const fn = activeConfirmCallback;
    closeConfirmModal();
    if (typeof fn === 'function') fn();
  });

  // Image preview live update in CRUD modal
  document.getElementById('crudModalFields').addEventListener('input', (e) => {
    const prevId = e.target.dataset.imgPreview;
    if (prevId) {
      const imgEl = document.getElementById(prevId);
      if (imgEl && e.target.value.trim()) imgEl.src = e.target.value.trim();
    }
  });

  // CRUD Form Submit with Inline Validation
  document.getElementById('crudModalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeCrudCtx) return;
    const { entity, mode, id } = activeCrudCtx;
    const schema = ENTITY_SCHEMAS[entity];
    const formData = new FormData(e.target);
    const payload = {};
    let valid = true;

    schema.fields.forEach((f) => {
      const errEl = e.target.querySelector(`[data-err="${f.name}"]`);
      if (errEl) {
        errEl.classList.add('hidden');
        errEl.textContent = '';
      }
      const raw = String(formData.get(f.name) || '').trim();
      if (f.required && !raw) {
        valid = false;
        if (errEl) {
          errEl.textContent = `${f.label} wajib diisi.`;
          errEl.classList.remove('hidden');
        }
        return;
      }
      if (f.type === 'number') {
        const num = Number(raw);
        if (isNaN(num) || num < 0) {
          valid = false;
          if (errEl) {
            errEl.textContent = 'Masukkan angka valid (≥ 0).';
            errEl.classList.remove('hidden');
          }
          return;
        }
        payload[f.name] = num;
      } else if (f.type === 'email' && raw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
        valid = false;
        if (errEl) {
          errEl.textContent = 'Format email tidak valid.';
          errEl.classList.remove('hidden');
        }
        return;
      } else {
        payload[f.name] = raw;
      }
    });

    if (!valid) return;

    if (entity === 'products' && !payload.img) payload.img = IMG_ASSETS.watch;

    if (mode === 'create') {
      payload.id = entity.slice(0, 2) + '_' + Date.now();
      appData[entity].unshift(payload);
      showToast(`${schema.label} berhasil ditambahkan`, 'success');
    } else {
      const idx = appData[entity].findIndex((x) => x.id === id);
      if (idx !== -1) {
        appData[entity][idx] = Object.assign({}, appData[entity][idx], payload);
        showToast(`${schema.label} berhasil diperbarui`, 'success');
      }
    }

    saveState();
    closeCrudModal();
    renderApp(true);
  });

  // Delegated Main Content Interactions
  const main = document.getElementById('mainContent');

  main.addEventListener('click', (e) => {
    const target = e.target.closest('button, th, [id="mrrProgressBar"]');
    if (!target) return;

    // Jump Tab
    if (target.dataset.jumpTab) {
      uiState.activeTab = target.dataset.jumpTab;
      renderApp(false);
      return;
    }

    // MRR Interactive Bar / Callout
    if (target.id === 'mrrProgressBar' || target.id === 'mrrCalloutBtn') {
      const kpi = computeKPIs();
      showToast(`Progres Target MRR: ${kpi.progressPct}% (${fmtEuroStyle(kpi.currentProgressVal)} / $4.000 kuota bulanan)`, 'info');
      return;
    }

    // Analytics Range Switcher
    if (target.dataset.analyticsRange) {
      uiState.analyticsRange = target.dataset.analyticsRange;
      renderApp(false);
      return;
    }

    // Export CSV Buttons
    if (target.id === 'exportProductsCsvBtn') {
      exportCSV(
        'heroes-products.csv',
        ['Product', 'Order', 'Status', 'Price', 'Date', 'Platform', 'Tax', 'Discount'],
        appData.products.map((p) => [p.product, p.order, p.status, p.price, p.date, p.platform, p.tax, p.discount])
      );
      return;
    }
    if (target.id === 'exportInvoicesCsvBtn') {
      exportCSV(
        'heroes-invoices.csv',
        ['Invoice', 'Customer', 'Amount', 'Method', 'Due Date', 'Status'],
        appData.invoices.map((i) => [i.number, i.customer, i.amount, i.method, i.dueDate, i.status])
      );
      return;
    }
    if (target.id === 'exportReportsCsvBtn') {
      exportCSV(
        'heroes-reports.csv',
        ['Title', 'Category', 'Owner', 'Records', 'Updated', 'Status'],
        appData.reports.map((r) => [r.title, r.category, r.owner, r.rows, r.updated, r.status])
      );
      return;
    }

    // Settings Reset
    if (target.id === 'settingsResetDataBtn') {
      triggerReset();
      return;
    }

    // Sorting
    if (target.dataset.sortTable) {
      const tKey = target.dataset.sortTable;
      const col = target.dataset.sortCol;
      const st = uiState.tables[tKey];
      if (st.sortBy === col) st.sortDir = st.sortDir === 'asc' ? 'desc' : 'asc';
      else {
        st.sortBy = col;
        st.sortDir = 'asc';
      }
      renderApp(false);
      return;
    }

    // Pagination
    if (target.dataset.pageKey) {
      uiState.tables[target.dataset.pageKey].page = Number(target.dataset.pageNum) || 1;
      renderApp(false);
      return;
    }

    // Reset Filter
    if (target.dataset.resetFilter) {
      const tKey = target.dataset.resetFilter;
      uiState.tables[tKey].search = '';
      uiState.tables[tKey].status = 'All';
      uiState.tables[tKey].page = 1;
      uiState.globalSearch = '';
      uiState.channel = 'All';
      document.getElementById('globalSearchInput').value = '';
      document.getElementById('clearGlobalSearchBtn').classList.add('hidden');
      document.getElementById('channelLabel').textContent = 'All';
      renderApp(false);
      showToast('Filter telah direset', 'info');
      return;
    }

    // Open Create Modal
    if (target.dataset.openCreate) {
      openCrudModal(target.dataset.openCreate, 'create');
      return;
    }

    // Open Edit Modal
    if (target.dataset.openEdit) {
      openCrudModal(target.dataset.openEdit, 'edit', target.dataset.id);
      return;
    }

    // View Detail Drawer
    if (target.dataset.viewDetail) {
      openDetailDrawer(target.dataset.viewDetail, target.dataset.id);
      return;
    }

    // Quick Status Cycle
    if (target.dataset.cycleStatus) {
      const entity = target.dataset.cycleStatus;
      const id = target.dataset.id;
      const item = appData[entity].find((x) => x.id === id);
      const cycle = ENTITY_SCHEMAS[entity].statusCycle;
      if (item && cycle) {
        const nextIdx = (cycle.indexOf(item.status) + 1) % cycle.length;
        item.status = cycle[nextIdx];
        saveState();
        renderApp(false);
        showToast(`Status diubah menjadi "${item.status}"`, 'info');
      }
      return;
    }

    // Delete Single Item
    if (target.dataset.deleteItem) {
      const entity = target.dataset.deleteItem;
      const id = target.dataset.id;
      confirmAction('Hapus Data Ini?', 'Data yang dihapus akan langsung memperbarui tabel dan grafik.', () => {
        appData[entity] = appData[entity].filter((x) => x.id !== id);
        uiState.tables[entity].selected.delete(id);
        saveState();
        renderApp(true);
        showToast('Data berhasil dihapus', 'success');
      });
      return;
    }

    // Bulk Delete
    if (target.dataset.bulkDelete) {
      const entity = target.dataset.bulkDelete;
      const sel = uiState.tables[entity].selected;
      if (sel.size === 0) return;
      confirmAction(
        `Hapus ${sel.size} Data Terpilih?`,
        'Semua baris yang dicentang akan dihapus permanen dari penyimpanan lokal.',
        () => {
          appData[entity] = appData[entity].filter((x) => !sel.has(x.id));
          sel.clear();
          saveState();
          renderApp(true);
          showToast('Data terpilih berhasil dihapus', 'success');
        }
      );
    }
  });

  // Delegated Inputs & Changes inside Main Content
  main.addEventListener('input', (e) => {
    if (e.target.dataset.tableSearch) {
      const tKey = e.target.dataset.tableSearch;
      uiState.tables[tKey].search = e.target.value;
      uiState.tables[tKey].page = 1;
      const selPos = e.target.selectionStart;
      renderApp(false);
      const refreshed = main.querySelector(`[data-table-search="${tKey}"]`);
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(selPos, selPos);
      }
    }
  });

  main.addEventListener('change', (e) => {
    const el = e.target;

    if (el.dataset.tableStatus) {
      const tKey = el.dataset.tableStatus;
      uiState.tables[tKey].status = el.value;
      uiState.tables[tKey].page = 1;
      renderApp(false);
      return;
    }

    if (el.dataset.pagesizeKey) {
      const tKey = el.dataset.pagesizeKey;
      uiState.tables[tKey].pageSize = Number(el.value) || 5;
      uiState.tables[tKey].page = 1;
      renderApp(false);
      return;
    }

    if (el.dataset.selectRow) {
      const tKey = el.dataset.selectRow;
      const id = el.dataset.id;
      if (el.checked) uiState.tables[tKey].selected.add(id);
      else uiState.tables[tKey].selected.delete(id);
      renderApp(false);
      return;
    }

    if (el.dataset.selectAll) {
      const tKey = el.dataset.selectAll;
      const visibleBoxes = main.querySelectorAll(`[data-select-row="${tKey}"]`);
      visibleBoxes.forEach((cb) => {
        if (el.checked) uiState.tables[tKey].selected.add(cb.dataset.id);
        else uiState.tables[tKey].selected.delete(cb.dataset.id);
      });
      renderApp(false);
      return;
    }

    if (el.dataset.bulkStatus && el.value) {
      const tKey = el.dataset.bulkStatus;
      const newStatus = el.value;
      const sel = uiState.tables[tKey].selected;
      appData[tKey].forEach((item) => {
        if (sel.has(item.id)) item.status = newStatus;
      });
      sel.clear();
      saveState();
      renderApp(true);
      showToast(`Status masal diperbarui ke "${newStatus}"`, 'success');
      return;
    }

    if (el.dataset.prefToggle) {
      appData.brand[el.dataset.prefToggle] = el.checked;
      saveState();
      showToast('Preferensi notifikasi disimpan', 'info');
    }
  });

  main.addEventListener('submit', (e) => {
    if (e.target.id === 'brandSettingsForm') {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      if (!name) {
        showToast('Nama brand tidak boleh kosong', 'error');
        return;
      }
      appData.brand.name = name;
      appData.brand.tagline = String(fd.get('tagline') || '').trim();
      appData.brand.currency = String(fd.get('currency') || 'USD');
      appData.brand.timezone = String(fd.get('timezone') || 'Asia/Makassar (WITA)');
      saveState();
      renderApp(false);
      showToast(`Pengaturan brand "${name}" berhasil disimpan`, 'success');
    }
  });
}

// =========================================================================
// 12. BOOTSTRAP APPLICATION
// =========================================================================
window.addEventListener('DOMContentLoaded', () => {
  bindGlobalEvents();
  renderApp(true);
});
