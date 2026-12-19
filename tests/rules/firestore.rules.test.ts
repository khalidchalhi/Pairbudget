// @vitest-environment node

import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

const PROJECT_ID = 'pairbudget-rules-test';
const USER_A = 'user-a-provider';
const USER_B = 'user-b-spender';
const USER_C = 'user-c-unrelated';
const POCKET_A = 'pocket-a';
const INVITE_A = 'ABC123';
const TX_A = 'tx-owned-by-provider';
const TX_B = 'tx-owned-by-spender';

let testEnv: RulesTestEnvironment | undefined;

const getTestEnv = () => {
  if (!testEnv) {
    throw new Error('Firestore rules test environment was not initialized');
  }
  return testEnv;
};

const authedDb = (uid: string) => getTestEnv().authenticatedContext(uid).firestore();

const seedData = async () => {
  await getTestEnv().withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const now = Timestamp.fromDate(new Date('2026-01-01T00:00:00.000Z'));

    await setDoc(doc(db, 'users', USER_A), {
      uid: USER_A,
      name: 'Provider A',
      email: 'provider@example.com',
      pocketIds: [POCKET_A],
      preferredLanguage: 'en',
      createdAt: now,
    });
    await setDoc(doc(db, 'users', USER_B), {
      uid: USER_B,
      name: 'Spender B',
      email: 'spender@example.com',
      pocketIds: [POCKET_A],
      preferredLanguage: 'en',
      createdAt: now,
    });
    await setDoc(doc(db, 'publicUsers', USER_A), {
      uid: USER_A,
      name: 'Provider A',
    });
    await setDoc(doc(db, 'publicUsers', USER_B), {
      uid: USER_B,
      name: 'Spender B',
    });
    await setDoc(doc(db, 'pockets', POCKET_A), {
      id: POCKET_A,
      name: 'Pocket A',
      inviteCode: INVITE_A,
      participants: [USER_A, USER_B],
      roles: {
        [USER_A]: 'provider',
        [USER_B]: 'spender',
      },
      balance: 100,
      totalFunded: 150,
      totalSpent: 50,
      createdAt: now,
    });
    await setDoc(doc(db, 'transactions', TX_A), {
      pocketId: POCKET_A,
      userId: USER_A,
      clientMutationId: 'provider-mut-1',
      mutationKey: TX_A,
      type: 'fund',
      category: '',
      description: 'Initial funding',
      amount: 150,
      date: now,
      createdAt: now,
    });
    await setDoc(doc(db, 'transactions', TX_B), {
      pocketId: POCKET_A,
      userId: USER_B,
      clientMutationId: 'spender-mut-1',
      mutationKey: TX_B,
      type: 'expense',
      category: 'Groceries',
      description: 'Milk',
      amount: 10,
      date: now,
      createdAt: now,
    });
    await setDoc(doc(db, 'inviteCodes', INVITE_A), {
      code: INVITE_A,
      pocketId: POCKET_A,
      createdBy: USER_A,
      createdAt: now,
    });
  });
};

describe('firestore.rules', () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: readFileSync('firestore.rules', 'utf8'),
      },
    });
  });

  beforeEach(async () => {
    await getTestEnv().clearFirestore();
    await seedData();
  });

  afterAll(async () => {
    await testEnv?.cleanup();
  });

  it('blocks an unrelated user from reading a pocket', async () => {
    await assertFails(getDoc(doc(authedDb(USER_C), 'pockets', POCKET_A)));
  });

  it('blocks an unrelated user from reading a pocket transaction', async () => {
    await assertFails(getDoc(doc(authedDb(USER_C), 'transactions', TX_A)));
  });

  function addEntry(uid: string, type: 'fund' | 'expense') {
    const db = authedDb(uid);
    const batch = writeBatch(db);
    const clientMutationId = 'member-test-' + type;
    const key = POCKET_A + '_' + uid + '_' + clientMutationId;
    batch.set(doc(db, 'transactions', key), {
      pocketId: POCKET_A, userId: uid, clientMutationId, mutationKey: key, type,
      category: type === 'expense' ? 'Groceries' : '', description: 'Shared entry',
      amount: 25, date: Timestamp.now(), createdAt: Timestamp.now(),
    });
    batch.update(doc(db, 'pockets', POCKET_A), {
      balance: increment(type === 'fund' ? 25 : -25),
      [type === 'fund' ? 'totalFunded' : 'totalSpent']: increment(25),
      lastLedgerTransactionId: key,
    });
    return batch.commit();
  }

  it.each([USER_A, USER_B])('lets %s record funds and expenses with matching totals', async uid => {
    await assertSucceeds(addEntry(uid, 'fund'));
    await assertSucceeds(addEntry(uid, 'expense'));
    const pocket = await getDoc(doc(authedDb(uid), 'pockets', POCKET_A));
    expect(pocket.data()).toMatchObject({ balance: 100, totalFunded: 175, totalSpent: 75 });
  });

  const deletion = (uid: string) => ({ deleted: true, deletedBy: uid, deletedAt: Timestamp.now() });

  it.each([USER_A, USER_B])('lets %s delete a pocket and prevents later writes', async uid => {
    const pocket = doc(authedDb(uid), 'pockets', POCKET_A);
    await assertFails(deleteDoc(pocket));
    await assertFails(updateDoc(pocket, { ...deletion(uid), balance: 0 }));
    await assertFails(updateDoc(pocket, deletion(USER_C)));
    await assertFails(updateDoc(pocket, { deleted: true, deletedBy: uid }));
    await assertSucceeds(updateDoc(pocket, deletion(uid)));
    const partner = uid === USER_A ? USER_B : USER_A;
    const other = doc(authedDb(partner), 'pockets', POCKET_A);
    expect((await getDoc(other)).data()).toMatchObject({ deleted: true, deletedBy: uid });
    await assertFails(updateDoc(other, deletion(partner)));
    await assertFails(addEntry(partner, 'fund'));
    await assertFails(addEntry(uid, 'expense'));
    await assertFails(updateDoc(doc(authedDb(partner), 'transactions', TX_A), { description: 'Late edit' }));
  });

  it('rejects outsiders even when they have a stale role or the pocket ID', async () => {
    await getTestEnv().withSecurityRulesDisabled(async context => {
      await updateDoc(doc(context.firestore(), 'pockets', POCKET_A), { ['roles.' + USER_C]: 'spender' });
    });
    await assertFails(updateDoc(doc(authedDb(USER_C), 'pockets', POCKET_A), deletion(USER_C)));
    await assertFails(addEntry(USER_C, 'expense'));
    await assertFails(addEntry(USER_C, 'fund'));
    await assertFails(updateDoc(doc(authedDb(USER_C), 'transactions', TX_B), { description: 'Changed' }));
    const guest = getTestEnv().unauthenticatedContext().firestore();
    await assertFails(updateDoc(doc(guest, 'pockets', POCKET_A), deletion(USER_B)));
  });

  it.each([
    { actor: USER_B, owner: USER_A, id: TX_A, amount: 150, total: 'totalFunded', sign: 1 },
    { actor: USER_A, owner: USER_B, id: TX_B, amount: 10, total: 'totalSpent', sign: -1 },
  ])('lets $actor edit and delete the other member’s entry', async ({ actor, owner, id, amount, total, sign }) => {
    const db = authedDb(actor);
    const entry = doc(db, 'transactions', id);
    const pocket = doc(db, 'pockets', POCKET_A);
    await assertSucceeds(updateDoc(entry, { description: 'Corrected description' }));

    const edit = writeBatch(db);
    edit.update(entry, { amount: amount + 2, updatedAt: Timestamp.now() });
    edit.update(pocket, { balance: increment(sign * 2), [total]: increment(2), lastLedgerTransactionId: id });
    await assertSucceeds(edit.commit());

    const remove = writeBatch(db);
    remove.update(entry, deletion(actor));
    remove.update(pocket, { balance: increment(-sign * (amount + 2)), [total]: increment(-(amount + 2)), lastLedgerTransactionId: id });
    await assertSucceeds(remove.commit());
    expect((await getDoc(entry)).data()).toMatchObject({ userId: owner, deleted: true, deletedBy: actor });
    expect((await getDoc(pocket)).data()?.balance).toBe(100 - sign * amount);
    await assertFails(updateDoc(entry, { description: 'Late correction' }));
  });

  it('prevents transaction immutable field changes', async () => {
    await assertFails(updateDoc(doc(authedDb(USER_A), 'transactions', TX_B), {
      userId: USER_A,
      updatedAt: Timestamp.now(),
    }));
  });

  it('requires deletedBy to match the actor when soft-deleting', async () => {
    await assertFails(updateDoc(doc(authedDb(USER_A), 'transactions', TX_B), {
      deleted: true,
      deletedAt: Timestamp.now(),
      deletedBy: USER_C,
    }));

    const db = authedDb(USER_A);
    const batch = writeBatch(db);
    batch.update(doc(db, 'transactions', TX_B), {
      deleted: true,
      deletedAt: Timestamp.now(),
      deletedBy: USER_A,
    });
    batch.update(doc(db, 'pockets', POCKET_A), {
      balance: increment(10),
      totalSpent: increment(-10),
      lastLedgerTransactionId: TX_B,
    });
    await assertSucceeds(batch.commit());
  });

  it('requires a matching pocket update for a monetary edit', async () => {
    await assertFails(updateDoc(doc(authedDb(USER_A), 'transactions', TX_B), { amount: 12 }));
  });

  it('resolves an invite by code and grants pocket access only after joining', async () => {
    await getTestEnv().withSecurityRulesDisabled(async context => {
      await updateDoc(doc(context.firestore(), 'pockets', POCKET_A), {
        participants: [USER_A], roles: { [USER_A]: 'provider' },
      });
    });
    const db = authedDb(USER_C);
    await assertSucceeds(getDoc(doc(db, 'inviteCodes', INVITE_A)));
    await assertFails(getDocs(collection(db, 'inviteCodes')));
    await assertFails(getDoc(doc(db, 'pockets', POCKET_A)));
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', USER_C), {
      pocketJoinCode: INVITE_A,
      pocketIds: [POCKET_A],
      currentPocketId: POCKET_A,
    });
    batch.update(doc(db, 'pockets', POCKET_A), {
      participants: arrayUnion(USER_C),
      ['roles.' + USER_C]: 'spender',
    });
    await assertSucceeds(batch.commit());
    await assertSucceeds(getDoc(doc(db, 'pockets', POCKET_A)));
  });

  it('transfers the provider role when a member leaves a shared pocket', async () => {
    const pocket = doc(authedDb(USER_A), 'pockets', POCKET_A);
    await assertSucceeds(updateDoc(pocket, {
      participants: [USER_B],
      roles: { [USER_B]: 'provider' },
    }));
    const remaining = await assertSucceeds(getDoc(doc(authedDb(USER_B), 'pockets', POCKET_A)));
    expect(remaining.data()?.roles).toEqual({ [USER_B]: 'provider' });
    await assertFails(updateDoc(doc(authedDb(USER_A), 'transactions', TX_A), { description: 'Edit after leaving' }));
  });

  it('blocks unrelated users from private user profiles', async () => {
    await assertFails(getDoc(doc(authedDb(USER_C), 'users', USER_A)));
  });

  it('allows signed-in users to read minimal public display profiles', async () => {
    await assertSucceeds(getDoc(doc(authedDb(USER_C), 'publicUsers', USER_A)));
  });

  it('rejects public display profiles with private fields', async () => {
    await assertFails(setDoc(doc(authedDb(USER_C), 'publicUsers', USER_C), {
      uid: USER_C,
      name: 'User C',
      email: 'unrelated@example.com',
    }));
  });

  it('blocks forged client audit log writes and reads', async () => {
    await assertFails(addDoc(collection(authedDb(USER_A), 'audit-logs'), {
      actorUid: USER_A,
      action: 'pocket.delete',
      targetId: POCKET_A,
      targetType: 'pocket',
      metadata: {},
      createdAt: Timestamp.now(),
    }));

    await getTestEnv().withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'audit-logs', 'audit-1'), {
        actorUid: USER_A,
        action: 'pocket.delete',
        targetId: POCKET_A,
        targetType: 'pocket',
        metadata: {},
        createdAt: Timestamp.now(),
      });
    });

    await assertFails(getDoc(doc(authedDb(USER_A), 'audit-logs', 'audit-1')));
    await assertFails(deleteDoc(doc(authedDb(USER_A), 'audit-logs', 'audit-1')));
  });

  it('blocks arbitrary invite code mappings', async () => {
    await assertFails(setDoc(doc(authedDb(USER_C), 'inviteCodes', 'BAD999'), {
      code: 'BAD999',
      pocketId: POCKET_A,
      createdBy: USER_C,
      createdAt: Timestamp.now(),
    }));
  });

  it('blocks direct joins when a pocket is already full', async () => {
    await assertFails(updateDoc(doc(authedDb(USER_C), 'pockets', POCKET_A), {
      participants: [USER_A, USER_B, USER_C],
      [`roles.${USER_C}`]: 'spender',
    }));
  });

  it('blocks forged transaction mutation identities', async () => {
    await assertFails(setDoc(doc(authedDb(USER_A), 'transactions', `${POCKET_A}_${USER_B}_retry-1234`), {
      pocketId: POCKET_A,
      userId: USER_B,
      clientMutationId: 'retry-1234',
      mutationKey: `${POCKET_A}_${USER_B}_retry-1234`,
      type: 'expense',
      category: 'Groceries',
      description: 'Forged spend',
      amount: 10,
      date: Timestamp.now(),
      createdAt: Timestamp.now(),
    }));

    await assertFails(setDoc(doc(authedDb(USER_A), 'transactions', `${POCKET_A}_${USER_B}_retry-5678`), {
      pocketId: POCKET_A,
      userId: USER_A,
      clientMutationId: 'retry-5678',
      mutationKey: `${POCKET_A}_${USER_B}_retry-5678`,
      type: 'expense',
      category: 'Groceries',
      description: 'Forged mutation key',
      amount: 10,
      date: Timestamp.now(),
      createdAt: Timestamp.now(),
    }));
  });
});
