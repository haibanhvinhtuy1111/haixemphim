import { search } from "../../../lib/api";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || searchParams.get("keyword") || "").trim();
    const page = Math.max(1, Number(searchParams.get("page")) || 1);

    if (q.length < 2) {
      return Response.json({ items: [], totalPages: 1 });
    }

    const data = await search(q, page);
    return Response.json({
      items: (data.items || []).slice(0, 12),
      totalPages: data.totalPages || 1
    });
  } catch {
    return Response.json({ items: [], totalPages: 1 }, { status: 200 });
  }
}
