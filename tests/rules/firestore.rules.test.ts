/**
 * Firestore 安全规则测试，跑在模拟器上：npm run test:rules
 * （会自动启动 auth + firestore 模拟器）
 */
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential } from 'firebase/auth'
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, collection, getFirestore, setDoc, type Firestore } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const projectId = 'demo-my-hub'
const apps: FirebaseApp[] = []

async function client(name: string, email?: string): Promise<{ db: Firestore; uid: string | null }> {
  const app = initializeApp({ apiKey: 'demo-key', projectId, appId: 'demo' }, name)
  apps.push(app)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  if (!email) return { db, uid: null }
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const cred = GoogleAuthProvider.credential(JSON.stringify({ sub: name, email, email_verified: true }))
  const { user } = await signInWithCredential(auth, cred)
  return { db, uid: user.uid }
}

const ok = (p: Promise<unknown>) => expect(p).resolves.not.toThrow()
const denied = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ code: 'permission-denied' })

let alice: { db: Firestore; uid: string | null }
let bob: { db: Firestore; uid: string | null }
let anon: { db: Firestore; uid: string | null }

beforeAll(async () => {
  alice = await client('alice', 'alice@example.com')
  bob = await client('bob', 'bob@example.com')
  anon = await client('anon')
})

afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
})

describe('users/{uid}/** 只有本人可读写', () => {
  const tx = { schemaVersion: 1, type: 'expense', amountCents: 1250, categoryId: 'exp-food', date: '2026-12-01', note: '', createdAt: 1, updatedAt: 1 }

  it('本人可以建立、读取、更新、删除', async () => {
    const ref = doc(alice.db, 'users', alice.uid!, 'finance_transactions', 't1')
    await ok(setDoc(ref, tx))
    await ok(getDoc(ref))
    await ok(setDoc(ref, { ...tx, amountCents: 99 }))
    await ok(getDocs(collection(alice.db, 'users', alice.uid!, 'todo_tasks')))
    await ok(deleteDoc(ref))
  })

  it('别人不能读写', async () => {
    const mine = doc(alice.db, 'users', alice.uid!, 'finance_transactions', 't2')
    await setDoc(mine, tx)
    const theirs = doc(bob.db, 'users', alice.uid!, 'finance_transactions', 't2')
    await denied(getDoc(theirs))
    await denied(setDoc(theirs, tx))
    await denied(deleteDoc(theirs))
    await denied(getDocs(collection(bob.db, 'users', alice.uid!, 'finance_transactions')))
  })

  it('未登录不能读写', async () => {
    const ref = doc(anon.db, 'users', alice.uid!, 'finance_transactions', 't2')
    await denied(getDoc(ref))
    await denied(setDoc(ref, tx))
  })

  it('写入必须带整数 schemaVersion', async () => {
    const ref = doc(alice.db, 'users', alice.uid!, 'todo_tasks', 'x')
    const { schemaVersion: _drop, ...noVersion } = tx
    await denied(setDoc(ref, noVersion))
    await denied(setDoc(ref, { ...tx, schemaVersion: '1' }))
  })

  it('users/ 以外的路径一律拒绝', async () => {
    await denied(setDoc(doc(alice.db, 'public', 'x'), { schemaVersion: 1 }))
    await denied(getDoc(doc(alice.db, 'public', 'x')))
  })
})
