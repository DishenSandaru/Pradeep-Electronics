
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OrdersManager from "./OrdersManager";

export default async function OrdersPage() {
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

  if (
    error ||
    !profile ||
    !["owner", "admin", "staff"].includes(profile.role)
  ) {
    redirect("/admin/login");
  }

  return <OrdersManager />;
}
