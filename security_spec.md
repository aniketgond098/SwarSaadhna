# Security Specification — SvaraSadhana Firestore Rules

## 1. Data Invariants
1. Every document under `/users/{userId}` and all subcollections (`challengeProgress`, `swarMetrics`, `sessions`, `learningPreferences`, `lessonProgress`, `songProgress`, `riyazPlans`, `diaryEntries`) is strictly owned by an authenticated Firebase user (`request.auth != null && request.auth.uid == userId`), including anonymous sessions.
2. `uid` inside every document must equal `request.auth.uid` on create and remain immutable on update.
3. All document IDs (`userId`, `challengeId`, `swarId`, `sessionId`, `prefId`, `lessonId`, `songId`, `planId`, `entryId`) must match `^[a-zA-Z0-9_\-]+$` and stay within 128 characters. `learningPreferences` only accepts `prefId == 'current'`.
4. `createdAt` is immutable and must equal `request.time` on creation; `updatedAt` must equal `request.time` on creation and update.
5. `recommendedSaHz` is bounded to `[60, 600]`, `currentLevel` to `[1, 7]`, scores (`accuracyScore`, `stabilityScore`, `bestAccuracy`, `bestStability`, `avgAccuracy`, `avgStability`) to `[0, 100]`, `activeWeek` to `[1, 12]`, `confidenceRating` to `[1, 5]`, `plannedMinutes` to `[1, 240]`, and all strings/CSVs enforce explicit `.size()` bounds (`<= 1000` to `<= 3000`).
6. No shadow fields or ghost keys are allowed (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).
7. Subcollection `create` and `update` operations require the parent `/users/{userId}` document via `existsAfter`.
8. `sessions` and `riyazPlans` are append-only logs (`allow update, delete: if false;`), whereas `diaryEntries` allow owner `create`, `update`, and `delete` for full Riyaz Diary CRUD.
9. All `list` queries require `resource.data.uid == request.auth.uid`.

## 2. Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated (`request.auth == null`) read or write to `/users/userA`.
2. Authenticated anonymous `userB` attempting to read, list, update, or delete `/users/userA` or any of its 8 subcollections.
3. `userA` creating `/users/userA` or any subcollection doc with `uid: "userB"` (identity spoofing).
4. `userA` creating a document with an extra shadow field `isAdmin: true`.
5. `userA` creating or updating `/users/userA` with `recommendedSaHz: 99999` or `currentLevel: 99`.
6. `userA` creating a `learningPreferences` doc with `prefId != 'current'` or `activeWeek: 99`.
7. `userA` creating a `lessonProgress` doc with invalid `category: 'unknown'` or `moduleWeek: 0`.
8. `userA` creating a `songProgress` doc with invalid `status: 'hacked'` or `personalNotes` > 3000 chars.
9. `userA` attempting to update or delete an existing `riyazPlans/{planId}` or `sessions/{sessionId}` document.
10. `userA` creating a `diaryEntries` doc with `confidenceRating: 10`, invalid `difficulty`, or attempting to mutate `createdAt`/`entryId`/`uid` on update.
11. `userA` executing a collection-wide `list` query on `/users` (`allow list: if false`).
