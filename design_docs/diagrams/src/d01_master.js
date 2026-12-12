const { Dia, C } = require('./lib');

module.exports = function () {
  const d = new Dia(2300, 1500, 'Messaging App: End-to-End Architecture',
    'Real-time chat platform. Every component, every functionality, one picture.');

  // ---------- zones ----------
  d.zone(30, 250, 250, 700, 'CLIENTS');
  d.zone(300, 190, 230, 1000, 'EDGE');
  d.zone(580, 190, 410, 1270, 'CONNECTION + MESSAGE PIPELINE');
  d.zone(1060, 80, 330, 1170, 'CORE SERVICES (stateless)');
  d.zone(1470, 80, 800, 1170, 'DATA STORES + EXTERNAL PROVIDERS');
  d.zone(1060, 1275, 1210, 190, 'OBSERVABILITY + OPERATIONS');

  // ---------- clients ----------
  d.users(50, 295, 210, ['Android', 'iOS', 'Web / Desktop']);
  d.text(155, 880, 'Local SQLite + outbox\nSignal keys', { size: 15, fill: '#555' });
  d.text(155, 935, '', {});
  d.cdn(150, 190, 'CDN');
  d.arrow([[150, 292], [150, 264]], { dash: true, label: 'media', lx: 195, ly: 282 });

  // ---------- edge ----------
  d.plain(320, 235, 190, 70, 'GeoDNS + WAF\nDDoS shield', { fill: '#FFF3E0', stroke: '#EA580C', size: 16 });
  d.arrow([[262, 330], [318, 285]], { dash: true, label: 'DNS', lx: 262, ly: 312 });
  d.lb(335, 410, 160, 170, 'Load Balancer (L4)');
  d.arrow([[262, 440], [333, 470]], { both: true, label: 'ws', lx: 297, ly: 438 });
  d.arrow([[262, 560], [333, 530]], { both: true, label: 'ws', lx: 297, ly: 568 });
  d.service(330, 1040, 180, 90, 'API Gateway\n(L7, JWT, rate limit)', { size: 16 });
  d.arrow([[262, 800], [330, 1060]], { both: true, label: 'HTTPS', lx: 262, ly: 950 });

  // ---------- chat servers ----------
  d.servers(640, 330, 270, ['Gateway A', 'Gateway B', 'Gateway N'], 'Chat Servers (WebSocket Gateways)');
  d.arrow([[497, 470], [638, 420]], { both: true, label: 'ws', lx: 568, ly: 427 });
  d.arrow([[497, 540], [638, 640]], { both: true, label: 'ws', lx: 568, ly: 608 });

  d.redis(710, 215, '');
  d.text(700, 235, 'Session\nRegistry\n(Redis)', { size: 15, anchor: 'end' });
  d.arrow([[765, 328], [765, 292]], { both: true });

  d.queue(640, 842, 175, 56, 'Pub/Sub (gateway routing)');
  d.arrow([[725, 770], [725, 840]], { both: true });

  d.queue(700, 975, 170, 56, '');
  d.text(885, 998, 'Message Queue\n(Kafka)', { size: 16, weight: 500, anchor: 'start' });
  d.arrow([[850, 770], [850, 973]], { label: 'append event', lx: 910, ly: 880 });

  d.service(700, 1120, 210, 80, 'Message Storage\nService');
  d.arrow([[805, 1033], [805, 1108]]);
  d.dbgroup(700, 1280, 330, 140, 3, 'Offline Inbox / Message DB (Cassandra)');
  [775, 865, 955].forEach(x => d.arrow([[805, 1204], [x, 1300]]));

  // ---------- internal mesh bar ----------
  d.raw(`<rect x="1000" y="105" width="38" height="1140" rx="19" fill="#EDE7F6" stroke="#5E35B1" stroke-width="2"/>`);
  d.raw(`<text transform="translate(1025 675) rotate(-90)" font-family="Helvetica, Arial" font-size="18" font-weight="700" fill="#4527A0" text-anchor="middle">INTERNAL SERVICE MESH (gRPC)</text>`);
  d.arrow([[912, 440], [998, 440]], { both: true, label: 'gRPC', lx: 955, ly: 428 });
  d.arrow([[512, 1085], [998, 1085]], { both: true, label: 'REST / gRPC', lx: 600, ly: 1073 });
  d.arrow([[188, 190], [998, 190]], { dash: true, label: 'CDN pull from origin', lx: 520, ly: 178 });

  // ---------- core services + data ----------
  const rows = [
    ['Media Service', 'media'],
    ['Auth / Identity\nService', 'auth'],
    ['Group Service', 'group'],
    ['Presence Service', 'presence'],
    ['Receipt Service', 'receipt'],
    ['Contacts Service', 'contacts'],
    ['Key Distribution\n(E2EE prekeys)', 'keys'],
    ['Call Signaling', 'call'],
    ['Notification\nService', 'notif'],
  ];
  const X = 1090, W = 220, H = 80, PITCH = 125, Y0 = 150, DX = 1520;
  rows.forEach(([label, k], i) => {
    const y = Y0 + i * PITCH;
    d.service(X, y, W, H, label);
    d.arrow([[1040, y + 40], [X - 2, y + 40]]);
    const y2 = y + H / 2;
    const link = (x2) => d.arrow([[X + W + 10, y2 - 5], [x2 - 4, y2 - 5]], { both: true });
    if (k === 'media') { d.blob(DX, y - 12, 110, 104, 'Blob Store\n(encrypted media)'); link(DX); }
    if (k === 'auth') { d.cyl(DX, y - 5, 110, 90, { label: 'User DB\n(sharded MySQL)', side: 'right' }); link(DX);
      d.ext(1900, y, 190, 70, 'SMS / OTP Gateway');
      d.arrow([[X + 120, y + H + 6], [X + 120, y + 100], [1995, y + 100], [1995, y + 72]], { label: 'send OTP', lx: 1700, ly: y + 94 }); }
    if (k === 'group') { d.cyl(DX, y - 5, 110, 90, { label: 'Group DB\n(members, roles)', side: 'right' }); link(DX); }
    if (k === 'presence') { d.redis(DX, y - 12, 'Presence Cache\n(Redis, TTL 60s)'); link(DX); }
    if (k === 'receipt') { d.cyl(DX, y - 5, 110, 90, { label: 'Receipt Store\n(sent, delivered, read)', side: 'right' }); link(DX); }
    if (k === 'contacts') { d.cyl(DX, y - 5, 110, 90, { label: 'Contacts Index\n(phone hash + Bloom)', side: 'right' }); link(DX); }
    if (k === 'keys') { d.cyl(DX, y - 5, 110, 90, { label: 'Public Key Store', side: 'right' }); link(DX); }
    if (k === 'call') { d.ext(DX, y, 200, 70, 'STUN / TURN / SFU'); link(DX); }
    if (k === 'notif') { d.ext(DX, y, 130, 70, 'APNs'); link(DX);
      d.ext(1700, y, 130, 70, 'FCM');
      d.arrow([[X + 120, y + H + 6], [X + 120, y + 100], [1765, y + 100], [1765, y + 72]]); }
  });

  // ---------- observability ----------
  d.ops(1090, 1330, 230, 70, 'Prometheus\n+ Grafana');
  d.ops(1350, 1330, 230, 70, 'Logs\n(ELK / Loki)');
  d.ops(1610, 1330, 230, 70, 'Tracing\n(OpenTelemetry)');
  d.ops(1870, 1330, 360, 70, 'CI/CD + Kubernetes\ncanary rollout, feature flags');
  d.text(1090, 1440, 'Multi-region: GeoDNS routes to nearest region, inbox lives in the user\'s home region, metadata replicated asynchronously.', { size: 15, anchor: 'start', fill: '#555' });

  // ---------- legend ----------
  d.zone(30, 985, 250, 475, 'LEGEND');
  const lg = (y, draw, t) => { draw(y); d.text(125, y + 24, t, { size: 15, anchor: 'start' }); };
  lg(1042, y => d.service(50, y, 56, 34, '', {}), 'Microservice');
  lg(1092, y => d.raw(`<rect x="52" y="${y}" width="52" height="36" fill="${C.green}" stroke="#1a1a1a" stroke-width="2" rx="6"/>`), 'Chat / gateway server');
  lg(1142, y => d.cyl(56, y - 2, 44, 42), 'Database');
  lg(1192, y => d.raw('<rect x="52" y="'+y+'" width="52" height="36" rx="6" fill="#D82C20" stroke="#7A1A14" stroke-width="2"/>'), 'Cache (Redis)');
  lg(1242, y => d.queue(48, y + 2, 60, 30, ''), 'Queue / stream');
  lg(1292, y => d.ext(48, y, 60, 34, ''), 'External provider');
  lg(1342, y => d.ops(48, y, 60, 34, ''), 'Ops tooling');
  d.text(60, 1410, '--->  dashed = async / pull', { size: 15, anchor: 'start' });
  return d;
};
