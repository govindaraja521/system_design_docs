const { Dia } = require('./lib');
const { stepsPanel } = require('./d02_flows');

// ---------- 04 media pipeline ----------
function media() {
  const d = new Dia(1900, 1260, 'Case Study: Media Pipeline (upload, process, download)', 'Media never travels through the chat path. It is encrypted on the device and moved with pre-signed URLs.');
  d.users(40, 200, 210, ['Sender']);
  d.service(330, 230, 200, 90, 'API Gateway');
  d.service(640, 230, 210, 90, 'Media Service');
  d.cyl(1000, 215, 100, 90, { label: 'Media Metadata DB', side: 'below' });
  d.blob(700, 520, 110, 110, '');
  d.text(755, 495, 'Blob Store (encrypted)', { size: 18 });
  d.queue(1000, 540, 220, 56, 'Media Jobs Queue');
  d.service(1380, 530, 230, 80, 'Media Workers\n(transcode, compress)');
  d.cdn(730, 910, 'CDN');
  d.users(1000, 800, 210, ['Recipient']);

  d.arrow([[252, 290], [328, 285]], { both: true, label: 'HTTPS', lx: 290, ly: 270 });
  d.arrow([[532, 280], [638, 280]], { label: 'gRPC', lx: 585, ly: 264 });
  d.arrow([[852, 270], [998, 262]], { label: 'metadata', lx: 925, ly: 248 });
  d.arrow([[740, 325], [740, 380], [255, 380]], { dash: true, label: 'upload URL', lx: 500, ly: 368 });
  d.arrow([[150, 372], [150, 575], [698, 575]], { label: 'PUT encrypted blob (pre-signed URL)', lx: 420, ly: 560 });
  d.arrow([[812, 570], [998, 568]], { label: 'upload event', lx: 905, ly: 554 });
  d.arrow([[1222, 568], [1378, 570]]);
  d.arrow([[1495, 612], [1495, 760], [790, 760], [790, 634]], { label: 'write thumbnails and transcodes', lx: 1140, ly: 748 });
  d.arrow([[730, 836], [730, 700]], { dash: true, label: 'origin pull', lx: 665, ly: 780 });
  d.arrow([[800, 910], [998, 890]], { label: 'download', lx: 900, ly: 882 });
  d.text(215, 458, 'Then: chat message with media_id + key\nthrough the normal E2EE chat path', { size: 15, anchor: 'start' });
  d.text(1240, 905, 'Recipient decrypts with the key\nfrom the E2EE chat message', { size: 16, anchor: 'start' });

  [[290, 305, 1], [925, 292, 2], [400, 600, 3], [905, 595, 4], [1300, 548, 5], [1000, 730, 6], [190, 452, 7], [900, 925, 8]].forEach(([x, y, n]) => d.badge(n, x, y));

  stepsPanel(d, 1010, [
    'App asks the API Gateway for an upload slot',
    'Media Service records metadata and returns a pre-signed URL',
    'App encrypts the file (random AES-256 key) and PUTs it to the Blob Store',
    'Blob Store emits an upload event to the Media Jobs Queue',
    'Workers consume the job: thumbnails, transcoding, size and type checks',
    'Workers write the processed variants back to the Blob Store',
    'Sender sends a chat message carrying media_id, key and hash (E2EE)',
    'Recipient fetches the blob through the CDN and decrypts it locally',
  ], 2, 950);
  return d;
}

// ---------- 05 auth, keys, contacts ----------
function auth() {
  const d = new Dia(1900, 1250, 'Case Study: Authentication, Device Linking, Keys and Contacts', 'Phone number is the identity. Each device has its own keys and its own inbox.');
  d.users(40, 230, 210, ['Primary phone', 'New device (Web)']);
  d.text(145, 600, 'Device linking: the new device\nshows a QR code, the primary\nphone scans and approves it', { size: 15 });
  d.service(340, 400, 190, 90, 'API Gateway');
  d.service(680, 150, 220, 80, 'Auth / Identity\nService');
  d.service(680, 330, 220, 80, 'Key Distribution\nService');
  d.service(680, 510, 220, 80, 'Contacts\nService');
  d.service(680, 690, 220, 80, 'Notification\nService');
  d.cyl(1050, 135, 100, 90, { label: 'User + Device DB\n(sharded MySQL)', side: 'right' });
  d.cyl(1050, 315, 100, 90, { label: 'Public Key Store\n(identity, prekeys)', side: 'right' });
  d.cyl(1050, 495, 100, 90, { label: 'Phone-hash Index', side: 'below' });
  d.redis(1450, 480, 'Bloom filter', { below: true });
  d.ext(1050, 700, 150, 60, 'APNs');
  d.ext(1250, 700, 150, 60, 'FCM');
  d.ext(1500, 150, 190, 70, 'SMS / OTP Gateway');

  d.arrow([[255, 450], [338, 445]], { both: true, label: 'HTTPS', lx: 297, ly: 430 });
  [190, 370, 550].forEach(yc => d.arrow([[532, 445], [610, 445], [610, yc], [678, yc]]));
  d.arrow([[902, 190], [1048, 180]], { both: true });
  d.arrow([[902, 370], [1048, 360]], { both: true });
  d.arrow([[902, 550], [1048, 540]], { both: true });
  d.arrow([[1152, 530], [1448, 530]], { both: true, label: 'fast reject', lx: 1300, ly: 515 });
  d.arrow([[790, 232], [790, 275], [1595, 275], [1595, 222]], { label: 'OTP SMS', lx: 1300, ly: 262 });
  d.arrow([[790, 592], [790, 688]], { dash: true, label: 'friend joined', lx: 860, ly: 645 });
  d.arrow([[902, 730], [1048, 730]]);
  d.arrow([[790, 772], [790, 810], [1325, 810], [1325, 762]]);

  [[297, 470, 1], [850, 300, 2], [975, 160, 3], [975, 345, 4], [145, 568, 5], [975, 525, 6], [765, 640, 7]].forEach(([x, y, n]) => d.badge(n, x, y));

  stepsPanel(d, 860, [
    'Register: app sends the phone number, Auth applies rate and fraud checks',
    'OTP: Auth sends a 6-digit code through the SMS gateway',
    'Verify: Auth creates the user and device, returns access and refresh tokens',
    'Keys: device uploads identity key, signed prekey and 100 one-time prekeys',
    'Link device: new device shows a QR code, primary phone approves it',
    'Contacts: app uploads hashed numbers, Bloom filter rejects non-members',
    'Matches are returned, friends are notified when someone joins',
  ], 2, 950);
  return d;
}

// ---------- 06 presence, typing, receipts ----------
function presence() {
  const d = new Dia(1900, 1330, 'Case Study: Presence, Typing Indicators and Receipts', 'High-volume, low-value signals. They are the first thing shed under load.');
  // presence row
  d.users(40, 140, 210, ['User A']);
  d.lb(310, 170, 150, 150, 'Load Balancer');
  d.servers(540, 140, 220, ['Gateway A'], 'Sender Gateway');
  d.service(880, 170, 210, 80, 'Presence\nService');
  d.redis(1250, 150, 'Presence Cache\n(TTL 60s)');
  d.cyl(1260, 300, 100, 90, { label: 'Subscriber Index\n(who watches whom)', side: 'right' });
  d.queue(880, 440, 210, 56, 'Pub/Sub');
  d.servers(540, 400, 220, ['Gateway B'], 'Watcher Gateway');
  d.lb(310, 430, 150, 150, 'Load Balancer');
  d.users(40, 420, 210, ['Watcher']);
  d.arrow([[252, 230], [308, 240]], { both: true, label: 'ws', lx: 280, ly: 215 });
  d.arrow([[462, 245], [538, 235]], { both: true, label: 'ws', lx: 500, ly: 220 });
  d.arrow([[762, 215], [878, 210]], { label: 'heartbeat\ntyping', lx: 820, ly: 182 });
  d.arrow([[1092, 200], [1248, 190]], { both: true });
  d.arrow([[1092, 235], [1258, 335]], { both: true });
  d.arrow([[985, 252], [985, 438]], { label: 'publish', lx: 1030, ly: 350 });
  d.arrow([[878, 468], [762, 478]], { label: 'deliver', lx: 820, ly: 452 });
  d.arrow([[538, 485], [462, 495]], { both: true, label: 'ws', lx: 500, ly: 470 });
  d.arrow([[310, 505], [252, 505]], { both: true, label: 'ws', lx: 280, ly: 488 });
  [[820, 245, 1], [1165, 175, 2], [1160, 320, 3], [940, 345, 4], [820, 495, 5]].forEach(([x, y, n]) => d.badge(n, x, y));
  d.text(1130, 470, 'Privacy rules (hide last seen) are applied here.\nTyping events are never stored and expire in 5 s.', { size: 16, anchor: 'start' });

  // receipt row
  d.zone(30, 690, 1840, 330, 'RECEIPTS');
  d.users(60, 740, 210, ['Recipient']);
  d.lb(330, 770, 150, 150, 'Load Balancer');
  d.servers(560, 730, 220, ['Gateway R'], 'Recipient Gateway');
  d.service(900, 760, 210, 80, 'Receipt Service');
  d.cyl(1270, 740, 100, 90, { label: 'Receipt Store\n(sent / delivered / read)', side: 'right' });
  d.queue(1270, 890, 230, 56, 'Kafka (receipt-events)');
  d.queue(900, 900, 210, 56, 'Pub/Sub');
  d.arrow([[272, 840], [328, 840]], { both: true, label: 'ws', lx: 300, ly: 822 });
  d.arrow([[482, 845], [558, 825]], { both: true, label: 'ws', lx: 520, ly: 818 });
  d.arrow([[782, 805], [898, 800]], { label: 'batched\nacks', lx: 840, ly: 764 });
  d.arrow([[1112, 790], [1268, 785]]);
  d.arrow([[1112, 825], [1268, 915]]);
  d.arrow([[1005, 842], [1005, 898]], { label: 'to sender', lx: 1055, ly: 875 });
  d.text(900, 1008, 'Pub/Sub then routes to the sender gateway, which updates the ticks on the sender device.', { size: 16, anchor: 'start' });
  [[840, 838, 6], [1190, 760, 7], [960, 870, 8]].forEach(([x, y, n]) => d.badge(n, x, y));

  stepsPanel(d, 1050, [
    'Device sends a heartbeat or typing event',
    'Presence Service sets presence:user with a 60 s TTL',
    'It reads the subscriber index (only users who have the chat open)',
    'Update is published to Pub/Sub for the watcher gateways',
    'Watcher gateway pushes online or typing to the watcher device',
    'Recipient app sends batched acks ("read up to seq N")',
    'Receipt Service stores state and appends it to Kafka',
    'It routes the update to the sender gateway, ticks turn blue',
  ], 2, 950);
  return d;
}

// ---------- 07 calls ----------
function calls() {
  const d = new Dia(1900, 1180, 'Case Study: Voice and Video Calls (WebRTC)', 'Signaling reuses the chat connection. Media goes peer to peer when possible, through TURN otherwise.');
  d.users(40, 200, 210, ['Caller']);
  d.servers(360, 190, 220, ['Gateway A'], 'Caller Gateway');
  d.service(700, 230, 210, 90, 'Call Signaling\nService');
  d.queue(1010, 247, 170, 56, 'Pub/Sub');
  d.servers(1280, 190, 220, ['Gateway B'], 'Callee Gateway');
  d.users(1620, 200, 210, ['Callee']);
  d.service(700, 420, 210, 90, 'Notification\nService');
  d.ext(1010, 435, 150, 60, 'APNs / FCM');
  d.ext(800, 580, 260, 70, 'STUN / TURN servers');
  d.ext(1250, 665, 230, 60, 'SFU (group calls)');

  d.arrow([[252, 280], [358, 265]], { both: true, label: 'ws', lx: 305, ly: 250 });
  d.arrow([[582, 265], [698, 275]], { label: 'SDP offer', lx: 640, ly: 248 });
  d.arrow([[912, 275], [1008, 275]]);
  d.arrow([[1182, 275], [1278, 275]]);
  d.arrow([[1502, 265], [1618, 280]], { both: true, label: 'ws', lx: 1560, ly: 250 });
  d.arrow([[805, 322], [805, 418]], { dash: true, label: 'if offline', lx: 860, ly: 372 });
  d.arrow([[912, 465], [1008, 465]]);
  d.arrow([[1162, 465], [1760, 465], [1760, 374]], { dash: true, label: 'wake-up push', lx: 1460, ly: 452 });
  d.arrow([[200, 372], [200, 615], [798, 615]], { both: true, label: 'STUN / ICE / TURN relay', lx: 480, ly: 602 });
  d.arrow([[1660, 374], [1660, 615], [1062, 615]], { both: true, label: 'STUN / ICE / TURN relay', lx: 1370, ly: 602 });
  d.arrow([[110, 372], [110, 760], [1700, 760], [1700, 374]], { dash: true, both: true, label: 'P2P SRTP media (preferred, end-to-end encrypted)', lx: 900, ly: 748 });

  [[640, 298, 1], [1095, 230, 2], [760, 372, 3], [1530, 330, 4], [330, 595, 5], [600, 780, 6], [930, 563, 7], [1225, 690, 8]].forEach(([x, y, n]) => d.badge(n, x, y));

  stepsPanel(d, 830, [
    'Caller sends an SDP offer over its WebSocket to the Call Signaling Service',
    'Signaling routes it through Pub/Sub to the callee gateway',
    'Callee rings. If offline, Notification Service sends a push',
    'Callee answers with an SDP answer back along the same path',
    'Both sides query STUN and exchange ICE candidates through signaling',
    'If a direct path works, SRTP media flows peer to peer',
    'If NAT blocks it, media is relayed through TURN (regional)',
    'Group calls use an SFU (selective forwarding unit) instead of a mesh',
  ], 2, 950);
  return d;
}

// ---------- 08 multi-region ----------
function regions() {
  const d = new Dia(2060, 1130, 'Case Study: Multi-Region Deployment and Failover', 'Each user has a home region. Cross-region messages are relayed to the recipient home region.');
  d.plain(880, 110, 280, 70, 'Global GeoDNS\n(health-checked, latency-based)', { fill: '#FFF3E0', stroke: '#EA580C', size: 16 });
  d.text(1040, 215, 'Users connect to the nearest healthy region', { size: 15, fill: '#555', anchor: 'start' });
  const xs = [30, 710, 1390];
  const names = ['REGION A (US)', 'REGION B (EU)', 'REGION C (APAC)'];
  xs.forEach((x, i) => {
    d.zone(x, 260, 640, 560, '');
    d.text(x + 622, 288, names[i], { size: 15, weight: 700, fill: '#5B6773', anchor: 'end' });
    d.lb(x + 25, 330, 130, 130, 'Load Balancer');
    d.servers(x + 215, 310, 180, ['Gateways'], 'Chat Servers');
    d.service(x + 450, 330, 150, 80, 'Core\nServices', { size: 18 });
    d.cyl(x + 240, 540, 90, 90, { label: 'Inbox + Redis', side: 'below' });
    d.queue(x + 430, 555, 180, 50, 'Kafka (relay)');
    d.arrow([[x + 157, 395], [x + 213, 380]], { both: true });
    d.arrow([[x + 397, 380], [x + 448, 375]], { both: true });
    d.arrow([[x + 520, 412], [x + 520, 553]]);
    d.arrow([[x + 470, 412], [x + 290, 538]]);
    const lbx = x + 90;
    d.arrow([[1020, 182], [1020, 235], [lbx, 235], [lbx, 328]], { dash: true });
  });
  d.text(560, 225, 'route to nearest region', { size: 15, halo: true });
  d.arrow([[550, 652], [550, 705], [1230, 705], [1230, 652]], { dash: true, both: true, label: 'Kafka mirror (cross-region relay)', lx: 890, ly: 693 });
  d.arrow([[1230, 705], [1910, 705], [1910, 652]], { dash: true, both: true, label: 'Kafka mirror', lx: 1570, ly: 693 });
  d.arrow([[285, 672], [285, 765], [965, 765], [965, 672]], { dash: true, both: true, label: 'async replication of user and group data', lx: 625, ly: 753 });
  d.arrow([[965, 765], [1645, 765], [1645, 672]], { dash: true, both: true, label: 'async replication', lx: 1305, ly: 753 });
  [[760, 705, 1], [1440, 705, 2], [440, 765, 3], [1240, 235, 4]].forEach(([x, y, n]) => d.badge(n, x, y));

  stepsPanel(d, 850, [
    'Kafka mirroring relays a message for a user homed in another region (US and EU)',
    'The same relay links EU and APAC',
    'User and group metadata replicate asynchronously (eventual consistency)',
    'GeoDNS sends each user to the nearest healthy region and drops failed ones',
    'Standby region takes over home-region duty from replicated data',
    'Targets: RPO under 1 minute, RTO under 5 minutes',
  ], 2, 950);
  return d;
}
module.exports = { '04-media-pipeline': media, '05-auth-keys-contacts': auth, '06-presence-typing-receipts': presence, '07-voice-video-calls': calls, '08-multi-region-failover': regions };
