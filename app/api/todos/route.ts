import { NextResponse } from 'next/server';
import { Prisma, Todo } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export async function GET(): Promise<NextResponse<Todo[] | { error: string }>> {
  try {
    const todos = await prisma.todo.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
    return NextResponse.json(todos);
  } catch (error) {
    return NextResponse.json({ error: 'Error fetching todos' }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<NextResponse<Todo | { error: string }>> {
  try {
    const body = (await request.json()) as Prisma.TodoCreateInput;
    if (!body.title || body.title.trim() === '') {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }
    const todo = await prisma.todo.create({ data: body });
    return NextResponse.json(todo, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Error creating todo' }, { status: 500 });
  }
}