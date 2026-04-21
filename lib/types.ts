import type { Prisma } from '@prisma/client';

export type TodoWithDeps = Prisma.TodoGetPayload<{
  include: { dependencies: { select: { id: true } } };
}>;

export type JsonShape<T> =
  T extends Date ? string :
  T extends Array<infer U> ? JsonShape<U>[] :
  T extends object ? { [K in keyof T]: JsonShape<T[K]> } :
  T;

export type CreateTodoBody = {
  title: string;
  dueDate: string | null;
  notBeforeDate: string | null;
  dependencyIds: number[];
};
