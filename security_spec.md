# Security Specification (Firestore Rules TDD)

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is strictly denied (`allow read, write: if false`).
2. **PII Isolation**: User email addresses and provider metadata live exclusively at `/users/{userId}/private/account` and are never readable by other non-admin users. `/users/{userId}` stores only non-PII profile fields.
3. **No Self-Assigned Admin**: Users creating `/users/{userId}` must set `role == 'Member'`. Users cannot escalate their own `role` or write to `/admins/{userId}` unless already an admin.
4. **Verified Identity**: Standard user writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Admin Email Verification**: Bootstrapped admin access (`gbang618@gmail.com`) requires `request.auth.token.email_verified == true`.
6. **Immutable Ownership & Timestamps**: `ownerId`/`uid` and `createdAt` cannot be changed after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
7. **Strict Query Scoping**: `allow list` never permits blanket `isSignedIn()` reads; queries are enforced against `resource.data.ownerId == request.auth.uid` or `isAdmin()`.
8. **Terminal State / Moderation Lock**: Hidden/moderated `galaxy_stars` (`status == 'hidden'`) cannot be un-hidden by non-admin owners.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Privilege Escalation on Create**: Creating `/users/attackerUid` with `{ role: 'Super Admin' }` -> `PERMISSION_DENIED`.
2. **Role Escalation on Update**: Updating `/users/userUid` changing `role` from `'Member'` to `'Admin'` -> `PERMISSION_DENIED`.
3. **Ghost / Shadow Field Injection**: Creating `/game_saves/userUid` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
4. **PII Snooping**: Reading `/users/victimUid/private/account` as another signed-in user -> `PERMISSION_DENIED`.
5. **Unverified Admin Email Spoof**: Accessing `/cms_backups/b1` with `email: 'gbang618@gmail.com'` and `email_verified: false` -> `PERMISSION_DENIED`.
6. **Owner ID Spoofing**: Creating `/galaxy_stars/s1` with `ownerId: 'victimUid'` when `request.auth.uid == 'attackerUid'` -> `PERMISSION_DENIED`.
7. **ID Poisoning (Invalid Doc ID)**: Creating `/galaxy_stars/invalid..id$$` or 200-char doc ID -> `PERMISSION_DENIED`.
8. **String Size Exhaustion**: Creating `/galaxy_stars/s2` with a 5,000-character `message` (>320) -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Creating `/game_saves/userUid` with `createdAt` different from `request.time` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Updating `/galaxy_stars/s1` to change `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
11. **Terminal Moderation Bypass**: Non-admin owner updating a `status == 'hidden'` star back to `'visible'` -> `PERMISSION_DENIED`.
12. **Blanket Collection List Scraping**: Listing `/users` or `/galaxy_stars` without `ownerId == request.auth.uid` (for non-admins) -> `PERMISSION_DENIED`.
