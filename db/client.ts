import { sql } from "bun";

export const db = sql;

export const pingDatabase = async (): Promise<boolean> => {
  await db`SELECT 1`;
  return true;
};
