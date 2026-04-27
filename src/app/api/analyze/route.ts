import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, S3Storage } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { extractTextFromDocument } from "@/lib/document-parser";

// 分析维度配置
const ANALYSIS_DIMENSIONS = [
  {
    key: "scientific_score",
    name: "科学性",
    description: "评估项目的科学理论基础、研究方法的科学性和逻辑性",
  },
  {
    key: "division_score",
    name: "小组分工",
    description: "评估团队分工是否合理、任务分配是否均衡",
  },
  {
    key: "accuracy_score",
    name: "准确性",
    description: "评估数据准确性、结论可靠性和引用正确性",
  },
  {
    key: "innovation_score",
    name: "创新性",
    description: "评估项目的创新点、新颖性和独特价值",
  },
];

interface AnalysisResult {
  scientific_score: number;
  division_score: number;
  accuracy_score: number;
  innovation_score: number;
  total_score: number;
  analysis_content: string;
  suggestions: string;
}

async function analyzeDocument(
  fileContent: string,
  fileName: string
): Promise<AnalysisResult> {
  const config = new Config();
  const client = new LLMClient(config);

  const systemPrompt = `你是一位专业的项目评审专家，负责评估学术项目报告。请基于以下维度对项目进行评分和分析：

${ANALYSIS_DIMENSIONS.map((d) => `- ${d.name}: ${d.description}`).join("\n")}

评分标准：
- 90-100分: 优秀，无明显问题
- 80-89分: 良好，有少量可改进之处
- 70-79分: 一般，存在一些问题需要改进
- 60-69分: 较差，存在明显问题
- 0-59分: 不合格，存在严重问题

请严格按照以下JSON格式输出分析结果（不要包含任何其他文字）：
{
  "scientific_score": <0-100的数字>,
  "division_score": <0-100的数字>,
  "accuracy_score": <0-100的数字>,
  "innovation_score": <0-100的数字>,
  "analysis_content": "<详细的分析内容，包含各维度的具体评价>",
  "suggestions": "<改进建议，针对发现的问题提出具体可行的改进方案>"
}`;

  const messages = [
    { role: "system" as const, content: systemPrompt },
    {
      role: "user" as const,
      content: `请分析以下文档内容（文件名: ${fileName}）：\n\n${fileContent}`,
    },
  ];

  const response = await client.invoke(messages, {
    model: "doubao-seed-1-8-251228",
    temperature: 0.3,
  });

  // 解析JSON结果
  const jsonMatch = response.content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("无法解析分析结果");
  }

  const result = JSON.parse(jsonMatch[0]);

  // 计算总分（加权平均）
  const weights = [0.3, 0.2, 0.3, 0.2]; // 科学性30%，分工20%，准确性30%，创新性20%
  result.total_score =
    result.scientific_score * weights[0] +
    result.division_score * weights[1] +
    result.accuracy_score * weights[2] +
    result.innovation_score * weights[3];

  return result;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { projectId, documentId } = body;

    if (!projectId || !documentId) {
      return NextResponse.json(
        { error: "缺少项目ID或文档ID" },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 获取文档信息
    const { data: doc, error: docError } = await client
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (docError || !doc) {
      throw new Error(`获取文档失败: ${docError?.message}`);
    }

    // 更新项目状态为分析中
    await client
      .from("projects")
      .update({ status: "analyzing" })
      .eq("id", projectId);

    // 从对象存储读取文件内容
    const storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: "",
      secretKey: "",
      bucketName: process.env.COZE_BUCKET_NAME,
      region: "cn-beijing",
    });

    const fileBuffer = await storage.readFile({ fileKey: doc.file_key });

    // 根据文件类型提取文本内容
    const fileContent = await extractTextFromDocument(fileBuffer, doc.file_type, doc.file_name);

    // 进行AI分析
    const analysisResult = await analyzeDocument(fileContent, doc.file_name);

    // 保存分析结果
    const { data: analysis, error: analysisError } = await client
      .from("analyses")
      .insert({
        project_id: projectId,
        document_id: documentId,
        ...analysisResult,
      })
      .select()
      .single();

    if (analysisError) {
      throw new Error(`保存分析结果失败: ${analysisError.message}`);
    }

    // 更新项目状态为已完成
    await client
      .from("projects")
      .update({ status: "completed" })
      .eq("id", projectId);

    return NextResponse.json({
      success: true,
      analysis,
    });
  } catch (error) {
    console.error("分析失败:", error);

    // 尝试恢复项目状态
    try {
      const body = await request.clone().json();
      if (body.projectId) {
        const client = getSupabaseClient();
        await client
          .from("projects")
          .update({ status: "pending" })
          .eq("id", body.projectId);
      }
    } catch {
      // 忽略恢复失败
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "分析失败" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const documentId = searchParams.get("documentId");

    const client = getSupabaseClient();

    let query = client
      .from("analyses")
      .select(
        `
        *,
        projects (name, group_id, groups (name)),
        documents (file_name, file_type)
      `
      )
      .order("created_at", { ascending: false });

    if (projectId) {
      query = query.eq("project_id", projectId);
    }

    if (documentId) {
      query = query.eq("document_id", documentId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询分析结果失败: ${error.message}`);
    }

    return NextResponse.json({ analyses: data });
  } catch (error) {
    console.error("查询分析结果失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}
