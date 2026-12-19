import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockSetDoc = vi.fn();
const mockDoc = vi.fn((_arg1?: unknown, _arg2?: unknown, id?: string) => ({ id: id ?? 'generated-id' }));
const mockCollection = vi.fn(() => ({}));
const mockQuery = vi.fn((...args: unknown[]) => ({ args }));
const mockWhere = vi.fn(() => ({}));
const mockGetDocs = vi.fn();
const mockUpdateDoc = vi.fn();
const mockRunTransaction = vi.fn();
const mockGetDoc = vi.fn();
const mockOnSnapshot = vi.fn();
const mockIncrement = vi.fn((value: number) => value);
const mockArrayUnion = vi.fn((value: string) => ({ union: value }));
const mockGenerateSecureRandomString = vi.fn(() => 'ABC123');
const mockOrderBy = vi.fn(() => ({}));
const mockLimit = vi.fn(() => ({}));
const mockStartAfter = vi.fn(() => ({}));

vi.mock('firebase/firestore', () => ({
  arrayUnion: mockArrayUnion,
  collection: mockCollection,
  doc: mockDoc,
  setDoc: mockSetDoc,
  query: mockQuery,
  where: mockWhere,
  getDocs: mockGetDocs,
  updateDoc: mockUpdateDoc,
  runTransaction: mockRunTransaction,
  getDoc: mockGetDoc,
  onSnapshot: mockOnSnapshot,
  orderBy: mockOrderBy,
  limit: mockLimit,
  startAfter: mockStartAfter,
  increment: mockIncrement,
}));

vi.mock('@/lib/firebase', () => ({
  db: {},
  getSubscriptionHealthState: vi.fn(() => 'healthy'),
  handleFirebaseInternalError: vi.fn(async () => false),
  resetRecoveryTracking: vi.fn(),
}));

vi.mock('@/lib/secureRandom', () => ({
  generateSecureRandomString: mockGenerateSecureRandomString,
}));

vi.mock('@/lib/rateLimiter', () => ({
  enforceRateLimit: vi.fn(),
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@/lib/audit', () => ({
  writeAuditLog: vi.fn(),
}));

const createTransactionHarness = ({
  actorUid,
  ownerUid,
  actorRole,
}: {
  actorUid: string;
  ownerUid: string;
  actorRole: 'provider' | 'spender';
}) => {
  const firestoreTransaction = {
    get: vi.fn(),
    set: vi.fn(),
    update: vi.fn(),
  };

  const roles = {
    [ownerUid]: actorRole === 'provider' ? 'spender' : 'provider',
    [actorUid]: actorRole,
  };

  firestoreTransaction.get
    .mockResolvedValueOnce({
      exists: () => true,
      data: () => ({
        pocketId: 'pocket-1',
        userId: ownerUid,
        type: 'expense',
        category: 'Groceries',
        description: 'Milk',
        amount: 10,
        date: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
        createdAt: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
      }),
    })
    .mockResolvedValueOnce({
      exists: () => true,
      id: 'pocket-1',
      data: () => ({
        id: 'pocket-1',
        name: 'Home',
        participants: Array.from(new Set([actorUid, ownerUid])),
        roles,
        balance: 100,
        totalFunded: 100,
        totalSpent: 10,
        createdAt: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
      }),
    });

  mockRunTransaction.mockImplementationOnce(async (_db, callback) => callback(firestoreTransaction));

  return firestoreTransaction;
};

const createAddTransactionHarness = ({
  existingTransaction,
}: {
  existingTransaction?: Record<string, unknown>;
} = {}) => {
  const firestoreTransaction = {
    get: vi.fn(),
    set: vi.fn(),
    update: vi.fn(),
  };

  firestoreTransaction.get
    .mockResolvedValueOnce({
      exists: () => Boolean(existingTransaction),
      id: 'pocket-1_user-1_mutation-123',
      data: () => existingTransaction,
    })
    .mockResolvedValueOnce({
      exists: () => true,
      id: 'pocket-1',
      data: () => ({
        id: 'pocket-1',
        name: 'Home',
        participants: ['user-1'],
        roles: { 'user-1': 'spender' },
        balance: 100,
        totalFunded: 100,
        totalSpent: 0,
        createdAt: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
      }),
    });

  mockRunTransaction.mockImplementationOnce(async (_db, callback) => callback(firestoreTransaction));

  return firestoreTransaction;
};

describe('pocketService', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mockOnSnapshot.mockReturnValue(() => undefined);
  });

  it('createPocket creates pocket and persists it', async () => {
    const firestoreTransaction = {
      get: vi.fn().mockResolvedValue({ exists: () => false, data: () => undefined }),
      set: vi.fn(),
      update: vi.fn(),
    };
    mockRunTransaction.mockImplementationOnce(async (_db, callback) => callback(firestoreTransaction));
    const { createPocket } = await import('@/services/pocketService');

    const pocket = await createPocket('Family Budget', 'user-1', 'provider');
    expect(pocket.name).toBe('Family Budget');
    expect(pocket.inviteCode).toBe('ABC123');
    expect(firestoreTransaction.set).toHaveBeenCalledTimes(3);
  });

  it('createPocket retries invite code collisions', async () => {
    mockGenerateSecureRandomString
      .mockReturnValueOnce('ABC123')
      .mockReturnValueOnce('DEF456');
    const firstTransaction = {
      get: vi.fn().mockResolvedValue({ exists: () => true }),
      set: vi.fn(),
      update: vi.fn(),
    };
    const secondTransaction = {
      get: vi.fn().mockResolvedValue({ exists: () => false }),
      set: vi.fn(),
      update: vi.fn(),
    };
    mockRunTransaction
      .mockImplementationOnce(async (_db, callback) => callback(firstTransaction))
      .mockImplementationOnce(async (_db, callback) => callback(secondTransaction));
    const { createPocket } = await import('@/services/pocketService');

    const pocket = await createPocket('Family Budget', 'user-1', 'provider');

    expect(pocket.inviteCode).toBe('DEF456');
    expect(mockRunTransaction).toHaveBeenCalledTimes(2);
  });

  it('joinPocket throws invalid invite code when pocket not found', async () => {
    const firestoreTransaction = {
      get: vi.fn().mockResolvedValue({ exists: () => false, data: () => undefined }),
      set: vi.fn(),
      update: vi.fn(),
    };
    mockRunTransaction.mockImplementationOnce(async (_db, callback) => callback(firestoreTransaction));
    const { joinPocket } = await import('@/services/pocketService');

    await expect(joinPocket('BAD999', 'user-1', 'spender')).rejects.toThrow('Invalid invite code');
  });

  it('joinPocket updates membership and user profile transactionally', async () => {
    const firestoreTransaction = {
      get: vi.fn(),
      set: vi.fn(),
      update: vi.fn(),
    };
    firestoreTransaction.get
      .mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ pocketId: 'pocket-1' }),
      })
      .mockResolvedValueOnce({
        data: () => ({ pocketIds: [] }),
      });
    mockGetDoc.mockResolvedValueOnce({
      exists: () => true,
      id: 'pocket-1',
      data: () => ({
        id: 'pocket-1',
        name: 'Home',
        participants: ['provider-1', 'spender-1'],
        roles: { 'provider-1': 'provider', 'spender-1': 'spender' },
        balance: 0,
        totalFunded: 0,
        totalSpent: 0,
        createdAt: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
      })
    });
    mockRunTransaction.mockImplementationOnce(async (_db, callback) => callback(firestoreTransaction));
    const { joinPocket } = await import('@/services/pocketService');

    const pocket = await joinPocket('ABC123', 'spender-1', 'spender');

    expect(pocket.participants).toEqual(['provider-1', 'spender-1']);
    expect(firestoreTransaction.update).toHaveBeenCalledWith(
      { id: 'pocket-1' },
      expect.objectContaining({
        participants: { union: 'spender-1' },
        'roles.spender-1': 'spender',
      })
    );
    expect(firestoreTransaction.set).toHaveBeenCalledWith(
      { id: 'spender-1' },
      { pocketIds: { union: 'pocket-1' }, currentPocketId: 'pocket-1', pocketJoinCode: 'ABC123' },
      { merge: true }
    );
  });

  it('addTransaction rejects invalid amount', async () => {
    const { addTransaction } = await import('@/services/pocketService');

    await expect(
      addTransaction('pocket-1', 'user-1', 'expense', 'Food', 'Too much', -1, 'mutation-123')
    ).rejects.toThrow('Invalid transaction amount');
  });

  it('addTransaction creates a deterministic idempotent transaction', async () => {
    const firestoreTransaction = createAddTransactionHarness();
    const { addTransaction } = await import('@/services/pocketService');

    const transaction = await addTransaction(
      'pocket-1',
      'user-1',
      'expense',
      'Food',
      'Lunch',
      12,
      'mutation-123'
    );

    expect(transaction.id).toBe('pocket-1_user-1_mutation-123');
    expect(transaction.clientMutationId).toBe('mutation-123');
    expect(firestoreTransaction.set).toHaveBeenCalledTimes(1);
    expect(firestoreTransaction.update).toHaveBeenCalledTimes(1);
  });

  it('addTransaction returns an existing transaction for duplicate mutation ids without incrementing twice', async () => {
    const existingDate = new Date('2026-01-01T00:00:00.000Z');
    const firestoreTransaction = createAddTransactionHarness({
      existingTransaction: {
        pocketId: 'pocket-1',
        userId: 'user-1',
        clientMutationId: 'mutation-123',
        mutationKey: 'pocket-1_user-1_mutation-123',
        type: 'expense',
        category: 'Food',
        description: 'Lunch',
        amount: 12,
        date: { toDate: () => existingDate },
        createdAt: { toDate: () => existingDate },
      },
    });
    const { addTransaction } = await import('@/services/pocketService');

    const transaction = await addTransaction(
      'pocket-1',
      'user-1',
      'expense',
      'Food',
      'Lunch',
      12,
      'mutation-123'
    );

    expect(transaction.id).toBe('pocket-1_user-1_mutation-123');
    expect(firestoreTransaction.set).not.toHaveBeenCalled();
    expect(firestoreTransaction.update).not.toHaveBeenCalled();
  });

  it.each(['provider', 'spender'] as const)('lets a %s edit a partner entry and preserves its attribution and dates', async actorRole => {
    const firestoreTransaction = createTransactionHarness({
      actorUid: 'member',
      ownerUid: 'partner',
      actorRole,
    });
    const { updateTransaction } = await import('@/services/pocketService');

    await updateTransaction('tx-1', 'member', {
      type: 'expense',
      category: 'Groceries',
      description: 'Updated milk',
      amount: 12,
    });

    const transactionUpdate = firestoreTransaction.update.mock.calls[0][1];
    expect(transactionUpdate).toMatchObject({
      type: 'expense',
      category: 'Groceries',
      description: 'Updated milk',
      amount: 12,
    });
    expect(transactionUpdate.updatedAt).toBeInstanceOf(Date);
    expect(transactionUpdate).not.toHaveProperty('userId');
    expect(transactionUpdate).not.toHaveProperty('date');
    expect(transactionUpdate).not.toHaveProperty('createdAt');
  });

  it('allows a spender to update their own transaction', async () => {
    const firestoreTransaction = createTransactionHarness({
      actorUid: 'spender-1',
      ownerUid: 'spender-1',
      actorRole: 'spender',
    });
    const { updateTransaction } = await import('@/services/pocketService');

    await updateTransaction('tx-1', 'spender-1', {
      type: 'expense',
      category: 'Groceries',
      description: 'Own update',
      amount: 9,
    });

    expect(firestoreTransaction.update).toHaveBeenCalled();
  });

  it('prevents a nonmember from updating a pocket transaction', async () => {
    const firestoreTransaction = createTransactionHarness({
      actorUid: 'spender-2',
      ownerUid: 'spender-1',
      actorRole: 'spender',
    });
    const { updateTransaction } = await import('@/services/pocketService');

    await expect(updateTransaction('tx-1', 'nonmember', {
      type: 'expense',
      category: 'Groceries',
      description: 'Unauthorized update',
      amount: 9,
    })).rejects.toThrow('You are not authorized to modify this transaction');

    expect(firestoreTransaction.update).not.toHaveBeenCalled();
  });

  it.each(['provider', 'spender'] as const)('lets a %s delete a partner entry and records who deleted it', async actorRole => {
    const firestoreTransaction = createTransactionHarness({
      actorUid: 'member',
      ownerUid: 'partner',
      actorRole,
    });
    const { deleteTransaction } = await import('@/services/pocketService');

    await deleteTransaction('tx-1', 'member');

    const transactionUpdate = firestoreTransaction.update.mock.calls[0][1];
    expect(transactionUpdate).toMatchObject({
      deleted: true,
      deletedBy: 'member',
    });
    expect(transactionUpdate.deletedAt).toBeInstanceOf(Date);
  });

  it('allows a spender to delete their own transaction', async () => {
    const firestoreTransaction = createTransactionHarness({
      actorUid: 'spender-1',
      ownerUid: 'spender-1',
      actorRole: 'spender',
    });
    const { deleteTransaction } = await import('@/services/pocketService');

    await deleteTransaction('tx-1', 'spender-1');

    const transactionUpdate = firestoreTransaction.update.mock.calls[0][1];
    expect(transactionUpdate).toMatchObject({
      deleted: true,
      deletedBy: 'spender-1',
    });
  });

  it('deleteTransaction treats an already deleted transaction as a successful retry', async () => {
    const firestoreTransaction = {
      get: vi.fn().mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ deleted: true }),
      }),
      set: vi.fn(),
      update: vi.fn(),
    };
    mockRunTransaction.mockImplementationOnce(async (_db, callback) => callback(firestoreTransaction));
    const { deleteTransaction } = await import('@/services/pocketService');

    await expect(deleteTransaction('tx-1', 'spender-1')).resolves.toBeUndefined();
    expect(firestoreTransaction.update).not.toHaveBeenCalled();
  });

  it('deletePocket treats an already deleted pocket as a successful retry', async () => {
    mockGetDoc.mockResolvedValueOnce({
      exists: () => true,
      id: 'pocket-1',
      data: () => ({
        id: 'pocket-1',
        name: 'Home',
        participants: ['provider-1'],
        roles: { 'provider-1': 'provider' },
        deleted: true,
        balance: 0,
        totalFunded: 0,
        totalSpent: 0,
        createdAt: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
      }),
    });
    const { deletePocket } = await import('@/services/pocketService');

    await expect(deletePocket('pocket-1', 'provider-1')).resolves.toBeUndefined();
    expect(mockUpdateDoc).not.toHaveBeenCalled();
  });

  it('fetchTransactionsPage preserves cursor pagination and bounded page size', async () => {
    const firstDoc = {
      id: 'tx-1',
      data: () => ({
        pocketId: 'pocket-1',
        userId: 'user-1',
        type: 'expense',
        category: 'Food',
        description: 'Lunch',
        amount: 12,
        date: { toDate: () => new Date('2026-01-02T00:00:00.000Z') },
        createdAt: { toDate: () => new Date('2026-01-02T00:00:00.000Z') },
      }),
    };
    const secondDoc = {
      id: 'tx-2',
      data: () => ({
        pocketId: 'pocket-1',
        userId: 'user-1',
        type: 'fund',
        category: '',
        description: 'Paycheck',
        amount: 100,
        date: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
        createdAt: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
      }),
    };
    const cursor = { id: 'previous' };
    mockGetDocs.mockResolvedValueOnce({ docs: [firstDoc, secondDoc], size: 2 });
    const { fetchTransactionsPage } = await import('@/services/pocketService');

    const page = await fetchTransactionsPage('pocket-1', 2, cursor as never);

    expect(page.transactions.map(tx => tx.id)).toEqual(['tx-1', 'tx-2']);
    expect(page.cursor).toBe(secondDoc);
    expect(page.hasMore).toBe(true);
    expect(mockOrderBy).toHaveBeenCalledWith('date', 'desc');
    expect(mockLimit).toHaveBeenCalledWith(2);
    expect(mockStartAfter).toHaveBeenCalledWith(cursor);
  });

  it('fetchTransactionsPage returns a safe error when the required index is missing', async () => {
    mockGetDocs.mockRejectedValueOnce(Object.assign(new Error('The query requires an index'), {
      code: 'failed-precondition',
    }));
    const { fetchTransactionsPage } = await import('@/services/pocketService');

    await expect(fetchTransactionsPage('pocket-1')).rejects.toThrow('needs a Firestore index');
    expect(mockGetDocs).toHaveBeenCalledTimes(1);
  });

  it('subscribeToTransactions limits dashboard real-time reads', async () => {
    const { subscribeToTransactions } = await import('@/services/pocketService');

    const unsubscribe = subscribeToTransactions('pocket-1', vi.fn());

    expect(mockWhere).toHaveBeenCalledWith('pocketId', '==', 'pocket-1');
    expect(mockOrderBy).toHaveBeenCalledWith('date', 'desc');
    expect(mockLimit).toHaveBeenCalledWith(50);
    unsubscribe();
  });

  it('rejects a stale role when deleting a pocket after leaving', async () => {
    const transaction = {
      get: vi.fn().mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ participants: ['other'], roles: { former: 'spender' } }),
      }),
      set: vi.fn(), update: vi.fn(),
    };
    mockRunTransaction.mockImplementationOnce(async (_db, callback) => callback(transaction));
    const { deletePocket } = await import('@/services/pocketService');
    await expect(deletePocket('pocket-1', 'former')).rejects.toThrow('Only pocket members');
    expect(transaction.update).not.toHaveBeenCalled();
    expect(transaction.set).not.toHaveBeenCalled();
  });

  it.each(['provider-1', 'spender-1'])('allows %s to soft-delete a shared pocket and only updates their own profile', async actor => {
    const firestoreTransaction = { get: vi.fn(), update: vi.fn(), set: vi.fn() };
    firestoreTransaction.get.mockResolvedValueOnce({
      exists: () => true,
      id: 'pocket-1',
      data: () => ({
        id: 'pocket-1',
        name: 'Home',
        participants: ['provider-1', 'spender-1'],
        roles: { 'provider-1': 'provider', 'spender-1': 'spender' },
        balance: 0,
        totalFunded: 0,
        totalSpent: 0,
        createdAt: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
      }),
    }).mockResolvedValueOnce({ data: () => ({ pocketIds: ['pocket-1'], currentPocketId: 'pocket-1' }) });
    mockRunTransaction.mockImplementationOnce(async (_db, callback) => callback(firestoreTransaction));
    const { deletePocket } = await import('@/services/pocketService');

    await deletePocket('pocket-1', actor);

    expect(mockGetDocs).not.toHaveBeenCalled();
    expect(firestoreTransaction.update).toHaveBeenCalledWith(
      { id: 'pocket-1' },
      { deleted: true, deletedBy: actor, deletedAt: expect.any(Date) }
    );
    expect(firestoreTransaction.set).toHaveBeenCalledTimes(1);
    expect(firestoreTransaction.set).toHaveBeenCalledWith(
      { id: actor },
      { pocketIds: [], currentPocketId: null },
      { merge: true },
    );
  });
});
