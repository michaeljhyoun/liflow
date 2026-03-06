import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const finances = await prisma.finance.findMany({
    where: { userId: session.user.id },
    orderBy: { date: 'asc' },
  })

  return NextResponse.json(finances)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { type, description, amount, date, category } = body

  if (!type || !description || !amount || !date) {
    return NextResponse.json({ error: 'Required fields missing' }, { status: 400 })
  }

  const finance = await prisma.finance.create({
    data: {
      type,
      description,
      amount: parseFloat(amount),
      date: new Date(date),
      category: category || null,
      userId: session.user.id,
    },
  })

  return NextResponse.json(finance, { status: 201 })
}
