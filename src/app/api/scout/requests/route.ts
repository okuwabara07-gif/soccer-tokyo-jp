import { admin } from "@/lib/partner";
import { openRequests } from "@/lib/scout-requests";
import { fail, json, scoutReady } from "@/lib/scout";

export const dynamic = "force-dynamic";
export async function GET() {
  if (!scoutReady()) return fail("not_found", 404);
  return json({ requests: await openRequests(admin()) });
}
