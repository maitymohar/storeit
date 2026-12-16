"use server";

import { createSessionClient } from "@/lib/supabase/server";
import { supabaseConfig } from "@/lib/supabase/config";
import { mapFileRow, type FileRow } from "@/lib/supabase/mappers";
import { constructFileUrl, getFileType, parseStringify } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/actions/user.actions";

const FILE_SELECT =
  "*, owner:users!files_owner_id_fkey(id, full_name, email, avatar)";

const SORT_COLUMN_MAP: Record<string, string> = {
  $createdAt: "created_at",
  createdAt: "created_at",
  created_at: "created_at",
  name: "name",
  size: "size",
};

const handleError = (error: unknown, message: string) => {
  console.log(error, message);
  throw error;
};

const sanitizeStorageFileName = (fileName: string) =>
  fileName.replace(/[^a-zA-Z0-9._-]/g, "_");

export const createSignedUploadUrl = async ({
  fileName,
}: {
  fileName: string;
}) => {
  const supabase = await createSessionClient();

  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) throw new Error("User is not authenticated.");

    const storagePath = `${currentUser.id}/${crypto.randomUUID()}-${sanitizeStorageFileName(fileName)}`;

    const { data, error } = await supabase.storage
      .from(supabaseConfig.bucketId)
      .createSignedUploadUrl(storagePath);

    if (error || !data) throw error || new Error("Failed to create upload URL");

    return parseStringify({
      storagePath,
      token: data.token,
      signedUrl: data.signedUrl,
    });
  } catch (error) {
    handleError(error, "Failed to create signed upload URL");
  }
};

export const createFileRecord = async ({
  fileName,
  fileSize,
  storagePath,
  path,
}: CreateFileRecordProps) => {
  const supabase = await createSessionClient();

  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) throw new Error("User is not authenticated.");

    if (!storagePath.startsWith(`${currentUser.id}/`)) {
      throw new Error("Invalid storage path for current user.");
    }

    const { type, extension } = getFileType(fileName);
    const fileRecord = {
      type,
      name: fileName,
      url: constructFileUrl(storagePath),
      extension,
      size: fileSize,
      owner_id: currentUser.id,
      account_id: currentUser.id,
      users: [],
      storage_path: storagePath,
    };

    const { data: newFile, error: insertError } = await supabase
      .from("files")
      .insert(fileRecord)
      .select(FILE_SELECT)
      .single();

    if (insertError || !newFile) {
      await supabase.storage
        .from(supabaseConfig.bucketId)
        .remove([storagePath]);
      handleError(insertError, "Failed to create file record");
    }

    revalidatePath(path);
    return parseStringify(mapFileRow(newFile as FileRow));
  } catch (error) {
    handleError(error, "Failed to save file metadata");
  }
};

export const getFiles = async ({
  types = [],
  searchText = "",
  sort = "created_at-desc",
  limit,
}: GetFilesProps) => {
  const supabase = await createSessionClient();

  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) throw new Error("User not found");

    // RLS enforces (owner_id = auth.uid() OR email in users)
    let query = supabase.from("files").select(FILE_SELECT, { count: "exact" });

    if (types.length > 0) {
      query = query.in("type", types);
    }

    if (searchText) {
      query = query.ilike("name", `%${searchText}%`);
    }

    const [rawSortBy, orderBy] = (sort || "created_at-desc").split("-");
    const sortColumn = SORT_COLUMN_MAP[rawSortBy] || "created_at";
    query = query.order(sortColumn, { ascending: orderBy === "asc" });

    if (limit) {
      query = query.limit(limit);
    }

    const { data, count, error } = await query;
    if (error) throw error;

    const documents = (data ?? []).map((row) => mapFileRow(row as FileRow));
    return parseStringify({ documents, total: count ?? documents.length });
  } catch (error) {
    handleError(error, "Failed to get files");
  }
};

export const renameFile = async ({
  fileId,
  name,
  extension,
  path,
}: RenameFileProps) => {
  const supabase = await createSessionClient();

  try {
    const trimmedName = name.trim();
    const newName =
      extension && !trimmedName.endsWith(`.${extension}`)
        ? `${trimmedName}.${extension}`
        : trimmedName;

    const { data: updatedFile, error } = await supabase
      .from("files")
      .update({ name: newName })
      .eq("id", fileId)
      .select(FILE_SELECT)
      .single();

    if (error) throw error;

    revalidatePath(path);
    return parseStringify(mapFileRow(updatedFile as FileRow));
  } catch (error) {
    handleError(error, "Failed to rename file");
  }
};

export const updateFileUsers = async ({
  fileId,
  emails,
  path,
}: UpdateFileUsersProps) => {
  const supabase = await createSessionClient();

  try {
    const cleanedEmails = Array.from(
      new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean)),
    );

    const { data: updatedFile, error } = await supabase
      .from("files")
      .update({ users: cleanedEmails })
      .eq("id", fileId)
      .select(FILE_SELECT)
      .single();

    if (error) throw error;

    revalidatePath(path);
    return parseStringify(mapFileRow(updatedFile as FileRow));
  } catch (error) {
    handleError(error, "Failed to update shared users");
  }
};

export const deleteFile = async ({
  fileId,
  storagePath,
  path,
}: DeleteFileProps) => {
  const supabase = await createSessionClient();

  try {
    const { data: deletedFile, error } = await supabase
      .from("files")
      .delete()
      .eq("id", fileId)
      .select("storage_path")
      .single();

    if (error) throw error;

    const pathToRemove = deletedFile?.storage_path || storagePath;
    if (pathToRemove) {
      const { error: storageError } = await supabase.storage
        .from(supabaseConfig.bucketId)
        .remove([pathToRemove]);

      if (storageError) {
        console.log(storageError, "Failed to remove file from storage");
      }
    }

    revalidatePath(path);
    return parseStringify({ status: "success" });
  } catch (error) {
    handleError(error, "Failed to delete file");
  }
};

// ============================== TOTAL FILE SPACE USED
export async function getTotalSpaceUsed() {
  try {
    const supabase = await createSessionClient();
    const currentUser = await getCurrentUser();
    if (!currentUser) throw new Error("User is not authenticated.");

    const { data: files, error } = await supabase
      .from("files")
      .select("type, size, updated_at")
      .eq("owner_id", currentUser.id);

    if (error) throw error;

    const totalSpace = {
      image: { size: 0, latestDate: "" },
      document: { size: 0, latestDate: "" },
      video: { size: 0, latestDate: "" },
      audio: { size: 0, latestDate: "" },
      other: { size: 0, latestDate: "" },
      used: 0,
      all: 2 * 1024 * 1024 * 1024 /* 2GB available bucket storage */,
    };

    (files ?? []).forEach((file) => {
      const fileType = file.type as FileType;
      const fileSize = Number(file.size) || 0;
      totalSpace[fileType].size += fileSize;
      totalSpace.used += fileSize;

      if (
        !totalSpace[fileType].latestDate ||
        new Date(file.updated_at) > new Date(totalSpace[fileType].latestDate)
      ) {
        totalSpace[fileType].latestDate = file.updated_at;
      }
    });

    return parseStringify(totalSpace);
  } catch (error) {
    handleError(error, "Error calculating total space used");
  }
}
