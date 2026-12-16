"use server";

import { createAdminClient, createSessionClient } from "@/lib/supabase/server";
import { mapUserRow, type UserRow } from "@/lib/supabase/mappers";
import { parseStringify } from "@/lib/utils";
import { avatarPlaceholderUrl } from "@/constants";
import { redirect } from "next/navigation";

const getUserByEmail = async (email: string) => {
  const supabase = await createAdminClient();

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", email.toLowerCase())
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as UserRow | null;
};

const handleError = (error: unknown, message: string) => {
  console.log(error, message);
  throw error;
};

const ensureUserProfile = async ({
  id,
  email,
  fullName,
  avatar,
}: {
  id: string;
  email: string;
  fullName?: string;
  avatar?: string;
}) => {
  const admin = await createAdminClient();

  await admin.from("users").upsert(
    {
      id,
      email,
      full_name: fullName?.trim() || email.split("@")[0] || "User",
      avatar: avatar || avatarPlaceholderUrl,
    },
    { onConflict: "id" },
  );
};

export const createAccount = async ({
  fullName,
  email,
  password,
}: {
  fullName: string;
  email: string;
  password: string;
}) => {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await getUserByEmail(normalizedEmail);

    if (existingUser) {
      return parseStringify({
        accountId: null,
        error: "An account with this email already exists. Please sign in.",
      });
    }

    const admin = await createAdminClient();
    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName.trim(),
          avatar: avatarPlaceholderUrl,
        },
      });

    if (createError || !created.user) {
      return parseStringify({
        accountId: null,
        error: createError?.message || "Failed to create account.",
      });
    }

    await ensureUserProfile({
      id: created.user.id,
      email: normalizedEmail,
      fullName,
      avatar: avatarPlaceholderUrl,
    });

    const supabase = await createSessionClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (signInError) {
      return parseStringify({
        accountId: null,
        error: signInError.message,
      });
    }

    return parseStringify({ accountId: created.user.id });
  } catch (error) {
    handleError(error, "Failed to create account");
  }
};

export const signInUser = async ({
  email,
  password,
}: {
  email: string;
  password: string;
}) => {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const supabase = await createSessionClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user) {
      return parseStringify({
        accountId: null,
        error: "Invalid email or password.",
      });
    }

    const existingProfile = await getUserByEmail(normalizedEmail);
    if (!existingProfile) {
      const metadata = data.user.user_metadata || {};
      await ensureUserProfile({
        id: data.user.id,
        email: normalizedEmail,
        fullName: metadata.full_name,
        avatar: metadata.avatar,
      });
    }

    return parseStringify({ accountId: data.user.id });
  } catch (error) {
    handleError(error, "Failed to sign in user");
  }
};

export const getCurrentUser = async () => {
  try {
    const supabase = await createSessionClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) return null;

    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) return null;

    return parseStringify(mapUserRow(profile as UserRow));
  } catch (error) {
    console.log(error);
    return null;
  }
};

export const signOutUser = async () => {
  const supabase = await createSessionClient();

  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  } catch (error) {
    handleError(error, "Failed to sign out user");
  } finally {
    redirect("/sign-in");
  }
};
