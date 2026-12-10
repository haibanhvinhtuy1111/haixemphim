import { getMovieBrief } from "../../../lib/api";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = (searchParams.get("slug") || "").trim();
    if (!slug) {
      return Response.json({ movie: null }, { status: 400 });
    }
    const movie = await getMovieBrief(slug);
    return Response.json({ movie: movie || null });
  } catch {
    return Response.json({ movie: null }, { status: 200 });
  }
}
