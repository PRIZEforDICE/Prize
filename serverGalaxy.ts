import crypto from 'crypto';
import { promisify } from 'util';
import zlib from 'zlib';
import type { Express, Request, RequestHandler, Response } from 'express';
import { FEATURE_FLAGS } from './src/config/features.ts';

const gzipAsync = promisify(zlib.gzip);
const brotliAsync = promisify(zlib.brotliCompress);
import type {
  GalaxyColorTone,
  GalaxyMessageStar,
  GalaxyMessagesResponse,
  GalaxyReportItem,
  GalaxyStreamEvent,
} from './src/types/galaxy';

interface StoredGalaxyMessage extends GalaxyMessageStar {
  memberId?: string | null;
}

interface StoredGalaxyReport {
  id: string;
  messageId: string;
  reason: string;
  reporterHash?: string | null;
  status: 'open' | 'resolved' | 'dismissed';
  resolvedBy?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
}

interface GalaxyStoreData {
  seededSamples?: boolean;
  messages: StoredGalaxyMessage[];
  reports: StoredGalaxyReport[];
}

export interface RegisterGalaxyDeps {
  app: Express;
  galaxyFile: string;
  readCloudBackedJson: <T>(
    filePath: string,
    fallback: T,
    options?: { bypassCache?: boolean }
  ) => Promise<T>;
  writeJsonAtomic: (
    filePath: string,
    data: unknown,
    options?: { skipRelay?: boolean; backgroundCloudSync?: boolean }
  ) => Promise<boolean | void>;
  isFirebaseConfigured?: () => boolean;
  resolveOptionalMember: (req: Request) => Promise<{ id: string; displayName: string } | null>;
  requireAdminRole: RequestHandler;
  getAdminFromReq: (req: Request) => { id: string; email: string; role: string } | undefined;
  checkRateLimit: (key: string, maxRequests?: number, windowMs?: number) => boolean;
  detectSpamKeyword: (text: string) => string | null;
  sanitizeText: (raw: unknown, maxLen: number) => string;
}

const VALID_TONES: GalaxyColorTone[] = ['lavender', 'violet', 'starlight', 'amethyst'];

const BASE_RING_RADIUS = 215;
const RING_RADIUS_STEP = 78;

function getRingCapacity(ringIdx: number): number {
  return Math.max(3, Math.floor(3 + ringIdx * 1.6));
}

function getRingRadius(ringIdx: number): number {
  return BASE_RING_RADIUS + ringIdx * RING_RADIUS_STEP;
}

function getRingOrbitSpeed(ringIdx: number): number {
  const r = getRingRadius(ringIdx);
  // Uniform counter-clockwise angular velocity per ring
  return Number((0.000056 * Math.pow(BASE_RING_RADIUS / r, 0.45)).toFixed(6));
}

const SPREAD_SLOT_CACHE = new Map<number, number[]>();

function pickSpreadSlotOrder(capacity: number): number[] {
  if (capacity <= 0) return [0];
  const cached = SPREAD_SLOT_CACHE.get(capacity);
  if (cached) return cached;

  const order: number[] = [];
  const used = new Set<number>();
  order.push(0);
  used.add(0);

  while (order.length < capacity) {
    let bestSlot = 0;
    let bestDist = -1;
    for (let s = 0; s < capacity; s++) {
      if (used.has(s)) continue;
      let minDist = capacity;
      for (const u of used) {
        const raw = Math.abs(s - u);
        const circ = Math.min(raw, capacity - raw);
        if (circ < minDist) minDist = circ;
      }
      if (minDist > bestDist) {
        bestDist = minDist;
        bestSlot = s;
      }
    }
    order.push(bestSlot);
    used.add(bestSlot);
  }
  SPREAD_SLOT_CACHE.set(capacity, order);
  return order;
}

const SIZE_VARIETY_CURVE = [0.88, 0.98, 1.08, 0.92, 1.04, 0.95, 1.1, 0.9, 1.01];

function generateOrbitalPlacement(index: number) {
  const minInitialRings = 6;
  const counts: number[] = Array(minInitialRings).fill(0);
  let totalCap = 0;
  for (let r = 0; r < minInitialRings; r++) {
    totalCap += getRingCapacity(r);
  }

  let assignedRing = 0;
  let assignedSlotIdx = 0;

  for (let i = 0; i <= index; i++) {
    // Expand outer ring whenever existing rings pass ~65% capacity
    if (i >= Math.floor(totalCap * 0.65)) {
      totalCap += getRingCapacity(counts.length);
      counts.push(0);
    }

    // Round-robin across available rings preferring least-filled relative ratio
    let chosenRing = 0;
    let lowestFillRatio = Infinity;
    for (let r = 0; r < counts.length; r++) {
      const cap = getRingCapacity(r);
      if (counts[r] >= cap) continue;
      const ratio = counts[r] / cap;
      if (ratio < lowestFillRatio - 1e-6) {
        lowestFillRatio = ratio;
        chosenRing = r;
      }
    }

    // If every ring happened to be full, open one more outer ring
    if (lowestFillRatio === Infinity) {
      chosenRing = counts.length;
      totalCap += getRingCapacity(chosenRing);
      counts.push(0);
    }

    assignedRing = chosenRing;
    assignedSlotIdx = counts[chosenRing];
    counts[chosenRing] += 1;
  }

  const cap = getRingCapacity(assignedRing);
  const slotOrder = pickSpreadSlotOrder(cap);
  const assignedSlot = slotOrder[assignedSlotIdx] ?? 0;
  const phaseOffset = (assignedRing * 2.399963) % (Math.PI * 2);
  const orbitRadius = getRingRadius(assignedRing);
  const orbitAngle = Number(
    ((phaseOffset + (assignedSlot / cap) * Math.PI * 2) % (Math.PI * 2)).toFixed(4)
  );
  const orbitSpeed = getRingOrbitSpeed(assignedRing);
  const diceFace = (((index % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6);
  const starSize = SIZE_VARIETY_CURVE[index % SIZE_VARIETY_CURVE.length];
  const colorTone = VALID_TONES[index % VALID_TONES.length];

  return {
    diceFace,
    orbitRadius,
    orbitAngle,
    orbitSpeed,
    starSize,
    colorTone,
  };
}

const STARTER_SAMPLE_STARS: StoredGalaxyMessage[] = [
  {
    id: 'gal-sample-1',
    senderName: 'พี่ไพรซ์คนหนึ่งที่เฝ้าดูอยู่เสมอ',
    message:
      'ถึงน้องไดซ์...\n\nขอบคุณที่ทำให้ทุกวันของพี่มีเรื่องให้ยิ้มได้เสมอ\nดีใจมาก ๆ ที่ได้รู้จักพวกหนูนะ',
    diceFace: 6,
    orbitRadius: getRingRadius(0),
    orbitAngle: 0,
    orbitSpeed: getRingOrbitSpeed(0),
    starSize: 1.06,
    colorTone: 'starlight',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'gal-sample-2',
    senderName: 'PRIZE ตั้งแต่ 789',
    message:
      'ในวันที่เหนื่อยล้า แค่เปิดเพลงของ DICE ฟังก็เหมือนมีเพื่อนเดินข้าง ๆ อยู่ตลอดเลย\nโตไปด้วยกันอย่างมีความสุขนะทั้ง 10 คน',
    diceFace: 5,
    orbitRadius: getRingRadius(1),
    orbitAngle: 2.4,
    orbitSpeed: getRingOrbitSpeed(1),
    starSize: 0.9,
    colorTone: 'lavender',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-02T14:20:00.000Z',
  },
  {
    id: 'gal-sample-3',
    senderName: 'ดาวลูกเต๋าหมายเลขสิบ',
    message:
      'ถึงมิน อเล็กซ์ เจย์ อาโป จีซัง โอโบ ชีส แมดด็อค อ๊อตโต้ และเฟรม\nดูแลสุขภาพกันดี ๆ นะคะ พวกหนูเก่งมาก ๆ แล้วจริง ๆ',
    diceFace: 4,
    orbitRadius: getRingRadius(2),
    orbitAngle: 4.8,
    orbitSpeed: getRingOrbitSpeed(2),
    starSize: 1.02,
    colorTone: 'violet',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-03T18:45:00.000Z',
  },
  {
    id: 'gal-sample-4',
    senderName: 'คนที่ตกหลุมรัก Mona Lisa',
    message:
      'ไม่รู้ว่าโลกหมุนพาให้เรามาเจอกันได้ยังไง แต่ดีใจที่สุดเลยที่ได้มาเป็น PRIZE ของ DICE ในชีวิตนี้',
    diceFace: 3,
    orbitRadius: getRingRadius(3),
    orbitAngle: 0.92,
    orbitSpeed: getRingOrbitSpeed(3),
    starSize: 0.92,
    colorTone: 'amethyst',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-04T21:10:00.000Z',
  },
  {
    id: 'gal-sample-5',
    senderName: 'แสงไฟเล็ก ๆ หน้าเวที',
    message:
      'ขอให้ทุกก้าวของลูกเต๋ากลิ้งไปเจอกับความฝันที่สวยงามเสมอนะคะ พวกเราจะคอยส่งเสียงเชียร์อยู่ตรงนี้ไม่ไปไหน',
    diceFace: 2,
    orbitRadius: getRingRadius(4),
    orbitAngle: 3.32,
    orbitSpeed: getRingOrbitSpeed(4),
    starSize: 1.08,
    colorTone: 'lavender',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-05T19:30:00.000Z',
  },
  {
    id: 'gal-sample-6',
    senderName: 'PRIZE ยามเที่ยงคืน',
    message:
      'คิดถึงรอยยิ้มและเสียงหัวเราะของน้องไดซ์ทั้ง 10 คนจังเลย ขอให้คืนนี้เป็นคืนที่อบอุ่นและหลับฝันดีนะทุกคน',
    diceFace: 1,
    orbitRadius: getRingRadius(5),
    orbitAngle: 5.71,
    orbitSpeed: getRingOrbitSpeed(5),
    starSize: 0.96,
    colorTone: 'starlight',
    memberId: null,
    isSample: true,
    isHidden: false,
    createdAt: '2026-12-06T23:15:00.000Z',
  },
];

function createInitialStore(): GalaxyStoreData {
  return {
    seededSamples: true,
    messages: STARTER_SAMPLE_STARS.map((s) => ({ ...s })),
    reports: [],
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
}

function getClientIp(req: Request): string {
  const cf = String(req.headers['cf-connecting-ip'] || '').trim();
  if (cf) return cf;
  const trueClient = String(req.headers['true-client-ip'] || '').trim();
  if (trueClient) return trueClient;
  const realIp = String(req.headers['x-real-ip'] || '').trim();
  if (realIp) return realIp;
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.ip || 'unknown';
}

function hashIp(ip: string): string {
  return crypto.createHash('sha256').update(`galaxy:${ip}`).digest('hex').slice(0, 16);
}

function toPublicStar(row: StoredGalaxyMessage): GalaxyMessageStar {
  return {
    id: row.id,
    senderName: row.senderName,
    message: row.message,
    diceFace: row.diceFace,
    orbitRadius: Number(row.orbitRadius) || BASE_RING_RADIUS,
    orbitAngle: Number(row.orbitAngle) || 0,
    orbitSpeed: Math.abs(Number(row.orbitSpeed) || 0.00005),
    starSize: Number(row.starSize) || 1,
    colorTone: VALID_TONES.includes(row.colorTone) ? row.colorTone : 'lavender',
    isSample: Boolean(row.isSample),
    isHidden: Boolean(row.isHidden),
    createdAt: row.createdAt,
  };
}

export function registerGalaxyRoutes(deps: RegisterGalaxyDeps): void {
  const {
    app,
    galaxyFile,
    readCloudBackedJson,
    writeJsonAtomic,
    isFirebaseConfigured,
    resolveOptionalMember,
    requireAdminRole,
    getAdminFromReq,
    checkRateLimit,
    detectSpamKeyword,
    sanitizeText,
  } = deps;

  const MAX_GALAXY_SSE_CLIENTS = 1000;
  const sseClients = new Set<Response>();

  const broadcastEvent = (evt: Omit<GalaxyStreamEvent, 'at'>) => {
    if (sseClients.size === 0) return;
    const payload: GalaxyStreamEvent = { ...evt, at: Date.now() };
    const chunk = `event: galaxy-update\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      if (client.writableEnded || client.destroyed) {
        sseClients.delete(client);
        continue;
      }
      try {
        client.write(chunk);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  const resolveStorageMode = (): 'firebase-firestore' | 'cloud-storage-fallback' =>
    isFirebaseConfigured && isFirebaseConfigured() ? 'firebase-firestore' : 'cloud-storage-fallback';

  let jsonQueue: Promise<unknown> = Promise.resolve();
  const enqueueJsonMutation = async <T>(fn: () => Promise<T>): Promise<T> => {
    const run = jsonQueue.then(fn, fn);
    jsonQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  };

  const readFallbackStore = async (bypassCache = false): Promise<GalaxyStoreData> => {
    const raw = await readCloudBackedJson<Partial<GalaxyStoreData> | null>(
      galaxyFile,
      null as unknown as Partial<GalaxyStoreData>,
      bypassCache ? { bypassCache: true } : undefined
    );

    if (!raw || !Array.isArray(raw.messages)) {
      if (lastKnownGoodFallbackMessages && lastKnownGoodFallbackMessages.length > 0) {
        return {
          seededSamples: true,
          messages: [...lastKnownGoodFallbackMessages],
          reports: [],
        };
      }
      // Never overwrite disk/cloud state during read paths; return read-only fallback in memory
      return createInitialStore();
    }

    const reports = Array.isArray(raw.reports) ? raw.reports : [];
    const loadedMessages = raw.messages;
    if (
      lastKnownGoodFallbackMessages &&
      lastKnownGoodFallbackMessages.length > loadedMessages.length &&
      loadedMessages.every((m) => m.isSample)
    ) {
      return {
        seededSamples: true,
        messages: [...lastKnownGoodFallbackMessages],
        reports,
      };
    }

    return {
      seededSamples: raw.seededSamples ?? true,
      messages: loadedMessages,
      reports,
    };
  };

  const GALAXY_FRESH_TTL_MS = 30_000;
  const GALAXY_STALE_TTL_MS = 3_600_000;
  interface SerializedGalaxyCache {
    raw: Buffer;
    brotli: Buffer | null;
    gzip: Buffer | null;
    etag: string;
    builtAt: number;
  }
  const serializedPageCache = new Map<string, SerializedGalaxyCache>();
  const inFlightSerializedPages = new Map<string, Promise<SerializedGalaxyCache>>();

  let messagesCache: {
    messages: StoredGalaxyMessage[];
    storageMode: 'firebase-firestore' | 'cloud-storage-fallback';
    builtAt: number;
  } | null = null;
  let lastKnownGoodFallbackMessages: StoredGalaxyMessage[] | null = null;
  let inFlightPublicMessages: Promise<{
    messages: StoredGalaxyMessage[];
    storageMode: 'firebase-firestore' | 'cloud-storage-fallback';
  }> | null = null;

  const invalidateGalaxyCache = () => {
    messagesCache = null;
    serializedPageCache.clear();
  };

  const buildSerializedGalaxyPage = async (
    payload: GalaxyMessagesResponse
  ): Promise<SerializedGalaxyCache> => {
    const raw = Buffer.from(JSON.stringify(payload), 'utf8');
    const etag = `"gal-${crypto.createHash('sha1').update(raw).digest('hex')}"`;
    const [brotli, gzip] =
      raw.length > 512
        ? await Promise.all([
            brotliAsync(raw, {
              params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
            }).catch(() => null),
            gzipAsync(raw, { level: 5 }).catch(() => null),
          ])
        : [null, null];
    return {
      raw,
      brotli: brotli && brotli.length < raw.length ? brotli : null,
      gzip: gzip && gzip.length < raw.length ? gzip : null,
      etag,
      builtAt: Date.now(),
    };
  };

  const loadPublicMessages = async (
    bypassCache = false
  ): Promise<{
    messages: StoredGalaxyMessage[];
    storageMode: 'firebase-firestore' | 'cloud-storage-fallback';
  }> => {
    const now = Date.now();
    if (!bypassCache && messagesCache) {
      const age = now - messagesCache.builtAt;
      if (age < GALAXY_FRESH_TTL_MS) {
        return {
          messages: messagesCache.messages,
          storageMode: messagesCache.storageMode,
        };
      }
      if (age < GALAXY_STALE_TTL_MS) {
        if (!inFlightPublicMessages) {
          inFlightPublicMessages = loader()
            .then((res) => {
              serializedPageCache.clear();
              return res;
            })
            .catch(() => messagesCache!)
            .finally(() => {
              inFlightPublicMessages = null;
            });
        }
        return {
          messages: messagesCache.messages,
          storageMode: messagesCache.storageMode,
        };
      }
    }
    if (!bypassCache && inFlightPublicMessages) {
      return inFlightPublicMessages;
    }

    async function loader(): Promise<{
      messages: StoredGalaxyMessage[];
      storageMode: 'firebase-firestore' | 'cloud-storage-fallback';
    }> {
      const fallback = await readFallbackStore(bypassCache);
      const safeMessages =
        fallback.messages.length > 0
          ? fallback.messages
          : lastKnownGoodFallbackMessages ?? fallback.messages;
      if (fallback.messages.length > 0) {
        lastKnownGoodFallbackMessages = fallback.messages;
      }
      const mode = resolveStorageMode();
      messagesCache = {
        messages: safeMessages,
        storageMode: mode,
        builtAt: Date.now(),
      };
      return {
        messages: safeMessages,
        storageMode: mode,
      };
    }

    if (!bypassCache) {
      inFlightPublicMessages = loader().finally(() => {
        inFlightPublicMessages = null;
      });
      return inFlightPublicMessages;
    }
    return loader();
  };

  const loadStore = async (
    _forceProbe = false,
    bypassFallbackCache = false
  ): Promise<{
    store: GalaxyStoreData;
    storageMode: 'firebase-firestore' | 'cloud-storage-fallback';
  }> => {
    return {
      store: await readFallbackStore(bypassFallbackCache),
      storageMode: resolveStorageMode(),
    };
  };

  // Real-time SSE stream
  app.get('/api/galaxy/stream', (req: Request, res: Response) => {
    if (!FEATURE_FLAGS.littleGalaxyEnabled) {
      res.status(503).json({
        error: 'FEATURE_TEMPORARILY_DISABLED',
        message: 'Little Galaxy ปิดให้บริการชั่วคราว',
      });
      return;
    }
    if (sseClients.size >= MAX_GALAXY_SSE_CLIENTS) {
      res.status(503).json({ error: 'STREAM_CAPACITY_REACHED' });
      return;
    }
    req.socket?.setTimeout(0);
    req.socket?.setNoDelay(true);
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
    }
    res.flushHeaders?.();
    sseClients.add(res);
    try {
      res.write(
        `event: galaxy-update\ndata: ${JSON.stringify({ type: 'connected', at: Date.now() })}\n\n`
      );
    } catch {
      sseClients.delete(res);
      return;
    }

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      clearInterval(heartbeat);
      sseClients.delete(res);
    };
    const heartbeat = setInterval(() => {
      try {
        if (res.writableEnded || res.destroyed) {
          cleanup();
          return;
        }
        res.write(': ping\n\n');
      } catch {
        cleanup();
      }
    }, 25_000);

    req.on('close', cleanup);
    req.on('aborted', cleanup);
    res.on('close', cleanup);
    res.on('error', cleanup);
  });

  const getSerializedPublicPage = async (
    limit: number,
    offset: number,
    bypassCache = false
  ): Promise<SerializedGalaxyCache> => {
    const cacheKey = `${limit}:${offset}`;
    if (!bypassCache) {
      const cachedPage = serializedPageCache.get(cacheKey);
      if (cachedPage && Date.now() - cachedPage.builtAt < GALAXY_FRESH_TTL_MS) {
        return cachedPage;
      }
      const inFlight = inFlightSerializedPages.get(cacheKey);
      if (inFlight) return inFlight;
    }

    const buildPromise = (async () => {
      const { messages, storageMode } = await loadPublicMessages(bypassCache);
      const visible = messages
        .filter((m) => !m.isHidden)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const slice = visible.slice(offset, offset + limit).map(toPublicStar);
      const payload: GalaxyMessagesResponse = {
        stars: slice,
        totalCount: visible.length,
        hasMore: offset + limit < visible.length,
        storageMode,
      };
      const entry = await buildSerializedGalaxyPage(payload);
      if (!bypassCache) {
        if (serializedPageCache.size >= 16) {
          const oldest = serializedPageCache.keys().next().value;
          if (oldest) serializedPageCache.delete(oldest);
        }
        serializedPageCache.set(cacheKey, entry);
      }
      return entry;
    })().finally(() => {
      inFlightSerializedPages.delete(cacheKey);
    });

    if (!bypassCache) {
      inFlightSerializedPages.set(cacheKey, buildPromise);
    }
    return buildPromise;
  };

  // Pre-warm default public Galaxy page in RAM immediately on server boot so first open is instant
  if (FEATURE_FLAGS.littleGalaxyEnabled) {
    setImmediate(() => {
      void getSerializedPublicPage(150, 0).catch(() => null);
    });
  }

  // Public GET paginated message stars or search across all visible stars (?q=...)
  app.get('/api/galaxy/messages', async (req: Request, res: Response) => {
    if (!FEATURE_FLAGS.littleGalaxyEnabled) {
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        stars: [],
        totalCount: 0,
        hasMore: false,
        storageMode: 'cloud-storage-fallback',
        disabled: true,
      });
      return;
    }
    try {
      const rawQuery = typeof req.query.q === 'string' ? sanitizeText(req.query.q, 80) : '';
      const bypassCache = req.query.fresh === '1';

      if (rawQuery) {
        const qLower = rawQuery.toLowerCase();
        const searchLimit = Math.min(60, Math.max(10, Number(req.query.limit) || 40));
        const { messages, storageMode } = await loadPublicMessages(bypassCache);
        const matched = messages
          .filter((m) => !m.isHidden && m.senderName.toLowerCase().includes(qLower))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        const payload: GalaxyMessagesResponse = {
          stars: matched.slice(0, searchLimit).map(toPublicStar),
          totalCount: matched.length,
          hasMore: matched.length > searchLimit,
          storageMode,
        };
        res.setHeader('Cache-Control', 'no-store');
        res.json(payload);
        return;
      }

      const limit = Math.min(500, Math.max(12, Number(req.query.limit) || 120));
      const offset = Math.max(0, Number(req.query.offset) || 0);
      const entry = await getSerializedPublicPage(limit, offset, bypassCache);

      if (!res.headersSent && !res.writableEnded) {
        res.setHeader('Cache-Control', bypassCache ? 'no-store' : 'no-cache');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('ETag', entry.etag);
      }

      const ifNoneMatch = typeof req.headers['if-none-match'] === 'string' ? req.headers['if-none-match'] : '';
      if (
        !bypassCache &&
        ifNoneMatch &&
        (ifNoneMatch.trim() === '*' ||
          ifNoneMatch.split(',').some((t) => t.trim().replace(/^W\//, '') === entry.etag))
      ) {
        res.status(304).end();
        return;
      }

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      if (entry.brotli && /\bbr\b/i.test(acceptEncoding)) {
        res.setHeader('Content-Encoding', 'br');
        res.send(entry.brotli);
        return;
      }
      if (entry.gzip && /\bgzip\b/i.test(acceptEncoding)) {
        res.setHeader('Content-Encoding', 'gzip');
        res.send(entry.gzip);
        return;
      }
      res.send(entry.raw);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      res.status(500).json({
        error: msg || 'FAILED_TO_LOAD_GALAXY_MESSAGES',
      });
    }
  });

  // Public GET user's own stars by locally saved IDs (?ids=...) and/or authenticated member account
  app.get('/api/galaxy/my-stars', async (req: Request, res: Response) => {
    if (!FEATURE_FLAGS.littleGalaxyEnabled) {
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        stars: [],
        totalCount: 0,
        hasMore: false,
        storageMode: 'cloud-storage-fallback',
        disabled: true,
      });
      return;
    }
    try {
      const rawIds = typeof req.query.ids === 'string' ? req.query.ids : '';
      const idList = rawIds
        .split(',')
        .map((id) => sanitizeText(id, 120))
        .filter((id) => /^[a-zA-Z0-9_-]{4,80}$/.test(id))
        .slice(0, 50);
      const idSet = new Set(idList);
      const member = await resolveOptionalMember(req).catch(() => null);

      if (idSet.size === 0 && !member?.id) {
        res.setHeader('Cache-Control', 'no-store');
        res.json({
          stars: [],
          totalCount: 0,
          hasMore: false,
          storageMode: 'cloud-storage-fallback',
        } satisfies GalaxyMessagesResponse);
        return;
      }

      const { messages, storageMode } = await loadPublicMessages(false);
      const matched = messages
        .filter(
          (m) =>
            !m.isHidden &&
            (idSet.has(m.id) || Boolean(member?.id && m.memberId && m.memberId === member.id))
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const payload: GalaxyMessagesResponse = {
        stars: matched.slice(0, 60).map(toPublicStar),
        totalCount: matched.length,
        hasMore: matched.length > 60,
        storageMode,
      };
      res.setHeader('Cache-Control', 'no-store');
      res.json(payload);
    } catch {
      res.status(500).json({ error: 'FAILED_TO_LOAD_MY_GALAXY_STARS' });
    }
  });

  // Public POST leave a warm message on a Dice Star
  app.post('/api/galaxy/messages', async (req: Request, res: Response) => {
    if (!FEATURE_FLAGS.littleGalaxyEnabled) {
      res.status(503).json({
        error: 'FEATURE_TEMPORARILY_DISABLED',
        message: 'Little Galaxy ปิดให้บริการชั่วคราว',
      });
      return;
    }
    try {
      const ip = getClientIp(req);
      const member = await resolveOptionalMember(req).catch(() => null);
      const isAmbiguousIp =
        !ip ||
        ip === 'unknown' ||
        ip === '127.0.0.1' ||
        ip === '::1' ||
        ip === '::ffff:127.0.0.1';
      const rateLimitKey = isAmbiguousIp
        ? `galaxy-post:${member?.id || crypto.createHash('sha1').update(`${ip}:${req.headers['user-agent'] || ''}`).digest('hex').slice(0, 12)}`
        : `galaxy-post:${ip}`;
      if (!checkRateLimit(rateLimitKey, 30, 10 * 60 * 1000)) {
        res.status(429).json({ error: 'RATE_LIMITED' });
        return;
      }

      const senderName = sanitizeText(req.body?.senderName, 45);
      const message = sanitizeText(req.body?.message, 900);
      if (senderName.length < 1 || message.length < 3) {
        res.status(400).json({ error: 'INVALID_GALAXY_MESSAGE' });
        return;
      }
      if (detectSpamKeyword(`${senderName} ${message}`)) {
        res.status(400).json({ error: 'SPAM_OR_RESTRICTED_CONTENT' });
        return;
      }

      const twoMinAgo = Date.now() - 2 * 60 * 1000;
      let newStar: StoredGalaxyMessage | null = null;
      let duplicateHit = false;

      await enqueueJsonMutation(async () => {
        const hasHydratedFallback = Boolean(
          (lastKnownGoodFallbackMessages && lastKnownGoodFallbackMessages.length > 0) ||
            (messagesCache && messagesCache.messages.length > 0)
        );
        const current = await readFallbackStore(!hasHydratedFallback);
        if (
          lastKnownGoodFallbackMessages &&
          current.messages.length < lastKnownGoodFallbackMessages.length &&
          current.messages.every((m) => m.isSample)
        ) {
          current.messages = [...lastKnownGoodFallbackMessages];
        }
        if (current.messages.length > 0) {
          lastKnownGoodFallbackMessages = current.messages;
        }
        duplicateHit = current.messages.some(
          (m) =>
            String(m.senderName || '').trim().toLowerCase() === senderName.toLowerCase() &&
            String(m.message || '').trim() === message &&
            new Date(m.createdAt).getTime() >= twoMinAgo
        );
        if (duplicateHit) return;

        const placement = generateOrbitalPlacement(current.messages.length + 1);
        const nowIso = new Date().toISOString();
        const created: StoredGalaxyMessage = {
          id: makeId('gal'),
          senderName,
          message,
          diceFace: placement.diceFace,
          orbitRadius: placement.orbitRadius,
          orbitAngle: placement.orbitAngle,
          orbitSpeed: placement.orbitSpeed,
          starSize: placement.starSize,
          colorTone: placement.colorTone,
          memberId: member?.id || null,
          isSample: false,
          isHidden: false,
          createdAt: nowIso,
        };
        current.seededSamples = true;
        current.messages.unshift(created);
        lastKnownGoodFallbackMessages = current.messages;
        await writeJsonAtomic(galaxyFile, current, { backgroundCloudSync: true });
        newStar = created;
      });

      if (duplicateHit) {
        res.status(409).json({ error: 'DUPLICATE_MESSAGE' });
        return;
      }
      const createdStar = newStar as StoredGalaxyMessage | null;
      if (!createdStar) {
        res.status(500).json({ error: 'FAILED_TO_SAVE_GALAXY_MESSAGE' });
        return;
      }

      if (lastKnownGoodFallbackMessages) {
        lastKnownGoodFallbackMessages = [
          createdStar,
          ...lastKnownGoodFallbackMessages.filter((s) => s.id !== createdStar.id),
        ];
      }
      serializedPageCache.clear();
      if (messagesCache) {
        messagesCache = {
          messages: [createdStar, ...messagesCache.messages.filter((s) => s.id !== createdStar.id)],
          storageMode: resolveStorageMode(),
          builtAt: Date.now(),
        };
      }
      const publicStar = toPublicStar(createdStar);
      broadcastEvent({ type: 'star_created', starId: createdStar.id, star: publicStar });
      res.status(201).json({ star: publicStar });
    } catch (err) {
      console.error(
        '[Galaxy] POST /api/galaxy/messages error:',
        err instanceof Error ? err.message : err
      );
      res.status(500).json({ error: 'FAILED_TO_SAVE_GALAXY_MESSAGE' });
    }
  });

  // Public POST report inappropriate star message
  app.post('/api/galaxy/reports', async (req: Request, res: Response) => {
    if (!FEATURE_FLAGS.littleGalaxyEnabled) {
      res.status(503).json({
        error: 'FEATURE_TEMPORARILY_DISABLED',
        message: 'Little Galaxy ปิดให้บริการชั่วคราว',
      });
      return;
    }
    try {
      const ip = getClientIp(req);
      if (!checkRateLimit(`galaxy-report:${ip}`, 8, 15 * 60 * 1000)) {
        res.status(429).json({ error: 'RATE_LIMITED' });
        return;
      }
      const messageId = sanitizeText(req.body?.messageId, 120);
      const reason = sanitizeText(req.body?.reason, 260);
      if (!messageId || reason.length < 4) {
        res.status(400).json({ error: 'INVALID_REPORT' });
        return;
      }

      const reporterHash = hashIp(ip);
      const newReport: StoredGalaxyReport = {
        id: makeId('grpt'),
        messageId,
        reason,
        reporterHash,
        status: 'open',
        createdAt: new Date().toISOString(),
      };

      const outcome = await enqueueJsonMutation<'ok' | 'not_found' | 'duplicate'>(async () => {
        const current = await readFallbackStore(true);
        if (!current.messages.some((m) => m.id === messageId)) {
          return 'not_found';
        }
        const dup = current.reports.some(
          (r) =>
            r.messageId === messageId && r.reporterHash === reporterHash && r.status === 'open'
        );
        if (dup) {
          return 'duplicate';
        }
        current.seededSamples = true;
        current.reports.unshift(newReport);
        await writeJsonAtomic(galaxyFile, current);
        return 'ok';
      });
      if (outcome === 'not_found') {
        res.status(404).json({ error: 'STAR_NOT_FOUND' });
        return;
      }
      if (outcome === 'duplicate') {
        res.status(409).json({ error: 'ALREADY_REPORTED' });
        return;
      }

      res.status(201).json({ ok: true });
    } catch {
      res.status(500).json({ error: 'FAILED_TO_REPORT' });
    }
  });

  // Admin moderation routes
  app.get('/api/admin/galaxy/overview', requireAdminRole, async (_req: Request, res: Response) => {
    try {
      const { store, storageMode } = await loadStore(true, true);
      const messages = [...store.messages].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      const reports: GalaxyReportItem[] = [...store.reports]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((r) => {
          const target = store.messages.find((m) => m.id === r.messageId);
          return {
            id: r.id,
            messageId: r.messageId,
            reason: r.reason,
            status: r.status,
            resolvedBy: r.resolvedBy || null,
            createdAt: r.createdAt,
            resolvedAt: r.resolvedAt || null,
            targetPreview: target
              ? `${target.senderName}: ${target.message.slice(0, 90)}`
              : '(ลบแล้ว)',
          };
        });

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        storageMode,
        firebaseConfigured: storageMode === 'firebase-firestore',
        stats: {
          totalStars: messages.length,
          visibleStars: messages.filter((m) => !m.isHidden).length,
          hiddenStars: messages.filter((m) => m.isHidden).length,
          sampleStars: messages.filter((m) => m.isSample).length,
          openReports: reports.filter((r) => r.status === 'open').length,
        },
        messages,
        reports,
      });
    } catch {
      res.status(500).json({ error: 'FAILED_TO_LOAD_ADMIN_GALAXY' });
    }
  });

  const handleModerateOne = async (
    messageId: string,
    action: 'hide' | 'restore' | 'delete'
  ) => {
    const { store } = await loadStore(false, true);
    if (!store.messages.some((m) => m.id === messageId)) {
      return { notFound: true };
    }

    await enqueueJsonMutation(async () => {
      const current = await readFallbackStore(true);
      current.seededSamples = true;
      if (action === 'delete') {
        current.messages = current.messages.filter((m) => m.id !== messageId);
      } else {
        const target = current.messages.find((m) => m.id === messageId);
        if (target) target.isHidden = action === 'hide';
      }
      lastKnownGoodFallbackMessages = current.messages;
      await writeJsonAtomic(galaxyFile, current);
    });

    invalidateGalaxyCache();
    broadcastEvent({ type: 'moderation_updated', starId: messageId });
    return { notFound: false };
  };

  app.post(
    '/api/admin/galaxy/messages/:messageId/moderate',
    requireAdminRole,
    async (req: Request, res: Response) => {
      try {
        const messageId = sanitizeText(req.params.messageId, 120);
        const action = String(req.body?.action || '');
        if (!['hide', 'restore', 'delete'].includes(action)) {
          res.status(400).json({ error: 'INVALID_ACTION' });
          return;
        }
        const result = await handleModerateOne(
          messageId,
          action as 'hide' | 'restore' | 'delete'
        );
        if (result.notFound) {
          res.status(404).json({ error: 'STAR_NOT_FOUND' });
          return;
        }
        res.json({ ok: true, id: messageId });
      } catch {
        res.status(500).json({ error: 'FAILED_TO_MODERATE_STAR' });
      }
    }
  );

  app.delete(
    '/api/admin/galaxy/messages/:messageId',
    requireAdminRole,
    async (req: Request, res: Response) => {
      try {
        const messageId = sanitizeText(req.params.messageId, 120);
        const result = await handleModerateOne(messageId, 'delete');
        if (result.notFound) {
          res.status(404).json({ error: 'STAR_NOT_FOUND' });
          return;
        }
        res.json({ ok: true, id: messageId });
      } catch {
        res.status(500).json({ error: 'FAILED_TO_DELETE_STAR' });
      }
    }
  );

  app.post(
    '/api/admin/galaxy/messages/bulk-delete',
    requireAdminRole,
    async (req: Request, res: Response) => {
      try {
        const mode = String(req.body?.mode || 'ids');
        const rawIds: string[] = Array.isArray(req.body?.ids)
          ? req.body.ids.map((id: unknown) => sanitizeText(id, 120)).filter(Boolean)
          : [];
        const { store } = await loadStore(false, true);

        let targetIds: string[] = [];
        if (mode === 'samples') {
          targetIds = store.messages.filter((m) => m.isSample).map((m) => m.id);
        } else if (mode === 'hidden') {
          targetIds = store.messages.filter((m) => m.isHidden).map((m) => m.id);
        } else {
          targetIds = rawIds;
        }

        const idSet = new Set(targetIds);
        if (idSet.size === 0) {
          res.json({ ok: true, deletedCount: 0 });
          return;
        }

        await enqueueJsonMutation(async () => {
          const current = await readFallbackStore(true);
          current.seededSamples = true;
          current.messages = current.messages.filter((m) => !idSet.has(m.id));
          lastKnownGoodFallbackMessages = current.messages;
          await writeJsonAtomic(galaxyFile, current);
        });

        invalidateGalaxyCache();
        broadcastEvent({ type: 'moderation_updated' });
        res.json({ ok: true, deletedCount: idSet.size });
      } catch {
        res.status(500).json({ error: 'FAILED_TO_BULK_DELETE_STARS' });
      }
    }
  );

  app.post(
    '/api/admin/galaxy/reports/:reportId/resolve',
    requireAdminRole,
    async (req: Request, res: Response) => {
      try {
        const admin = getAdminFromReq(req);
        const reportId = sanitizeText(req.params.reportId, 120);
        const action = String(req.body?.action || '');
        if (!['hide_target', 'delete_target', 'dismiss'].includes(action)) {
          res.status(400).json({ error: 'INVALID_ACTION' });
          return;
        }
        const { store } = await loadStore(false, true);
        const report = store.reports.find((r) => r.id === reportId);
        if (!report) {
          res.status(404).json({ error: 'REPORT_NOT_FOUND' });
          return;
        }
        const nowIso = new Date().toISOString();
        const nextStatus = action === 'dismiss' ? 'dismissed' : 'resolved';

        await enqueueJsonMutation(async () => {
          const current = await readFallbackStore(true);
          current.seededSamples = true;
          if (action === 'hide_target') {
            const target = current.messages.find((m) => m.id === report.messageId);
            if (target) target.isHidden = true;
          } else if (action === 'delete_target') {
            current.messages = current.messages.filter((m) => m.id !== report.messageId);
          }
          const r = current.reports.find((item) => item.id === reportId);
          if (r) {
            r.status = nextStatus;
            r.resolvedBy = admin?.email || 'admin';
            r.resolvedAt = nowIso;
          }
          lastKnownGoodFallbackMessages = current.messages;
          await writeJsonAtomic(galaxyFile, current);
        });

        invalidateGalaxyCache();
        broadcastEvent({ type: 'moderation_updated', starId: report.messageId });
        res.json({ ok: true });
      } catch {
        res.status(500).json({ error: 'FAILED_TO_RESOLVE_REPORT' });
      }
    }
  );
}
