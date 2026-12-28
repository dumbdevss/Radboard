import "server-only";
import { getAccount } from "./account";
import type { Guest } from "./guest";

/**
 * The signed-in candidate in the shape the client components use, or null.
 * Request-time: call it inside <Suspense>.
 */
export async function getGuest(): Promise<Guest | null> {
  const account = await getAccount();
  if (!account) return null;
  return {
    id: account.candidateNumber,
    name: account.name,
    email: account.email,
    createdAt: account.createdAt,
    paid: account.paid,
  };
}
