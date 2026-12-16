/* eslint-disable no-unused-vars */

declare type FileType = "document" | "image" | "video" | "audio" | "other";

declare interface UserDocument {
  id: string;
  accountId: string;
  fullName: string;
  email: string;
  avatar: string;
  createdAt: string;
  updatedAt: string;
}

declare interface FileOwner {
  id: string;
  fullName: string;
  email: string;
  avatar: string;
}

declare interface FileDocument {
  id: string;
  type: FileType;
  name: string;
  url: string;
  extension: string;
  size: number;
  ownerId: string;
  accountId: string;
  users: string[];
  storagePath: string;
  createdAt: string;
  updatedAt: string;
  owner: FileOwner;
}

declare interface ActionType {
  label: string;
  icon: string;
  value: string;
}

declare interface SearchParamProps {
  params?: Promise<{ [key: string]: string | string[] | undefined }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

declare interface CreateFileRecordProps {
  fileName: string;
  fileSize: number;
  storagePath: string;
  path: string;
}
declare interface GetFilesProps {
  types: FileType[];
  searchText?: string;
  sort?: string;
  limit?: number;
}
declare interface RenameFileProps {
  fileId: string;
  name: string;
  extension: string;
  path: string;
}
declare interface UpdateFileUsersProps {
  fileId: string;
  emails: string[];
  path: string;
}
declare interface DeleteFileProps {
  fileId: string;
  storagePath: string;
  path: string;
}

declare interface FileUploaderProps {
  ownerId: string;
  accountId: string;
  className?: string;
}

declare interface MobileNavigationProps {
  id: string;
  accountId: string;
  fullName: string;
  avatar: string;
  email: string;
}
declare interface SidebarProps {
  fullName: string;
  avatar: string;
  email: string;
}

declare interface ThumbnailProps {
  type: string;
  extension: string;
  url: string;
  className?: string;
  imageClassName?: string;
}

declare interface ShareInputProps {
  file: FileDocument;
  onInputChange: (emails: string[]) => void;
  onRemove: (email: string) => void;
}
