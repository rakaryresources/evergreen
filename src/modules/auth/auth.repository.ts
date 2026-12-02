import { prisma } from "@/lib/db"
import type { User, Account, Session } from "@/generated/prisma/client"

export class AuthRepository {
  async findUserByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } })
  }

  async findUserById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } })
  }

  async createUser(data: {
    email: string
    name?: string
    image?: string
    emailVerified?: boolean
  }): Promise<User> {
    return prisma.user.create({
      data: {
        email: data.email,
        name: data.name ?? null,
        image: data.image ?? null,
        emailVerified: data.emailVerified ?? false,
      },
    })
  }

  async createAccount(data: {
    userId: string
    accountId: string
    providerId: string
    accessToken?: string
    refreshToken?: string
    idToken?: string
    accessTokenExpiresAt?: Date
    refreshTokenExpiresAt?: Date
    scope?: string
  }): Promise<Account> {
    return prisma.account.create({ data })
  }

  async findAccountByProvider(providerId: string, accountId: string): Promise<Account | null> {
    return prisma.account.findUnique({
      where: { providerId_accountId: { providerId, accountId } },
    })
  }

  async createSession(data: {
    userId: string
    token: string
    expiresAt: Date
    ipAddress?: string
    userAgent?: string
  }): Promise<Session> {
    return prisma.session.create({ data })
  }

  async findSessionByToken(token: string): Promise<Session | null> {
    return prisma.session.findUnique({ where: { token }, include: { user: true } })
  }

  async deleteSession(token: string): Promise<void> {
    await prisma.session.delete({ where: { token } }).catch(() => {})
  }

  async deleteSessionsByUserId(userId: string): Promise<void> {
    await prisma.session.deleteMany({ where: { userId } })
  }
}

export const authRepository = new AuthRepository()