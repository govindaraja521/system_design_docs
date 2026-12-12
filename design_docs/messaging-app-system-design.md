# Messaging App: System Design Document

A real-time messaging platform. This document describes the requirements, the capacity plan, the end-to-end architecture, every component (what it is used for and how it works), and a case study for each internal subsystem. Every diagram is an SVG/PNG image in the `diagrams/` folder, generated from `diagrams/src` (see the appendix).

## Table of Contents
1. Requirements
2. Capacity Estimation
3. Diagram Legend
4. High-Level Architecture
5. Component Reference (usage and working of each component)
6. Case Studies (working process and diagram for each subsystem)
   - 6.1 Client Layer
   - 6.2 Edge and Entry
   - 6.3 Connection Gateway and Session Registry
   - 6.4 One-to-One Message Flow
   - 6.5 Delivery and Read Receipts
   - 6.6 Group Chat Fan-out
   - 6.7 Presence and Typing Indicators
   - 6.8 Media Pipeline
   - 6.9 Push Notifications for Offline Users
   - 6.10 Authentication and Device Linking
   - 6.11 Contacts Discovery
   - 6.12 Voice and Video Calls
   - 6.13 End-to-End Encryption
   - 6.14 Data Storage and Sharding
   - 6.15 Reliability, Ordering and Idempotency
   - 6.16 Multi-Region Deployment
   - 6.17 Observability and Operations
7. Protocol and API Reference
8. Trade-offs and Risks
9. Roadmap
10. Glossary
- Appendix A: Detailed End-to-End Diagram
- Appendix B: Diagram Index and How to Regenerate

---

## 1. Requirements

### 1.1 Functional
| ID | Requirement | Main components |
|---|---|---|
| F1 | Sign up with phone number and OTP | Auth Service, SMS gateway |
| F2 | Send and receive 1-to-1 text messages in real time | Gateways, Chat Service, Pub/Sub |
| F3 | Group chats (up to 1024 members) with admin roles | Group Service, fan-out workers |
| F4 | Sent, delivered and read receipts | Receipt Service |
| F5 | Online status, last seen, typing indicator | Presence Service |
| F6 | Share images, video, audio and documents | Media Service, object storage, CDN |
| F7 | Offline delivery with push notifications | Offline Inbox, Notification Service |
| F8 | Voice and video calls | Call Signaling, STUN/TURN, SFU |
| F9 | Contact discovery from the address book | Contacts Service |
| F10 | Multi-device support (phone plus up to 4 linked devices) | Auth Service, per-device inbox |
| F11 | End-to-end encryption for all messages and calls | Key Distribution, Signal protocol on device |

### 1.2 Non-functional
| Attribute | Target |
|---|---|
| Delivery latency (online recipient) | p99 under 200 ms within a region |
| Availability | 99.99% for message send and receive |
| Durability | No message lost once the server acknowledges it |
| Ordering | Per-chat ordering preserved |
| Delivery semantics | At-least-once on the wire, exactly-once to the user (client dedupe) |
| Scale | 2 billion registered users, 500 million daily active users |
| Security | E2EE, TLS 1.3, encryption at rest |

### 1.3 Out of scope
Status/stories, payments, business API, and server-side message search (content is end-to-end encrypted, so search runs on the device).

---

## 2. Capacity Estimation

Assumptions: 500M DAU, 40 messages per user per day, 100 bytes of payload per text message (about 300 bytes on the wire with envelope and encryption overhead), 10% of messages carry media averaging 200 KB, 40% of DAU connected at peak.

| Metric | Calculation | Result |
|---|---|---|
| Messages per day | 500M x 40 | 20 billion |
| Average messages per second | 20B / 86,400 | about 230K/s |
| Peak messages per second | 3x average | about 700K/s |
| Text throughput at peak | 700K x 300 B | about 210 MB/s |
| Kafka throughput | 210 MB/s x replication 3 | about 630 MB/s cluster write; plan about 100 partitions |
| Media uploaded per day | 2B x 200 KB | about 400 TB |
| Media egress (average) | 400 TB / 86,400 s | about 4.6 GB/s (served mainly by the CDN) |
| Concurrent connections | 40% of 500M | about 200M |
| Gateway servers | 200M / 500K per server | about 400, plan 600 with headroom |
| Gateway memory per server | 500K x about 10 KB | about 5 GB for socket state |
| Session Registry size | 200M x about 150 B | about 30 GB, Redis Cluster with replicas |
| Offline inbox (resident) | 20B x 20% queued x 300 B | about 1.2 TB, about 3.6 TB with RF 3 |

Text is kept only until it is delivered, so message storage is a transit buffer. Media dominates cost and lives in object storage behind a CDN.

---

## 3. Diagram Legend

![Diagram legend](diagrams/19-legend.png)

All diagrams use these shapes. Numbered red circles match the numbered steps under each diagram.

---

## 4. High-Level Architecture

![High-level architecture](diagrams/00-high-level-architecture.png)

The system is split into five tiers plus shared concerns:

| Tier | Components | Responsibility |
|---|---|---|
| 1. Clients | Android, iOS, web and desktop apps | UI, local storage, encryption, persistent connection |
| 2. Edge and entry | GeoDNS, WAF, CDN, L4 and L7 load balancers, API Gateway | Route traffic to the nearest healthy region and separate sockets from REST |
| 3. Connection layer | Chat gateways, Session Registry, Pub/Sub | Hold WebSockets and route frames between gateways |
| 4. Core services | Chat, Receipt, Presence, Group, Auth, Contacts, Key Distribution, Media, Call Signaling, Notification | Business logic, all stateless |
| 5. Data and messaging | Kafka, Offline Inbox, Redis, MySQL shards, object storage | Durable and soft state |

The bottom band holds cross-cutting concerns (security, reliability, scale), external providers (SMS, APNs, FCM, STUN/TURN) and operations tooling.

### 4.1 Architecture style
- **Microservices** behind an API gateway for request/response work (profile, media, contacts).
- **Stateful gateway tier** for long-lived WebSocket connections, kept thin (no business logic) so it can be scaled and drained easily.
- **Event-driven backbone** (Kafka, Pub/Sub) so services are decoupled and spikes are absorbed.
- **Store-and-forward**: the server is a temporary mailbox. A message is removed once the recipient device acknowledges it.
- **Polyglot persistence**: each data type uses the store that fits its access pattern (6.14).
- **Zero-knowledge server**: the server routes ciphertext and cannot read content (6.13).

### 4.2 Life of a message in one paragraph
The sender's app encrypts the text, stores it in its outbox and sends it over its WebSocket. The L4 balancer already placed that socket on a gateway. The gateway forwards the frame to the Chat Service, which deduplicates it by `msg_id`, assigns a per-chat sequence number, appends it to Kafka and writes it to the recipient's Offline Inbox. Only then does it return a server ACK (one tick). The Chat Service asks the Session Registry which gateway holds the recipient device and publishes the frame to that gateway through Pub/Sub, and the gateway pushes it to the device. The device stores it, sends a delivery ACK (two ticks) and the inbox entry is deleted. If the recipient is offline, the Notification Service sends a content-free push; the device reconnects and drains its inbox. Section 6.4 walks through each step.

---

## 5. Component Reference

For every component: what it is used for, how it works, suggested technology, and how it scales and fails. Section numbers in brackets point to the case study that shows it in action.

### 5.A Client and edge

#### 5.1 Client app (Android, iOS, web, desktop) [6.1]
- **Used for:** the user interface, local history, encryption and the connection to the service.
- **How it works:** keeps messages, chats, contacts and Signal keys in SQLite. New messages go to an outbox table first, then a sender worker encrypts and sends them over one WebSocket. A sync engine requests anything missed (by last seen sequence number) after a reconnect.
- **Technology:** Kotlin, Swift, React or Electron; SQLite or SQLCipher; libsignal.
- **Scaling and failure:** scale is client-side. Offline use works because reads and writes hit SQLite; unsent messages survive app restarts.

#### 5.2 GeoDNS [6.2, 6.16]
- **Used for:** sending each user to the nearest healthy region.
- **How it works:** answers DNS queries with the region closest by latency and removes regions that fail health checks.
- **Technology:** Route 53, Cloudflare, NS1.
- **Scaling and failure:** short TTLs (30 to 60 s) so failover takes effect quickly; clients cache the last good address and retry.

#### 5.3 WAF and DDoS shield [6.2]
- **Used for:** filtering abusive traffic before it reaches the platform.
- **How it works:** inspects HTTP traffic against rules and absorbs volumetric attacks at the network edge.
- **Technology:** Cloudflare, AWS Shield and WAF.
- **Scaling and failure:** managed service with anycast capacity; rules are versioned and rolled out gradually.

#### 5.4 L4 load balancer [6.2, 6.3]
- **Used for:** spreading long-lived WebSocket connections across gateways.
- **How it works:** forwards TCP connections without looking inside them, so there is no per-message cost. Uses least-connections to keep gateways even.
- **Technology:** Envoy, HAProxy, cloud network load balancer.
- **Scaling and failure:** active-active pair per zone; existing connections are not moved, so a gateway deploy drains connections before restart.

#### 5.5 L7 load balancer [6.2]
- **Used for:** HTTP routing, TLS termination, retries and health checks for REST traffic.
- **How it works:** terminates HTTPS, routes by host and path, and forwards to the API Gateway.
- **Technology:** Envoy, NGINX, cloud application load balancer.
- **Scaling and failure:** stateless; add instances behind the DNS name.

#### 5.6 API Gateway [6.2, 6.10, 6.11]
- **Used for:** the single entrance for REST calls (registration, media upload slots, contacts, key upload).
- **How it works:** validates the JWT, applies per-user and per-IP rate limits (token bucket in Redis), then routes to the right microservice.
- **Technology:** Kong, Envoy, custom Go service.
- **Scaling and failure:** stateless; if Redis is down it falls back to local limits.

#### 5.7 CDN [6.2, 6.8]
- **Used for:** serving encrypted media close to the user.
- **How it works:** caches blobs by `media_id`; on a miss it pulls from object storage (origin pull).
- **Technology:** CloudFront, Cloudflare, Fastly.
- **Scaling and failure:** absorbs most of the 4.6 GB/s media egress; if the CDN fails the client falls back to the origin URL.

### 5.B Connection layer

#### 5.8 Connection gateway (chat server) [6.3, 6.4]
- **Used for:** holding the WebSocket of every connected device.
- **How it works:** authenticates the socket, registers it in the Session Registry, forwards inbound frames to services over gRPC and writes outbound frames to the socket. It has no business logic, only socket state (about 10 KB per connection).
- **Technology:** Erlang/Elixir, Go, Netty.
- **Scaling and failure:** about 500K connections per server; scale out by adding servers. Deploys use connection draining and clients reconnect with jitter to avoid a thundering herd.

#### 5.9 Session Registry [6.3, 6.4]
- **Used for:** answering "which gateway holds this device right now?".
- **How it works:** a Redis key `session:{device_id}` holds `gateway_id` with a 60 s TTL. Gateways refresh it on every heartbeat and delete it on disconnect.
- **Technology:** Redis Cluster, sharded by `device_id`.
- **Scaling and failure:** about 30 GB for 200M sessions. It is soft state: if it is lost, devices reconnect and rewrite their keys, and messages wait in the Offline Inbox meanwhile.

### 5.C Core services

#### 5.10 Auth / Identity Service [6.10]
- **Used for:** phone number registration, OTP verification, tokens and device registry.
- **How it works:** rate-limits OTP requests, sends a code through the SMS gateway, verifies it, then creates the user and device and issues a short-lived access token (15 min) and a rotating refresh token.
- **Technology:** Go or Java with MySQL and Redis.
- **Scaling and failure:** stateless; abuse controls cap OTP requests per number, IP and device.

#### 5.11 Chat Service [6.4]
- **Used for:** the core of message handling.
- **How it works:** validates the frame, deduplicates by `msg_id`, assigns a per-chat `seq`, appends the event to Kafka, writes the Offline Inbox entry, returns the server ACK, finds the recipient gateway and publishes the frame.
- **Technology:** Go or Java.
- **Scaling and failure:** stateless; partitioned by `chat_id` so a single writer orders each chat. Retries are safe because of the dedupe store.

#### 5.12 Group Service [6.6]
- **Used for:** group membership, roles and the list of members to deliver to.
- **How it works:** stores groups and members in MySQL, serves member lists from a Redis cache, enforces admin rules (add, remove, promote).
- **Technology:** Java with MySQL and Redis.
- **Scaling and failure:** cached reads; cache is invalidated on membership change.

#### 5.13 Presence Service [6.7]
- **Used for:** online status, last seen and typing indicators.
- **How it works:** stores `presence:{user}` in Redis with a 60 s TTL, keeps an index of who is watching whom, and publishes changes to watchers only. Typing events are never stored.
- **Technology:** Go with Redis.
- **Scaling and failure:** first feature shed under load; clients show last known state.

#### 5.14 Receipt Service [6.5]
- **Used for:** sent, delivered and read states.
- **How it works:** consumes batched acks ("read up to seq N"), updates the receipt store, appends to Kafka and notifies the sender through Pub/Sub.
- **Technology:** Go with Kafka and Cassandra.
- **Scaling and failure:** lower priority than messages; receipts are idempotent and can be replayed.

#### 5.15 Media Service [6.8]
- **Used for:** upload slots and metadata for photos, video, audio and documents.
- **How it works:** returns a pre-signed upload URL, records metadata, triggers post-processing, and sets lifecycle rules.
- **Technology:** Go with S3 and a jobs queue.
- **Scaling and failure:** bytes never pass through it; only small control calls do.

#### 5.16 Notification Service [6.9]
- **Used for:** waking sleeping devices.
- **How it works:** looks up device tokens, collapses bursts into one push per chat, and calls APNs or FCM. Pushes carry no message text.
- **Technology:** Go with Kafka and a token store.
- **Scaling and failure:** invalid tokens reported by APNs/FCM are purged; provider outages are retried with backoff.

#### 5.17 Contacts Service [6.11]
- **Used for:** finding which address book entries use the app.
- **How it works:** receives hashed phone numbers in batches, rejects non-members with a Bloom filter, then looks up the rest in the phone-hash index.
- **Technology:** Java with MySQL and a Bloom filter in Redis.
- **Scaling and failure:** rate-limited to stop enumeration of the user base.

#### 5.18 Call Signaling Service [6.12]
- **Used for:** setting up voice and video calls.
- **How it works:** relays SDP offers/answers and ICE candidates between caller and callee through the chat connection; asks the Notification Service to ring offline devices.
- **Technology:** Go with WebRTC signalling.
- **Scaling and failure:** stateless; call state is soft and rebuilt from the signalling messages.

#### 5.19 Key Distribution Service [6.13]
- **Used for:** publishing public keys so two devices can start an encrypted session.
- **How it works:** stores identity keys, signed prekeys and one-time prekeys; hands out a bundle and marks the one-time prekey as used.
- **Technology:** Java with MySQL.
- **Scaling and failure:** alerts when a device's prekey pool runs low; the client then uploads more.

### 5.D Messaging infrastructure and data

#### 5.20 Kafka [6.4, 6.6, 6.15]
- **Used for:** the durable event log and the work queue for fan-out, receipts, notifications and analytics.
- **How it works:** topics keyed by `chat_id` keep per-chat order; consumer groups process in parallel; retention 7 days.
- **Technology:** Apache Kafka, replication factor 3.
- **Scaling and failure:** about 100 partitions per hot topic; poison messages go to a dead-letter topic.

#### 5.21 Pub/Sub [6.3, 6.4, 6.7]
- **Used for:** pushing a frame to whichever gateway holds the recipient.
- **How it works:** every gateway subscribes to a channel named after itself; a publisher sends to `gateway-{id}`. No durability: durability comes from the inbox and Kafka.
- **Technology:** Redis Pub/Sub or NATS.
- **Scaling and failure:** if a publish is lost, the message is still in the Offline Inbox and is delivered on the next sync.

#### 5.22 Offline Inbox [6.4, 6.14]
- **Used for:** the per-device mailbox of undelivered messages.
- **How it works:** rows keyed `(device_id, seq)`; deleted on delivery ACK; TTL 30 days as a safety net.
- **Technology:** Cassandra or ScyllaDB.
- **Scaling and failure:** quorum writes with RF 3 survive a node loss.

#### 5.23 User / Group DB [6.14]
- **Used for:** users, devices, groups, contacts index and public keys.
- **How it works:** relational tables sharded by `user_id` or `group_id` with consistent hashing; each shard has a primary and two replicas.
- **Technology:** MySQL (Vitess) or PostgreSQL.
- **Scaling and failure:** add shards; automatic failover promotes a replica.

#### 5.24 Redis cache [6.7, 6.3]
- **Used for:** sessions, presence, rate limits, group member cache.
- **How it works:** in-memory keys with TTL.
- **Technology:** Redis Cluster.
- **Scaling and failure:** rebuilt from live traffic if lost.

#### 5.25 Object storage [6.8]
- **Used for:** encrypted media blobs.
- **How it works:** the app uploads directly with a pre-signed URL; lifecycle rules delete blobs after 30 days.
- **Technology:** S3, GCS.
- **Scaling and failure:** 11-nines durability managed by the provider.

### 5.E Real-time media and operations

#### 5.26 STUN, TURN and SFU [6.12]
- **Used for:** connecting call media across NATs.
- **How it works:** STUN tells a device its public address; TURN relays media when a direct path fails; an SFU forwards streams for group calls.
- **Technology:** coturn, mediasoup, Janus.
- **Scaling and failure:** deployed per region because relayed media is bandwidth-heavy.

#### 5.27 Observability stack [6.17]
- **Used for:** knowing whether the system meets its SLOs.
- **How it works:** Prometheus for metrics, ELK or Loki for logs, OpenTelemetry and Jaeger for traces, Alertmanager for paging.
- **Technology:** as listed.
- **Scaling and failure:** monitored by a separate watchdog so an outage of the monitor is itself an alert.

#### 5.28 CI/CD and Kubernetes [6.17]
- **Used for:** building, testing and rolling out services safely.
- **How it works:** Git push triggers CI, an image is pushed to a registry, Argo CD rolls it out as a canary (1, 10, 50, 100 percent) with automatic rollback on SLO burn.
- **Technology:** GitHub Actions or GitLab CI, Argo CD, Kubernetes.
- **Scaling and failure:** feature flags allow turning off a feature without a deploy.

---

## 6. Case Studies

Each case study has the same shape: the problem, the components it uses and what each one does there, the diagram, the working process step by step, key decisions, and what happens when something fails. Red numbered circles in a diagram match the numbered steps under it.

---

### 6.1 Client Layer

**Problem.** The app must work on poor networks, show history instantly and never lose a message the user typed.

**Components used**
| Component | Role here |
|---|---|
| UI layer and view model | Render chats, show messages at once (optimistic UI), hold screen state |
| SQLite | Local source of truth: messages, chats, outbox, Signal keys |
| Outbox worker | Sends pending messages, retries with backoff |
| Crypto module | Encrypts and decrypts with the Signal session |
| Network manager | One WebSocket for chat, HTTPS for media and keys |
| Sync engine | Applies incoming frames, detects sequence gaps, requests missing ranges |

![Client layer](diagrams/09-client-layer.png)

**Working process**
1. The user sends a message. The view model writes it to SQLite with a client-generated UUID and shows it with a clock icon.
2. The row also goes into the outbox table, so it survives an app kill.
3. The outbox worker picks pending rows in order. If the socket is down it waits; it never drops a row.
4. The crypto module encrypts the plaintext with the Signal session for each recipient device.
5. The network manager sends the frame over the WebSocket. On the server ACK the row becomes "sent" (one tick).
6. Incoming frames (messages, receipts, presence) arrive on the same socket and go to the sync engine.
7. The sync engine checks `(chat_id, seq)`. A duplicate is dropped, a gap triggers a range request, an in-order frame is decrypted and stored.
8. SQLite triggers a UI refresh. After a reconnect the engine sends `SYNC(last_seq)` per chat to fetch what was missed.

**Key decisions**
- Local-first: the UI reads only from SQLite, so scrolling never waits for the network.
- The client UUID makes retries safe because the server deduplicates on it (6.15).
- A single multiplexed WebSocket saves battery and connections compared with several sockets.

**Failure handling.** Network loss keeps rows in the outbox. A crash between "write to SQLite" and "send" is recovered at startup by re-reading pending rows. Corrupt sessions trigger a re-key through Key Distribution (6.13).

---

### 6.2 Edge and Entry

**Problem.** Route billions of connections to the nearest healthy region and keep long-lived and short-lived traffic apart.

**Components used**
| Component | Role here |
|---|---|
| GeoDNS | Picks the region by latency and health |
| WAF + DDoS shield | Filters abusive traffic |
| L4 load balancer | Distributes WebSocket connections without inspecting them |
| L7 load balancer | Terminates TLS for REST, routes by path |
| API Gateway | JWT check, rate limit, routing to microservices |
| Redis (rate limits) | Token-bucket counters |
| CDN and object storage | Serve encrypted media |

![Edge and entry](diagrams/10-edge-and-entry.png)

**Working process**
1. The app resolves the service name. GeoDNS answers with the nearest healthy region.
2. Traffic passes the WAF and DDoS shield.
3. `wss://chat` goes to the L4 balancer. It forwards TCP only, so it adds no per-message cost.
4. The L4 balancer picks a gateway with the fewest connections.
5. `https://api` goes to the L7 balancer, then the API Gateway. The gateway verifies the JWT, charges the rate limit and routes to a microservice.
6. Media downloads come from the CDN. On a miss the CDN pulls the blob from object storage.

**Key decisions**
- L4 for sockets and L7 for REST, because they have different cost and feature needs.
- Per-user and per-IP token buckets in Redis stop abuse without a database hit.

**Failure handling.** An unhealthy region is removed from DNS. If Redis is unavailable the gateway uses local rate limits. CDN failure falls back to the origin URL.

---

### 6.3 Connection Gateway and Session Registry

**Problem.** Hold hundreds of millions of connections and know which server each device is on.

**Components used**
| Component | Role here |
|---|---|
| L4 load balancer | Places a new socket on a gateway |
| Chat gateway | Terminates the WebSocket, forwards frames |
| Auth Service | Validates the access token at connect time |
| Session Registry (Redis) | `device_id -> gateway_id` with a TTL |
| Presence Service | Receives online and offline events |
| Pub/Sub | One channel per gateway for inbound deliveries |

![Gateway and session registry](diagrams/11-gateway-session-registry.png)

**Working process**
1. The device opens a TLS WebSocket. The L4 balancer picks a gateway.
2. The device sends `HELLO` with its token. The gateway validates it with Auth.
3. The gateway writes `session:{device_id} = gateway-N` with a 60 s TTL.
4. The gateway subscribes to its own Pub/Sub channel.
5. The gateway informs Presence that the user is online.
6. Every 30 s a `PING` refreshes the TTL. If heartbeats stop, the key expires and Presence marks the user offline.

**Key decisions**
- Gateways hold no business logic, so a deploy only needs connection draining.
- The registry is soft state: TTL expiry cleans up crashed gateways automatically.
- Reconnects use jitter to avoid a thundering herd after a restart.

**Failure handling.** If a gateway dies its keys expire in at most 60 s and clients reconnect elsewhere. Undelivered messages stay in the Offline Inbox, so nothing is lost.

---

### 6.4 One-to-One Message Flow

**Problem.** Deliver a message to an online recipient in under 200 ms and to an offline recipient eventually, without loss.

**Components used**
| Component | Role here |
|---|---|
| Sender and recipient gateways | Carry the frames in and out |
| Chat Service | Dedupe, sequence, persist, route |
| Kafka | Durable event log of every message event |
| Offline Inbox (Cassandra) | Per-device mailbox until ACK |
| Session Registry | Finds the recipient gateway |
| Pub/Sub | Pushes the frame to that gateway |
| Notification Service, APNs/FCM | Wake an offline device |

![One-to-one message flow](diagrams/02-one-to-one-message-flow.png)

**Working process**
1. The sender sends `SEND(msg_id, to, ciphertext)` over the WebSocket.
2. Gateway A forwards it to the Chat Service over gRPC.
3. The Chat Service validates, checks `msg_id` in the dedupe store, and assigns a per-chat `seq` and server time.
4. It appends a `message-event` to Kafka.
5. It writes the entry to the recipient's Offline Inbox, then returns the ACK. The sender shows one tick. The ACK is sent only after the inbox write, so one tick means durable.
6. It looks up the recipient device in the Session Registry.
7. Online: it publishes the frame to the recipient's gateway through Pub/Sub.
8. The gateway pushes the frame to the device.
9. The device stores the message and sends a delivery ACK. The inbox entry is deleted and the sender sees two ticks.
10. Offline: the Notification Service sends a content-free push. On reconnect the device runs `SYNC` and drains its inbox.

**Message envelope**
```json
{
  "msg_id": "uuid-v4 (client generated)",
  "chat_id": "c_123",
  "seq": 10452,
  "from": "u_1/d_2",
  "to": "u_9",
  "type": "text | image | audio | video | doc",
  "ciphertext": "base64...",
  "ts_server": 1735000000000
}
```

**Key decisions.** Persist before ACK. The payload is opaque ciphertext. Delivery is at-least-once; the client removes duplicates by `(chat_id, seq)`.

**Failure handling.** A lost Pub/Sub publish is harmless because the entry is still in the inbox. A Chat Service crash after the inbox write but before the ACK leads to a sender retry, which the dedupe store absorbs.

---

### 6.5 Delivery and Read Receipts

**Problem.** Show one tick (sent), two ticks (delivered) and blue ticks (read) without flooding the system.

**Components used**
| Component | Role here |
|---|---|
| Recipient app | Generates batched acks |
| Gateway | Forwards ack frames |
| Receipt Service | Stores state, notifies the sender |
| Kafka | Receipt events for replay and analytics |
| Pub/Sub | Routes the update to the sender gateway |

![Receipt state machine](diagrams/18-receipt-state-machine.png)

The routing of a receipt back to the sender is shown in the lower half of the diagram in 6.7.

**Working process**
1. The message starts as `PENDING` in the sender outbox.
2. The server ACK (6.4 step 5) moves it to `SENT`.
3. The recipient device stores the message and sends a device ACK. The Receipt Service moves it to `DELIVERED`.
4. When the chat is opened, the device sends one batched frame, "read up to seq N".
5. The Receipt Service stores the state, appends to Kafka and publishes to the sender gateway, which updates the ticks.
6. If retries are exhausted the row becomes `FAILED`; tapping retry puts it back to `PENDING`.

**Key decisions.** Batching turns thousands of read acks into one frame. Receipts are lower priority than messages under load. States only move forward, so a replayed receipt is harmless.

**Failure handling.** A lost receipt is regenerated on the next sync. Privacy settings can suppress read receipts on the recipient side.

---

### 6.6 Group Chat Fan-out

**Problem.** One message from a sender must reach up to 1024 members, each possibly on several devices.

**Components used**
| Component | Role here |
|---|---|
| Chat Service | Accepts the single group message |
| Group Service, Group DB, membership cache | Provide the member list |
| Kafka (group-fanout) | Buffers the expansion work |
| Fan-out workers | Create one delivery per member device |
| Session Registry, Pub/Sub, gateways | Deliver to online members |
| Offline Inbox, Notification Service | Hold and announce for offline members |

![Group chat fan-out](diagrams/03-group-chat-fanout.png)

**Working process**
1. The sender encrypts once with its Sender Key and posts one message.
2. The Chat Service reads the member list from the Group Service (cache first).
3. It appends the message to the `group-fanout` topic, keyed by group.
4. Fan-out workers consume and expand it to one entry per member device.
5. For each device the worker checks the Session Registry.
6. Offline members: the entry goes to the Offline Inbox and the Notification Service sends a push.
7. Online members: the worker publishes through Pub/Sub to each member gateway.

| Group size | Approach | Reason |
|---|---|---|
| Up to 256 | Fan-out on write in one worker pass | Fast reads, simple |
| 257 to 1024 | Split across several partitions | Keeps the Chat Service free |
| Broadcast channels (future) | Fan-out on read from a shared log | Avoids millions of writes |

**Group encryption.** Each member sends its Sender Key to the group once. A message is then encrypted once instead of once per member. The key rotates when a member leaves.

**Key decisions.** Workers, not the Chat Service, do the expansion so a large group cannot stall other chats.

**Failure handling.** A worker crash is recovered because Kafka redelivers the offset; per-device `(device_id, seq)` keys make the write idempotent.

---

### 6.7 Presence and Typing Indicators

**Problem.** Online status and typing events are high volume and low value. They must not hurt message delivery.

**Components used**
| Component | Role here |
|---|---|
| Gateway | Receives heartbeats and typing frames |
| Presence Service | Applies privacy rules, updates state, finds watchers |
| Redis presence cache | `presence:{user}` with a 60 s TTL |
| Subscriber index | Who currently watches whom |
| Pub/Sub | Delivers the update to watcher gateways |

![Presence, typing and receipts](diagrams/06-presence-typing-receipts.png)

**Working process (top half of the diagram)**
1. A device sends a heartbeat or a typing event.
2. The Presence Service sets `presence:{user}` with a 60 s TTL.
3. It reads the subscriber index. Only users who have the chat open or the contact in view are watchers.
4. The update is published through Pub/Sub to each watcher gateway.
5. The gateway pushes "online" or "typing" to the watcher device.

**Receipts (bottom half of the diagram).**
6. The recipient app sends batched acks.
7. The Receipt Service stores the state and appends to Kafka.
8. It publishes to the sender gateway through Pub/Sub, and the sender's ticks update.

**Key decisions**
- Presence is pull-on-view, not broadcast to every contact, which avoids N-squared traffic.
- Typing events are never stored and expire after 5 s.
- Privacy settings (hide last seen) are enforced in the Presence Service.
- Presence is the first feature shed under load.

**Failure handling.** If the Presence Service is down, clients show the last known state. Redis loss only resets presence, and heartbeats rebuild it within a minute.

---

### 6.8 Media Pipeline

**Problem.** Move large files without passing them through the chat path, while keeping them end-to-end encrypted.

**Components used**
| Component | Role here |
|---|---|
| Client crypto | Encrypts the file with a random AES-256 key |
| API Gateway and Media Service | Issue the upload slot and pre-signed URL, record metadata |
| Object storage | Holds encrypted blobs |
| Media Jobs Queue and workers | Thumbnails, transcoding, size and type checks |
| CDN | Serves downloads close to the user |
| Chat Service | Carries the small message with `media_id` and key |

![Media pipeline](diagrams/04-media-pipeline.png)

**Working process**
1. The app asks the API Gateway for an upload slot.
2. The Media Service records metadata and returns a pre-signed URL.
3. The app encrypts the file and PUTs it directly to object storage.
4. The storage emits an upload event to the Media Jobs Queue.
5. Workers process the job: thumbnails, transcoding for video, size and type checks.
6. Workers write the processed variants back to object storage.
7. The sender sends a chat message carrying `media_id`, the file key and a hash through the normal E2EE path (6.4).
8. The recipient downloads the encrypted blob through the CDN and decrypts it locally.

**Key decisions.** The server only ever sees encrypted blobs, so server-side scanning is limited to size, type and abuse reports. Blobs expire after 30 days if not downloaded. Large uploads use resumable chunked upload.

**Failure handling.** An interrupted upload resumes from the last chunk. A failed processing job is retried, then sent to a dead-letter queue; the original blob stays usable.

---

### 6.9 Push Notifications for Offline Users

**Problem.** Wake a sleeping phone without leaking content.

**Components used**
| Component | Role here |
|---|---|
| Chat Service | Detects the offline recipient and publishes a notify event |
| Kafka (notify-events) | Buffers notification work |
| Notification Service | Looks up tokens, collapses, sends |
| Device token store | Maps users to APNs/FCM tokens |
| APNs and FCM | Deliver the push |
| Gateway and Offline Inbox | Serve the sync after wake-up |

![Push notifications](diagrams/12-push-notifications.png)

**Working process**
1. The Chat Service finds no session for the recipient and publishes a notify event.
2. The Notification Service consumes the event.
3. It looks up the device tokens and purges tokens that providers reported invalid.
4. It collapses bursts into one push per chat and applies rate limits. The payload contains no message text.
5. It calls APNs (iOS) or FCM (Android).
6. The app wakes, opens a WebSocket and connects to a gateway.
7. It syncs the Offline Inbox, decrypts locally and shows the notification.

**Key decisions.** A content-free push means Apple and Google never see message data. Collapsing prevents a notification storm in a busy group.

**Failure handling.** Provider outages are retried with backoff. If a push is never delivered, the message still waits in the inbox and is fetched on the next app open.

---

### 6.10 Authentication and Device Linking

**Problem.** Phone number is the identity. Linked devices must be authorised by the primary phone.

**Components used**
| Component | Role here |
|---|---|
| API Gateway | Entry point with rate limits |
| Auth / Identity Service | OTP, tokens, device registry |
| SMS / OTP gateway | Delivers the code |
| User + Device DB | Stores users and devices |
| Key Distribution Service | Stores the public keys of each device |

![Authentication, keys and contacts](diagrams/05-auth-keys-contacts.png)

**Working process**
1. Register: the app sends the phone number. Auth applies rate and fraud checks (per number, IP and device).
2. OTP: Auth sends a 6-digit code through the SMS gateway.
3. Verify: the app submits the code. Auth creates or loads the user, registers the device, and returns a 15 min access token plus a rotating refresh token.
4. Keys: the device uploads its identity key, signed prekey and 100 one-time prekeys.
5. Link a new device: the new device shows a QR code containing a session id and public key. The primary phone scans it and approves with its identity key. Auth issues credentials to the new device, and the primary can send an encrypted history bundle.

**Key decisions.** Short-lived access tokens with rotating refresh tokens limit the damage of theft. Every linked device has its own keys and its own inbox, so one device being lost does not expose the others.

**Failure handling.** OTP abuse is capped; repeated failures lock the number temporarily. A lost device is removed from the device registry, which invalidates its tokens.

---

### 6.11 Contacts Discovery

**Problem.** Find which address-book entries use the app without exposing the address book.

**Components used**
| Component | Role here |
|---|---|
| Client | Normalises and hashes phone numbers (salted) |
| Contacts Service | Matches hashes |
| Bloom filter (Redis) | Fast rejection of non-members |
| Phone-hash index (MySQL) | Maps hash to user |
| Notification Service | Tells existing users when a contact joins |

The diagram is the same figure as 6.10 (see the contacts row).

**Working process**
1. The app sends hashed numbers in batches.
2. The Contacts Service checks each hash in the Bloom filter. Most non-members stop here.
3. Remaining hashes are looked up in the phone-hash index.
4. Only matches are returned. The server does not store the uploaded address book.
5. When a new user registers, a `user-registered` event lets the Notification Service tell existing users who have that number.

**Key decisions.** Rate limits per user block enumeration of the user base. The Bloom filter keeps database load low.

**Failure handling.** If the Bloom filter is stale, lookups fall through to the index; false positives only cost one extra query.

---

### 6.12 Voice and Video Calls

**Problem.** Set up a real-time, low-latency media path between two devices behind NATs.

**Components used**
| Component | Role here |
|---|---|
| Gateways | Carry signalling over the chat WebSocket |
| Call Signaling Service | Routes SDP and ICE between caller and callee |
| Pub/Sub | Routes to the callee gateway |
| Notification Service, APNs/FCM | Ring a callee that is offline |
| STUN / TURN | NAT discovery and relay |
| SFU | Forwards streams for group calls |

![Voice and video calls](diagrams/07-voice-video-calls.png)

**Working process**
1. The caller sends an SDP offer over its WebSocket to the Call Signaling Service.
2. Signaling routes it through Pub/Sub to the callee gateway.
3. The callee rings. If offline, the Notification Service sends a push.
4. The callee answers with an SDP answer along the same path.
5. Both sides query STUN to learn their public address and exchange ICE candidates through signaling.
6. If a direct path works, SRTP media flows peer to peer.
7. If NAT blocks it, media is relayed through TURN.
8. Group calls use an SFU instead of a mesh, so each participant uploads one stream.

**Key decisions.** Signalling reuses the chat connection. Media keys are exchanged over the E2EE channel, so even TURN and the SFU cannot decrypt audio or video. TURN is regional because relayed media costs bandwidth.

**Failure handling.** If the network changes mid-call, ICE restarts and re-selects a path. A missed answer ends the call after a timeout and records a missed call.

---

### 6.13 End-to-End Encryption

**Problem.** The server must route messages without being able to read them.

**Design.** Signal protocol. X3DH gives the first shared secret between two devices that may not be online together. The Double Ratchet then derives a new key for every message.

**Components used**
| Component | Role here |
|---|---|
| Device key store | Identity key, signed prekey, one-time prekeys, ratchet state (private parts never leave) |
| Crypto module | Runs X3DH and the Double Ratchet |
| Key Distribution Service + public key store | Hands out public prekey bundles |
| Chat Service | Relays ciphertext it cannot read |

![End-to-end encryption](diagrams/13-end-to-end-encryption.png)

**Working process**
1. Bob generates keys on his device and uploads only the public parts: identity key (IK), signed prekey (SPK) and a batch of one-time prekeys (OPK).
2. Alice asks Key Distribution for Bob's prekey bundle. The server marks the OPK as used.
3. Alice runs X3DH to derive a shared secret, then encrypts the message with the Double Ratchet.
4. The Chat Service relays the ciphertext; it cannot decrypt it.
5. Bob runs X3DH with Alice's ephemeral key, derives the same secret and decrypts.
6. Each message advances the ratchet, so a stolen key exposes neither past messages (forward secrecy) nor, after the next exchange, future ones (post-compromise security).

**Key decisions.** Safety numbers or a QR code let users verify each other's identity keys. When the OPK pool runs low the client is asked to upload more. Backups are encrypted with a key only the user holds. Group chats use Sender Keys (6.6) and calls use keys negotiated over this channel (6.12).

**Failure handling.** If a session becomes corrupt (for example after a restore), the device starts a fresh X3DH handshake and the chat shows a "security code changed" notice.

---

### 6.14 Data Storage and Sharding

**Problem.** Choose the right store for each access pattern and spread load evenly.

**Components used**
| Data | Store | Partition key | Notes |
|---|---|---|---|
| Offline inbox | Cassandra / ScyllaDB | `(user_id, device_id)`, clustered by `seq` | Write heavy, TTL 30 days, delete on ACK |
| Users, devices, groups, keys | Sharded MySQL | `user_id` or `group_id` (consistent hash) | Strong consistency |
| Sessions, presence, rate limits | Redis Cluster | `device_id` / `user_id` | TTL driven |
| Media | S3 / GCS | `media_id` prefix hash | Lifecycle rules |
| Events | Kafka | `chat_id` | Ordered per chat |
| Analytics | Data warehouse | date | Metadata only |

![Data stores and sharding](diagrams/14-data-stores-sharding.png)

**Data model**

![Data model](diagrams/15-data-model.png)

**Working process (sharding)**
1. A service computes `hash(partition key)`. The shard router maps it to a shard on a consistent-hash ring (with virtual nodes).
2. Writes go to the shard primary and replicate to two replicas. Reads may use replicas.
3. Adding a shard takes ranges from its neighbours, so only about 1/N of the keys move.
4. Cassandra TTL and S3 lifecycle rules expire data without batch jobs.

**Key decisions.** Hot partitions (very active groups) get a time bucket added to the key so one partition does not take all the traffic. The inbox uses replication factor 3 with quorum writes. Raw phone numbers are never keys; a salted hash is.

**Failure handling.** A failed primary is replaced by a replica. Cassandra tolerates a node loss with quorum. Redis is rebuilt from live traffic.

---

### 6.15 Reliability, Ordering and Idempotency

**Problem.** Networks drop and retry. The user must still see each message exactly once, in order.

**Components used**
| Component | Role here |
|---|---|
| Sender outbox | Keeps the message until the server ACK |
| Chat Service + dedupe store | Drops retries by `msg_id` (24 h TTL) |
| Per-chat sequencer | Assigns `seq = last_seq + 1` |
| Kafka (key = `chat_id`) | Keeps one ordered log per chat |
| Receiver sync engine | Checks `seq`, requests gaps, drops duplicates |

![Reliability and ordering](diagrams/16-reliability-ordering.png)

**Working process**
1. The client generates a UUID and stores the message in the outbox before sending.
2. If no ACK arrives within 5 s the client retries with exponential backoff and jitter.
3. The server looks up `msg_id` in the dedupe store, so a retry returns the original ACK instead of creating a second message.
4. A single-writer sequencer assigns the per-chat `seq`. Kafka keyed by `chat_id` keeps the order.
5. The receiver compares `seq` with the expected value. A gap triggers a range request.
6. Duplicates are dropped. In-order messages are stored and shown.

| Concern | Technique |
|---|---|
| Lost message | Client retries until server ACK |
| Duplicate | Server dedupes on `msg_id`, client on `(chat_id, seq)` |
| Ordering | Per-chat sequence number from a single-writer partition |
| Overload | Backpressure, bounded queues, shed presence and typing first |
| Dependency failure | Circuit breakers, timeouts, bulkheads |
| Poison message | Dead-letter queue and alert |

---

### 6.16 Multi-Region Deployment

**Problem.** Keep latency low worldwide and survive the loss of a region.

**Components used**
| Component | Role here |
|---|---|
| Global GeoDNS | Routes users and removes failed regions |
| Region stack | Load balancer, gateways, services, Kafka, inbox and Redis per region |
| Kafka mirroring | Relays messages to the recipient's home region |
| Async replication | Copies user and group data between regions |

![Multi-region and failover](diagrams/08-multi-region-failover.png)

**Working process**
1. GeoDNS sends each user to the nearest healthy region. That region is normally the user's home region.
2. A message for a user homed elsewhere is relayed through Kafka mirroring to that user's home region.
3. User and group metadata replicate asynchronously (eventual consistency).
4. On a regional failure, DNS removes the region and clients reconnect to the next nearest region.
5. The standby region takes over home-region duty from the replicated data.
6. Targets: RPO under 1 minute, RTO under 5 minutes.

**Key decisions.** The inbox is home-region only, so message hot paths stay in one region. Failover is drilled regularly (game days), not only designed.

---

### 6.17 Observability and Operations

**Problem.** Know whether the system meets its SLOs and ship changes without breaking it.

**Components used**
| Component | Role here |
|---|---|
| Prometheus, Grafana | Metrics and dashboards |
| ELK or Loki, Kibana | Logs and search |
| OpenTelemetry, Jaeger | Distributed traces |
| Alertmanager, PagerDuty/Slack | Alerts and paging |
| Git, CI, registry, Argo CD, Kubernetes | Build, test, canary rollout |
| Feature flags | Turn features off without a deploy |

![Observability and CI/CD](diagrams/17-observability-cicd.png)

**Working process**
1. Every workload exports metrics, structured logs and traces.
2. Prometheus scrapes metrics, ELK or Loki ingests logs, OpenTelemetry collects traces.
3. Grafana, Kibana and Jaeger provide dashboards, search and request timelines.
4. Alertmanager fires on SLO burn and pages the on-call engineer.
5. A push builds, tests and publishes an image. Argo CD rolls it out as a canary.
6. The canary steps through 1, 10, 50 and 100 percent with automatic rollback if SLOs degrade. Gateways deploy with connection draining.

**Service level objectives**
| SLI | SLO |
|---|---|
| Message send success | 99.99% |
| Online delivery latency p99 | under 200 ms |
| Connection success rate | 99.9% |
| Push handoff to APNs/FCM | under 2 s p95 |
| Inbox write error rate | under 0.01% |

---

## 7. Protocol and API Reference

### 7.1 WebSocket frames (client to server and back)
| Frame | Direction | Purpose |
|---|---|---|
| `HELLO` | client to server | Send access token and device id when the socket opens |
| `READY` | server to client | Confirms the session and returns last known `seq` per chat |
| `PING` / `PONG` | both | Heartbeat every 30 s, refreshes the session TTL |
| `SEND` | client to server | New message with `msg_id`, `to`, `ciphertext` |
| `ACK` | server to client | Server accepted and stored the message (one tick) |
| `MESSAGE` | server to client | Deliver a message to a device |
| `DELIVERED` | client to server | Device stored the message (two ticks) |
| `READ` | client to server | Batched "read up to seq N" |
| `PRESENCE` / `TYPING` | both | Online state and typing events |
| `SYNC` | client to server | Request messages after `last_seq` |
| `CALL_OFFER` / `CALL_ANSWER` / `ICE` | both | Call signalling |

### 7.2 REST endpoints (through the API Gateway)
| Endpoint | Purpose | Service |
|---|---|---|
| `POST /v1/register` | Start phone verification | Auth |
| `POST /v1/verify` | Submit OTP, get tokens | Auth |
| `POST /v1/token/refresh` | Rotate the access token | Auth |
| `POST /v1/devices/link` | Approve a linked device | Auth |
| `PUT /v1/keys` | Upload identity, signed and one-time prekeys | Key Distribution |
| `GET /v1/keys/{user_id}` | Fetch a prekey bundle | Key Distribution |
| `POST /v1/media/upload` | Get a pre-signed upload URL | Media |
| `POST /v1/contacts/match` | Match hashed numbers | Contacts |
| `POST /v1/groups` and `PATCH /v1/groups/{id}` | Create and manage groups | Group |

### 7.3 Error handling
Clients treat `429` as "slow down" (back off with jitter), `401` as "refresh the token", `5xx` and network errors as "retry the same `msg_id`". Because the server deduplicates on `msg_id`, retrying is always safe.

---

## 8. Trade-offs and Risks

| Decision | Chosen | Alternative | Why |
|---|---|---|---|
| Transport | WebSocket over TLS | MQTT, HTTP long polling | Full duplex, wide client support |
| Server storage | Transit mailbox, delete after delivery | Permanent server history | Privacy and lower storage cost |
| Delivery | At-least-once plus dedupe | Exactly-once | Exactly-once is impractical across networks |
| Group fan-out | Write fan-out with workers | Read fan-out | Low read latency for groups up to 1024 |
| Consistency | Strong for identity, eventual for presence | Strong everywhere | Cost and latency |
| Presence | Subscribe on demand | Broadcast to all contacts | Avoids N-squared traffic |
| Inbox DB | Cassandra | MySQL | Write throughput and TTL |

| Risk | Mitigation |
|---|---|
| Thundering herd on gateway restart | Jittered reconnect, connection draining |
| Hot group or celebrity chat | Time-bucketed partitions, dedicated fan-out workers |
| Spam and abuse | Rate limits, report flow, behavioural signals (no content scanning) |
| Prekey exhaustion | Alert and client replenishment |
| Regional outage | Multi-region, tested failover drills |
| Metadata leakage | Minimise logging, short retention, sealed sender |

## 9. Roadmap

| Phase | Scope |
|---|---|
| MVP | Auth, 1-to-1 chat, receipts, push, single region |
| V1 | Groups, media, presence, E2EE |
| V2 | Voice and video calls, multi-device, contacts discovery at scale |
| V3 | Multi-region, communities and broadcast channels, backups, observability hardening |

## 10. Glossary
| Term | Meaning |
|---|---|
| E2EE | End-to-end encryption, only endpoints can read content |
| X3DH | Extended Triple Diffie-Hellman key agreement |
| Double Ratchet | Per-message key evolution algorithm |
| Sender Key | One key per sender in a group so a message is encrypted once |
| SFU | Selective Forwarding Unit for group calls |
| STUN / TURN | NAT discovery and relay servers for WebRTC |
| ICE / SDP | Candidate exchange and session description used to set up a call |
| Fan-out | Delivering one message to many recipients |
| Outbox | Local table of messages not yet acknowledged by the server |
| Dedupe | Dropping a message that was already processed, identified by `msg_id` |
| RPO / RTO | Recovery point and recovery time objectives |
| TTL | Time to live: a key expires after this time |

---

## Appendix A: Detailed End-to-End Diagram

Every service, data store and external provider on one canvas.

![End-to-end architecture](diagrams/01-end-to-end-architecture.png)

## Appendix B: Diagram Index and How to Regenerate

| Figure | File | Section |
|---|---|---|
| Legend | `diagrams/19-legend` | 3 |
| High-level architecture | `diagrams/00-high-level-architecture` | 4 |
| End-to-end (detailed) | `diagrams/01-end-to-end-architecture` | Appendix A |
| One-to-one message flow | `diagrams/02-one-to-one-message-flow` | 6.4 |
| Group fan-out | `diagrams/03-group-chat-fanout` | 6.6 |
| Media pipeline | `diagrams/04-media-pipeline` | 6.8 |
| Auth, keys, contacts | `diagrams/05-auth-keys-contacts` | 6.10, 6.11 |
| Presence, typing, receipts | `diagrams/06-presence-typing-receipts` | 6.7 |
| Voice and video calls | `diagrams/07-voice-video-calls` | 6.12 |
| Multi-region failover | `diagrams/08-multi-region-failover` | 6.16 |
| Client layer | `diagrams/09-client-layer` | 6.1 |
| Edge and entry | `diagrams/10-edge-and-entry` | 6.2 |
| Gateway and session registry | `diagrams/11-gateway-session-registry` | 6.3 |
| Push notifications | `diagrams/12-push-notifications` | 6.9 |
| End-to-end encryption | `diagrams/13-end-to-end-encryption` | 6.13 |
| Data stores and sharding | `diagrams/14-data-stores-sharding` | 6.14 |
| Data model | `diagrams/15-data-model` | 6.14 |
| Reliability and ordering | `diagrams/16-reliability-ordering` | 6.15 |
| Observability and CI/CD | `diagrams/17-observability-cicd` | 6.17 |
| Receipt state machine | `diagrams/18-receipt-state-machine` | 6.5 |

Each figure exists as `.svg` (scalable) and `.png`. The diagrams are generated from code in `diagrams/src`:

```
cd diagrams/src
node build.js                          # writes the .svg files into diagrams/
node topng.js <path-to-puppeteer>      # renders .png files from the .svg files
```

PNG files are produced from the SVGs with a headless browser (Puppeteer screenshot of each SVG). To change a diagram, edit the matching function in `diagrams/src/d0*.js` and rebuild.
