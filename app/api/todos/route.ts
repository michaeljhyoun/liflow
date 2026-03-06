import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const todos = await prisma.todo.findMany({
    where: { userId: session.user.id },
    orderBy: [{ completed: 'asc' }, { deadline: 'asc' }],
  })

  return NextResponse.json(todos)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { task, priority, color, deadline, addToCalendar } = body

    if (!task?.trim()) {
      return NextResponse.json({ error: 'Task is required' }, { status: 400 })
    }

    const todo = await prisma.todo.create({
      data: {
        task: task.trim(),
        priority: priority || 'medium',
        color: color || '#e6d54f',
        deadline: deadline ? new Date(deadline) : null,
        addToCalendar: addToCalendar === true,
        userId: session.user.id,
      },
    })

    return NextResponse.json(todo, { status: 201 })
  } catch (error) {
    console.error('Todo POST error:', error)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
