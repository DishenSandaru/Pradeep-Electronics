
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

async function checkOwner() {
  const supabase = await createClient();

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    return {
      userId: null,
      response: NextResponse.json(
        { error: "Please sign in." },
        { status: 401 }
      ),
    };
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (error || profile?.role !== "owner") {
    return {
      userId: null,
      response: NextResponse.json(
        { error: "Only the store owner can manage admin users." },
        { status: 403 }
      ),
    };
  }

  return { userId, response: null };
}

function checkOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");

  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  return null;
}

// GET: List owner, admin and staff accounts
export async function GET() {
  try {
    const owner = await checkOwner();

    if (owner.response) return owner.response;

    const admin = createAdminClient();

    const allUsers = [];
    let page = 1;

    while (true) {
      const { data, error } = await admin.auth.admin.listUsers({
        page,
        perPage: 1000,
      });

      if (error) throw error;

      allUsers.push(...data.users);

      if (data.users.length < 1000) break;

      page += 1;
    }

    const userIds = allUsers.map((user) => user.id);

    if (userIds.length === 0) {
      return NextResponse.json({ users: [] });
    }

    const { data: profiles, error: profilesError } = await admin
      .from("profiles")
      .select("id, full_name, role")
      .in("id", userIds)
      .in("role", ["owner", "admin", "staff"]);

    if (profilesError) throw profilesError;

    const profileMap = new Map(
      (profiles ?? []).map((profile) => [profile.id, profile])
    );

    const users = allUsers
      .filter((user) => profileMap.has(user.id))
      .map((user) => {
        const profile = profileMap.get(user.id)!;

        return {
          id: user.id,
          email: user.email ?? "",
          full_name: profile.full_name ?? "",
          role: profile.role,
          created_at: user.created_at,
          last_sign_in_at: user.last_sign_in_at ?? null,
          is_banned:
            Boolean(user.banned_until) &&
            new Date(user.banned_until!).getTime() > Date.now(),
        };
      });

    return NextResponse.json({ users });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : "Could not load admin users.",
      },
      { status: 500 }
    );
  }
}

// POST: Invite a new admin or staff member
export async function POST(request: NextRequest) {
  const originError = checkOrigin(request);
  if (originError) return originError;

  const owner = await checkOwner();
  if (owner.response) return owner.response;

  try {
    const body = await request.json();

    const email = String(body.email ?? "").trim().toLowerCase();
    const fullName = String(body.fullName ?? "").trim();
    const role = String(body.role ?? "");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (!fullName || fullName.length > 100) {
      return NextResponse.json(
        { error: "Enter a name between 1 and 100 characters." },
        { status: 400 }
      );
    }

    if (!["admin", "staff"].includes(role)) {
      return NextResponse.json(
        { error: "Only admin and staff roles can be invited." },
        { status: 400 }
      );
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

    if (!siteUrl) {
      throw new Error("NEXT_PUBLIC_SITE_URL is not configured.");
    }

    const admin = createAdminClient();

    const redirectTo = new URL(
      "/auth/confirm?next=%2Fadmin%2Faccept-invite",
      siteUrl
    ).toString();

    const { data, error } = await admin.auth.admin.inviteUserByEmail(
      email,
      {
        data: { full_name: fullName },
        redirectTo,
      }
    );

    if (error) throw error;

    if (!data.user) {
      throw new Error("Supabase did not return the invited user.");
    }

    // The auth trigger creates a customer profile.
    // Replace that default role with the owner-selected role.
    const { error: profileError } = await admin
      .from("profiles")
      .upsert(
        {
          id: data.user.id,
          full_name: fullName,
          role,
        },
        { onConflict: "id" }
      );

    if (profileError) {
      // Best-effort cleanup if the profile could not be provisioned.
      await admin.auth.admin.deleteUser(data.user.id);
      throw profileError;
    }

    return NextResponse.json({
      message: "Invitation email sent successfully.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : "Could not send invitation.",
      },
      { status: 400 }
    );
  }
}

// PATCH: Change role or suspend/reactivate an account
export async function PATCH(request: NextRequest) {
  const originError = checkOrigin(request);
  if (originError) return originError;

  const owner = await checkOwner();
  if (owner.response) return owner.response;

  try {
    const body = await request.json();
    const userId = String(body.userId ?? "");
    const action = String(body.action ?? "");

    if (!userId || userId === owner.userId) {
      return NextResponse.json(
        { error: "Invalid target user." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data: targetProfile, error: targetError } = await admin
      .from("profiles")
      .select("id, role")
      .eq("id", userId)
      .maybeSingle();

    if (targetError) throw targetError;

    if (!targetProfile || !["admin", "staff"].includes(targetProfile.role)) {
      return NextResponse.json(
        { error: "This account cannot be changed from this page." },
        { status: 403 }
      );
    }

    if (action === "role") {
      const newRole = String(body.role ?? "");

      if (!["admin", "staff"].includes(newRole)) {
        return NextResponse.json(
          { error: "Role must be admin or staff." },
          { status: 400 }
        );
      }

      const { error } = await admin
        .from("profiles")
        .update({ role: newRole })
        .eq("id", userId);

      if (error) throw error;

      return NextResponse.json({
        message: "User role updated successfully.",
      });
    }

    if (action === "status") {
      const isActive = body.isActive === true;

      const { error } = await admin.auth.admin.updateUserById(userId, {
        ban_duration: isActive ? "none" : "876000h",
      });

      if (error) throw error;

      return NextResponse.json({
        message: isActive
          ? "User account reactivated."
          : "User account suspended.",
      });
    }

    return NextResponse.json(
      { error: "Unknown action." },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error
          ? error.message
          : "Could not update user.",
      },
      { status: 400 }
    );
  }
}
