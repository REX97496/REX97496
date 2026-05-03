import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, S3Storage } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { extractTextFromDocument } from "@/lib/document-parser";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { documentId } = body;

    if (!documentId) {
      return NextResponse.json({ error: "缺少文档ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    // 获取文档信息
    const { data: doc, error: docError } = await client
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (docError || !doc) {
      return NextResponse.json({ error: "文档不存在" }, { status: 404 });
    }

    // 从对象存储读取文件内容
    const storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: "",
      secretKey: "",
      bucketName: process.env.COZE_BUCKET_NAME,
      region: "cn-beijing",
    });

    const fileBuffer = await storage.readFile({ fileKey: doc.file_key });

    // 提取文本内容
    let fileContent: string;
    try {
      fileContent = await extractTextFromDocument(
        fileBuffer,
        doc.file_type,
        doc.file_name
      );
    } catch {
      fileContent = `[该文件为${doc.file_type}类型的媒体文件: ${doc.file_name}，无法提取文本内容]`;
    }

    // 截取前5000字避免超长内容
    const truncatedContent = fileContent.length > 5000
      ? fileContent.substring(0, 5000) + "\n...(内容过长已截断)"
      : fileContent;

    // 调用 LLM 生成摘要
    const config = new Config();
    const llmClient = new LLMClient(config);

    const messages = [
      {
        role: "system" as const,
        content: `你是一位高效的文档摘要助手。请对用户提供的文档内容进行简洁清晰的总结，帮助读者快速了解文档核心内容，减少完全阅读的时间。

总结要求：
1. 用3-5个要点概括文档的核心内容
2. 每个要点不超过两句话
3. 突出关键信息：研究主题、主要方法、核心发现或结论
4. 语言简洁、信息密度高
5. 如果文档内容为空或无法提取，说明无法生成摘要

请直接输出摘要内容，不要添加"摘要"等标题前缀。`,
      },
      {
        role: "user" as const,
        content: `请总结以下文档内容（文件名: ${doc.file_name}）：\n\n${truncatedContent}`,
      },
    ];

    const response = await llmClient.invoke(messages, {
      model: "doubao-seed-1-6-lite-251015",
      temperature: 0.3,
    });

    const summary = typeof response === "string" ? response : response?.content || "无法生成摘要";

    return NextResponse.json({
      success: true,
      summary,
      fileName: doc.file_name,
    });
  } catch (error) {
    console.error("文档摘要生成失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "生成摘要失败" },
      { status: 500 }
    );
  }
}
