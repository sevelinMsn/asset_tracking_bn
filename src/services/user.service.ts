import prisma from "../../prisma/index.js";
import bcrypt from "bcryptjs";
import { omitPassword } from "../utils/user.js";
import { HttpError } from "../utils/HttpError.js";

export class UserService {
  static async getAll(search?: string) {
    const where = search
      ? {
          OR: [
            { firstName: { contains: search, mode: "insensitive" as const } },
            { lastName: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : undefined;

    const users = await prisma.user.findMany({
      where,
      include: { department: true },
      orderBy: { firstName: "asc" },
    });

    return users.map(omitPassword);
  }

  static async create(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role?: "ADMIN" | "STAFF";
    departmentId?: string;
  }) {
    const hashed = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: hashed,
        role: data.role || "STAFF",
        departmentId: data.departmentId || null,
      },
      include: { department: true },
    });

    return omitPassword(user);
  }

  static async update(
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      password?: string;
      role?: "ADMIN" | "STAFF";
      departmentId?: string | null;
    }
  ) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new HttpError(404, "Employee not found");

    const updateData: Record<string, unknown> = {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      role: data.role,
      departmentId: data.departmentId === "" ? null : data.departmentId,
    };

    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      include: { department: true },
    });

    return omitPassword(updated);
  }

  static async delete(id: string, currentUserId?: string) {
    if (currentUserId && currentUserId === id) {
      throw new HttpError(400, "You cannot delete your own account");
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new HttpError(404, "Employee not found");

    const activeAllocation = await prisma.assetAllocation.findFirst({
      where: { userId: id, returnedDate: null },
    });
    if (activeAllocation) {
      throw new HttpError(400, "Cannot delete employee with an active asset assignment");
    }

    await prisma.user.delete({ where: { id } });
    return { message: "Employee deleted" };
  }
}
