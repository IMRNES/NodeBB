'use strict';

const helpers = module.exports;

helpers.valueToString = function (value) {
	return String(value);
};

helpers.removeDuplicateValues = function (values, ...others) {
	for (let i = 0; i < values.length; i++) {
		if (values.lastIndexOf(values[i]) !== i) {
			values.splice(i, 1);
			for (let j = 0; j < others.length; j++) {
				others[j].splice(i, 1);
			}
			i -= 1;
		}
	}
};

helpers.ensureLegacyObjectType = async function (db, key, type) {
	await db.query({
		name: 'ensureLegacyObjectTypeBefore',
		text: `
DELETE FROM "legacy_object"
 WHERE "expireAt" IS NOT NULL
   AND "expireAt" <= CURRENT_TIMESTAMP`,
	});

	// `DO NOTHING`, then read the existing row — not `DO UPDATE SET "type" =
	// "legacy_object"."type"`.
	//
	// The update was a no-op in DATA but not in LOCKS: it took a row-level
	// exclusive lock on a row it never changed. NodeBB touches a handful of hot
	// keys from every worker at once (`users:online` and friends), so those
	// no-op row locks serialised on the same tuples and the waiters formed a
	// chain — one measured window had 16 processes queued behind a single
	// transaction, each waiting 1.2-7.5 s inside `ensureLegacyObjectsType`.
	// `DO NOTHING` takes no row lock on an existing row, so the same overlap
	// resolves without contention: measured 545 ms -> 54 ms for two
	// transactions inserting three overlapping keys.
	//
	// Two statements, not one `WITH ins AS (...) SELECT ... UNION ALL ...`:
	// the CTE form is evaluated against a single snapshot, so when the
	// concurrent transaction commits between the blocked `INSERT` and the read,
	// the read still sees the pre-commit snapshot and returns ZERO rows — the
	// type check below then reads `rows[0].type` of an empty array. Verified
	// against a held-open transaction: the single-statement form returned an
	// empty result, the two-statement form returned `zset`.
	//
	// `tryUpsert` stays: the `INSERT` can still surface 23505 when a concurrent
	// insert commits while this one is waiting on the speculative token, and the
	// savepoint retry is what turns that into a successful read.
	const inserted = await tryUpsert(db, {
		name: 'ensureLegacyObjectType_upsert',
		text: `
			INSERT INTO "legacy_object" ("_key", "type")
			VALUES ($1::TEXT, $2::TEXT::LEGACY_OBJECT_TYPE)
			ON CONFLICT ("_key") DO NOTHING
			RETURNING "type"`,
		values: [key, type],
	});

	// The stored type, not the requested one: a caller asking for the wrong type
	// has to keep failing. Read from the table because `RETURNING` is empty under
	// `DO NOTHING` when the key already exists.
	const res = inserted.rows.length ?
		inserted :
		await db.query({
			name: 'ensureLegacyObjectType_select',
			text: 'SELECT "type" FROM "legacy_object" WHERE "_key" = $1::TEXT',
			values: [key],
		});

	if (res.rows[0].type !== type) {
		throw new Error(`database: cannot insert ${JSON.stringify(key)} as ${type} because it already exists as ${res.rows[0].type}`);
	}
};

helpers.ensureLegacyObjectsType = async function (db, keys, type) {
	keys = [...new Set(keys)];
	if (!keys.length) {
		return;
	}
	await db.query({
		name: 'ensureLegacyObjectTypeBefore',
		text: `
DELETE FROM "legacy_object"
 WHERE "expireAt" IS NOT NULL
   AND "expireAt" <= CURRENT_TIMESTAMP`,
	});

	const inserted = await tryUpsert(db, {
		name: 'ensureLegacyObjectsType_upsert',
		text: `
INSERT INTO "legacy_object" ("_key", "type")
SELECT k, $2::TEXT::LEGACY_OBJECT_TYPE
FROM UNNEST($1::TEXT[]) k
	ON CONFLICT ("_key") DO NOTHING
	RETURNING "_key", "type"`,
		values: [keys, type],
	});

	// Same two-statement split as the single-key variant above, for the same
	// snapshot reason: `RETURNING` is empty under `DO NOTHING` for the keys that
	// already existed, and a `WITH ... UNION ALL` read would be evaluated against
	// the pre-commit snapshot when this insert waited on a concurrent one. Read
	// back only the keys the insert did not return.
	const returned = new Set(inserted.rows.map(r => r._key));
	const missing = keys.filter(k => !returned.has(k));
	const res = missing.length ?
		{
			rows: [
				...inserted.rows,
				...(await db.query({
					name: 'ensureLegacyObjectsType_select',
					text: 'SELECT "_key", "type" FROM "legacy_object" WHERE "_key" = ANY($1::TEXT[])',
					values: [missing],
				})).rows,
			],
		} :
		inserted;

	const invalid = res.rows.filter(r => r.type !== type);

	if (invalid.length) {
		const parts = invalid.map(r => `${JSON.stringify(r._key)} is ${r.type}`);
		throw new Error(`database: cannot insert multiple objects as ${type} because they already exist: ${parts.join(', ')}`);
	}
};

async function tryUpsert(db, queryConfig) {
	let res;
	const savepoint = `upsert_${Math.random().toString(36).substring(7)}`;
	try {
		await db.query(`SAVEPOINT ${savepoint}`);
		res = await db.query(queryConfig);
		await db.query(`RELEASE SAVEPOINT ${savepoint}`);
	} catch (err) {
		if (err.code === '23505') { // retry if failed due to error: unique constraint
			// Roll back to the savepoint to prevent
			// error: current transaction is aborted, commands ignored until end of transaction block
			await db.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
			res = await db.query(queryConfig);
			await db.query(`RELEASE SAVEPOINT ${savepoint}`);
		} else {
			throw err;
		}
	}
	return res;
}

helpers.noop = function () {};
