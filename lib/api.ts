import { JsonShape } from './types';

export async function apiGet<T>(url: string): Promise<JsonShape<T>> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET ${url} failed: ${res.status}`);
  return (await res.json()) as JsonShape<T>;
}

export async function apiPost<TBody, TResult>(
  url: string,
  body: TBody,
): Promise<JsonShape<TResult>> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`POST ${url} failed: ${res.status}`);
  return (await res.json()) as JsonShape<TResult>;
}

export async function apiDelete(url: string): Promise<void> {
  const res = await fetch(url, { method: 'DELETE' });
  if (!res.ok) throw new Error(`DELETE ${url} failed: ${res.status}`);
}
