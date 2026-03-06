import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const events = await prisma.event.findMany({
    where: { userId: session.user.id },
    orderBy: { date: 'asc' },
  })

  return NextResponse.json(events)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { type, title, date, time, notes, color, todoId } = body

  if (!type || !title || !date) {
    return NextResponse.json({ error: 'Required fields missing' }, { status: 400 })
  }

  const event = await prisma.event.create({
    data: {
      type,
      title,
      date: new Date(date),
      time: time || null,
      notes: notes || null,
      color: color || '#e6d54f',
      todoId: todoId || null,
      userId: session.user.id,
    },
  })

  return NextResponse.json(event, { status: 201 })
}
