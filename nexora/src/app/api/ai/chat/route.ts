import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrgContext } from "@/lib/auth/context";
import { answerQuestion } from "@/lib/ai/service";

export const runtime = "nodejs";
export const maxDuration = 120;

const body = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(2, "Escreva sua pergunta").max(2000, "Pergunta muito longa (máx. 2000 caracteres)"),
});

export async function POST(request: Request) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }
  const parsed = body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const res = await answerQuestion(ctx, parsed.data);
  if (!res.ok) return NextResponse.json(res, { status: res.status });
  return NextResponse.json(res);
}
