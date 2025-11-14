import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, checkTasks, checkResults, issueStats, InsertCheckTask, InsertCheckResult, InsertIssueStat } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// 檢測任務相關查詢

export async function createCheckTask(task: InsertCheckTask) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(checkTasks).values(task);
  return result[0].insertId;
}

export async function updateCheckTask(taskId: number, updates: Partial<InsertCheckTask>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(checkTasks).set(updates).where(eq(checkTasks.id, taskId));
}

export async function getCheckTask(taskId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(checkTasks).where(eq(checkTasks.id, taskId)).limit(1);
  return result[0];
}

export async function getUserCheckTasks(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(checkTasks).where(eq(checkTasks.userId, userId)).orderBy(desc(checkTasks.createdAt));
}

// 檢測結果相關查詢

export async function createCheckResult(result: InsertCheckResult) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(checkResults).values(result);
}

export async function getCheckResults(taskId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(checkResults).where(eq(checkResults.taskId, taskId));
}

// 問題統計相關查詢

export async function createIssueStat(stat: InsertIssueStat) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(issueStats).values(stat);
}

export async function getIssueStats(taskId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(issueStats).where(eq(issueStats.taskId, taskId));
}


/**
 * 批量更新檢測結果的標記狀態
 */
export async function updateCheckResultMarkStatus(
  resultIds: number[],
  markStatus: 'fixed' | 'ignored' | null,
  userId: number
): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("[Database] Cannot update mark status: database not available");
  }

  const updateData: any = {
    markStatus,
    markedBy: markStatus ? userId : null,
    markedAt: markStatus ? new Date() : null,
  };

  for (const id of resultIds) {
    await db.update(checkResults)
      .set(updateData)
      .where(eq(checkResults.id, id));
  }
}

/**
 * 根據任務 ID 和標記狀態獲取檢測結果
 */
export async function getCheckResultsByTaskId(
  taskId: number,
  markStatusFilter?: 'fixed' | 'ignored' | 'unmarked' | null
): Promise<any[]> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get check results: database not available");
    return [];
  }

  // 根據標記狀態篩選建立查詢
  if (markStatusFilter === 'unmarked') {
    // 篩選未標記的結果 (markStatus IS NULL)
    const results = await db.select().from(checkResults)
      .where(eq(checkResults.taskId, taskId));
    return results.filter(r => r.markStatus === null);
  } else if (markStatusFilter) {
    // 篩選特定標記狀態
    const results = await db.select().from(checkResults)
      .where(eq(checkResults.taskId, taskId));
    return results.filter(r => r.markStatus === markStatusFilter);
  }

  // 無篩選，返回所有結果
  const results = await db.select().from(checkResults)
    .where(eq(checkResults.taskId, taskId));
  return results;
}
