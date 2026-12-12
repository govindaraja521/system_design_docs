const { Dia, C } = require('./lib');
const { stepsPanel } = require('./d02_flows');

const cb = (d, x, y, w, h, t) => d.plain(x, y, w, h, t, { fill: '#DBEAFE', stroke: '#1D4ED8', size: 16 });
const gb = (d, x, y, w, h, t) => d.plain(x, y, w, h, t, { fill: '#DCFCE7', stroke: '#16A34A', size: 16 });
const ob = (d, x, y, w, h, t) => d.plain(x, y, w, h, t, { fill: '#FFEDD5', stroke: '#EA580C', size: 16 });
const pb = (d, x, y, w, h, t) => d.plain(x, y, w, h, t, { fill: '#EDE9FE', stroke: '#7C3AED', size: 16 });

// ---------- 09 client layer ----------
function client() {
  const d = new Dia(1900, 900, 'Case Study 6.1: Client Layer', 'Local-first app: every message hits SQLite and the outbox before it touches the network.');
  cb(d, 60, 200, 200, 80, 'UI layer\nchat list, thread, composer');
  cb(d, 330, 200, 200, 80, 'View model\nstate + optimistic UI');
  d.cyl(110, 400, 80, 80, { label: 'Media cache' });
  d.cyl(385, 400, 100, 90, {});
  d.text(435, 512, 'SQLite', { size: 18, weight: 600 });
  d.text(435, 534, 'messages, outbox, keys', { size: 15, fill: '#444' });
  cb(d, 620, 415, 200, 60, 'Outbox worker\nretry + backoff');
  cb(d, 620, 200, 200, 80, 'Crypto module\nSignal protocol');
  cb(d, 910, 200, 210, 80, 'Network manager\nWebSocket + HTTPS');
  cb(d, 910, 415, 210, 70, 'Sync engine\nlast_seq + gap fill');
  d.servers(1250, 160, 220, ['Gateway'], 'Chat Gateway (ws)');
  d.service(1250, 440, 210, 80, 'API Gateway\n(REST: media, keys)', { size: 16 });
  d.arrow([[262, 240], [328, 240]], { both: true });
  d.arrow([[160, 282], [150, 398]], { both: true });
  d.arrow([[430, 282], [430, 398]], { both: true });
  d.arrow([[487, 445], [618, 445]], { label: 'poll', lx: 552, ly: 432 });
  d.arrow([[720, 413], [720, 282]], { label: 'encrypt', lx: 760, ly: 350 });
  d.arrow([[822, 240], [908, 240]]);
  d.arrow([[1122, 235], [1248, 235]], { both: true, label: 'ws', lx: 1185, ly: 220 });
  d.arrow([[1122, 268], [1248, 465]], { label: 'HTTPS', lx: 1215, ly: 380 });
  d.arrow([[1015, 282], [1015, 413]], { label: 'incoming frames', lx: 1100, ly: 350 });
  d.arrow([[1015, 487], [1015, 600], [310, 600], [310, 445], [383, 445]], { label: 'store, dedupe by (chat_id, seq)', lx: 680, ly: 588 });
  [[295, 215, 1], [445, 340, 2], [555, 425, 3], [692, 350, 4], [865, 215, 5], [1185, 250, 6], [1015, 330, 7], [880, 600, 8]].forEach(([x, y, n]) => d.badge(n, x, y));
  stepsPanel(d, 650, [
    'User types; the view model shows the message at once with a clock icon (optimistic UI)',
    'The message is written to SQLite and the outbox table with a client UUID',
    'Outbox worker polls pending rows and retries with exponential backoff and jitter',
    'Crypto module encrypts with the Signal session (Double Ratchet)',
    'Network manager sends the frame over the single WebSocket',
    'Server ACK flips the row to sent; delivered and read receipts arrive as frames',
    'Incoming frames go to the sync engine, which checks the sequence number',
    'Verified messages are stored in SQLite, deduplicated, and the UI updates',
  ], 2, 950, 'WORKING PROCESS');
  return d;
}

// ---------- 10 edge and entry ----------
function edge() {
  const d = new Dia(1900, 1250, 'Case Study 6.2: Edge and Entry', 'Long-lived WebSocket traffic and short REST traffic take separate paths.');
  d.users(40, 300, 210, ['Device']);
  ob(d, 330, 150, 200, 64, 'GeoDNS\nlatency routing');
  ob(d, 330, 330, 200, 70, 'WAF + DDoS\nshield');
  d.cdn(430, 800, 'CDN');
  d.lb(640, 170, 150, 150, 'L4 Load Balancer');
  d.lb(640, 500, 150, 150, 'L7 Load Balancer');
  d.servers(900, 150, 200, ['Gateway A', 'Gateway N'], 'Connection Gateways');
  d.service(1250, 230, 200, 80, 'Chat Service');
  d.service(900, 520, 210, 90, 'API Gateway\nJWT, quotas', { size: 17 });
  d.service(1250, 520, 210, 90, 'Microservices\nauth, media, contacts', { size: 16 });
  d.redis(930, 700, 'Rate-limit counters\n(token bucket)');
  d.blob(930, 850, 110, 100, '');
  d.text(1055, 905, 'Object storage\n(encrypted media)', { size: 16, anchor: 'start' });
  d.arrow([[252, 330], [328, 190]], { dash: true, label: 'resolve', lx: 250, ly: 250 });
  d.arrow([[252, 385], [328, 365]], { label: 'TLS', lx: 290, ly: 350 });
  d.arrow([[150, 472], [150, 800], [350, 800]], { dash: true, label: 'https://media', lx: 230, ly: 788 });
  d.arrow([[532, 350], [638, 260]], { label: 'wss://chat', lx: 560, ly: 295 });
  d.arrow([[532, 385], [638, 570]], { label: 'https://api', lx: 560, ly: 500 });
  d.arrow([[792, 245], [898, 260]]);
  d.arrow([[1102, 270], [1248, 270]], { label: 'gRPC', lx: 1175, ly: 256 });
  d.arrow([[792, 575], [898, 565]]);
  d.arrow([[1112, 565], [1248, 565]], { label: 'route by path', lx: 1180, ly: 550 });
  d.arrow([[1005, 612], [985, 698]], { both: true });
  d.arrow([[495, 835], [928, 900]], { dash: true, label: 'origin pull', lx: 700, ly: 860 });
  [[545, 160, 1], [430, 425, 2], [612, 268, 3], [850, 235, 4], [850, 555, 5], [1175, 292, 6]].forEach(([x, y, n]) => d.badge(n, x, y));
  stepsPanel(d, 1000, [
    'GeoDNS returns the nearest healthy region based on latency and health checks',
    'WAF filters malicious traffic; DDoS shield absorbs volumetric attacks',
    'wss traffic goes to the L4 load balancer, which only forwards TCP (no per-message cost)',
    'L4 balances connections across gateways using least connections',
    'https API calls go to the L7 balancer, then the API Gateway (JWT check, rate limit)',
    'Media is fetched from the CDN, which pulls from object storage on a miss',
  ], 2, 950, 'WORKING PROCESS');
  return d;
}

// ---------- 11 gateway and session registry ----------
function gateway() {
  const d = new Dia(1900, 1080, 'Case Study 6.3: Connection Gateway and Session Registry', 'Gateways hold sockets. Redis remembers which gateway holds which device.');
  d.users(40, 200, 210, ['Device A', 'Device B']);
  d.lb(310, 285, 150, 150, 'L4 Load Balancer');
  d.servers(560, 170, 200, ['Gateway 1'], 'Chat gateway server');
  d.servers(560, 430, 200, ['Gateway 2'], 'Chat gateway server');
  d.service(950, 170, 210, 80, 'Auth Service');
  d.redis(1000, 340, 'Session Registry (Redis)\ndevice_id -> gateway_id, TTL 60 s');
  d.service(950, 540, 210, 80, 'Presence Service');
  d.queue(940, 730, 330, 56, 'Pub/Sub channels: gateway-1, gateway-2');
  d.arrow([[252, 330], [308, 345]], { both: true, label: 'ws', lx: 280, ly: 320 });
  d.arrow([[462, 345], [558, 260]], { both: true, label: 'ws', lx: 520, ly: 290 });
  d.arrow([[462, 390], [558, 500]], { both: true, label: 'ws', lx: 520, ly: 470 });
  d.arrow([[762, 230], [948, 210]], { label: 'validate token', lx: 855, ly: 205 });
  d.arrow([[762, 290], [998, 372]], { label: 'SET session', lx: 860, ly: 322 });
  d.arrow([[762, 500], [998, 415]], { label: 'SET session', lx: 860, ly: 470 });
  d.arrow([[762, 540], [948, 575]], { label: 'online / offline', lx: 855, ly: 545 });
  d.arrow([[660, 604], [660, 758], [938, 758]], { both: true, label: 'SUBSCRIBE own channel', lx: 790, ly: 746 });
  [[275, 355, 1], [855, 232, 2], [880, 350, 3], [640, 690, 4], [880, 600, 5], [545, 420, 6]].forEach(([x, y, n]) => d.badge(n, x, y));
  stepsPanel(d, 840, [
    'Device opens a TLS WebSocket; the L4 balancer picks the gateway with the fewest connections',
    'Device sends HELLO with its access token; the gateway validates it with Auth',
    'Gateway writes device_id -> gateway_id in Redis with a 60 s TTL',
    'Gateway subscribes to its own Pub/Sub channel to receive messages for its devices',
    'Gateway tells Presence Service the user is online (and offline on close)',
    'Every 30 s a PING refreshes the TTL; a missed heartbeat lets the key expire',
  ], 2, 950, 'WORKING PROCESS');
  return d;
}

// ---------- 12 push notifications ----------
function push() {
  const d = new Dia(1900, 960, 'Case Study 6.9: Push Notifications for Offline Users', 'The push only wakes the app. Content is fetched and decrypted on the device.');
  d.service(40, 200, 200, 80, 'Chat Service');
  d.queue(310, 212, 200, 56, 'Kafka\n(notify-events)');
  d.service(600, 200, 210, 80, 'Notification\nService');
  d.cyl(650, 400, 90, 80, { label: 'Device token store' });
  gb(d, 890, 205, 190, 70, 'Collapse +\nrate limit');
  d.ext(1170, 150, 140, 60, 'APNs');
  d.ext(1170, 270, 140, 60, 'FCM');
  d.users(1450, 150, 210, ['iOS', 'Android']);
  d.servers(1450, 560, 200, ['Gateway'], 'Chat Gateway');
  d.cyl(1750, 590, 90, 80, { label: 'Offline Inbox' });
  d.arrow([[242, 240], [308, 240]]);
  d.arrow([[512, 240], [598, 240]]);
  d.arrow([[705, 282], [695, 398]], { both: true, label: 'tokens', lx: 745, ly: 345 });
  d.arrow([[812, 240], [888, 240]]);
  d.arrow([[1082, 225], [1168, 180]]);
  d.arrow([[1082, 255], [1168, 300]]);
  d.arrow([[1312, 180], [1448, 230]], { dash: true, label: 'content-free push', lx: 1385, ly: 255 });
  d.arrow([[1312, 300], [1448, 360]], { dash: true });
  d.arrow([[1550, 472], [1550, 558]], { label: 'wake, connect', lx: 1650, ly: 520 });
  d.arrow([[1652, 630], [1748, 630]], { both: true, label: 'sync', lx: 1700, ly: 615 });
  [[275, 215, 1], [555, 215, 2], [640, 350, 3], [850, 215, 4], [1125, 190, 5], [1500, 515, 6], [1700, 650, 7]].forEach(([x, y, n]) => d.badge(n, x, y));
  stepsPanel(d, 710, [
    'Chat Service finds the recipient offline and publishes a notify event',
    'Notification Service consumes the event',
    'It looks up the device push tokens (and purges invalid ones)',
    'Collapse and rate limit: one push per burst, no message text included',
    'It calls APNs (iOS) or FCM (Android) with the push payload',
    'The app wakes, opens a WebSocket and reconnects to a gateway',
    'It syncs the Offline Inbox, decrypts locally, then shows the notification',
  ], 2, 950, 'WORKING PROCESS');
  return d;
}

// ---------- 13 end-to-end encryption ----------
function e2ee() {
  const d = new Dia(1900, 1000, 'Case Study 6.13: End-to-End Encryption (Signal protocol)', 'The server relays ciphertext and public keys only. Private keys never leave a device.');
  d.zone(40, 150, 520, 520, 'ALICE DEVICE (trusted)', '#1D4ED8', '#F0F7FF');
  d.zone(620, 150, 620, 520, 'SERVER (untrusted for content)', '#16A34A', '#F0FDF4');
  d.zone(1300, 150, 540, 520, 'BOB DEVICE (trusted)', '#1D4ED8', '#F0F7FF');
  ['Identity key (IK)', 'Signed prekey (SPK)', 'One-time prekeys (OPK)'].forEach((t, i) => {
    cb(d, 70, 220 + i * 80, 190, 56, t);
    cb(d, 1330, 220 + i * 80, 190, 56, t);
  });
  gb(d, 70, 480, 190, 70, 'Ratchet state\nnever leaves device');
  gb(d, 1330, 480, 190, 70, 'Ratchet state\nnever leaves device');
  pb(d, 310, 290, 220, 100, 'X3DH + Double\nRatchet\nencrypt');
  pb(d, 1570, 290, 230, 100, 'X3DH + Double\nRatchet\ndecrypt');
  d.service(680, 220, 210, 80, 'Key Distribution\nService');
  d.cyl(1010, 330, 90, 70, { label: 'Public key store' });
  d.service(680, 480, 210, 80, 'Chat Service\n(relays ciphertext)', { size: 17 });
  d.arrow([[860, 302], [1010, 350]], { both: true });
  d.arrow([[1328, 250], [892, 250]], { label: 'publish public keys (public parts only)', lx: 1110, ly: 238 });
  d.arrow([[678, 285], [532, 335]], { label: 'prekey bundle', lx: 604, ly: 295 });
  d.arrow([[420, 392], [420, 520], [678, 520]], { label: 'ciphertext', lx: 540, ly: 508 });
  d.arrow([[892, 520], [1285, 520], [1285, 640], [1685, 640], [1685, 392]], { label: 'ciphertext (relayed, unread)', lx: 1090, ly: 508 });
  [[960, 250, 1], [640, 330, 2], [420, 470, 3], [960, 520, 4], [1745, 420, 5], [230, 570, 6]].forEach(([x, y, n]) => d.badge(n, x, y));
  stepsPanel(d, 720, [
    'Bob generates keys on his device and uploads only the public parts (IK, SPK, one-time prekeys)',
    'Alice asks Key Distribution for Bob\'s prekey bundle; one one-time prekey is consumed',
    'Alice runs X3DH to derive a shared secret, then encrypts with the Double Ratchet',
    'The Chat Service relays the ciphertext; it cannot decrypt it',
    'Bob runs X3DH with Alice\'s ephemeral key and derives the same secret',
    'Each message advances the ratchet, giving forward secrecy and post-compromise security',
  ], 2, 950, 'WORKING PROCESS');
  return d;
}

// ---------- 14 data stores and sharding ----------
function stores() {
  const d = new Dia(1900, 1560, 'Case Study 6.14: Data Stores and Sharding', 'Each data type uses the store that fits its access pattern.');
  const rows = [
    ['Chat Service', 'Offline Inbox (Cassandra)', 'cyl', 'Partition (user_id, device_id), clustered by seq. TTL 30 days, deleted on ACK. RF 3, quorum writes.'],
    ['Auth, Group, Contacts,\nKey services', 'User / Group / Key DB (MySQL)', 'cyl', 'Sharded by user_id or group_id with consistent hashing. 1 primary + 2 replicas per shard. Strong consistency.'],
    ['Gateways +\nPresence Service', 'Redis Cluster', 'redis', 'Keys device_id and user_id. TTL driven (60 s sessions, 5 s typing). Soft state, rebuilt on reconnect.'],
    ['Media Service', 'Object storage (S3)', 'blob', 'Key prefix = hash(media_id). Lifecycle rule deletes after 30 days. Blobs are encrypted by the sender.'],
    ['Chat + Receipt\nservices', 'Kafka', 'queue', 'Key chat_id keeps per-chat order. Retention 7 days. Consumers: fan-out, receipts, analytics.'],
    ['Analytics jobs', 'Data warehouse', 'cyl', 'Metadata only, no message content. Partitioned by date. Used for SLOs, abuse signals and capacity.'],
  ];
  rows.forEach(([svc, store, kind, note], i) => {
    const y = 170 + i * 115;
    d.service(60, y, 230, 70, svc, { size: 16 });
    d.arrow([[292, y + 35], [468, y + 35]]);
    if (kind === 'cyl') d.cyl(470, y - 5, 80, 80, {});
    if (kind === 'redis') d.redis(450, y - 15, '');
    if (kind === 'blob') d.blob(470, y - 10, 90, 90, '');
    if (kind === 'queue') d.queue(450, y + 10, 120, 50, '');
    d.text(600, y + 30, store, { size: 18, weight: 700, anchor: 'start' });
    d.text(600, y + 56, note, { size: 15, anchor: 'start', fill: '#444' });
  });
  d.zone(30, 880, 1840, 410, 'SHARDING WITH CONSISTENT HASHING');
  d.service(70, 1040, 200, 70, 'Service request', { size: 17 });
  ob(d, 360, 1030, 230, 90, 'Shard router\nconsistent hash ring\n(virtual nodes)');
  [0, 1, 2].forEach(i => {
    const y = 930 + i * 115;
    d.cyl(770, y, 80, 80, {});
    d.text(870, y + 36, `Shard ${i + 1} primary`, { size: 16, anchor: 'start', weight: 600 });
    d.cyl(1040, y + 8, 60, 64, { fill: '#7FE3FF' });
    d.cyl(1120, y + 8, 60, 64, { fill: '#7FE3FF' });
    d.text(1200, y + 46, 'replicas (read + failover)', { size: 15, anchor: 'start', fill: '#444' });
    d.arrow([[592, 1075], [768, y + 40]]);
  });
  d.arrow([[272, 1075], [358, 1075]]);
  d.text(1500, 1010, 'Adding a shard moves only ~1/N of the keys.\nHot partitions (very active groups) get a time\nbucket in the key so load spreads.', { size: 15, anchor: 'start' });
  stepsPanel(d, 1320, [
    'A service computes hash(partition key) and the router maps it to a shard on the ring',
    'Writes go to the shard primary and replicate to two replicas; reads can use replicas',
    'A new shard takes ranges from its neighbours, so only a small share of data moves',
    'Cassandra TTL and S3 lifecycle rules expire data without batch jobs',
  ], 2, 950, 'WORKING PROCESS');
  return d;
}

// ---------- 15 data model ----------
function er() {
  const d = new Dia(1900, 1040, 'Case Study 6.14: Data Model', 'Core tables. Message content is never stored in plaintext on the server.');
  const w = 300;
  d.entity(80, 160, w, 'USER', ['PK user_id', 'phone_hash', 'display_name', 'about', 'avatar_url', 'created_at']);
  d.entity(480, 160, w, 'DEVICE', ['PK device_id', 'FK user_id', 'push_token', 'platform', 'identity_key', 'last_active']);
  d.entity(880, 160, w, 'PREKEY', ['PK device_id', 'PK key_id', 'public_key', 'used'], '#7C3AED');
  d.entity(1280, 160, w, 'INBOX_MESSAGE', ['PK device_id', 'PK seq', 'msg_id (uuid)', 'ciphertext', 'ts_server'], '#16A34A');
  d.entity(80, 620, w, 'CONTACT_HASH', ['PK phone_hash', 'FK user_id'], '#0D9488');
  d.entity(480, 620, w, 'GROUP_MEMBER', ['PK,FK group_id', 'PK,FK user_id', 'role', 'joined_at'], '#EA580C');
  d.entity(880, 620, w, 'GROUP', ['PK group_id', 'name', 'created_by', 'member_count'], '#EA580C');
  d.entity(1280, 620, w, 'MESSAGE_MEDIA', ['PK media_id', 'object_key', 'sha256', 'size_bytes', 'expires_at'], '#475569');
  d.arrow([[382, 240], [478, 240]], { label: '1 : N', lx: 430, ly: 228 });
  d.arrow([[782, 240], [878, 240]], { label: '1 : N', lx: 830, ly: 228 });
  d.arrow([[630, 158], [630, 112], [1430, 112], [1430, 158]], { label: 'device 1 : N inbox messages', lx: 1030, ly: 102 });
  d.arrow([[230, 362], [230, 618]], { label: '1 : N', lx: 262, ly: 500 });
  d.arrow([[340, 362], [560, 618]], { label: '1 : N', lx: 470, ly: 470 });
  d.arrow([[878, 700], [782, 700]], { label: '1 : N', lx: 830, ly: 688 });
  d.arrow([[1430, 618], [1430, 340]], { label: 'referenced by', lx: 1500, ly: 480 });
  d.text(80, 880, 'Storage mapping: USER, DEVICE, PREKEY, CONTACT_HASH, GROUP, GROUP_MEMBER, MESSAGE_MEDIA in sharded MySQL (media bytes in S3).', { size: 16, anchor: 'start' });
  d.text(80, 912, 'INBOX_MESSAGE lives in Cassandra, partitioned by (device_id) and clustered by seq, with TTL 30 days.', { size: 16, anchor: 'start' });
  d.text(80, 944, 'PK = primary key, FK = foreign key. phone_hash is a salted hash, so raw phone numbers are not used as keys.', { size: 16, anchor: 'start' });
  return d;
}

// ---------- 16 reliability ----------
function reliability() {
  const d = new Dia(1900, 1000, 'Case Study 6.15: Reliability, Ordering and Idempotency', 'At-least-once on the wire, exactly-once to the user.');
  d.zone(40, 140, 580, 560, 'SENDER DEVICE', '#1D4ED8', '#F0F7FF');
  d.zone(660, 140, 600, 560, 'SERVER', '#16A34A', '#F0FDF4');
  d.zone(1300, 140, 560, 560, 'RECEIVER DEVICE', '#1D4ED8', '#F0F7FF');
  cb(d, 160, 190, 220, 60, 'New message\nmsg_id = UUID');
  d.cyl(225, 290, 90, 70, { label: 'Outbox', side: 'right' });
  cb(d, 160, 440, 220, 60, 'Send, wait for ACK');
  cb(d, 160, 570, 220, 60, 'Retry with backoff\n+ jitter');
  d.arrow([[270, 252], [270, 288]]);
  d.arrow([[270, 362], [270, 438]]);
  d.arrow([[382, 600], [440, 600], [440, 470], [382, 470]], { label: 'no ACK in 5 s', lx: 520, ly: 560 });
  d.arrow([[270, 502], [270, 568]], { dash: true });
  d.service(780, 190, 210, 80, 'Chat Service');
  d.cyl(1100, 190, 90, 80, { label: 'Dedupe store\nmsg_id, 24 h TTL' });
  gb(d, 780, 340, 210, 70, 'Per-chat sequencer\nseq = last_seq + 1');
  d.queue(780, 500, 210, 56, 'Kafka (key = chat_id)');
  d.arrow([[992, 230], [1098, 230]], { both: true });
  d.arrow([[885, 272], [885, 338]]);
  d.arrow([[885, 412], [885, 498]]);
  cb(d, 1420, 190, 220, 60, 'Receive message');
  d.diamond(1530, 340, 220, 110, 'seq ==\nexpected?');
  cb(d, 1330, 520, 160, 70, 'Gap: request\nmissing range');
  cb(d, 1520, 520, 150, 70, 'In order: store\nand render');
  cb(d, 1700, 520, 140, 70, 'Duplicate:\ndrop');
  d.arrow([[1530, 252], [1530, 285]]);
  d.arrow([[1450, 365], [1410, 518]], { label: 'gap', lx: 1415, ly: 440 });
  d.arrow([[1530, 395], [1595, 518]], { label: 'yes', lx: 1590, ly: 450 });
  d.arrow([[1620, 350], [1770, 518]], { label: 'seen', lx: 1710, ly: 420 });
  d.arrow([[382, 465], [600, 465], [600, 235], [778, 235]], { label: 'SEND(msg_id)', lx: 600, ly: 220 });
  d.arrow([[992, 528], [1280, 528], [1280, 220], [1418, 220]], { label: 'deliver (chat_id, seq)', lx: 1130, ly: 514 });
  [[300, 270, 1], [415, 575, 2], [1045, 215, 3], [885, 455, 4], [1470, 440, 5], [1560, 455, 6]].forEach(([x, y, n]) => d.badge(n, x, y));
  stepsPanel(d, 740, [
    'Client generates a UUID and stores the message in the outbox before sending',
    'No server ACK within 5 s: retry with exponential backoff and jitter',
    'Server checks msg_id in the dedupe store, so retries are harmless',
    'A single-writer sequencer assigns seq per chat; Kafka keyed by chat_id keeps order',
    'Receiver compares seq with the expected value: gap triggers a range request',
    'Duplicates are dropped; in-order messages are stored and shown',
  ], 2, 950, 'WORKING PROCESS');
  return d;
}

// ---------- 17 observability ----------
function observability() {
  const d = new Dia(1900, 1200, 'Case Study 6.17: Observability and Operations', 'Metrics, logs and traces feed dashboards and alerts. Releases roll out as canaries.');
  d.zone(30, 130, 330, 560, 'WORKLOADS');
  d.servers(80, 180, 200, ['Gateways'], 'Gateways');
  d.service(80, 410, 200, 70, 'Services', { size: 18 });
  d.queue(80, 510, 200, 50, 'Kafka', 'below');
  d.cyl(100, 610, 80, 50, { label: 'Databases', side: 'right' });
  d.ops(600, 170, 210, 70, 'Prometheus');
  d.ops(600, 330, 210, 70, 'Log pipeline\nELK / Loki');
  d.ops(600, 490, 210, 70, 'OpenTelemetry\ncollector');
  d.ops(930, 170, 210, 70, 'Grafana\ndashboards');
  d.ops(930, 330, 210, 70, 'Log search\nKibana');
  d.ops(930, 490, 210, 70, 'Jaeger\ntraces');
  d.ops(1260, 170, 210, 70, 'Alertmanager');
  d.ext(1570, 170, 210, 70, 'PagerDuty / Slack');
  d.arrow([[362, 300], [598, 205]], { label: 'metrics', lx: 470, ly: 235 });
  d.arrow([[362, 380], [598, 365]], { label: 'logs', lx: 470, ly: 355 });
  d.arrow([[362, 460], [598, 520]], { label: 'traces', lx: 470, ly: 505 });
  d.arrow([[812, 205], [928, 205]]);
  d.arrow([[812, 365], [928, 365]]);
  d.arrow([[812, 525], [928, 525]]);
  d.arrow([[1142, 205], [1258, 205]], { label: 'alert rules', lx: 1200, ly: 190 });
  d.arrow([[1472, 205], [1568, 205]], { label: 'page', lx: 1520, ly: 190 });
  d.zone(30, 740, 1840, 200, 'CI/CD PIPELINE');
  const chain = ['Git push', 'CI build + tests', 'Image registry', 'Argo CD\ncanary 1-10-50-100%', 'Kubernetes'];
  chain.forEach((t, i) => {
    d.ops(70 + i * 330, 800, 250, 70, t);
    if (i) d.arrow([[70 + (i - 1) * 330 + 252, 835], [70 + i * 330 - 2, 835]]);
  });
  d.ops(1720, 800, 130, 70, 'Feature\nflags');
  d.arrow([[1718, 835], [1642, 835]], { label: 'toggle', lx: 1680, ly: 822 });
  [[410, 290, 1], [410, 398, 2], [410, 448, 3], [1200, 240, 4], [1000, 850, 5]].forEach(([x, y, n]) => d.badge(n, x, y));
  stepsPanel(d, 970, [
    'Every workload exports metrics, structured logs and traces',
    'Prometheus scrapes metrics; ELK or Loki ingests logs; OpenTelemetry collects traces',
    'Grafana, Kibana and Jaeger give dashboards, search and request timelines',
    'Alertmanager fires on SLO burn (delivery latency, connection success) and pages on-call',
    'A push builds, tests and publishes an image; Argo CD rolls it out as a canary',
    'Canary steps 1, 10, 50, 100 percent with automatic rollback if SLOs degrade',
  ], 2, 950, 'WORKING PROCESS');
  return d;
}

// ---------- 18 receipt states ----------
function states() {
  const d = new Dia(1900, 820, 'Case Study 6.5: Delivery and Read Receipts (state machine)', 'One tick, two ticks, blue ticks. States only move forward, except for failure and retry.');
  const st = (x, y, t, fill, stroke) => d.plain(x, y, 240, 90, t, { fill, stroke, size: 18 });
  st(80, 220, 'PENDING\nclock icon', '#F3F4F6', '#6B7280');
  st(460, 220, 'SENT\n1 grey tick', '#DBEAFE', '#1D4ED8');
  st(840, 220, 'DELIVERED\n2 grey ticks', '#BFDBFE', '#1D4ED8');
  st(1220, 220, 'READ\n2 blue ticks', '#93C5FD', '#1E40AF');
  st(460, 430, 'FAILED\nred exclamation', '#FEE2E2', '#DC2626');
  d.arrow([[322, 265], [458, 265]], { label: 'server ACK', lx: 390, ly: 250 });
  d.arrow([[702, 265], [838, 265]], { label: 'device ACK', lx: 770, ly: 250 });
  d.arrow([[1082, 265], [1218, 265]], { label: 'chat opened', lx: 1150, ly: 250 });
  d.arrow([[190, 312], [190, 475], [458, 475]], { label: 'retries exhausted', lx: 270, ly: 462 });
  d.arrow([[458, 500], [130, 500], [130, 314]], { label: 'user taps retry', lx: 270, ly: 520 });
  d.text(1000, 480, 'Receipts are batched on the device:\n"read up to seq N" is one frame for many messages.', { size: 16, anchor: 'start' });
  stepsPanel(d, 600, [
    'Pending: message is only in the sender outbox',
    'Sent: Chat Service persisted it and returned the ACK (one tick)',
    'Delivered: the recipient device stored it and sent a device ACK (two ticks)',
    'Read: the recipient opened the chat; a batched read receipt arrives (blue ticks)',
    'Failed: retries are exhausted; the user can tap retry to return to pending',
  ], 2, 950, 'WHAT SETS EACH STATE');
  return d;
}

// ---------- 19 legend ----------
function legend() {
  const d = new Dia(1300, 860, 'Diagram Legend', 'Shapes and colours used in every diagram in this document.');
  const rows = [
    ['Client device', 'Phone, tablet or desktop app', y => d.users(60, y - 24, 130, ['']).valueOf()],
  ];
  const L = (y, draw, name, desc) => { draw(y); d.text(250, y + 20, name, { size: 18, weight: 700, anchor: 'start' }); d.text(250, y + 46, desc, { size: 15, anchor: 'start', fill: '#555' }); };
  L(130, y => d.service(60, y, 130, 50, ''), 'Microservice (yellow, stacked)', 'Stateless service, scaled by adding instances');
  L(215, y => { d.raw(`<rect x="70" y="${y}" width="110" height="50" fill="#fff" stroke="#1a1a1a" stroke-width="2"/>`); d.raw(`<rect x="82" y="${y + 10}" width="86" height="12" rx="5" fill="#00C57A" stroke="#1a1a1a" stroke-width="1.5"/><rect x="82" y="${y + 28}" width="86" height="12" rx="5" fill="#00C57A" stroke="#1a1a1a" stroke-width="1.5"/>`); }, 'Server rack (green)', 'Stateful chat gateway holding WebSocket connections');
  L(300, y => d.cyl(95, y - 4, 60, 58, {}), 'Database (blue cylinder)', 'Durable store: MySQL, Cassandra, data warehouse');
  L(385, y => d.redis(75, y - 10, ''), 'Cache (red stack)', 'Redis: sessions, presence, rate limits, membership');
  L(480, y => d.queue(65, y + 6, 120, 40, ''), 'Queue / stream (green pipe)', 'Kafka log or Pub/Sub channel');
  L(565, y => d.blob(95, y - 6, 60, 60, ''), 'Object storage (white with shapes)', 'S3 for encrypted media blobs');
  L(650, y => d.ext(60, y, 130, 46, ''), 'External provider (red)', 'APNs, FCM, SMS gateway, STUN/TURN');
  L(735, y => d.ops(60, y, 130, 46, ''), 'Ops tool (teal)', 'Prometheus, Grafana, logs, tracing, CI/CD');
  const R = 700;
  const L2 = (y, draw, name, desc) => { draw(y); d.text(R + 190, y + 20, name, { size: 18, weight: 700, anchor: 'start' }); d.text(R + 190, y + 46, desc, { size: 15, anchor: 'start', fill: '#555' }); };
  L2(130, y => d.lb(R + 30, y - 10, 110, 70, ''), 'Load balancer', 'L4 for sockets, L7 for REST');
  L2(245, y => d.cdn(R + 85, y + 20, ''), 'CDN (globe)', 'Edge cache for media downloads');
  L2(335, y => d.plain(R + 20, y, 140, 50, '', { fill: '#DBEAFE', stroke: '#1D4ED8' }), 'Client-side component (blue)', 'Runs on the device');
  L2(420, y => d.plain(R + 20, y, 140, 50, '', { fill: '#FFEDD5', stroke: '#EA580C' }), 'Edge / network (orange)', 'DNS, WAF, routers');
  L2(505, y => d.plain(R + 20, y, 140, 50, '', { fill: '#EDE9FE', stroke: '#7C3AED' }), 'Crypto / protocol (purple)', 'E2EE and signalling modules');
  L2(590, y => d.arrow([[R + 20, y + 25], [R + 160, y + 25]]), 'Solid arrow', 'Synchronous call or data flow');
  L2(660, y => d.arrow([[R + 20, y + 25], [R + 160, y + 25]], { dash: true }), 'Dashed arrow', 'Asynchronous, pull or optional path');
  L2(730, y => d.arrow([[R + 20, y + 25], [R + 160, y + 25]], { both: true }), 'Double arrow', 'Bidirectional (WebSocket, read and write)');
  return d;
}

module.exports = {
  '09-client-layer': client, '10-edge-and-entry': edge, '11-gateway-session-registry': gateway,
  '12-push-notifications': push, '13-end-to-end-encryption': e2ee, '14-data-stores-sharding': stores,
  '15-data-model': er, '16-reliability-ordering': reliability, '17-observability-cicd': observability,
  '18-receipt-state-machine': states, '19-legend': legend,
};
