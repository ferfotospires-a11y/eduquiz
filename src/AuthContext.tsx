import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { AvatarConfig } from './components/Avatar';

interface WrongAnswer {
  subjectId: string;
  subjectName: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
  timestamp: any;
}

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  streak: number;
  lastActive: any;
  totalPoints: number;
  xp: number;
  level: number;
  completedQuizzesCount: number;
  quizzesDoneToday: number;
  lastQuizDate: string | null;
  avatar?: AvatarConfig;
  gender?: 'boy' | 'girl';
  themeLevel?: number;
  wrongAnswers?: WrongAnswer[];
  lastQuizAt?: { [subjectId: string]: any };
}

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  setGender: (gender: 'boy' | 'girl') => Promise<void>;
  addWrongAnswer: (answer: Omit<WrongAnswer, 'timestamp'>) => Promise<void>;
  updateLastQuizAt: (subjectId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setProfile(userDoc.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: user.uid,
            displayName: user.displayName || '',
            email: user.email || '',
            photoURL: user.photoURL || '',
            streak: 0,
            lastActive: new Date(),
            totalPoints: 0,
            xp: 0,
            level: 1,
            completedQuizzesCount: 0,
            quizzesDoneToday: 0,
            lastQuizDate: new Date().toISOString().split('T')[0],
            gender: undefined,
            themeLevel: 1,
            wrongAnswers: [],
            lastQuizAt: {},
          };
          await setDoc(doc(db, 'users', user.uid), newProfile);
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (user) {
      await updateDoc(doc(db, 'users', user.uid), data);
      setProfile(prev => prev ? { ...prev, ...data } : null);
    }
  };

  const setGender = async (gender: 'boy' | 'girl') => {
    await updateProfile({ gender });
  };

  const addWrongAnswer = async (answer: Omit<WrongAnswer, 'timestamp'>) => {
    if (user && profile) {
      const newWrongAnswer: WrongAnswer = {
        ...answer,
        timestamp: new Date(),
      };
      const updatedWrongAnswers = [newWrongAnswer, ...(profile.wrongAnswers || [])].slice(0, 50); // Keep last 50
      await updateProfile({ wrongAnswers: updatedWrongAnswers });
    }
  };

  const updateLastQuizAt = async (subjectId: string) => {
    if (user && profile) {
      const updatedLastQuizAt = {
        ...(profile.lastQuizAt || {}),
        [subjectId]: new Date(),
      };
      await updateProfile({ lastQuizAt: updatedLastQuizAt });
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      profile, 
      loading, 
      signIn, 
      logout, 
      updateProfile,
      setGender,
      addWrongAnswer,
      updateLastQuizAt
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
