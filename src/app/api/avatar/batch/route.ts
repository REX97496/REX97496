import { NextRequest, NextResponse } from "next/server";
import { S3Storage } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";

// 批量获取用户头像签名 URL
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userIds } = body as { userIds: string[] };

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ avatars: {} }, { status: 200 });
    }

    const client = getSupabaseClient();

    // 查询用户的头像 key
    const { data: users, error } = await client
      .from("users")
      .select("id, avatar_url")
      .in("id", userIds);

    if (error) {
      throw new Error(`查询用户头像失败: ${error.message}`);
    }

    // 为有头像 key 的用户生成签名 URL
    const storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: "",
      secretKey: "",
      bucketName: process.env.COZE_BUCKET_NAME,
      region: "cn-beijing",
    });

    const avatars: Record<string, string> = {};

    await Promise.all(
      (users || [])
        .filter((u: { avatar_url: string | null }) => u.avatar_url)
        .map(async (u: { id: string; avatar_url: string }) => {
          try {
            const url = await storage.generatePresignedUrl({
              key: u.avatar_url,
              expireTime: 86400,
            });
            avatars[u.id] = url;
          } catch {
            // 跳过生成失败的
          }
        })
    );

    return NextResponse.json({ avatars });
  } catch (error) {
    console.error("批量获取头像URL失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "获取失败" },
      { status: 500 }
    );
  }
}
