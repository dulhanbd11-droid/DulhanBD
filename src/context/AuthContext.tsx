import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  sendEmailVerification,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import toast from 'react-hot-toast';

export const ADMIN_EMAILS = ['dulhanbd11@gmail.com', 'abirmohsin02@gmail.com'];

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo = logFirestoreError(error, operationType, path);
  throw new Error(JSON.stringify(errInfo));
}

interface UserData {
  id: string;
  email: string;
  role: 'customer' | 'admin';
  name: string;
  phone: string;
  address: string;
}

export interface GoogleLoginResult {
  success: boolean;
  errorCode?: string;
  errorMessage?: string;
}

interface AuthContextType {
  user: FirebaseUser | null;
  userId: string | null;
  userData: UserData | null;
  loading: boolean;
  googleAuthLoading: boolean;
  isAdmin: boolean;
  needsEmailVerification: boolean;
  loginWithGoogle: () => Promise<GoogleLoginResult>;
  logout: () => Promise<void>;
  ensureUserRecord: () => Promise<UserData | null>;
  sendVerificationEmail: () => Promise<boolean>;
  refreshAuthStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userId: null,
  userData: null,
  loading: true,
  googleAuthLoading: false,
  isAdmin: false,
  needsEmailVerification: false,
  loginWithGoogle: async () => ({ success: false }),
  logout: async () => {},
  ensureUserRecord: async () => null,
  sendVerificationEmail: async () => false,
  refreshAuthStatus: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleAuthLoading, setGoogleAuthLoading] = useState(false);

  // Prevents overlapping signInWithPopup calls which cause auth/cancelled-popup-request
  const popupLockRef = useRef<Promise<GoogleLoginResult> | null>(null);

  const userId = user?.uid || null;

  const logout = async () => {
    try {
      await signOut(auth);
      setUserData(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const loginWithGoogle = async (): Promise<GoogleLoginResult> => {
    if (popupLockRef.current) {
      return popupLockRef.current;
    }

    const runPopup = async (): Promise<GoogleLoginResult> => {
      setGoogleAuthLoading(true);
      try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        await signInWithPopup(auth, provider);
        return { success: true };
      } catch (error: any) {
        const code = error?.code || '';
        if (code === 'auth/cancelled-popup-request') {
          // Benign cancellation when a popup request supersedes or closes early
          return {
            success: false,
            errorCode: code,
            errorMessage: 'লগইন পপআপ বাতিল হয়েছে। অনুগ্রহ করে আবার ক্লিক করুন।',
          };
        }
        if (code === 'auth/popup-closed-by-user') {
          const msg = 'Google সাইন-ইন পপআপটি সম্পূর্ণ না করেই বন্ধ করা হয়েছে।';
          toast(msg, { icon: 'ℹ️' });
          return { success: false, errorCode: code, errorMessage: msg };
        }
        if (code === 'auth/popup-blocked') {
          const msg =
            'ব্রাউজার থেকে পপআপ ব্লক করা হয়েছে। অনুগ্রহ করে এই সাইটের জন্য পপআপ Allow করুন অথবা ইমেইল-পাসওয়ার্ড দিয়ে লগইন করুন।';
          toast.error(msg);
          return { success: false, errorCode: code, errorMessage: msg };
        }
        if (code === 'auth/unauthorized-domain') {
          const msg =
            'এই ডোমেইনটি Firebase Authorized Domains-এ যুক্ত নেই। Firebase Console > Authentication > Settings > Authorized domains-এ এই URL টি যোগ করুন অথবা ইমেইল-পাসওয়ার্ড দিয়ে লগইন করুন।';
          toast.error(msg, { duration: 6000 });
          return { success: false, errorCode: code, errorMessage: msg };
        }

        console.error('Google login error:', error);
        const fallbackMsg = 'Google লগইন ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
        toast.error(fallbackMsg);
        return { success: false, errorCode: code, errorMessage: error?.message || fallbackMsg };
      } finally {
        setGoogleAuthLoading(false);
        popupLockRef.current = null;
      }
    };

    const promise = runPopup();
    popupLockRef.current = promise;
    return promise;
  };

  const fetchUserData = async (
    uid: string,
    email: string,
    name: string,
    emailVerified: boolean
  ): Promise<UserData | null> => {
    const userRef = doc(db, 'users', uid);
    const canProvisionAdminRole = emailVerified && isAdminEmail(email);

    try {
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        const data = userDoc.data();
        // If user just verified an admin email and doc still says customer, upgrade role in Firestore
        if (canProvisionAdminRole && data.role !== 'admin') {
          try {
            await setDoc(userRef, { role: 'admin' }, { merge: true });
            const upgraded = { ...data, id: uid, role: 'admin' } as UserData;
            setUserData(upgraded);
            return upgraded;
          } catch (upgradeErr) {
            console.warn('Could not auto-upgrade admin role doc:', upgradeErr);
          }
        }
        const fullData = { ...data, id: uid } as UserData;
        setUserData(fullData);
        return fullData;
      }

      // Only write role: 'admin' when email_verified == true (matching firestore.rules!)
      const newUser: UserData = {
        id: uid,
        email,
        name: name || 'User',
        role: canProvisionAdminRole ? 'admin' : 'customer',
        phone: '',
        address: '',
      };

      await setDoc(userRef, {
        ...newUser,
        createdAt: serverTimestamp(),
      });

      setUserData(newUser);
      return newUser;
    } catch (error) {
      logFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      const fallback: UserData = {
        id: uid,
        email,
        name: name || 'User',
        role: canProvisionAdminRole ? 'admin' : 'customer',
        phone: '',
        address: '',
      };
      setUserData(fallback);
      return fallback;
    }
  };

  const ensureUserRecord = async (): Promise<UserData | null> => {
    if (userData) return userData;
    if (!user) return null;
    return await fetchUserData(
      user.uid,
      user.email || '',
      user.displayName || '',
      user.emailVerified
    );
  };

  const sendVerificationEmail = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    try {
      await sendEmailVerification(auth.currentUser);
      toast.success('ভেরিফিকেশন ইমেইল পাঠানো হয়েছে! আপনার ইনবক্স/স্প্যাম চেক করুন।');
      return true;
    } catch (error: any) {
      console.error('Verification email error:', error);
      toast.error('ভেরিফিকেশন ইমেইল পাঠানো যায়নি: ' + (error?.message || 'Error'));
      return false;
    }
  };

  const refreshAuthStatus = async (): Promise<void> => {
    if (!auth.currentUser) return;
    try {
      await auth.currentUser.reload();
      const refreshed = auth.currentUser;
      setUser({ ...refreshed } as FirebaseUser);
      await fetchUserData(
        refreshed.uid,
        refreshed.email || '',
        refreshed.displayName || '',
        refreshed.emailVerified
      );
      if (refreshed.emailVerified) {
        toast.success('ইমেইল ভেরিফিকেশন সম্পন্ন হয়েছে!');
      } else {
        toast('এখনও ইমেইল ভেরিফাই হয়নি। ইনবক্সের লিংকে ক্লিক করে আবার চেক করুন।', { icon: '⏳' });
      }
    } catch (error) {
      console.error('Refresh auth error:', error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await fetchUserData(
          firebaseUser.uid,
          firebaseUser.email || '',
          firebaseUser.displayName || '',
          firebaseUser.emailVerified
        );
      } else {
        setUserData(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const hasVerifiedAdminEmail = Boolean(user?.emailVerified) && isAdminEmail(user?.email);
  const hasAdminRoleDoc = userData?.role === 'admin';
  const isAdmin = hasVerifiedAdminEmail || hasAdminRoleDoc;
  const needsEmailVerification = Boolean(
    user && !user.emailVerified && isAdminEmail(user.email) && !hasAdminRoleDoc
  );

  const value: AuthContextType = {
    user,
    userId,
    userData,
    loading,
    googleAuthLoading,
    isAdmin,
    needsEmailVerification,
    loginWithGoogle,
    logout,
    ensureUserRecord,
    sendVerificationEmail,
    refreshAuthStatus,
  };

  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
};
