import { NextRequest, NextResponse } from "next/server";
import { S3Storage } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

// 上传头像
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const userId = formData.get("userId") as string | null;

    if (!file) {
      return NextResponse.json({ error: "未找到文件" }, { status: 400 });
    }

    if (!userId) {
      return NextResponse.json({ error: "缺少用户ID" }, { status: 400 });
    }

    // 验证文件类型
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "不支持的图片格式，请上传 JPG/PNG/GIF/WebP" },
        { status: 400 }
      );
    }

    // 验证文件大小
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "图片大小超过限制 (最大5MB)" },
        { status: 400 }
      );
    }

    // 上传到对象存储
    const storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: "",
      secretKey: "",
      bucketName: process.env.COZE_BUCKET_NAME,
      region: "cn-beijing",
    });

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const fileKey = await storage.uploadFile({
      fileContent: fileBuffer,
      fileName: `avatars/${userId}/${Date.now()}_${file.name}`,
      contentType: file.type,
    });

    // 更新用户头像 key
    const client = getSupabaseClient();
    const { error: updateError } = await client
      .from("users")
      .update({ avatar_url: fileKey })
      .eq("id", userId);

    if (updateError) {
      throw new Error(`更新头像失败: ${updateError.message}`);
    }

    // 生成签名 URL 返回给前端
    const avatarUrl = await storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 86400,
    });

    return NextResponse.json({ success: true, avatarUrl, avatarKey: fileKey });
  } catch (error) {
    console.error("头像上传失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "上传失败" },
      { status: 500 }
    );
  }
}

// 获取头像签名 URL
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get("key");

    if (!key) {
      return NextResponse.json({ error: "缺少文件key" }, { status: 400 });
    }

    const storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: "",
      secretKey: "",
      bucketName: process.env.COZE_BUCKET_NAME,
      region: "cn-beijing",
    });

    const url = await storage.generatePresignedUrl({
      key,
      expireTime: 86400,
    });

    return NextResponse.json({ url });
  } catch (error) {
    console.error("获取头像URL失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "获取失败" },
      { status: 500 }
    );
  }
}
