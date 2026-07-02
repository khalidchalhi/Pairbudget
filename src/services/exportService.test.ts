import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockDoc = vi.fn((_db: unknown, collectionName: string, id: string) => ({ collectionName, id }));
const mockCollection = vi.fn((_db: unknown, collectionName: string) => ({ collectionName }));
const mockGetDoc = vi.fn();
const mockGetDocs = vi.fn();
const mockQuery = vi.fn((...args: unknown[]) => ({ args }));
const mockWhere = vi.fn((field: string, operator: string, value: string) => ({ field, operator, value }));
const mockOrderBy = vi.fn((field: string, direction: string) => ({ field, direction }));
const mockLimit = vi.fn((value: number) => ({ value }));
const mockZipFile = vi.fn();
const mockGenerateAsync = vi.fn();

vi.mock('firebase/firestore', () => ({
  collection: mockCollection,
  doc: mockDoc,
  getDoc: mockGetDoc,
  getDocs: mockGetDocs,
  query: mockQuery,
  where: mockWhere,
  orderBy: mockOrderBy,
  limit: mockLimit,
}));

vi.mock('@/lib/firebase', () => ({
  db: {},
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    error: vi.fn(),
  },
}));

vi.mock('jszip', () => ({
  default: vi.fn().mockImplementation(function MockJSZip() {
    return {
    file: mockZipFile,
    generateAsync: mockGenerateAsync,
    };
  }),
}));

describe('exportService', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        uid: 'user-1',
        name: 'Alex',
        email: 'alex@example.com',
        pocketIds: ['pocket-1'],
        createdAt: { toDate: () => new Date('2026-01-01T00:00:00.000Z') },
      }),
    });

    mockGetDocs.mockResolvedValue({
      docs: [
        {
          id: 'tx-1',
          data: () => ({
            pocketId: 'pocket-1',
            userId: 'user-1',
            type: 'expense',
            category: 'Groceries',
            description: 'Milk',
            amount: 12,
            date: { toDate: () => new Date('2026-01-02T00:00:00.000Z') },
            createdAt: { toDate: () => new Date('2026-01-02T00:00:00.000Z') },
            updatedAt: { toDate: () => new Date('2026-01-03T00:00:00.000Z') },
          }),
        },
      ],
    });

    mockGenerateAsync.mockResolvedValue(new Blob(['zip']));

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:pairbudget-export'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  });

  it('exports the current user profile and transactions created by that user', async () => {
    const { exportUserData } = await import('@/services/exportService');

    await exportUserData('user-1');

    expect(mockDoc).toHaveBeenCalledWith({}, 'users', 'user-1');
    expect(mockWhere).toHaveBeenCalledWith('userId', '==', 'user-1');
    expect(mockOrderBy).toHaveBeenCalledWith('createdAt', 'desc');
    expect(mockLimit).toHaveBeenCalledWith(501);
    expect(mockZipFile).toHaveBeenCalledWith('profile.json', expect.stringContaining('"uid": "user-1"'));
    expect(mockZipFile).toHaveBeenCalledWith('transactions.csv', expect.stringContaining('tx-1'));
    expect(mockZipFile).toHaveBeenCalledWith('transactions.csv', expect.stringContaining('updatedAt'));
    expect(mockGenerateAsync).toHaveBeenCalledWith({ type: 'blob' });
  });

  it('refuses exports above the MVP row cap', async () => {
    mockGetDocs.mockResolvedValueOnce({
      docs: Array.from({ length: 501 }, (_, index) => ({
        id: `tx-${index}`,
        data: () => ({}),
      })),
    });
    const { exportUserData } = await import('@/services/exportService');

    await expect(exportUserData('user-1')).rejects.toThrow('Export is limited to 500 transactions');
    expect(mockZipFile).not.toHaveBeenCalled();
  });
});
