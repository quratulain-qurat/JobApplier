import {
  auth,
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit as firestoreLimit,
} from '@/lib/firebase';
import type { User } from 'firebase/auth';

/* --------------------------------------------------------------------------
 * Supabase-compatible client backed by Firebase Auth + Firestore.
 *
 * The goal is to keep the same call-site API used across dashboard pages:
 *
 *   const supabase = createClient();
 *   await supabase.auth.getUser();
 *   await supabase.from('profiles').select('*').eq('id', uid).single();
 *   await supabase.from('profiles').update({...}).eq('id', uid);
 *   await supabase.from('jobs').insert({...}).select();
 *
 * This is intentionally NOT a full Supabase client replica – only the
 * patterns actually used in this codebase are implemented.
 * ----------------------------------------------------------------------- */

// Helpers
function matchesFilters(data: Record<string, unknown>, filters: [string, unknown][]) {
  return filters.every(([field, value]) => data[field] === value);
}

// QueryBuilder mimics supabase's chaining API
class QueryBuilder {
  private _collection: string;
  private _filters: [string, unknown][] = [];
  private _orderField: string | null = null;
  private _orderAsc = true;
  private _limitCount: number | null = null;
  private _selectFields: string | null = null;
  private _single = false;
  private _count: 'exact' | null = null;

  // For insert / update / upsert / delete
  private _operation: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private _payload: Record<string, unknown> | Record<string, unknown>[] | null = null;

  constructor(collectionName: string) {
    this._collection = collectionName;
  }

  select(fields?: string, opts?: { count?: 'exact'; head?: boolean }) {
    this._selectFields = fields || '*';
    if (opts?.count) this._count = opts.count;
    return this;
  }

  eq(field: string, value: unknown) {
    this._filters.push([field, value]);
    return this;
  }

  gte(field: string, value: unknown) {
    // Store as special filter
    this._filters.push([`__gte__${field}`, value]);
    return this;
  }

  lte(field: string, value: unknown) {
    this._filters.push([`__lte__${field}`, value]);
    return this;
  }

  in(field: string, values: unknown[]) {
    this._filters.push([`__in__${field}`, values]);
    return this;
  }

  order(field: string, opts?: { ascending?: boolean }) {
    this._orderField = field;
    this._orderAsc = opts?.ascending ?? true;
    return this;
  }

  limit(n: number) {
    this._limitCount = n;
    return this;
  }

  single(): Promise<{ data: any; error: any }> {  // eslint-disable-line @typescript-eslint/no-explicit-any
    this._single = true;
    return this._execute();
  }

  maybeSingle(): Promise<{ data: any; error: any }> {  // eslint-disable-line @typescript-eslint/no-explicit-any
    this._single = true;
    return this._execute().then((result) => {
      // maybeSingle returns null data without error when no rows found
      if (result.error?.message === 'No rows found') {
        return { data: null, error: null };
      }
      return result;
    });
  }

  insert(data: Record<string, unknown> | Record<string, unknown>[]) {
    this._operation = 'insert';
    this._payload = data;
    return this;
  }

  update(data: Record<string, unknown>) {
    this._operation = 'update';
    this._payload = data;
    return this;
  }

  upsert(data: Record<string, unknown> | Record<string, unknown>[]) {
    this._operation = 'upsert';
    this._payload = data;
    return this;
  }

  delete() {
    this._operation = 'delete';
    return this;
  }

  // Terminal – resolve the promise
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  then(resolve: (value: { data: any; error: any; count?: number }) => void, reject?: (err: unknown) => void) {
    this._execute().then(resolve, reject);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async _execute(): Promise<{ data: any; error: any; count?: number }> {
    try {
      const col = collection(db, this._collection);

      if (this._operation === 'insert') {
        const rows = Array.isArray(this._payload) ? this._payload : [this._payload!];
        const inserted: Record<string, unknown>[] = [];
        for (const row of rows) {
          const now = new Date().toISOString();
          const toWrite = { ...row, created_at: row.created_at || now, updated_at: now };
          if (row.id) {
            await setDoc(doc(db, this._collection, row.id as string), toWrite);
            inserted.push({ ...toWrite });
          } else {
            const ref = await addDoc(col, toWrite);
            inserted.push({ id: ref.id, ...toWrite });
          }
        }
        // If chained with .select(), return data
        if (this._selectFields) {
          return { data: inserted.length === 1 && !Array.isArray(this._payload) ? inserted[0] : inserted, error: null };
        }
        return { data: inserted, error: null };
      }

      if (this._operation === 'upsert') {
        const rows = Array.isArray(this._payload) ? this._payload : [this._payload!];
        const upserted: Record<string, unknown>[] = [];
        for (const row of rows) {
          const now = new Date().toISOString();
          const toWrite: Record<string, any> = { ...row, updated_at: now };
          if (row.id) {
            await setDoc(doc(db, this._collection, row.id as string), toWrite, { merge: true });
            upserted.push({ ...toWrite });
          } else {
            // Find by user_id if present (common pattern)
            const userId = row.user_id as string | undefined;
            if (userId) {
              const q = query(col, where('user_id', '==', userId));
              const snap = await getDocs(q);
              if (!snap.empty) {
                const existing = snap.docs[0];
                await setDoc(existing.ref, toWrite, { merge: true });
                upserted.push({ id: existing.id, ...existing.data(), ...toWrite });
              } else {
                toWrite.created_at = toWrite.created_at || now;
                const ref = await addDoc(col, toWrite);
                upserted.push({ id: ref.id, ...toWrite });
              }
            } else {
              toWrite.created_at = toWrite.created_at || now;
              const ref = await addDoc(col, toWrite);
              upserted.push({ id: ref.id, ...toWrite });
            }
          }
        }
        return { data: upserted, error: null };
      }

      if (this._operation === 'update') {
        // Must have filters
        const snapshot = await this._queryDocs();
        for (const d of snapshot) {
          const ref = doc(db, this._collection, d.id as string);
          await updateDoc(ref, { ...this._payload, updated_at: new Date().toISOString() });
        }
        return { data: null, error: null };
      }

      if (this._operation === 'delete') {
        const snapshot = await this._queryDocs();
        for (const d of snapshot) {
          await deleteDoc(doc(db, this._collection, d.id as string));
        }
        return { data: null, error: null };
      }

      // SELECT ─────────────────────────────────────────────────────
      const docs = await this._queryDocs();

      if (this._count === 'exact') {
        return { data: docs, error: null, count: docs.length };
      }

      if (this._single) {
        return { data: docs[0] || null, error: docs.length === 0 ? { message: 'No rows found' } : null };
      }

      return { data: docs, error: null };
    } catch (err) {
      console.error(`Firestore ${this._operation} error on "${this._collection}":`, err);
      return { data: null, error: err };
    }
  }

  private async _queryDocs(): Promise<Record<string, unknown>[]> {
    const col = collection(db, this._collection);

    // If filtering by document 'id', fetch the document directly
    const idFilter = this._filters.find(([field]) => field === 'id');
    if (idFilter) {
      const docId = idFilter[1] as string;
      const snap = await getDoc(doc(db, this._collection, docId));
      if (!snap.exists()) return [];
      let results: Record<string, unknown>[] = [{ id: snap.id, ...snap.data() }];
      // Apply remaining non-id filters in-memory
      for (const [field, value] of this._filters) {
        if (field === 'id') continue;
        if (field.startsWith('__gte__')) {
          const f = field.replace('__gte__', '');
          results = results.filter((d) => (d[f] as string) >= (value as string));
        } else if (field.startsWith('__lte__')) {
          const f = field.replace('__lte__', '');
          results = results.filter((d) => (d[f] as string) <= (value as string));
        } else if (field.startsWith('__in__')) {
          const f = field.replace('__in__', '');
          results = results.filter((d) => (value as unknown[]).includes(d[f]));
        } else {
          results = results.filter((d) => d[field] === value);
        }
      }
      return results;
    }

    // Build Firestore query constraints
    const constraints: Parameters<typeof query>[1][] = [];

    // Split filters into Firestore-compatible and in-memory
    const memoryFilters: ((data: Record<string, unknown>) => boolean)[] = [];
    let hasWhereConstraint = false;

    for (const [field, value] of this._filters) {
      if (field.startsWith('__gte__')) {
        const f = field.replace('__gte__', '');
        memoryFilters.push((d) => (d[f] as string) >= (value as string));
      } else if (field.startsWith('__lte__')) {
        const f = field.replace('__lte__', '');
        memoryFilters.push((d) => (d[f] as string) <= (value as string));
      } else if (field.startsWith('__in__')) {
        const f = field.replace('__in__', '');
        memoryFilters.push((d) => (value as unknown[]).includes(d[f]));
      } else {
        // Firestore supports only ONE equality where() without composite
        // indexes in many cases. To keep things simple, push only the first
        // equality into Firestore and do the rest in-memory.
        if (!hasWhereConstraint) {
          constraints.push(where(field, '==', value));
          hasWhereConstraint = true;
        } else {
          // Additional equality filters run in-memory
          memoryFilters.push((d) => d[field] === value);
        }
      }
    }

    // Firestore requires a composite index for where + orderBy on different
    // fields.  To avoid needing manually-created indexes we do the ordering
    // in-memory whenever there's also a where filter.
    const doOrderInMemory = hasWhereConstraint && !!this._orderField;

    if (this._orderField && !doOrderInMemory) {
      constraints.push(orderBy(this._orderField, this._orderAsc ? 'asc' : 'desc'));
    }

    // Apply a generous limit if filtering in-memory
    const fetchLimit = memoryFilters.length > 0 ? 500 : (this._limitCount || 500);
    constraints.push(firestoreLimit(fetchLimit));

    const q = query(col, ...constraints);
    const snapshot = await getDocs(q);

    let results = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as Record<string, unknown>[];

    // Apply in-memory filters
    for (const filter of memoryFilters) {
      results = results.filter(filter);
    }

    // Apply in-memory ordering when we couldn't use Firestore orderBy
    if (doOrderInMemory && this._orderField) {
      const field = this._orderField;
      const asc = this._orderAsc;
      results.sort((a, b) => {
        const va = (a[field] ?? '') as string;
        const vb = (b[field] ?? '') as string;
        return asc ? va.localeCompare(vb) : vb.localeCompare(va);
      });
    }

    if (this._limitCount && memoryFilters.length > 0) {
      results = results.slice(0, this._limitCount);
    }

    // Handle joined select like '*, job:jobs(*)'
    if (this._selectFields && this._selectFields.includes(':')) {
      const joinPattern = /(\w+):(\w+)\(\*\)/g;
      let match;
      while ((match = joinPattern.exec(this._selectFields)) !== null) {
        const alias = match[1];
        const foreignCollection = match[2];
        const foreignKey = `${alias}_id`;
        for (const row of results) {
          const fkValue = row[foreignKey] as string | undefined;
          if (fkValue) {
            const foreignSnap = await getDoc(doc(db, foreignCollection, fkValue));
            if (foreignSnap.exists()) {
              row[alias] = { id: foreignSnap.id, ...foreignSnap.data() };
            }
          }
        }
      }
    }

    return results;
  }
}

// Main client factory
export function createClient() {
  return {
    auth: {
      getUser: async () => {
        const user: User | null = auth.currentUser;
        if (user) {
          return {
            data: {
              user: {
                id: user.uid,
                email: user.email,
                user_metadata: { full_name: user.displayName },
              },
            },
            error: null,
          };
        }
        // Wait briefly for auth state to resolve
        return new Promise<{ data: { user: { id: string; email: string | null; user_metadata: { full_name: string | null } } | null }; error: unknown }>((resolve) => {
          const unsub = auth.onAuthStateChanged((u) => {
            unsub();
            if (u) {
              resolve({
                data: {
                  user: {
                    id: u.uid,
                    email: u.email,
                    user_metadata: { full_name: u.displayName },
                  },
                },
                error: null,
              });
            } else {
              resolve({ data: { user: null }, error: null });
            }
          });
        });
      },
      signOut: async () => {
        const { signOutUser } = await import('@/lib/firebase');
        await signOutUser();
      },
    },
    from: (table: string) => new QueryBuilder(table),
  };
}
