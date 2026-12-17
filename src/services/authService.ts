import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  signOut as firebaseSignOut,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { PublicUser, User } from '@/types';
import { enforceRateLimit } from '@/lib/rateLimiter';
import { logger } from '@/lib/logger';
import { writeAuditLog } from '@/lib/audit';
import { eraseOwnedTransaction, leavePocket } from '@/services/pocketService';

const SIGN_UP_RATE_LIMIT_ERROR = 'Too many sign up attempts. Please wait and try again.';
const SIGN_UP_GENERIC_ERROR = 'Unable to complete signup. Please try again later.';

const buildPublicUserProfile = (uid: string, name: string): PublicUser => ({
  uid,
  name,
});

const getErrorCode = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code?: unknown }).code ?? '')
    : '';

let pendingRegistration: Promise<{ user: NonNullable<typeof auth.currentUser>; userProfile: User }> | undefined;

export const waitForProfileRegistration = () => pendingRegistration?.catch(() => undefined);

export const signUp = async (email: string, password: string, name: string, preferredLanguage = 'en') => {
  const address = email.trim();
  const displayName = name.trim();
  enforceRateLimit({
    key: 'sign-up:' + address.toLowerCase(),
    windowMs: 60_000,
    maxRequests: 3,
    errorMessage: SIGN_UP_RATE_LIMIT_ERROR,
  });

  const registration = (async () => {
    const { user } = await createUserWithEmailAndPassword(auth, address, password);
    const userProfile: User = {
      uid: user.uid,
      name: displayName,
      email: address,
      pocketIds: [],
      preferredLanguage,
      preferredCurrency: 'MAD',
      createdAt: new Date(),
    };
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'users', user.uid), userProfile);
      batch.set(doc(db, 'publicUsers', user.uid), buildPublicUserProfile(user.uid, displayName));
      await batch.commit();
    } catch (error) {
      logger.error('Profile creation failed during registration', { error });
      await user.delete().catch(cleanupError => logger.warn('Registration rollback failed', { error: cleanupError }));
      throw new Error(SIGN_UP_GENERIC_ERROR);
    }

    // The persisted profile is the source of truth for the display name.
    await updateProfile(user, { displayName }).catch(error => logger.warn('Auth display name update failed', { error }));
    return { user, userProfile };
  })();
  pendingRegistration = registration;
  try {
    return await registration;
  } finally {
    if (pendingRegistration === registration) pendingRegistration = undefined;
  }
};

/**
 * Signs in an existing user with email/password credentials.
 */
export const signIn = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

/**
 * Signs out the current user session.
 */
export const signOut = async () => {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    throw error;
  }
};

/**
 * Fetches a single user profile by UID.
 */
export const getUserProfile = async (uid: string): Promise<User | null> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      const data = userDoc.data();
      return {
        ...data,
        createdAt: data.createdAt?.toDate?.() ?? new Date(),
      } as User;
    }
    
    // User document doesn't exist in Firestore
    logger.warn('User profile not found for the requested user.', { context: { uid } });
    return null;
  } catch (error: unknown) {
    logger.error('Error fetching user profile', { error, context: { uid } });
    
    // Check if it's a network error or permission error
    const firebaseError = error as { code?: string };
    if (firebaseError.code === 'unavailable' || firebaseError.code === 'permission-denied') {
      logger.error('Network or permission error when fetching user profile', { error, context: { uid } });
      throw error;
    }
    
    return null;
  }
};

/**
 * Fetches public display profiles using chunked `in` queries.
 */
export const getUserProfilesBatch = async (uids: string[]): Promise<Record<string, PublicUser>> => {
  const uniqueUids = Array.from(new Set(uids.filter(Boolean)));
  if (uniqueUids.length === 0) {
    return {};
  }

  const results: Record<string, PublicUser> = {};

  await Promise.all(uniqueUids.map(async (uid) => {
    try {
      const publicUserDoc = await getDoc(doc(db, 'publicUsers', uid));
      if (!publicUserDoc.exists()) {
        return;
      }

      const data = publicUserDoc.data();
      results[uid] = {
        uid: typeof data.uid === 'string' ? data.uid : uid,
        name: typeof data.name === 'string' ? data.name : 'Unknown User',
      };
    } catch (error) {
      const code = getErrorCode(error);
      if (code === 'permission-denied') {
        logger.debug('Public display profile read denied; falling back to local labels.', { context: { uid } });
      } else {
        logger.warn('Unable to read public display profile; falling back to local labels.', { error, context: { uid } });
      }
    }
  }));

  const currentUid = auth.currentUser?.uid;
  if (currentUid && uniqueUids.includes(currentUid) && !results[currentUid]) {
    try {
      const ownProfileDoc = await getDoc(doc(db, 'users', currentUid));
      if (ownProfileDoc.exists()) {
        const ownData = ownProfileDoc.data();
        const ownName =
          typeof ownData.name === 'string' && ownData.name.trim().length > 0
            ? ownData.name
            : auth.currentUser?.displayName || 'Unknown User';

        const publicProfile = buildPublicUserProfile(currentUid, ownName);
        results[currentUid] = publicProfile;

        await setDoc(doc(db, 'publicUsers', currentUid), publicProfile, { merge: true });
      }
    } catch (error) {
      logger.warn('Unable to backfill current public display profile', { error, context: { uid: currentUid } });
    }
  }

  return results;
};

/**
 * Partially updates user profile fields and removes fields passed as `undefined`.
 */
export const updateUserProfile = async (uid: string, updates: Partial<User>) => {
  try {
    // Filter out undefined values and handle special cases
    const cleanUpdates: Record<string, unknown> = {};
    
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined) {
        // For undefined values, use deleteField to remove the field
        cleanUpdates[key] = deleteField();
      } else {
        cleanUpdates[key] = value;
      }
    }
    
    await setDoc(doc(db, 'users', uid), cleanUpdates, { merge: true });

    if (typeof updates.name === 'string') {
      await setDoc(doc(db, 'publicUsers', uid), buildPublicUserProfile(uid, updates.name), { merge: true });
    }
  } catch (error) {
    throw error;
  }
};

/**
 * Adds a pocket membership to the user profile if it is not already present.
 */
export const addPocketToUser = async (uid: string, pocketId: string) => {
  try {
    const userProfile = await getUserProfile(uid);
    if (!userProfile) {
      throw new Error('User profile not found');
    }

    const currentPocketIds = userProfile.pocketIds || [];
    if (!currentPocketIds.includes(pocketId)) {
      const updatedPocketIds = [...currentPocketIds, pocketId];
      await updateUserProfile(uid, { 
        pocketIds: updatedPocketIds,
        currentPocketId: pocketId // Set as current pocket
      });
    }
  } catch (error) {
    throw error;
  }
};

/**
 * Removes a pocket membership from the user profile and updates current pocket fallback.
 */
export const removePocketFromUser = async (uid: string, pocketId: string) => {
  try {
    const userProfile = await getUserProfile(uid);
    if (!userProfile) {
      throw new Error('User profile not found');
    }

    const currentPocketIds = userProfile.pocketIds || [];
    const updatedPocketIds = currentPocketIds.filter(id => id !== pocketId);
    
    const updates: Partial<User> = { pocketIds: updatedPocketIds };
    
    // If the removed pocket was the current one, clear current pocket or set to another
    if (userProfile.currentPocketId === pocketId) {
      updates.currentPocketId = updatedPocketIds.length > 0 ? updatedPocketIds[0] : undefined;
    }
    
    await updateUserProfile(uid, updates);
  } catch (error) {
    throw error;
  }
};

/**
 * Creates a missing Firestore profile for an existing Firebase Auth user.
 */
export const createMissingUserProfile = async (uid: string, email: string, name: string, preferredLanguage = 'en') =>
  runTransaction(db, async (transaction): Promise<User> => {
    const reference = doc(db, 'users', uid);
    const existing = await transaction.get(reference);
    if (existing.exists()) {
      const data = existing.data();
      return { ...data, createdAt: data.createdAt?.toDate?.() ?? new Date() } as User;
    }

    const userProfile: User = {
      uid,
      name,
      email,
      pocketIds: [],
      preferredLanguage,
      preferredCurrency: 'MAD',
      createdAt: new Date(),
    };
    transaction.set(reference, userProfile);
    transaction.set(doc(db, 'publicUsers', uid), buildPublicUserProfile(uid, name));
    return userProfile;
  });

/**
 * Deletes the currently authenticated user account and cascades cleanup of related data.
 */
export const deleteUserAccountAndData = async (password: string): Promise<void> => {
  const currentUser = auth.currentUser;

  if (!currentUser?.email) {
    throw new Error('You must be signed in to delete your account.');
  }

  const userUid = currentUser.uid;

  await reauthenticateWithCredential(currentUser, EmailAuthProvider.credential(currentUser.email, password));
  try {
    const ownedTransactions = query(collection(db, 'transactions'), where('userId', '==', userUid), limit(100));
    while (true) {
      const snapshot = await getDocs(ownedTransactions);
      for (const entry of snapshot.docs) {
        await eraseOwnedTransaction(entry.id, userUid);
      }
      if (snapshot.size < 100) break;
    }

    const userProfile = await getUserProfile(userUid);
    for (const pocketId of userProfile?.pocketIds ?? []) {
      try {
        await leavePocket(pocketId, userUid);
      } catch (error) {
        // Old profiles can retain a reference to a pocket that no longer exists or is inaccessible.
        try {
          const snapshot = await getDoc(doc(db, 'pockets', pocketId));
          if (snapshot.exists()) throw error;
        } catch (readError) {
          if (getErrorCode(readError) !== 'permission-denied') throw error;
        }
      }
    }

    // A retry can resume after any already-deleted transactions or pockets.
    await Promise.all([
      deleteDoc(doc(db, 'users', userUid)),
      deleteDoc(doc(db, 'publicUsers', userUid)),
    ]);
    await writeAuditLog({
      actorUid: userUid,
      action: 'account.delete',
      targetId: userUid,
      targetType: 'user',
    });
  } catch (error) {
    logger.error('Error deleting user data', { error, context: { userUid } });
    throw new Error('Unable to delete account data at this time. Please try again later.');
  }

  try {
    await currentUser.delete();
  } catch (error) {
    logger.error('Error deleting Firebase Auth user', { error, context: { userUid } });
    const firebaseError = error as { code?: string };

    if (firebaseError.code === 'auth/requires-recent-login') {
      throw new Error('Please reauthenticate before deleting your account.');
    }

    throw new Error('Account data removed, but the authentication record could not be deleted. Please contact support.');
  }
}; 
