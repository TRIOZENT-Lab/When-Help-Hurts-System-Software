import { NextResponse } from "next/server";
import { authorizeResearcher } from "@/lib/researcher/auth";

export const dynamic = "force-dynamic";

/** Lets the UI decide whether to show the researcher link. The real check is repeated in every researcher route. */
export async function GET() {
  const auth = await authorizeResearcher();
  return NextResponse.json({ allowed: auth.ok }, { status: auth.ok ? 200 : auth.status === 401 ? 401 : 200 });
}
