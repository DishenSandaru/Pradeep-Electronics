
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProductsManager from "./ProductsManager";

export default async function ProductsPage() {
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

  const allowedRoles = ["owner", "admin", "staff"];

  if (error || !profile || !allowedRoles.includes(profile.role)) {
    redirect("/admin/login");
  }

  return <ProductsManager />;
}
