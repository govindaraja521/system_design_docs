const { Dia, C } = require('./lib');

// Layered ("tiered") architecture diagram: colour-banded tiers, icon components, labelled inter-tier arrows.
function panel(d, x, y, w, h, color, tint, title, sub) {
  d.raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${tint}" stroke="${color}" stroke-width="2.5"/>`);
  d.raw(`<path d="M${x} ${y + 44} V${y + 14} Q${x} ${y} ${x + 14} ${y} H${x + w - 14} Q${x + w} ${y} ${x + w} ${y + 14} V${y + 44} Z" fill="${color}"/>`);
  d.text(x + w / 2, y + 28, title, { size: 19, weight: 700, fill: '#fff' });
  if (sub) d.text(x + w / 2, y + h + 22, sub, { size: 14, fill: '#667' });
}

module.exports = function () {
  const d = new Dia(1860, 1200, 'Messaging App: High-Level Architecture',
    'Layered view, left to right: clients, edge, connection layer, core services, data. External providers and operations below.');
  const Y = 130, H = 770;
  panel(d, 30, Y, 330, H, '#1D4ED8', '#EFF6FF', 'TIER 1 · CLIENTS');
  panel(d, 390, Y, 330, H, '#EA580C', '#FFF7ED', 'TIER 2 · EDGE AND ENTRY');
  panel(d, 750, Y, 330, H, '#7C3AED', '#F5F3FF', 'TIER 3 · CONNECTION LAYER');
  panel(d, 1110, Y, 330, H, '#16A34A', '#F0FDF4', 'TIER 4 · CORE SERVICES');
  panel(d, 1470, Y, 330, H, '#475569', '#F8FAFC', 'TIER 5 · DATA + MESSAGING');

  // ---- tier 1
  d.users(90, 190, 210, ['Android', 'iOS', 'Web / Desktop']);
  d.text(195, 700, 'Local SQLite + outbox', { size: 15, fill: '#555' });
  d.text(195, 722, 'Signal keys (E2EE)', { size: 15, fill: '#555' });
  d.text(195, 760, 'One WebSocket per device', { size: 15, fill: '#555' });

  // ---- tier 2
  d.plain(480, 190, 150, 62, 'GeoDNS + WAF', { fill: '#FFEDD5', stroke: '#EA580C', size: 16 });
  d.cdn(555, 360, 'CDN');
  d.lb(480, 450, 150, 150, 'Load Balancer (L4)');
  d.service(455, 700, 200, 80, 'API Gateway\n(L7, JWT, rate limit)', { size: 16 });

  // ---- tier 3
  d.redis(770, 190, '');
  d.text(898, 232, 'Session Registry', { size: 16, anchor: 'start', weight: 500 });
  d.text(898, 254, '(device -> gateway)', { size: 14, anchor: 'start', fill: '#555' });
  d.servers(805, 330, 220, ['Gateway A', 'Gateway B', 'Gateway N'], 'Chat Servers');
  d.queue(790, 805, 190, 56, 'Pub/Sub (routing)');

  // ---- tier 4
  const rows = ['Chat Service', 'Receipt Service', 'Presence Service', 'Group Service', 'Auth / Identity', 'Contacts Service', 'Key Distribution', 'Media Service', 'Call Signaling', 'Notification Service'];
  rows.forEach((r, i) => d.service(1165, 196 + i * 70, 210, 54, r, { size: 17 }));

  // ---- tier 5
  d.queue(1530, 190, 210, 56, '');
  d.text(1635, 224, 'Kafka (event log)', { size: 16, weight: 500 });
  d.cyl(1590, 270, 90, 80, { label: 'Offline Inbox + Receipts\n(Cassandra)' });
  d.redis(1580, 420, 'Presence cache (Redis)', { below: true });
  d.cyl(1590, 580, 90, 80, { label: 'User / Group / Key / Contacts\nDB (sharded MySQL)' });
  d.blob(1580, 740, 110, 100, '');
  d.text(1635, 866, 'Blob Store (S3, encrypted media)', { size: 15 });

  // ---- arrows between tiers
  d.arrow([[302, 230], [478, 222]], { dash: true, label: 'DNS', lx: 390, ly: 214 });
  d.arrow([[302, 330], [480, 350]], { dash: true, label: 'media', lx: 390, ly: 332 });
  d.arrow([[302, 525], [478, 525]], { both: true, label: 'ws', lx: 390, ly: 512 });
  d.arrow([[302, 650], [453, 735]], { both: true, label: 'HTTPS', lx: 365, ly: 680 });
  d.arrow([[632, 525], [803, 520]], { both: true, label: 'ws', lx: 718, ly: 508 });
  d.arrow([[825, 292], [825, 328]], { both: true });
  d.arrow([[830, 700], [830, 803]], { dash: true, both: true, label: 'route', lx: 800, ly: 790 });
  d.arrow([[1027, 360], [1163, 225]], { label: 'gRPC', lx: 1075, ly: 296 });
  d.arrow([[657, 765], [1108, 765]], { both: true, label: 'REST / gRPC', lx: 1000, ly: 753 });
  const R = 1390;
  d.arrow([[R, 223], [1526, 218]]);
  d.arrow([[R, 232], [1586, 295]]);
  d.arrow([[R, 293], [1586, 318]]);
  d.arrow([[R, 366], [1576, 455]]);
  d.arrow([[R, 436], [1586, 600]]);
  d.arrow([[R, 505], [1586, 615]]);
  d.arrow([[R, 575], [1586, 630]]);
  d.arrow([[R, 643], [1586, 645]]);
  d.arrow([[R, 716], [1576, 780]]);
  d.arrow([[1275, 884], [1275, 928]]);
  d.text(1290, 920, 'SMS, push, calls', { size: 14, anchor: 'start', halo: true });

  // ---- bottom band
  const BY = 930, BH = 170;
  panel(d, 30, BY, 690, BH, '#0F766E', '#F0FDFA', 'CROSS-CUTTING CONCERNS');
  d.text(55, BY + 78, 'Security: TLS 1.3, E2EE (Signal protocol), at-rest encryption, rate limits', { size: 15, anchor: 'start' });
  d.text(55, BY + 106, 'Reliability: client UUID dedupe, per-chat sequence, retries with backoff', { size: 15, anchor: 'start' });
  d.text(55, BY + 134, 'Scale: multi-region, home-region inbox, async metadata replication', { size: 15, anchor: 'start' });
  panel(d, 750, BY, 690, BH, '#DC2626', '#FEF2F2', 'EXTERNAL PROVIDERS');
  [['SMS / OTP\nGateway', 775], ['APNs\n(iOS push)', 937], ['FCM\n(Android push)', 1099], ['STUN / TURN\n/ SFU', 1261]].forEach(([t, x]) => d.ext(x, BY + 70, 150, 70, t));
  panel(d, 1470, BY, 330, BH, '#0D9488', '#F0FDFA', 'OBSERVABILITY + OPS');
  d.ops(1485, BY + 66, 145, 44, 'Prometheus\nGrafana');
  d.ops(1640, BY + 66, 145, 44, 'Logs + Tracing\nELK, OTel');
  d.ops(1485, BY + 118, 300, 40, 'CI/CD, Kubernetes, canary');
  return d;
};
