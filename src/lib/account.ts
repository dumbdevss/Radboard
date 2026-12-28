import "server-only";
import { cache } from "react";
import { authConfigured, getAuth } from "./auth/server";
import { dbConfigured, query } from "./db";
import { newCandidateId } from "./guest";

/** The signed-in candidate: a Neon Auth user plus their row in public.candidate. */
export interface Account {
  userId: string;
  name: string;
  email: string;
  /** e.g. RB-7K3Q-92HD. Keys the progress saved in this browser. */
  candidateNumber: string;
  /** Epoch milliseconds. */
  createdAt: number;
  paid: boolean;
}

interface CandidateRow {
  user_id: string;
  candidate_number: string;
  created_at: Date;
  paid_at: Date | null;
}

const CANDIDATE_RE = /^RB-[0-9A-Z]{4}-[0-9A-Z]{4}$/;

/**
 * Returns the account's candidate row, creating it on first use. `preferred` reuses a guest's old
 * candidate number (so their saved progress carries over) when it is free.
 */
export async function ensureCandidate(userId: string, preferred?: string): Promise<CandidateRow> {
  const [existing] = await query<CandidateRow>("select * from candidate where user_id = $1", [userId]);
  if (existing) return existing;

  let number = preferred && CANDIDATE_RE.test(preferred) ? preferred : newCandidateId();
  for (let attempt = 0; attempt < 5; attempt++) {
    const [row] = await query<CandidateRow>(
      `insert into candidate (user_id, candidate_number) values ($1, $2)
       on conflict do nothing returning *`,
      [userId, number],
    );
    if (row) return row;
    // Either this user got a row meanwhile, or the number is taken: check, then try a fresh number.
    const [raced] = await query<CandidateRow>("select * from candidate where user_id = $1", [userId]);
    if (raced) return raced;
    number = newCandidateId();
  }
  throw new Error("Could not assign a candidate number");
}

/** The signed-in account, or null. Request-time (reads cookies): call it inside <Suspense>. */
export const getAccount = cache(async (): Promise<Account | null> => {
  if (!authConfigured() || !dbConfigured()) return null;
  const { data } = await getAuth().getSession();
  const user = data?.user;
  if (!user) return null;
  const row = await ensureCandidate(user.id);
  return {
    userId: user.id,
    name: user.name || "Candidate",
    email: user.email,
    candidateNumber: row.candidate_number,
    createdAt: row.created_at.getTime(),
    paid: !!row.paid_at,
  };
});
