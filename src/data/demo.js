export const IMG_ASSETS = {
  avatar: './images/avatar.jpg',
  watch: './images/watch.jpg',
  headphones: './images/headphones.jpg',
};

export function getDefaultData() {
  return {
    brand: {
      name: 'Heroes',
      tagline: 'Commerce & Revenue Intelligence',
      currency: 'USD',
      timezone: 'Asia/Makassar (WITA)',
      notifOrder: true,
      notifChurn: true,
      notifWeekly: false,
    },
    notifications: [
      { id: 'n1', title: 'Lonjakan MRR +10%', desc: 'Pendapatan bulanan melewati target $87.410 pada periode aktif.', time: '5 mnt lalu', read: false, type: 'success' },
      { id: 'n2', title: 'Pesanan Baru #W82026CC', desc: 'Heroes Watch A18 menunggu konfirmasi pembayaran di TikTok Shop.', time: '22 mnt lalu', read: false, type: 'warning' },
      { id: 'n3', title: 'Laporan Kuartal Siap', desc: 'Ringkasan performa Q4 2026 tersedia untuk diunduh di tab Reports.', time: '1 jam lalu', read: false, type: 'info' },
      { id: 'n4', title: 'Retensi Pelanggan 97%', desc: 'Active Users mencapai rekor Golden Hour pukul 2:00 PM.', time: '3 jam lalu', read: true, type: 'success' },
    ],
    products: [
      { id: 'p1', product: 'Heroes Watch A18', order: 'W82026CC', status: 'Waiting for payment', price: 199.99, date: '2026-04-08', platform: 'TikTok Shop', tax: 18.00, discount: 15.50, img: IMG_ASSETS.watch, notes: 'Edisi Titanium Indigo dengan tali fluoroelastomer.' },
      { id: 'p2', product: 'Heroes Studio ANC Pro', order: 'H91042AX', status: 'Paid', price: 289.00, date: '2026-04-11', platform: 'Shopify', tax: 26.01, discount: 20.00, img: IMG_ASSETS.headphones, notes: 'Headphone nirkabel peredam bising aktif generasi ke-3.' },
      { id: 'p3', product: 'Heroes Watch Ultra S', order: 'W82091KL', status: 'Shipped', price: 349.50, date: '2026-04-12', platform: 'Amazon', tax: 31.45, discount: 10.00, img: IMG_ASSETS.watch, notes: 'Pengiriman ekspres dengan asuransi penuh.' },
      { id: 'p4', product: 'Heroes Acoustic One', order: 'H91108MZ', status: 'Paid', price: 229.00, date: '2026-04-14', platform: 'Direct Web', tax: 20.61, discount: 0.00, img: IMG_ASSETS.headphones, notes: 'Pembelian langsung melalui storefront resmi Heroes.' },
      { id: 'p5', product: 'Heroes Band Pulse 4', order: 'W82115TR', status: 'Waiting for payment', price: 129.99, date: '2026-04-15', platform: 'TikTok Shop', tax: 11.70, discount: 8.50, img: IMG_ASSETS.watch, notes: 'Promo flash sale live stream malam.' },
      { id: 'p6', product: 'Heroes AirPods Max Kit', order: 'H91140QP', status: 'Shipped', price: 319.00, date: '2026-04-16', platform: 'Shopify', tax: 28.71, discount: 25.00, img: IMG_ASSETS.headphones, notes: 'Paket bundling travel case eksklusif.' },
      { id: 'p7', product: 'Heroes Chrono Mini', order: 'W82188BV', status: 'Cancelled', price: 159.00, date: '2026-04-17', platform: 'Amazon', tax: 14.31, discount: 5.00, img: IMG_ASSETS.watch, notes: 'Dibatalkan oleh pembeli sebelum proses pick-up.' },
      { id: 'p8', product: 'Heroes Studio Lite', order: 'H91205DN', status: 'Paid', price: 179.50, date: '2026-04-18', platform: 'Direct Web', tax: 16.15, discount: 12.00, img: IMG_ASSETS.headphones, notes: 'Pesanan korporat untuk tim desain.' },
    ],
    campaigns: [
      { id: 'cm1', name: 'Spring Indigo Launch', channel: 'TikTok Shop', spend: 4200, revenue: 28450, conversions: 412, status: 'Active' },
      { id: 'cm2', name: 'Creator Affiliate Wave', channel: 'Shopify', spend: 3150, revenue: 21900, conversions: 298, status: 'Active' },
      { id: 'cm3', name: 'Prime Retargeting Q2', channel: 'Amazon', spend: 2800, revenue: 16420, conversions: 215, status: 'Paused' },
      { id: 'cm4', name: 'VIP Email Early Access', channel: 'Direct Web', spend: 950, revenue: 14800, conversions: 184, status: 'Active' },
      { id: 'cm5', name: 'Weekend Bundle Push', channel: 'TikTok Shop', spend: 1900, revenue: 9320, conversions: 136, status: 'Completed' },
    ],
    customers: [
      { id: 'c1', name: 'Nadia Kusuma', email: 'nadia@example.com', company: 'Lumina Studio', plan: 'Enterprise', ltv: 12450, status: 'Active', joined: '2025-11-12', avatar: IMG_ASSETS.avatar },
      { id: 'c2', name: 'Raka Pratama', email: 'raka@example.com', company: 'Velox Commerce', plan: 'Pro', ltv: 6820, status: 'Active', joined: '2026-01-05', avatar: '' },
      { id: 'c3', name: 'Clara Wijaya', email: 'clara@example.com', company: 'Nordic Living', plan: 'Enterprise', ltv: 15900, status: 'Active', joined: '2025-09-21', avatar: '' },
      { id: 'c4', name: 'Dimas Santoso', email: 'dimas@example.com', company: 'Karya Digital', plan: 'Starter', ltv: 1840, status: 'At Risk', joined: '2026-02-18', avatar: '' },
      { id: 'c5', name: 'Siti Rahma', email: 'siti@example.com', company: 'Aura Retail', plan: 'Pro', ltv: 8390, status: 'Active', joined: '2025-12-03', avatar: '' },
      { id: 'c6', name: 'Budi Hartono', email: 'budi@example.com', company: 'Apex Supply', plan: 'Starter', ltv: 920, status: 'Churned', joined: '2025-08-14', avatar: '' },
    ],
    invoices: [
      { id: 'inv1', number: 'INV-2026-0401', customer: 'Lumina Studio', amount: 4250.00, method: 'Stripe Card', dueDate: '2026-04-28', status: 'Paid' },
      { id: 'inv2', number: 'INV-2026-0402', customer: 'Velox Commerce', amount: 1890.00, method: 'Bank Transfer', dueDate: '2026-04-30', status: 'Pending' },
      { id: 'inv3', number: 'INV-2026-0403', customer: 'Nordic Living', amount: 6400.00, method: 'Wire Transfer', dueDate: '2026-04-20', status: 'Paid' },
      { id: 'inv4', number: 'INV-2026-0404', customer: 'Karya Digital', amount: 740.00, method: 'PayPal', dueDate: '2026-04-10', status: 'Overdue' },
      { id: 'inv5', number: 'INV-2026-0405', customer: 'Aura Retail', amount: 2650.00, method: 'Stripe Card', dueDate: '2026-05-05', status: 'Pending' },
    ],
    reports: [
      { id: 'r1', title: 'Monthly Revenue & Cohort Digest', category: 'Financial', owner: 'Elena Vance', updated: '2026-04-18', status: 'Ready', rows: 1420 },
      { id: 'r2', title: 'TikTok Shop Conversion Audit', category: 'Marketing', owner: 'Raka Pratama', updated: '2026-04-16', status: 'Ready', rows: 865 },
      { id: 'r3', title: 'Q2 Churn Risk Prediction', category: 'Retention', owner: 'Nadia Kusuma', updated: '2026-04-15', status: 'Scheduled', rows: 530 },
      { id: 'r4', title: 'Tax & Discount Reconciliation', category: 'Compliance', owner: 'Elena Vance', updated: '2026-04-12', status: 'Ready', rows: 2110 },
    ],
    team: [
      { id: 't1', name: 'Elena Vance', role: 'VP of Growth', email: 'elena@example.com', status: 'Active' },
      { id: 't2', name: 'Marcus Chen', role: 'Lead Data Architect', email: 'marcus@example.com', status: 'Active' },
      { id: 't3', name: 'Aulia Putri', role: 'Commerce Ops', email: 'aulia@example.com', status: 'Invited' },
    ]
  };
}
