import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const courses = await prisma.course.findMany({
    where: { userId: session.user.id },
    orderBy: [{ semester: 'asc' }, { name: 'asc' }],
  })

  return NextResponse.json(courses)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { name, code, credits, semester, color, grade, status } = body

    if (!name || !code || !credits || !semester) {
      return NextResponse.json({ error: 'Required fields missing' }, { status: 400 })
    }

    const course = await prisma.course.create({
      data: {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        credits: parseInt(credits),
        semester,
        color: color || '#4ecdc4',
        grade: grade || null,
        status: status || 'completed',
        userId: session.user.id,
      },
    })

    return NextResponse.json(course, { status: 201 })
  } catch (error) {
    console.error('Course POST error:', error)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
