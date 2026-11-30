import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  runTransaction
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { getFirebaseServices } from "./client.js";

const USER_COLLECTIONS = new Set(["beans", "recipes", "brews", "settings"]);

function userCollection(userId, collectionName) {
  if (!userId) throw new Error("需要登入才能存取個人資料。");
  if (!USER_COLLECTIONS.has(collectionName)) throw new Error("不支援的個人資料集合。");
  const { db } = getFirebaseServices();
  return collection(db, "users", userId, collectionName);
}

function toCloudRecord(collectionName, values) {
  if (collectionName === "beans") {
    return {
      name: values.name,
      roaster: values.roaster ?? "",
      origin: values.origin ?? "",
      process: values.process ?? "",
      roastLevel: values.roastLevel ?? "",
      roastDate: values.roastDate ?? "",
      flavorNotes: values.flavorNotes ?? "",
      notes: values.note ?? values.notes ?? ""
    };
  }

  if (collectionName === "recipes") {
    return {
      name: values.name,
      beanId: values.beanId ?? "",
      doseGrams: Number(values.dose),
      waterGrams: Number(values.water),
      temperatureC: Number(values.temp),
      grinderName: values.grinder ?? "",
      grindSetting: values.grind ?? "",
      dripper: values.dripper,
      totalTimeSeconds: Number(values.time)
    };
  }

  if (collectionName === "brews") {
    const data = {
      beanNameSnapshot: values.beanName,
      doseGrams: Number(values.dose),
      waterGrams: Number(values.water),
      ratio: Number(values.water) / Number(values.dose),
      temperatureC: Number(values.temp),
      grinderName: values.grinder ?? "",
      grindSetting: values.grind ?? "",
      dripper: values.dripper,
      totalTimeSeconds: Number(values.time),
      overallRating: Number(values.rating),
      flavorTags: values.tags ?? [],
      tastingNotes: values.note ?? "",
      brewedAt: Timestamp.fromDate(new Date(values.date ?? Date.now()))
    };
    if (values.beanId) data.beanId = values.beanId;
    if (values.recipeId) data.recipeId = values.recipeId;
    if (values.acidity != null) data.acidityRating = Number(values.acidity);
    if (values.sweetness != null) data.sweetnessRating = Number(values.sweetness);
    if (values.bitterness != null) data.bitternessRating = Number(values.bitterness);
    if (values.body != null) data.bodyRating = Number(values.body);
    return data;
  }

  if (collectionName === "settings") {
    return {
      locale: values.locale,
      timezone: values.timezone,
      weightUnit: values.weightUnit,
      temperatureUnit: values.temperatureUnit,
      dose: Number(values.dose),
      water: Number(values.water),
      temp: Number(values.temp),
      time: Number(values.time),
      dripper: values.dripper,
      grinder: values.grinder ?? "",
      grind: values.grind ?? ""
    };
  }

  throw new Error("不支援的個人資料集合。");
}

function fromCloudRecord(collectionName, id, data) {
  if (collectionName === "beans") {
    return { id, name: data.name, roaster: data.roaster ?? "", origin: data.origin ?? "", process: data.process ?? "", roastLevel: data.roastLevel ?? "", roastDate: data.roastDate ?? "", flavorNotes: data.flavorNotes ?? "", note: data.notes ?? "" };
  }
  if (collectionName === "recipes") {
    return { id, name: data.name, beanId: data.beanId ?? "", dose: data.doseGrams, water: data.waterGrams, temp: data.temperatureC, grinder: data.grinderName ?? "", grind: data.grindSetting ?? "", dripper: data.dripper, time: data.totalTimeSeconds };
  }
  if (collectionName === "brews") {
    const brewedAt = data.brewedAt?.toDate ? data.brewedAt.toDate().toISOString() : data.brewedAt;
    return { id, beanId: data.beanId ?? "", beanName: data.beanNameSnapshot, date: brewedAt, dose: data.doseGrams, water: data.waterGrams, temp: data.temperatureC, grinder: data.grinderName ?? "", grind: data.grindSetting ?? "", dripper: data.dripper, time: data.totalTimeSeconds, rating: data.overallRating, acidity: data.acidityRating, sweetness: data.sweetnessRating, bitterness: data.bitternessRating, body: data.bodyRating, tags: data.flavorTags ?? [], note: data.tastingNotes ?? "" };
  }
  if (collectionName === "settings") return { id, ...data };
  throw new Error("不支援的個人資料集合。");
}

export async function listUserRecords(userId, collectionName) {
  const snapshot = await getDocs(userCollection(userId, collectionName));
  return snapshot.docs.map((item) => fromCloudRecord(collectionName, item.id, item.data()));
}

export async function createUserRecord(userId, collectionName, values) {
  const now = serverTimestamp();
  return addDoc(userCollection(userId, collectionName), {
    ...toCloudRecord(collectionName, values),
    createdAt: now,
    updatedAt: now
  });
}

export async function upsertUserRecord(userId, collectionName, recordId, values) {
  if (!recordId) throw new Error("缺少資料識別碼。");
  const recordRef = doc(userCollection(userId, collectionName), recordId);
  const existing = await getDoc(recordRef);
  const metadata = { updatedAt: serverTimestamp() };
  if (collectionName !== "settings" && !existing.exists()) metadata.createdAt = serverTimestamp();
  await setDoc(recordRef, { ...toCloudRecord(collectionName, values), ...metadata }, { merge: true });
  return recordId;
}

export async function importStarterData(userId, groups) {
  const entries = Object.entries(groups).flatMap(([collectionName, records]) => {
    if (!['beans', 'recipes', 'brews'].includes(collectionName)) throw new Error('範例資料只能加入豆款、模板和沖煮紀錄。');
    return records.map((record) => ({
      reference: doc(userCollection(userId, collectionName), record.id),
      data: toCloudRecord(collectionName, record)
    }));
  });
  const { db } = getFirebaseServices();
  return runTransaction(db, async (transaction) => {
    const snapshots = [];
    for (const entry of entries) snapshots.push(await transaction.get(entry.reference));
    if (snapshots.some((snapshot) => snapshot.exists())) throw new Error('帳號資料已變動，為避免覆蓋內容已取消匯入。');
    const now = serverTimestamp();
    entries.forEach(({ reference, data }) => transaction.set(reference, { ...data, createdAt: now, updatedAt: now }));
  });
}

export async function updateUserRecord(userId, collectionName, recordId, values) {
  return upsertUserRecord(userId, collectionName, recordId, values);
}

export async function deleteUserRecord(userId, collectionName, recordId) {
  if (!recordId) throw new Error("缺少資料識別碼。");
  const records = userCollection(userId, collectionName);
  return deleteDoc(doc(records, recordId));
}
