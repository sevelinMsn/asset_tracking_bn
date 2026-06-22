import { PrismaClient } from "@prisma/client";
import pg from "pg";

declare const prisma: PrismaClient;
declare const pool: pg.Pool;

export { pool };
export default prisma;
