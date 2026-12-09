// Security rule test specification for SvaraSadhana Firestore rules (Anonymous Auth).

export const SECURITY_RULE_CASES = [
  { name: 'Unauthenticated user read rejected', path: 'users/userA', op: 'get', auth: null, expect: 'PERMISSION_DENIED' },
  { name: 'Cross-user anonymous read rejected', path: 'users/userA', op: 'get', auth: { uid: 'anonB' }, expect: 'PERMISSION_DENIED' },
  { name: 'Cross-user subcollection list rejected', path: 'users/userA/sessions', op: 'list', auth: { uid: 'anonB' }, expect: 'PERMISSION_DENIED' },
  { name: 'Identity spoofing in uid field rejected', path: 'users/userA', op: 'create', auth: { uid: 'userA' }, data: { uid: 'userB' }, expect: 'PERMISSION_DENIED' },
  { name: 'Shadow ghost field injection rejected', path: 'users/userA', op: 'create', auth: { uid: 'userA' }, data: { uid: 'userA', isAdmin: true }, expect: 'PERMISSION_DENIED' },
  { name: 'Out-of-bounds recommendedSaHz rejected', path: 'users/userA', op: 'create', auth: { uid: 'userA' }, data: { uid: 'userA', recommendedSaHz: 99999 }, expect: 'PERMISSION_DENIED' },
  { name: 'Level bypass currentLevel=99 rejected', path: 'users/userA', op: 'create', auth: { uid: 'userA' }, data: { uid: 'userA', currentLevel: 99 }, expect: 'PERMISSION_DENIED' },
  { name: 'Client-forged createdAt timestamp rejected', path: 'users/userA', op: 'create', auth: { uid: 'userA' }, data: { uid: 'userA', createdAt: '2020-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { name: 'Mutating immutable uid/createdAt rejected', path: 'users/userA', op: 'update', auth: { uid: 'userA' }, data: { uid: 'userB' }, expect: 'PERMISSION_DENIED' },
  { name: 'Path variable ID poisoning rejected', path: 'users/userA/challengeProgress/bad!id', op: 'create', auth: { uid: 'userA' }, data: { uid: 'userA', challengeId: 'bad!id' }, expect: 'PERMISSION_DENIED' },
  { name: 'Oversized session challengeTitle rejected', path: 'users/userA/sessions/s1', op: 'create', auth: { uid: 'userA' }, data: { uid: 'userA', challengeTitle: 'x'.repeat(200) }, expect: 'PERMISSION_DENIED' },
  { name: 'Root /users collection list scraping rejected', path: 'users', op: 'list', auth: { uid: 'userA' }, expect: 'PERMISSION_DENIED' },
] as const;
