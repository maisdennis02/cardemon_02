import { requireAdmin } from "@/lib/admin";
import { loadPlans } from "@/lib/plans";

/**
 * Who is on Pro and who of them pays, as JSON. Admin only (ADMIN_EMAIL).
 *
 * /api/admin/usage answers "which menus are being opened"; this answers "who
 * is a customer". Costs one Stripe API call per read. See src/lib/plans.ts.
 */
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const gate = await requireAdmin();
  if (gate) return gate;

  try {
    return Response.json(await loadPlans());
  } catch (err) {
    console.error("[admin/plans] plans failed:", err);
    return Response.json({ error: "database_unavailable" }, { status: 503 });
  }
}
