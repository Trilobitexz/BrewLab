import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { getFirebaseServices } from "./client.js";

const USER_COLLECTIONS = new Set(["beans", "recipes", "brews", "settings"]);

function userCollection(userId, collectionName) {
  if (!userId) throw new Error("需要登入才能存取個人資料。");
  if (!USER_COLLECTIONS.has(collectionName)) throw new Error("不支援的個人資料集合。");
  const { db } = getFirebaseServices();
  return collection(db, "users", userId, collectionName);
}

export async function listUserRecords(userId, collectionName) {
  const snapshot = await getDocs(userCollection(userId, collectionName));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function createUserRecord(userId, collectionName, values) {
  const now = serverTimestamp();
  return addDoc(userCollection(userId, collectionName), {
    ...values,
    createdAt: now,
    updatedAt: now
  });
}

export async function updateUserRecord(userId, collectionName, recordId, values) {
  if (!recordId) throw new Error("缺少資料識別碼。");
  const records = userCollection(userId, collectionName);
  return setDoc(doc(records, recordId), {
    ...values,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

export async function deleteUserRecord(userId, collectionName, recordId) {
  if (!recordId) throw new Error("缺少資料識別碼。");
  const records = userCollection(userId, collectionName);
  return deleteDoc(doc(records, recordId));
}
