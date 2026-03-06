import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const items = await prisma.recurringItem.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json(items)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { type, description, amount, frequency, lastPaidDate, dayOfMonth, color } = body

  if (!type || !description || !amount || !frequency) {
    return NextResponse.json({ error: 'Required fields missing' }, { status: 400 })
  }

  const item = await prisma.recurringItem.create({
    data: {
      type,
      description,
      amount: parseFloat(amount),
      frequency,
      lastPaidDate: lastPaidDate ? new Date(lastPaidDate) : null,
      dayOfMonth: dayOfMonth ? parseInt(dayOfMonth) : null,
      color: color || '#e6d54f',
      userId: session.user.id,
    },
  })
  return NextResponse.json(item, { status: 201 })
}
