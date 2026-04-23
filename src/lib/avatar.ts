import { S3Storage } from "coze-coding-dev-sdk";

let storageInstance: S3Storage | null = null;

function getStorage(): S3Storage {
  if (!storageInstance) {
    storageInstance = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: "",
      secretKey: "",
      bucketName: process.env.COZE_BUCKET_NAME,
      region: "cn-beijing",
    });
  }
  return storageInstance;
}

/**
 * 判断一个值是否是 S3 对象存储的 key（而非 http URL）
 * S3 key 通常以目录路径开头，不含 ://
 */
function isStorageKey(value: string): boolean {
  return !value.includes("://");
}

/**
 * 为用户列表批量解析头像签名 URL
 * avatar_url 字段存的是 S3 key，需要生成签名 URL 才能访问
 * 如果已经是 http URL，则直接返回
 */
export async function resolveAvatarUrls<T extends { avatar_url?: string | null }>(
  users: T[]
): Promise<(T & { avatar_url: string | null })[]> {
  if (users.length === 0) return [];

  const storage = getStorage();
  const resolved = await Promise.all(
    users.map(async (u) => {
      if (!u.avatar_url) return { ...u, avatar_url: null as string | null };

      // 如果已经是完整 URL，直接返回
      if (!isStorageKey(u.avatar_url)) {
        return { ...u, avatar_url: u.avatar_url };
      }

      try {
        const url = await storage.generatePresignedUrl({
          key: u.avatar_url,
          expireTime: 86400,
        });
        return { ...u, avatar_url: url };
      } catch {
        return { ...u, avatar_url: null as string | null };
      }
    })
  );

  return resolved;
}

/**
 * 解析单个头像 key 为签名 URL
 */
export async function resolveAvatarUrl(
  avatarKey: string | null | undefined
): Promise<string | null> {
  if (!avatarKey) return null;

  // 如果已经是完整 URL，直接返回
  if (!isStorageKey(avatarKey)) return avatarKey;

  try {
    const storage = getStorage();
    const url = await storage.generatePresignedUrl({
      key: avatarKey,
      expireTime: 86400,
    });
    return url;
  } catch {
    return null;
  }
}
