import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      nickname: true,
      birthday: true,
      timezone: true,
      profileColor: true,
      graduationCredits: true,
      createdAt: true,
    },
  })

  return NextResponse.json(user)
}

export async function PATCH(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { nickname, birthday, timezone, profileColor, email, password, newPassword, graduationCredits } = body

    const updateData: Record<string, unknown> = {}

    if (nickname !== undefined) updateData.nickname = nickname
    if (birthday !== undefined) updateData.birthday = birthday ? new Date(birthday) : null
    if (timezone !== undefined) updateData.timezone = timezone
    if (profileColor !== undefined) updateData.profileColor = profileColor
    if (email !== undefined) updateData.email = email
    if (graduationCredits !== undefined) updateData.graduationCredits = parseInt(graduationCredits)

    if (newPassword && password) {
      const user = await prisma.user.findUnique({ where: { id: session.user.id } })
      if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

      const isValid = await bcrypt.compare(password, user.password)
      if (!isValid) return NextResponse.json({ error: 'Current password incorrect' }, { status: 400 })

      updateData.password = await bcrypt.hash(newPassword, 10)
    }

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        nickname: true,
        birthday: true,
        timezone: true,
        profileColor: true,
        graduationCredits: true,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('User PATCH error:', error)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  await prisma.user.delete({ where: { id: session.user.id } })
  return NextResponse.json({ success: true })
}
