import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import type { UserProfile } from '../types/academy';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  isInstructor: boolean;
  isApprovedStudent: boolean;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateLocalProfileFields: (fields: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'bio'>>) => Promise<void>;
  markEnrolmentPending: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isInstructor, setIsInstructor] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const loadProfileAndRoles = useCallback(async (firebaseUser: User) => {
    const userPath = `users/${firebaseUser.uid}`;
    try {
      const adminEmailMatch =
        firebaseUser.emailVerified &&
        firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      let hasAdminGrant = adminEmailMatch;
      let hasInstructorGrant = adminEmailMatch;

      if (!hasAdminGrant) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          if (adminSnap.exists()) {
            hasAdminGrant = true;
            hasInstructorGrant = true;
          }
        } catch {
          // Non-admins may not have read grant; safe to keep false
        }
      }

      if (!hasInstructorGrant) {
        try {
          const instSnap = await getDoc(doc(db, 'instructors', firebaseUser.uid));
          if (instSnap.exists()) {
            hasInstructorGrant = true;
          }
        } catch {
          // Safe fallback
        }
      }

      setIsAdmin(hasAdminGrant);
      setIsInstructor(hasInstructorGrant);

      const userRef = doc(db, 'users', firebaseUser.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const displayName = (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Student').slice(0, 120);
        const email = (firebaseUser.email || '').slice(0, 200);
        const photoUrl = (firebaseUser.photoURL || '').slice(0, 500);
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          displayName,
          email,
          role: 'student',
          enrolmentStatus: hasAdminGrant ? 'approved' : 'none',
          enrolledCourseIds: hasAdminGrant ? ['fl-studio-production', 'music-business'] : [],
          photoUrl,
          phone: '',
          bio: '',
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(newProfile);
      }
      setAuthError(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await loadProfileAndRoles(firebaseUser);
        } catch (err) {
          console.error(err);
          setAuthError('Unable to load your academy profile right now. Please try again.');
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
        setIsInstructor(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadProfileAndRoles]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        await loadProfileAndRoles(result.user);
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in was cancelled before finishing.');
      } else if (msg.includes('unauthorized-domain')) {
        setAuthError('This domain is not yet authorised for Google Sign-In in Firebase.');
      } else {
        setAuthError('Could not complete Google Sign-In. Please try again.');
      }
      return false;
    } finally {
      setSigningIn(false);
    }
  }, [loadProfileAndRoles]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    setIsInstructor(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadProfileAndRoles(auth.currentUser);
    }
  }, [loadProfileAndRoles]);

  const updateLocalProfileFields = useCallback(
    async (fields: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'bio'>>) => {
      if (!user) return;
      const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (typeof fields.displayName === 'string') {
        clean.displayName = fields.displayName.trim().slice(0, 120) || profile?.displayName || 'Student';
      }
      if (typeof fields.phone === 'string') {
        clean.phone = fields.phone.trim().slice(0, 40);
      }
      if (typeof fields.bio === 'string') {
        clean.bio = fields.bio.trim().slice(0, 600);
      }
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), clean);
        setProfile((prev) => (prev ? { ...prev, ...fields } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, profile?.displayName]
  );

  const markEnrolmentPending = useCallback(async () => {
    if (!user || !profile || profile.enrolmentStatus !== 'none') return;
    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        enrolmentStatus: 'pending',
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => (prev ? { ...prev, enrolmentStatus: 'pending' } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }, [user, profile]);

  const isApprovedStudent = isAdmin || isInstructor || profile?.enrolmentStatus === 'approved';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        isInstructor,
        isApprovedStudent,
        authError,
        signingIn,
        signInWithGoogle,
        signOutUser,
        refreshProfile,
        updateLocalProfileFields,
        markEnrolmentPending,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
