import { findBackupServers } from "../../../lib/api";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = (searchParams.get("slug") || "").trim();
    const name = (searchParams.get("name") || "").trim();
    const origin_name = (searchParams.get("origin") || "").trim();
    const tmdbId = (searchParams.get("tmdbId") || "").trim();

    if (!slug && !name) {
      return Response.json({ servers: [] });
    }

    const servers = await findBackupServers({ slug, name, origin_name, tmdbId });
    return Response.json({ servers });
  } catch {
    return Response.json({ servers: [] }, { status: 200 });
  }
}
