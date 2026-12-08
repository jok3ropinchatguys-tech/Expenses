import "server-only";
import { getRepo } from "@/lib/data";
import type { AdminUser } from "@/lib/types";

export async function audit(user: AdminUser, action: string, entity: string, entityId: string | undefined, summary: string) {
  try {
    await getRepo().logAudit({ actorEmail: user.email, action, entity, entityId, summary }, user.id === "local-dev" ? null : user.id);
  } catch {
    console.error("audit log write failed");
  }
}
