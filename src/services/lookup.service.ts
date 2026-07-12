import { HttpError } from "../utils/HttpError.js";
import prisma from "../../prisma/index.js";

export class LookupService {
  static async getDepartments() {
    return prisma.department.findMany({ orderBy: { name: "asc" } });
  }

  static async createDepartment(data: { name: string; description?: string }) {
    return prisma.department.create({ data });
  }

  static async updateDepartment(id: string, data: { name?: string; description?: string }) {
    const dept = await prisma.department.findUnique({ where: { id } });
    if (!dept) throw new HttpError(404, "Department not found");
    return prisma.department.update({ where: { id }, data });
  }

  static async deleteDepartment(id: string) {
    const dept = await prisma.department.findUnique({ where: { id } });
    if (!dept) throw new HttpError(404, "Department not found");

    const inUse = await prisma.user.count({ where: { departmentId: id } });
    if (inUse > 0) throw new HttpError(400, "Department is assigned to employees");

    const assetsInUse = await prisma.asset.count({ where: { departmentId: id } });
    if (assetsInUse > 0) throw new HttpError(400, "Department is linked to assets");

    await prisma.department.delete({ where: { id } });
    return { message: "Department deleted" };
  }

  static async getCategories() {
    return prisma.assetCategory.findMany({ orderBy: { name: "asc" } });
  }

  static async createCategory(data: { name: string; description?: string }) {
    return prisma.assetCategory.create({ data });
  }

  static async updateCategory(id: string, data: { name?: string; description?: string }) {
    const category = await prisma.assetCategory.findUnique({ where: { id } });
    if (!category) throw new HttpError(404, "Category not found");
    return prisma.assetCategory.update({ where: { id }, data });
  }

  static async deleteCategory(id: string) {
    const category = await prisma.assetCategory.findUnique({ where: { id } });
    if (!category) throw new HttpError(404, "Category not found");

    const assetsInUse = await prisma.asset.count({ where: { categoryId: id } });
    if (assetsInUse > 0) throw new HttpError(400, "Category is linked to assets");

    await prisma.assetCategory.delete({ where: { id } });
    return { message: "Category deleted" };
  }

  static async getLocations() {
    return prisma.location.findMany({ orderBy: { name: "asc" } });
  }

  static async createLocation(data: { name: string; description?: string }) {
    return prisma.location.create({ data });
  }

  static async updateLocation(id: string, data: { name?: string; description?: string }) {
    const location = await prisma.location.findUnique({ where: { id } });
    if (!location) throw new HttpError(404, "Location not found");
    return prisma.location.update({ where: { id }, data });
  }

  static async deleteLocation(id: string) {
    const location = await prisma.location.findUnique({ where: { id } });
    if (!location) throw new HttpError(404, "Location not found");
    await prisma.location.delete({ where: { id } });
    return { message: "Location deleted" };
  }
}
