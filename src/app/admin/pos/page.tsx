import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminPosClient from "./AdminPosClient";

export default async function AdminPosPage() {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    redirect("/admin/login?next=/admin/pos");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (
    profileError ||
    !profile ||
    !["owner", "admin"].includes(profile.role)
  ) {
    redirect("/admin");
  }

  return <AdminPosClient />;
}
