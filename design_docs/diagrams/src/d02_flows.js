const { Dia } = require('./lib');

function stepsPanel(d, y, list, cols = 2, colW = 950, title = 'STEP BY STEP') {
  const rows = Math.ceil(list.length / cols);
  d.zone(30, y, d.w - 60, rows * 34 + 62, title);
  d.steps(60, y + 56, list, cols, colW);
}

// ---------- 02 one-to-one message flow ----------
function messageFlow() {
  const d = new Dia(1900, 1180, 'Case Study: One-to-One Message Flow (online and offline)', 'Numbered steps follow the message from the sender to the recipient.');
  d.users(40, 200, 210, ['Sender']);
  d.lb(310, 230, 150, 150, 'Load Balancer');
  d.servers(540, 190, 220, ['Gateway A'], 'Sender Gateway');
  d.service(880, 240, 210, 90, 'Chat Service');
  d.queue(1300, 110, 230, 56, 'Kafka (message-events)');
  d.cyl(1330, 260, 110, 100, { label: 'Offline Inbox\n(Cassandra)', side: 'right' });
  d.redis(1330, 420, 'Session Registry\n(device -> gateway)');
  d.queue(880, 520, 210, 56, 'Pub/Sub');
  d.servers(540, 470, 220, ['Gateway B'], 'Recipient Gateway');
  d.lb(310, 495, 150, 150, 'Load Balancer');
  d.users(40, 460, 210, ['Recipient (online)']);
  d.service(1330, 700, 220, 90, 'Notification\nService');
  d.ext(1620, 660, 150, 60, 'APNs');
  d.ext(1620, 770, 150, 60, 'FCM');
  d.users(1620, 300, 210, ['Recipient (offline)']);

  d.arrow([[252, 300], [308, 300]], { both: true, label: 'ws', lx: 280, ly: 282 });
  d.arrow([[462, 300], [538, 290]], { both: true, label: 'ws', lx: 500, ly: 272 });
  d.arrow([[762, 285], [878, 285]], { label: 'gRPC', lx: 820, ly: 268 });
  d.arrow([[1092, 260], [1298, 150]]);
  d.arrow([[1092, 300], [1328, 310]], { label: 'persist', lx: 1210, ly: 290 });
  d.arrow([[1040, 332], [1040, 470], [1328, 470]], { both: true, label: 'lookup device', lx: 1185, ly: 455 });
  d.arrow([[930, 332], [930, 518]], { label: 'publish', lx: 975, ly: 440 });
  d.arrow([[878, 548], [762, 548]], { label: 'deliver', lx: 820, ly: 534 });
  d.arrow([[538, 555], [462, 565]], { both: true, label: 'ws', lx: 500, ly: 540 });
  d.arrow([[310, 565], [252, 565]], { both: true, label: 'ws', lx: 280, ly: 548 });
  d.arrow([[1115, 332], [1115, 745], [1328, 745]], { dash: true, label: 'offline', lx: 1160, ly: 725 });
  d.arrow([[1552, 725], [1618, 690]]);
  d.arrow([[1552, 765], [1618, 800]]);
  d.arrow([[1695, 658], [1695, 474]], { dash: true, label: 'wake-up push', lx: 1775, ly: 570 });

  [[281, 335, 1], [820, 305, 2], [900, 232, 3], [1135, 205, 4], [1210, 335, 5], [1040, 400, 6], [930, 385, 7], [820, 580, 8], [500, 595, 9], [1115, 600, 10]]
    .forEach(([x, y, n]) => d.badge(n, x, y));

  d.zone(30, 690, 500, 140, 'RECEIPT PATH');
  d.text(50, 740, 'Delivered and read acks travel the reverse path:\nrecipient -> Gateway B -> Receipt Service -> sender.', { size: 15, anchor: 'start' });
  d.text(50, 795, 'One tick: server ACK. Two ticks: device ACK. Blue: chat opened.', { size: 15, anchor: 'start' });

  stepsPanel(d, 860, [
    'Sender sends the encrypted message (client UUID) over WebSocket',
    'Gateway A forwards it to the Chat Service',
    'Chat Service validates and assigns per-chat seq and server time',
    'Event is appended to Kafka (durable log)',
    'Message is written to the recipient inbox, then sender gets one tick',
    'Session Registry lookup finds the recipient gateway',
    'Online: message is published to Pub/Sub for that gateway',
    'Gateway B pushes the message to the recipient device',
    'Recipient ACK deletes the entry from the inbox (two ticks)',
    'Offline: content-free push, device syncs the inbox on reconnect',
  ]);
  return d;
}

// ---------- 03 group fan-out ----------
function group() {
  const d = new Dia(2150, 1180, 'Case Study: Group Chat Fan-out', 'One message, up to 1024 members. Workers expand it to one delivery per member device.');
  d.users(40, 160, 210, ['Sender']);
  d.lb(310, 195, 150, 150, 'Load Balancer');
  d.servers(540, 150, 220, ['Gateway A'], 'Sender Gateway');
  d.service(880, 210, 210, 90, 'Chat Service');
  d.service(1150, 110, 210, 80, 'Group Service');
  d.cyl(1480, 95, 100, 90, { label: 'Group DB', side: 'below' });
  d.redis(1700, 85, 'Membership Cache', { below: true });
  d.queue(1150, 330, 230, 56, 'Kafka (group-fanout)');
  d.service(1500, 320, 230, 80, 'Fan-out Workers\n(N partitions)');
  d.redis(1180, 640, 'Session Registry');
  d.queue(1640, 520, 200, 56, 'Pub/Sub');
  d.cyl(1950, 480, 110, 100, { label: 'Offline Inbox', side: 'below' });
  d.service(1430, 740, 220, 90, 'Notification\nService');
  d.ext(1770, 750, 170, 70, 'APNs / FCM');
  d.servers(880, 470, 220, ['Gateway B', 'Gateway C'], 'Member Gateways');
  d.lb(310, 560, 150, 150, 'Load Balancer');
  d.users(40, 520, 210, ['Member 1', 'Member 2']);

  d.arrow([[252, 270], [308, 270]], { both: true, label: 'ws', lx: 280, ly: 252 });
  d.arrow([[462, 270], [538, 250]], { both: true, label: 'ws', lx: 500, ly: 244 });
  d.arrow([[762, 250], [878, 255]]);
  d.arrow([[1092, 235], [1148, 150]], { both: true });
  d.arrow([[1362, 150], [1478, 145]], { both: true });
  d.arrow([[1290, 108], [1290, 66], [1750, 66], [1750, 83]], { dash: true, both: true, label: 'cache first', lx: 1520, ly: 58 });
  d.arrow([[1092, 290], [1148, 358]]);
  d.arrow([[1382, 358], [1498, 358]]);
  d.arrow([[1498, 385], [1292, 650]], { both: true, label: 'who is online?', lx: 1330, ly: 455 });
  d.arrow([[1680, 402], [1680, 518]], { label: 'online', lx: 1720, ly: 470 });
  d.arrow([[1732, 378], [2005, 378], [2005, 478]], { label: 'offline members', lx: 1910, ly: 366 });
  d.arrow([[1540, 402], [1540, 738]], { dash: true, label: 'push', lx: 1572, ly: 640 });
  d.arrow([[1652, 785], [1768, 785]]);
  d.arrow([[1638, 548], [1102, 548]], { label: 'deliver', lx: 1560, ly: 536 });
  d.arrow([[878, 600], [462, 625]], { both: true, label: 'ws', lx: 670, ly: 596 });
  d.arrow([[310, 635], [252, 635]], { both: true, label: 'ws', lx: 280, ly: 618 });

  [[820, 288, 1], [1115, 185, 2], [1120, 322, 3], [1440, 335, 4], [1385, 455, 5], [1790, 350, 6], [1500, 700, 6], [1680, 470, 7]]
    .forEach(([x, y, n]) => d.badge(n, x, y));

  stepsPanel(d, 900, [
    'Sender posts one E2EE message encrypted with its Sender Key',
    'Chat Service fetches the member list from Group Service (cache first)',
    'Message is appended to the group-fanout Kafka topic, keyed by group',
    'Fan-out Workers expand it to one entry per member device',
    'Workers check the Session Registry to find who is online',
    'Offline members: entry goes to the Offline Inbox and a push is sent',
    'Online members: Pub/Sub delivers to each member gateway',
  ], 2, 1000, 'HOW IT WORKS');
  return d;
}

module.exports = { messageFlow, group, stepsPanel };
