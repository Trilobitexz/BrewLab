import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const AUTH_SDK = 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
const FIRESTORE_SDK = 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

async function firebaseContext(page) {
  return page.evaluate(async () => {
    const { getFirebaseServices } = await import('/src/infrastructure/firebase/client.js');
    const services = getFirebaseServices();
    return { projectId: services.app.options.projectId };
  });
}

async function createAccount(page, email, password) {
  return page.evaluate(async ({ email, password, authSdk }) => {
    const { getFirebaseServices } = await import('/src/infrastructure/firebase/client.js');
    const { auth } = getFirebaseServices();
    const { createUserWithEmailAndPassword } = await import(authSdk);
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    return credential.user.uid;
  }, { email, password, authSdk: AUTH_SDK });
}

async function signIn(page, email, password) {
  return page.evaluate(async ({ email, password, authSdk }) => {
    const { getFirebaseServices } = await import('/src/infrastructure/firebase/client.js');
    const { auth } = getFirebaseServices();
    const { signInWithEmailAndPassword } = await import(authSdk);
    const credential = await signInWithEmailAndPassword(auth, email, password);
    return credential.user.uid;
  }, { email, password, authSdk: AUTH_SDK });
}

async function cloudBeanNames(page, uid) {
  return page.evaluate(async ({ uid, firestoreSdk }) => {
    const { getFirebaseServices } = await import('/src/infrastructure/firebase/client.js');
    const { db } = getFirebaseServices();
    const { collection, getDocs } = await import(firestoreSdk);
    const snapshot = await getDocs(collection(db, 'users', uid, 'beans'));
    return snapshot.docs.map((item) => item.data().name).sort();
  }, { uid, firestoreSdk: FIRESTORE_SDK });
}

async function assertCannotReadAccount(page, uid) {
  const code = await page.evaluate(async ({ uid, firestoreSdk }) => {
    const { getFirebaseServices } = await import('/src/infrastructure/firebase/client.js');
    const { db } = getFirebaseServices();
    const { collection, getDocs } = await import(firestoreSdk);
    try {
      await getDocs(collection(db, 'users', uid, 'beans'));
      return 'read-allowed';
    } catch (error) {
      return error.code;
    }
  }, { uid, firestoreSdk: FIRESTORE_SDK });
  expect(code).toBe('permission-denied');
}

async function waitForCloudSession(page) {
  await expect(page.locator('#data-mode-description')).toContainText('已載入此帳號的豆款', { timeout: 15_000 });
}

async function addBeanThroughApp(page, name) {
  await page.locator('button[data-page="beans"]').first().click();
  await page.getByRole('button', { name: '＋ 新增咖啡豆' }).click();
  await page.locator('[data-catalog-form="create-bean"] input[name="name"]').fill(name);
  await page.getByRole('button', { name: '保存豆款' }).click();
  await expect(page.locator('#bean-grid')).toContainText(name);
}

test('Auth and Firestore Emulator keep reads and writes isolated through account switches', async ({ page }) => {
  const suffix = randomUUID();
  const password = `BrewLab-${suffix}-Pass!`;
  const emailA = `brewlab-a-${suffix}@example.test`;
  const emailB = `brewlab-b-${suffix}@example.test`;
  const beanA = `Emulator Account A ${suffix}`;
  const beanB = `Emulator Account B ${suffix}`;

  await page.goto('/?firebaseEmulator=1');
  await expect(page.locator('#auth-button')).toContainText('使用 Google 登入');
  expect(await firebaseContext(page)).toEqual({ projectId: 'demo-brewlab-rules' });

  const uidA = await createAccount(page, emailA, password);
  await waitForCloudSession(page);
  await expect(page.locator('#bean-grid')).not.toContainText(beanA);
  await addBeanThroughApp(page, beanA);
  await expect.poll(() => cloudBeanNames(page, uidA)).toEqual([beanA]);

  // Creating B while A is signed in deliberately exercises an in-place Auth user switch.
  const uidB = await createAccount(page, emailB, password);
  expect(uidB).not.toBe(uidA);
  await waitForCloudSession(page);
  await expect(page.locator('#bean-grid')).not.toContainText(beanA);
  expect(await cloudBeanNames(page, uidB)).toEqual([]);
  await assertCannotReadAccount(page, uidA);

  await addBeanThroughApp(page, beanB);
  await expect.poll(() => cloudBeanNames(page, uidB)).toEqual([beanB]);

  // Returning to A must restore only A's Firestore snapshot, despite B's prior write.
  expect(await signIn(page, emailA, password)).toBe(uidA);
  await waitForCloudSession(page);
  await expect(page.locator('#bean-grid')).toContainText(beanA);
  await expect(page.locator('#bean-grid')).not.toContainText(beanB);
  expect(await cloudBeanNames(page, uidA)).toEqual([beanA]);
  await assertCannotReadAccount(page, uidB);

  await page.locator('#auth-button').click();
  await expect(page.locator('#auth-button')).toContainText('使用 Google 登入');
  await expect(page.locator('#bean-grid')).not.toContainText(beanA);
  await expect(page.locator('#bean-grid')).not.toContainText(beanB);
});
