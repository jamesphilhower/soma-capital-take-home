import { NextResponse } from 'next/server';
import { Todo } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { CreateTodoBody } from '@/lib/types';
import { searchPexelsImage } from '@/lib/pexels';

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
    const body = (await request.json()) as CreateTodoBody;
    const allowedKeys = { title: true, dueDate: true } satisfies Record<keyof CreateTodoBody, true>;
    const extras = Object.keys(body).filter((k) => !(k in allowedKeys));
    if (extras.length > 0) {
      return NextResponse.json({ error: `Unexpected fields: ${extras.join(', ')}` }, { status: 400 });
    }
    if (!body.title || body.title.trim() === '') {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }
    if (body.dueDate !== null && isNaN(Date.parse(body.dueDate))) {
      return NextResponse.json({ error: 'Invalid due date' }, { status: 400 });
    }
    const imageUrl = await searchPexelsImage(body.title);
    const todo = await prisma.todo.create({
      data: {
        title: body.title,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        imageUrl,
      },
    });
    return NextResponse.json(todo, { status: 201 });
  } catch (error) {
    console.log(`Error creating Todo: ${error}`)
    return NextResponse.json({ error: 'Error creating todo' }, { status: 500 });
  }
}