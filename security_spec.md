# Security Specification — Print Wonders Dice Online Rooms

## 1. Data Invariants
1. **Room Ownership & Membership**: A `GameRoom` at `/rooms/{roomId}` must be created by a verified authenticated user (`hostUid == request.auth.uid`), with `participantUids == [request.auth.uid]`, `status == 'waiting'`, and an atomic `seat_0` created in the same batch (`existsAfter`).
2. **Seat Relational Sync (Master Gate)**: A `RoomSeat` at `/rooms/{roomId}/seats/{seatId}` (`seat_0`, `seat_1`, or `seat_2`) can only exist under a valid parent `/rooms/{roomId}`. Non-participants cannot read seats once the room leaves `'waiting'`.
3. **Simultaneous Turn Isolation**: During `'playing'`, a human player can ONLY update their own seat (`existing().uid == request.auth.uid`) and ONLY allowed turn fields (`sheet`, `submittedRound`, `newlyUnlocked`, `lastSummary`, `updatedAt`). Only the host can advance room rounds or update the AI seat (`isHuman == false`).
4. **Terminal State Locking**: Once `/rooms/{roomId}` reaches `status == 'finished'`, neither the room nor any of its seats may be mutated again.
5. **No PII**: Zero emails, phone numbers, or addresses are stored in `/rooms` or `/seats`.
6. **Temporal Integrity & Bounded Payloads**: `createdAt` is immutable and equals `request.time` on create; `updatedAt` equals `request.time` on create/update. Every string and list has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Room Create**: `hostUid: "victim_uid"` while signed in as `attacker_uid`.
2. **Shadow Field Injection on Room Create**: Valid room payload plus extra ghost key `isAdmin: true`.
3. **ID Poisoning**: Creating `/rooms/A..1500chars` or `/rooms/bad$id/seats/seat_99`.
4. **Timestamp Forgery**: Setting `createdAt` or `updatedAt` to a client timestamp instead of `request.time`.
5. **Unverified User Write**: Authenticated token with `email_verified: false` attempting room or seat creation.
6. **Orphaned Room Without Seat**: Creating `/rooms/ABC123` without creating `/rooms/ABC123/seats/seat_0` in the same batch.
7. **Unauthorized Seat Hijack**: Player 1 attempting to update `/rooms/ABC123/seats/seat_1` (owned by Player 2).
8. **State Shortcutting**: Non-host attempting to set room `status: 'playing'` or `status: 'finished'`.
9. **Terminal State Mutation**: Host attempting to modify `winnerName` or `sheet` after `status == 'finished'`.
10. **Value Poisoning on Allowed Key**: Updating `bannerNotice` with a 500-character string or non-string boolean.
11. **Oversized Array / Denial of Wallet**: Pushing 10 UIDs into `participantUids` (limit 3) or 20 objects into `forumDice` (limit 7).
12. **Blanket Collection Scraping**: Running an unfiltered `list` query on `/rooms` without restricting to rooms where `request.auth.uid in resource.data.participantUids`.
