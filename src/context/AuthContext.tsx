import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ADMIN_BOOTSTRAP_EMAIL, auth, db } from '../services/firebase';
import { ensureUserProfile } from '../services/firestoreService';

export interface RegisterResult {
  verificationEmailSent: boolean;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    firstName: string,
    lastName: string,
    email: string,
    password: string
  ) => Promise<RegisterResult>;
  resetPassword: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  refreshCurrentUser: () => Promise<boolean>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function resolveAdminStatus(currentUser: User | null): Promise<boolean> {
  if (!currentUser) return false;
  if (
    currentUser.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase() &&
    currentUser.emailVerified
  ) {
    return true;
  }
  try {
    const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      const adminFlag = await resolveAdminStatus(currentUser);
      setIsAdmin(adminFlag);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    await ensureUserProfile({
      uid: cred.user.uid,
      displayName: cred.user.displayName || 'Kovan & Öz Müşterisi',
      email: cred.user.email || '',
      phone: cred.user.phoneNumber || '',
    }).catch(() => {});
  };

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await ensureUserProfile({
      uid: cred.user.uid,
      displayName: cred.user.displayName || email.trim().split('@')[0] || 'Müşteri',
      email: cred.user.email || email.trim(),
    }).catch(() => {});
  };

  const registerWithEmail = async (
    firstName: string,
    lastName: string,
    email: string,
    password: string
  ): Promise<RegisterResult> => {
    const normalizedEmail = email.trim();
    const fullName = `${firstName.trim()} ${lastName.trim()}`.replace(/\s+/g, ' ').trim();
    const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);

    if (fullName) {
      await updateProfile(cred.user, { displayName: fullName }).catch(() => {});
    }

    await ensureUserProfile({
      uid: cred.user.uid,
      displayName: fullName || 'Müşteri',
      email: cred.user.email || normalizedEmail,
    }).catch(() => {});

    let verificationEmailSent = false;
    try {
      await sendEmailVerification(cred.user);
      verificationEmailSent = true;
    } catch {
      verificationEmailSent = false;
    }

    // Reflect updated displayName immediately in context state
    setUser(auth.currentUser);
    return { verificationEmailSent };
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const sendVerificationEmail = async () => {
    if (!auth.currentUser) {
      throw new Error('auth/requires-recent-login');
    }
    await sendEmailVerification(auth.currentUser);
  };

  const refreshCurrentUser = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    const adminFlag = await resolveAdminStatus(refreshed);
    setIsAdmin(adminFlag);
    return Boolean(refreshed?.emailVerified);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resetPassword,
        sendVerificationEmail,
        refreshCurrentUser,
        signOut,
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
