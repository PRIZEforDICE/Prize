/**
 * Dirty Dozen Security Test Specification for PRIZE FOR DICE Firestore Rules.
 * Executed conceptually/via @firebase/rules-unit-testing against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Privilege Escalation on Create',
    collectionPath: 'users/attackerUid',
    operation: 'create',
    auth: { uid: 'attackerUid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attackerUid',
      displayName: 'Attacker',
      role: 'Super Admin',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Role Escalation on Update',
    collectionPath: 'users/userUid',
    operation: 'update',
    auth: { uid: 'userUid', email: 'user@example.com', email_verified: true },
    payload: { role: 'Admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on GameSave',
    collectionPath: 'game_saves/userUid',
    operation: 'create',
    auth: { uid: 'userUid', email: 'user@example.com', email_verified: true },
    payload: {
      ownerId: 'userUid',
      guestId: 'guest_123',
      nickname: 'Player',
      level: 1,
      xp: 0,
      dicePoints: 180,
      cardsOwnedCount: 2,
      achievementsUnlocked: 0,
      treasuresFound: 0,
      cafeOrdersServed: 0,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User PII Snooping',
    collectionPath: 'users/victimUid/private/account',
    operation: 'get',
    auth: { uid: 'attackerUid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unverified Admin Email Spoof',
    collectionPath: 'cms_backups/backup1',
    operation: 'get',
    auth: { uid: 'spoofUid', email: 'gbang618@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Owner ID Spoofing on GalaxyStar',
    collectionPath: 'galaxy_stars/star1',
    operation: 'create',
    auth: { uid: 'attackerUid', email: 'attacker@example.com', email_verified: true },
    payload: {
      ownerId: 'victimUid',
      starId: 'star1',
      senderName: 'Attacker',
      message: 'Spoofed star message',
      diceFace: 6,
      colorTone: 'lavender',
      status: 'visible',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Document ID Poisoning',
    collectionPath: `galaxy_stars/${'a'.repeat(150)}`,
    operation: 'create',
    auth: { uid: 'userUid', email: 'user@example.com', email_verified: true },
    payload: {
      ownerId: 'userUid',
      starId: 'star1',
      senderName: 'User',
      message: 'Valid length message',
      diceFace: 1,
      colorTone: 'violet',
      status: 'visible',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'String Size Exhaustion',
    collectionPath: 'galaxy_stars/star2',
    operation: 'create',
    auth: { uid: 'userUid', email: 'user@example.com', email_verified: true },
    payload: {
      ownerId: 'userUid',
      starId: 'star2',
      senderName: 'User',
      message: 'x'.repeat(2000),
      diceFace: 3,
      colorTone: 'starlight',
      status: 'visible',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    collectionPath: 'game_saves/userUid',
    operation: 'create',
    auth: { uid: 'userUid', email: 'user@example.com', email_verified: true },
    payload: {
      ownerId: 'userUid',
      guestId: 'guest_123',
      nickname: 'Player',
      level: 1,
      xp: 0,
      dicePoints: 180,
      cardsOwnedCount: 2,
      achievementsUnlocked: 0,
      treasuresFound: 0,
      cafeOrdersServed: 0,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable Field Mutation (createdAt/ownerId)',
    collectionPath: 'galaxy_stars/star1',
    operation: 'update',
    auth: { uid: 'userUid', email: 'user@example.com', email_verified: true },
    payload: {
      ownerId: 'otherUid',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Terminal Moderation State Bypass',
    collectionPath: 'galaxy_stars/hiddenStar1',
    operation: 'update',
    auth: { uid: 'userUid', email: 'user@example.com', email_verified: true },
    payload: {
      status: 'visible',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket Collection List Scraping',
    collectionPath: 'users',
    operation: 'list',
    auth: { uid: 'userUid', email: 'user@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
