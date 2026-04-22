import { NextRequest, NextResponse } from "next/server";
import { S3Storage } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";

// 支持的文件类型
const ALLOWED_TYPES: Record<string, string[]> = {
  "application/pdf": ["pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "application/msword": ["doc"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ["pptx"],
  "application/vnd.ms-powerpoint": ["ppt"],
};

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const projectId = formData.get("projectId") as string | null;
    const uploadedBy = formData.get("uploadedBy") as string | null; // 上传者ID

    if (!file) {
      return NextResponse.json({ error: "未找到文件" }, { status: 400 });
    }

    if (!uploadedBy) {
      return NextResponse.json({ error: "缺少上传者信息" }, { status: 400 });
    }

    // 验证文件类型
    if (!ALLOWED_TYPES[file.type]) {
      return NextResponse.json(
        { error: `不支持的文件类型: ${file.type}。支持的格式: PDF, DOC, DOCX, PPT, PPTX` },
        { status: 400 }
      );
    }

    // 验证文件大小
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `文件大小超过限制 (最大50MB)` },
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
      fileName: `documents/${Date.now()}_${file.name}`,
      contentType: file.type,
    });

    // 保存文档记录到数据库
    const client = getSupabaseClient();
    const documentData = {
      project_id: projectId,
      file_name: file.name,
      file_key: fileKey,
      file_type: file.type,
      file_size: file.size,
      uploaded_by: uploadedBy,
    };

    const { data, error } = await client
      .from("documents")
      .insert(documentData)
      .select()
      .single();

    if (error) {
      throw new Error(`保存文档记录失败: ${error.message}`);
    }

    return NextResponse.json({
      success: true,
      document: data,
    });
  } catch (error) {
    console.error("上传失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "上传失败" },
      { status: 500 }
    );
  }
}
