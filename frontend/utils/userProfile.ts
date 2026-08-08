import {
  db,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  Timestamp,
} from "../components/outsource/local-simulated/firebase";

export type UserRole = "student" | "professional" | "other";

export type UserProfile = {
  uid: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  jobTitle: string;
  company: string;
  phone: string;
  authProvider: "email" | "google" | "phone";
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type UserProfileInput = {
  uid: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  jobTitle: string;
  company: string;
  phone: string;
  authProvider: "email" | "google" | "phone";
};

const USERS_COLLECTION = "users";

/**
 * Save a user profile to Firestore (creates or overwrites).
 * Returns the saved profile with timestamps.
 * Gracefully no-ops if Firestore is not available.
 */
export async function saveUserProfile(input: UserProfileInput): Promise<UserProfile | null> {
  if (!db) {
    return null;
  }
  const now = Timestamp.now();
  const profile: UserProfile = {
    ...input,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db!, USERS_COLLECTION, input.uid), profile);
  return profile;
}

/**
 * Fetch a single user profile by Firebase UID.
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!db) {
    return null;
  }
  const snap = await getDoc(doc(db!, USERS_COLLECTION, uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

/**
 * Fetch all user profiles from Firestore.
 * Useful for admin dashboards and viewing registered users.
 */
export async function getAllUserProfiles(): Promise<UserProfile[]> {
  if (!db) {
    return [];
  }
  const snap = await getDocs(collection(db!, USERS_COLLECTION));
  const profiles: UserProfile[] = [];
  snap.forEach((d) => profiles.push(d.data() as UserProfile));
  return profiles.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}
