import prisma from "../../prisma/index.js";
import bcrypt from "bcryptjs";
import { signToken } from "../utils/jwt.js";
import { omitPassword } from "../utils/user.js";
import { HttpError } from "../utils/HttpError.js";
export class AuthService {
    static async login(email, password) {
        if (!email || !password)
            throw new HttpError(400, "Email and password are required");
        const user = await prisma.user.findUnique({
            where: { email },
            include: { department: true },
        });
        if (!user)
            throw new HttpError(401, "Invalid email or password");
        const match = await bcrypt.compare(password, user.password);
        if (!match)
            throw new HttpError(401, "Invalid email or password");
        const token = signToken({ id: user.id, role: user.role });
        return { user: omitPassword(user), token };
    }
    static async getMe(userId) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { department: true },
        });
        if (!user)
            throw new HttpError(404, "User not found");
        return omitPassword(user);
    }
    static async updateProfile(userId, data) {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new HttpError(404, "User not found");
        if (data.newPassword) {
            if (!data.currentPassword)
                throw new HttpError(400, "Current password is required");
            const match = await bcrypt.compare(data.currentPassword, user.password);
            if (!match)
                throw new HttpError(400, "Current password is incorrect");
        }
        const updated = await prisma.user.update({
            where: { id: userId },
            data: {
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                ...(data.newPassword ? { password: await bcrypt.hash(data.newPassword, 10) } : {}),
            },
            include: { department: true },
        });
        return omitPassword(updated);
    }
}
