import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

type HuntRow = Database["public"]["Tables"]["hunts"]["Row"];

export type Hunt = {
  id: string;
  creatorId: string;
  title: string;
  area: string;
  clue: string;
  description: string;
  creator: string;
  createdAt: string;
  status: HuntRow["status"];
  foundBy: string | null;
  image: string | null;
};

function throwIfError(error: { message: string } | null, operation: string) {
  if (error) throw new Error(`${operation}: ${error.message}`);
}

export async function fetchHunts(
  client: SupabaseClient<Database>,
): Promise<Hunt[]> {
  const { data: huntRows, error: huntsError } = await client
    .from("hunts")
    .select(
      "id, creator_id, title, district, clue, description, image_path, status, created_at",
    )
    .order("created_at", { ascending: false });
  throwIfError(huntsError, "Эрлийг ачаалж чадсангүй");

  if (!huntRows) {
    throw new Error("Эрлийн хүсэлт өгөгдөл буцаасангүй.");
  }
  const rows = huntRows;
  if (rows.length === 0) return [];

  const huntIds = rows.map((hunt) => hunt.id);
  const creatorIds = rows.map((hunt) => hunt.creator_id);
  const { data: claimRows, error: claimsError } = await client
    .from("hunt_claims")
    .select("id, hunt_id, finder_id, created_at")
    .in("hunt_id", huntIds);
  throwIfError(claimsError, "Олдсон бэлгийн мэдээллийг ачаалж чадсангүй");
  if (!claimRows) {
    throw new Error("Олдсон бэлгийн хүсэлт өгөгдөл буцаасангүй.");
  }

  const claims = claimRows;
  const profileIds = [
    ...new Set([
      ...creatorIds,
      ...claims.map((claim) => claim.finder_id),
    ]),
  ];
  const { data: profileRows, error: profilesError } = await client
    .from("profiles")
    .select("id, nickname, created_at")
    .in("id", profileIds);
  throwIfError(profilesError, "Хэрэглэгчийн хочийг ачаалж чадсангүй");
  if (!profileRows) {
    throw new Error("Хэрэглэгчийн хүсэлт өгөгдөл буцаасангүй.");
  }

  const profiles = new Map(
    profileRows.map((profile) => [
      profile.id,
      profile.nickname,
    ]),
  );
  const claimsByHunt = new Map(claims.map((claim) => [claim.hunt_id, claim]));

  return rows.map((row) => {
    const creator = profiles.get(row.creator_id);
    if (!creator) {
      throw new Error(`Эрэл нийтэлсэн хэрэглэгчийн хоч олдсонгүй (${row.id}).`);
    }

    const claim = claimsByHunt.get(row.id);
    let foundBy: string | null = null;
    if (claim) {
      const finder = profiles.get(claim.finder_id);
      if (!finder) {
        throw new Error(`Бэлэг олсон хэрэглэгчийн хоч олдсонгүй (${row.id}).`);
      }
      foundBy = finder;
    }

    const image = row.image_path
      ? client.storage.from("hunt-images").getPublicUrl(row.image_path).data
          .publicUrl
      : null;

    return {
      id: row.id,
      creatorId: row.creator_id,
      title: row.title,
      area: row.district,
      clue: row.clue,
      description: row.description,
      creator,
      createdAt: row.created_at,
      status: row.status,
      foundBy,
      image,
    };
  });
}
