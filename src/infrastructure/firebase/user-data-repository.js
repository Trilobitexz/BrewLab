import {
  addDoc,
  collection,
  deleteField,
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

const USER_COLLECTIONS = new Set(["beans", "recipes", "brews", "experiments", "settings"]);
const SAFE_DOCUMENT_ID = /^[A-Za-z0-9_-]{1,128}$/;

function validDocumentId(value) {
  const id = String(value ?? '');
  return id.length > 0 && id.length <= 1500 && !id.includes('/');
}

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
      notes: values.note ?? values.notes ?? "",
      archivedAt: values.archivedAt ? Timestamp.fromDate(new Date(values.archivedAt)) : null
    };
  }

  if (collectionName === "recipes") {
    const record = {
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
    const attributionFields = ['brewSteps', 'sourceTitle', 'sourceUrl', 'relatedSourceTitle', 'relatedSourceUrl', 'sourceNote'];
    if (attributionFields.some((field) => String(values[field] ?? '').trim())) {
      for (const field of attributionFields) record[field] = values[field] ?? '';
    }
    return record;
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
      sensoryMode: values.sensoryMode ?? 'simple',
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

  if (collectionName === "experiments") {
    return {
      name: String(values.name ?? ''),
      variable: String(values.variable ?? 'other'),
      baselineBrewId: String(values.baselineBrewId ?? ''),
      brewIds: [...new Set((values.brewIds ?? []).map(String))],
      notes: String(values.notes ?? '')
    };
  }

  throw new Error("不支援的個人資料集合。");
}

function fromCloudRecord(collectionName, id, data) {
  if (collectionName === "beans") {
    const archivedAt = data.archivedAt?.toDate ? data.archivedAt.toDate().toISOString() : data.archivedAt ?? null;
    return { id, name: data.name, roaster: data.roaster ?? "", origin: data.origin ?? "", process: data.process ?? "", roastLevel: data.roastLevel ?? "", roastDate: data.roastDate ?? "", flavorNotes: data.flavorNotes ?? "", note: data.notes ?? "", archivedAt };
  }
  if (collectionName === "recipes") {
    return { id, name: data.name, beanId: data.beanId ?? "", dose: data.doseGrams, water: data.waterGrams, temp: data.temperatureC, grinder: data.grinderName ?? "", grind: data.grindSetting ?? "", dripper: data.dripper, time: data.totalTimeSeconds, brewSteps: data.brewSteps ?? "", sourceTitle: data.sourceTitle ?? "", sourceUrl: data.sourceUrl ?? "", relatedSourceTitle: data.relatedSourceTitle ?? "", relatedSourceUrl: data.relatedSourceUrl ?? "", sourceNote: data.sourceNote ?? "" };
  }
  if (collectionName === "brews") {
    const brewedAt = data.brewedAt?.toDate ? data.brewedAt.toDate().toISOString() : data.brewedAt;
    return { id, beanId: data.beanId ?? "", beanName: data.beanNameSnapshot, date: brewedAt, dose: data.doseGrams, water: data.waterGrams, temp: data.temperatureC, grinder: data.grinderName ?? "", grind: data.grindSetting ?? "", dripper: data.dripper, time: data.totalTimeSeconds, rating: data.overallRating, acidity: data.acidityRating, sweetness: data.sweetnessRating, bitterness: data.bitternessRating, body: data.bodyRating, tags: data.flavorTags ?? [], note: data.tastingNotes ?? "" };
  }
  if (collectionName === "settings") return { id, ...data };
  if (collectionName === "experiments") return { id, name: data.name, variable: data.variable, baselineBrewId: data.baselineBrewId, brewIds: data.brewIds ?? [], notes: data.notes ?? '' };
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
  if (!validDocumentId(recordId)) throw new Error("資料識別碼格式不正確。");
  const recordRef = doc(userCollection(userId, collectionName), String(recordId));
  const existing = await getDoc(recordRef);
  const metadata = { updatedAt: serverTimestamp() };
  if (collectionName !== "settings" && !existing.exists()) metadata.createdAt = serverTimestamp();
  const data = toCloudRecord(collectionName, values);
  if (collectionName === 'recipes' && existing.exists()) {
    const attributionFields = ['brewSteps', 'sourceTitle', 'sourceUrl', 'relatedSourceTitle', 'relatedSourceUrl', 'sourceNote'];
    if (!attributionFields.some((field) => String(values[field] ?? '').trim())) {
      for (const field of attributionFields) data[field] = deleteField();
    }
  }
  await setDoc(recordRef, { ...data, ...metadata }, { merge: true });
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

export async function importLocalData(userId, plan) {
  const entries = [];
  for (const collectionName of ['beans', 'recipes', 'brews', 'experiments']) {
    for (const record of plan[collectionName] ?? []) {
      if (!SAFE_DOCUMENT_ID.test(String(record.id ?? ''))) throw new Error('本機資料含有無效識別碼，已停止匯入。');
      entries.push({
        reference: doc(userCollection(userId, collectionName), String(record.id)),
        collectionName,
        record
      });
    }
  }
  if (plan.preferences) {
    entries.push({
      reference: doc(userCollection(userId, 'settings'), 'preferences'),
      collectionName: 'settings',
      record: { id: 'preferences', ...plan.preferences }
    });
  }

  const { db } = getFirebaseServices();
  for (let index = 0; index < entries.length; index += 450) {
    const chunk = entries.slice(index, index + 450);
    await runTransaction(db, async (transaction) => {
      const snapshots = await Promise.all(chunk.map(({ reference }) => transaction.get(reference)));
      if (snapshots.some((snapshot) => snapshot.exists())) {
        throw new Error('雲端資料在預覽後有變動；為避免覆寫已取消這批匯入，請重新預覽。');
      }
      const now = serverTimestamp();
      chunk.forEach(({ reference, collectionName, record }) => {
        const metadata = collectionName === 'settings'
          ? { updatedAt: now }
          : { createdAt: now, updatedAt: now };
        transaction.set(reference, { ...toCloudRecord(collectionName, record), ...metadata });
      });
    });
  }
}

export async function updateUserRecord(userId, collectionName, recordId, values) {
  return upsertUserRecord(userId, collectionName, recordId, values);
}

export async function deleteUserRecord(userId, collectionName, recordId) {
  if (!validDocumentId(recordId)) throw new Error("資料識別碼格式不正確。");
  const records = userCollection(userId, collectionName);
  return deleteDoc(doc(records, String(recordId)));
}
