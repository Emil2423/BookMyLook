import { buildSeedDb, type MockDbState } from "./seed";

let db: MockDbState = buildSeedDb();

export function getMockDb(): MockDbState {
  return db;
}

export function resetMockDb(): void {
  db = buildSeedDb();
}

export function nextMockId(): number {
  db.nextId += 1;
  return db.nextId;
}
