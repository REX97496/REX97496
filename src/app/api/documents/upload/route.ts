import { NextRequest, NextResponse } from "next/server";
import { S3Storage } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";

// 支持的文件类型（文档 + 图片 + 视频）
const ALLOWED_TYPES: Record<string, string[]> = {
  // 文档
  "application/pdf": ["pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "application/msword": ["doc"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ["pptx"],
  "application/vnd.ms-powerpoint": ["ppt"],
  // 图片
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/gif": ["gif"],
  "image/webp": ["webp"],
  // 视频
  "video/mp4": ["mp4"],
  "video/quicktime": ["mov"],
  "video/x-msvideo": ["avi"],
  "video/webm": ["webm"],
};

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB（视频文件可能较大）

const VALID_DOC_TYPES = ["opening", "process", "closing"];

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const projectId = formData.get("projectId") as string | null;
    const uploadedBy = formData.get("uploadedBy") as string | null;
    const docType = (formData.get("docType") as string) || "opening"; // opening/process/closing

    if (!file) {
      return NextResponse.json({ error: "未找到文件" }, { status: 400 });
    }

    if (!uploadedBy) {
      return NextResponse.json({ error: "缺少上传者信息" }, { status: 400 });
    }

    if (!VALID_DOC_TYPES.includes(docType)) {
      return NextResponse.json({ error: "无效的文档类型" }, { status: 400 });
    }

    // 验证文件类型
    if (!ALLOWED_TYPES[file.type]) {
      const supportedFormats = Object.values(ALLOWED_TYPES).flat().join(", ").toUpperCase();
      return NextResponse.json(
        { error: `不支持的文件类型: ${file.type}。支持的格式: ${supportedFormats}` },
        { status: 400 }
      );
    }

    // 验证文件大小
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `文件大小超过限制 (最大100MB)` },
        { status: 400 }
      );
    }

    // 校验上传顺序：开题报告上传后才可上传过程性文件，过程性文件上传后才可上传结题报告
    const client = getSupabaseClient();
    const { data: existingDocs } = await client
      .from("documents")
      .select("doc_type")
      .eq("project_id", projectId);

    const hasOpening = existingDocs?.some((d: { doc_type: string }) => d.doc_type === "opening");
    const hasProcess = existingDocs?.some((d: { doc_type: string }) => d.doc_type === "process");

    if (docType === "process" && !hasOpening) {
      return NextResponse.json(
        { error: "请先上传开题报告后再上传过程性文件" },
        { status: 400 }
      );
    }

    if (docType === "closing" && !hasProcess) {
      return NextResponse.json(
        { error: "请先上传过程性文件后再上传结题报告" },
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
      fileName: `documents/${docType}/${Date.now()}_${file.name}`,
      contentType: file.type,
    });

    // 保存文档记录到数据库
    const documentData = {
      project_id: projectId,
      file_name: file.name,
      file_key: fileKey,
      file_type: file.type,
      file_size: file.size,
      uploaded_by: uploadedBy,
      doc_type: docType,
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
