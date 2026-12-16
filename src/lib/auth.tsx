/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider, MEMBER_EMAIL } from './firebase';

export type Role = 'member' | 'admin' | 'owner' | 'denied';

interface AuthState {
  user: User | null;
  role: Role | null;
  loading: boolean;
  signInMember: (password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export const emailKey = (email: string) => email.trim().toLowerCase();

async function resolveRole(user: User): Promise<Role> {
  const email = (user.email || '').toLowerCase();
  if (email && email === MEMBER_EMAIL.toLowerCase()) return 'member';
  // Owner and admins need a verified email (Google sign-in), as in firestore.rules.
  if (!email || !user.emailVerified) return 'denied';
  // The owner is marked by the `owner` custom claim, not a hard-coded email.
  try {
    const { claims } = await user.getIdTokenResult();
    if (claims.owner === true) return 'owner';
  } catch {
    /* fall through to the admin check */
  }
  // Google user — only pre-added (allowlisted) emails may log in.
  try {
    const snap = await getDoc(doc(db, 'admins', emailKey(email)));
    if (snap.exists() && snap.data().approved === true) return 'admin';
  } catch {
    /* fall through to denied */
  }
  return 'denied';
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        setRole(await resolveRole(u));
      } else {
        setRole(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const signInMember = async (password: string) => {
    await signInWithEmailAndPassword(auth, MEMBER_EMAIL, password);
  };
  const signInGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };
  const signOutUser = async () => {
    await fbSignOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, signInMember, signInGoogle, signOutUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export const canEdit = (role: Role | null) => role === 'admin' || role === 'owner';
