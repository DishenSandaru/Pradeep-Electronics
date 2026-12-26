
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SettingsManager from "./SettingsManager";

export default async function SettingsPage() {
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    redirect("/admin/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (error || !profile) {
    redirect("/admin/login");
  }

  if (!["owner", "admin"].includes(profile.role)) {
    redirect("/admin");
  }

  return <SettingsManager />;
}
