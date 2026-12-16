export interface UserRow {
  id: string;
  full_name: string;
  email: string;
  avatar: string;
  created_at: string;
  updated_at: string;
}

export interface FileOwnerRow {
  id: string;
  full_name: string;
  email: string;
  avatar: string;
}

export interface FileRow {
  id: string;
  type: FileType;
  name: string;
  url: string;
  extension: string;
  size: number;
  owner_id: string;
  account_id: string;
  users: string[] | null;
  storage_path: string;
  created_at: string;
  updated_at: string;
  owner?: FileOwnerRow | FileOwnerRow[] | null;
}

export const mapUserRow = (row: UserRow): UserDocument => ({
  id: row.id,
  accountId: row.id,
  fullName: row.full_name,
  email: row.email,
  avatar: row.avatar,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const mapFileRow = (row: FileRow): FileDocument => {
  const ownerObj = Array.isArray(row.owner) ? row.owner[0] : row.owner;

  return {
    id: row.id,
    type: row.type,
    name: row.name,
    url: row.url,
    extension: row.extension,
    size: Number(row.size),
    ownerId: row.owner_id,
    accountId: row.account_id,
    users: row.users ?? [],
    storagePath: row.storage_path,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    owner: {
      id: ownerObj?.id || row.owner_id,
      fullName: ownerObj?.full_name || "Unknown",
      email: ownerObj?.email || "",
      avatar: ownerObj?.avatar || "",
    },
  };
};
