import { NextResponse, type NextRequest } from "next/server";
import { getAdminAuth } from "@/lib/firebase/admin";
import { resolveRole } from "@/lib/roles.server";

/** Papel de quem está logado (e grava o papel de contas antigas). */
export async function POST(request: NextRequest) {
  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    return NextResponse.json(
      { error: "Firebase Admin não configurado." },
      { status: 500 }
    );
  }
  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");
  if (!token)
    return NextResponse.json({ error: "Sem login." }, { status: 401 });
  try {
    const { uid } = await adminAuth.verifyIdToken(token);
    return NextResponse.json({ role: await resolveRole(uid) });
  } catch {
    return NextResponse.json({ error: "Login inválido." }, { status: 401 });
  }
}
