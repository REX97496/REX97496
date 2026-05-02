import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, S3Storage } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { extractTextFromDocument } from "@/lib/document-parser";

// 研究方案评估维度
const RESEARCH_PLAN_DIMENSIONS = [
  {
    key: "background",
    name: "研究背景与意义",
    maxScore: 15,
    subItems: [
      { name: "问题来源清晰", score: 5, standard: "1=问题模糊；3=基本清楚；5=来源清晰、有依据", suggestion: "建议明确问题产生的具体情境" },
      { name: "研究现状了解", score: 5, standard: "1=无现状分析；3=有提及但不够；5=现状梳理充分", suggestion: "建议补充文献或典型案例" },
      { name: "研究意义实际", score: 5, standard: "1=无意义；3=意义笼统；5=意义具体、有实践价值", suggestion: "建议说明对文化/社会/学习的实际作用" },
    ],
  },
  {
    key: "objective",
    name: "研究目的",
    maxScore: 10,
    subItems: [
      { name: "目的明确具体", score: 5, standard: "1=目的模糊；3=较清楚但缺动词；5=动词开头、2-3条、可操作", suggestion: '建议用"了解…观察…探究…提出建议…"等动词' },
      { name: "与研究主题匹配", score: 5, standard: "1=偏离主题；3=部分相关；5=紧密围绕河南/江南课题", suggestion: "建议聚焦当地饮食、习俗、文化等核心内容" },
    ],
  },
  {
    key: "method",
    name: "研究方法与内容",
    maxScore: 15,
    subItems: [
      { name: "方法选择合理", score: 5, standard: "1=方法不当；3=基本合理；5=方法恰当（如问卷、考察、文献）", suggestion: "建议说明为什么选择这些方法" },
      { name: "实施步骤清晰", score: 5, standard: "1=无步骤；3=有框架但缺细节；5=步骤具体、可执行", suggestion: "建议补充时间、地点、对象、工具等" },
      { name: "工具材料明确", score: 5, standard: "1=未列出；3=列出但不全；5=工具齐全、用途说明", suggestion: "建议列出记录表、测量工具、软件等" },
    ],
  },
  {
    key: "feasibility",
    name: "可行性分析",
    maxScore: 10,
    subItems: [
      { name: "人员/时间/场地/设备分析", score: 5, standard: "1=未分析；3=部分分析；5=全面分析并提应对策略", suggestion: "建议指出可能困难及解决办法" },
      { name: "获得支持说明", score: 5, standard: "1=无说明；3=有提及；5=说明教师/专家/家长等支持", suggestion: "建议明确需要的帮助来源" },
    ],
  },
  {
    key: "plan",
    name: "研究计划与分工",
    maxScore: 10,
    subItems: [
      { name: "时间安排合理", score: 5, standard: "1=混乱；3=基本合理；5=具体到天/阶段", suggestion: "建议细化关键节点" },
      { name: "人员分工明确", score: 5, standard: "1=无分工；3=有分工但不具体；5=任务到人、职责清晰", suggestion: "建议明确负责人与配合方式" },
    ],
  },
  {
    key: "result",
    name: "预期成果",
    maxScore: 10,
    subItems: [
      { name: "成果形式明确", score: 5, standard: "1=无预期；3=有但模糊；5=具体（报告/建议/设计等）", suggestion: "建议说明成果如何展示或使用" },
      { name: "与研究目的一致", score: 5, standard: "1=不匹配；3=部分匹配；5=高度一致", suggestion: "建议调整成果形式以达成目标" },
    ],
  },
  {
    key: "innovation",
    name: "创新性",
    maxScore: 15,
    subItems: [
      { name: "选题或视角新颖", score: 5, standard: "1=常见；3=略有新意；5=独特视角（如比较、跨学科、新问题）", suggestion: "建议尝试对比两地或引入多学科" },
      { name: "方法或思路有创意", score: 5, standard: "1=常规；3=有尝试；5=方法创新（如GIS、视频分析、设计实验）", suggestion: "建议引入技术工具或参与式方法" },
      { name: "预期成果有亮点", score: 5, standard: "1=无亮点；3=一般；5=有独特产出（如文创、手册、建议书）", suggestion: "建议设计可视化或可传播的成果" },
    ],
  },
  {
    key: "extra",
    name: "AI额外评估维度",
    maxScore: 15,
    subItems: [
      { name: "主题契合河南/江南/西安", score: 5, standard: "1=偏离；3=部分相关；5=高度契合当地文化特色", suggestion: "建议聚焦具体饮食、习俗、遗址等" },
      { name: "跨学科整合度", score: 5, standard: "1=单一学科；3=有整合意识；5=自然融合地理/历史/数学/艺术等", suggestion: "建议引入气候、历史背景、比例分析等" },
      { name: "可执行性（初中生水平）", score: 5, standard: "1=不可行；3=基本可行；5=完全适合初中生能力", suggestion: "建议降低难度或明确辅助资源" },
    ],
  },
];

// 研究报告评估维度
const RESEARCH_REPORT_DIMENSIONS = [
  {
    key: "background",
    name: "结构与规范性",
    maxScore: 15,
    subItems: [
      { name: "包含摘要、引言、方法、结果、分析、结论等", score: 5, standard: "1=结构混乱；3=基本完整；5=规范完整", suggestion: "建议补充缺失部分（如摘要、参考文献）" },
      { name: "格式规范（标题、图表、引用）", score: 5, standard: "1=不规范；3=部分规范；5=格式统一、清晰", suggestion: "建议统一图表编号、引用格式" },
      { name: "语言通顺、无错别字", score: 5, standard: "1=语病多；3=基本通顺；5=表达流畅", suggestion: "建议修改语病或术语" },
    ],
  },
  {
    key: "objective",
    name: "数据与证据",
    maxScore: 15,
    subItems: [
      { name: "数据真实、来源明确", score: 5, standard: "1=无来源；3=有来源但不详细；5=来源清晰可信", suggestion: "建议注明问卷、测量、观察等来源" },
      { name: "图表清晰、标注完整", score: 5, standard: "1=无图表；3=图表但有缺漏；5=图表规范、可读性强", suggestion: "建议补充图题、坐标轴说明" },
      { name: "证据支撑论点", score: 5, standard: "1=无证据；3=证据不足；5=证据充分、直接支持", suggestion: "建议补充原始数据或照片" },
    ],
  },
  {
    key: "method",
    name: "分析与论证",
    maxScore: 15,
    subItems: [
      { name: "分析有逻辑", score: 5, standard: "1=无逻辑；3=基本合理；5=层次清晰、因果明确", suggestion: "建议使用对比、分类、因果分析" },
      { name: "结论有依据", score: 5, standard: "1=结论凭空；3=有部分依据；5=结论完全来自数据/观察", suggestion: "建议引用具体数据支持结论" },
      { name: "深度与批判性", score: 5, standard: "1=表面描述；3=有简单分析；5=深入挖掘原因或矛盾", suggestion: "建议探讨问题背后的地理/历史因素" },
    ],
  },
  {
    key: "feasibility",
    name: "结论与建议",
    maxScore: 10,
    subItems: [
      { name: "结论与研究目的对应", score: 5, standard: "1=不对应；3=部分对应；5=一一对应", suggestion: "建议逐条回应研究目的" },
      { name: "建议具体可行", score: 5, standard: "1=空泛；3=有建议但不具体；5=建议可操作、有针对性", suggestion: "建议给出可落地的措施" },
    ],
  },
  {
    key: "plan",
    name: "研究价值",
    maxScore: 10,
    subItems: [
      { name: "对当地文化/社会有启发", score: 5, standard: "1=无价值；3=有一定意义；5=有明显实践或文化价值", suggestion: "建议说明对园林保护、文旅规划等的参考作用" },
      { name: "可推广性/借鉴性", score: 5, standard: "1=不可推广；3=部分可推广；5=对其他地区或课题有借鉴", suggestion: "建议提炼通用方法或模式" },
    ],
  },
  {
    key: "result",
    name: "创新性",
    maxScore: 15,
    subItems: [
      { name: "研究视角新颖", score: 5, standard: "1=常见；3=略有新意；5=独特（如声景、花窗数学、饮食GIS）", suggestion: "建议突出与以往研究的不同" },
      { name: "方法或分析有创意", score: 5, standard: "1=常规；3=有尝试；5=方法创新（如建模、显微、分贝测量）", suggestion: "建议展示独特的数据处理或呈现方式" },
      { name: "结论或建议有亮点", score: 5, standard: "1=无亮点；3=一般；5=有独特见解或创意设计方案", suggestion: "建议设计原创作品（如花窗、宣传册）" },
    ],
  },
  {
    key: "innovation",
    name: "语言与表达",
    maxScore: 5,
    subItems: [
      { name: "语言通顺、清晰", score: 5, standard: "1=语病多；3=基本通顺；5=表达专业、流畅", suggestion: "建议修改错别字、规范术语" },
    ],
  },
  {
    key: "extra",
    name: "AI额外评估维度",
    maxScore: 15,
    subItems: [
      { name: "主题契合河南/江南/西安", score: 5, standard: "1=偏离；3=部分相关；5=高度契合当地文化特色", suggestion: "建议聚焦具体案例（如拙政园、洛阳水席、兵马俑等）" },
      { name: "跨学科整合成果", score: 5, standard: "1=单一学科；3=有整合；5=融合地理/历史/数学/艺术等", suggestion: "建议展示如何用多学科分析问题" },
      { name: "成果呈现形式丰富", score: 5, standard: "1=纯文字；3=有图表；5=含照片、地图、设计图、二维码等", suggestion: "建议增加可视化或互动元素" },
    ],
  },
];

interface AnalysisResult {
  background_score: number;
  objective_score: number;
  method_score: number;
  feasibility_score: number;
  plan_score: number;
  result_score: number;
  innovation_score: number;
  extra_score: number;
  total_score: number;
  analysis_content: string;
  suggestions: string;
  document_type: string;
}

function buildDimensionPrompt(
  dimensions: typeof RESEARCH_PLAN_DIMENSIONS
): string {
  return dimensions
    .map(
      (d) =>
        `${d.name}（满分${d.maxScore}分）：\n${d.subItems
          .map(
            (s) =>
              `  - ${s.name}（${s.score}分）：评分标准 ${s.standard}；AI建议输出：${s.suggestion}`
          )
          .join("\n")}`
    )
    .join("\n\n");
}

async function analyzeDocument(
  fileContent: string,
  fileName: string
): Promise<AnalysisResult> {
  const config = new Config();
  const client = new LLMClient(config);

  const planPrompt = buildDimensionPrompt(RESEARCH_PLAN_DIMENSIONS);
  const reportPrompt = buildDimensionPrompt(RESEARCH_REPORT_DIMENSIONS);

  const systemPrompt = `你是一位专业的项目评审专家，负责评估学生的研究项目文档。请先判断文档类型（"研究方案"或"研究报告"），然后使用对应的评估量表进行评分。

【研究方案评估量表】（满分100分）
${planPrompt}

【研究报告评估量表】（满分100分）
${reportPrompt}

评分要求：
1. 先判断文档类型，选择对应的评估量表
2. 每个二级指标按1-5分评分，乘以该维度权重得到维度得分
3. 各维度得分相加得到总分（满分100分）
4. 详细分析需涵盖每个维度的评价
5. 改进建议需针对不足之处给出具体、可操作的建议

请严格按照以下JSON格式输出分析结果（不要包含任何其他文字）：
{
  "document_type": "<研究方案或研究报告>",
  "background_score": <0-15的数字>,
  "objective_score": <0-15的数字>,
  "method_score": <0-15的数字>,
  "feasibility_score": <0-10的数字>,
  "plan_score": <0-10的数字>,
  "result_score": <0-15的数字>,
  "innovation_score": <0-15的数字>,
  "extra_score": <0-15的数字>,
  "total_score": <0-100的数字，各维度得分之和>,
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

  // 清理JSON字符串中的控制字符（ASCII 0-31，除允许的\t\n\r外）
  const cleanedJson = jsonMatch[0].replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, (ch) => {
    return '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0');
  });
  const result = JSON.parse(cleanedJson);

  // 计算总分（各维度得分之和）
  const dimensions = [
    "background_score",
    "objective_score",
    "method_score",
    "feasibility_score",
    "plan_score",
    "result_score",
    "innovation_score",
    "extra_score",
  ];
  result.total_score = dimensions.reduce(
    (sum: number, key: string) => sum + (Number(result[key]) || 0),
    0
  );

  // 确保所有分数字段存在
  dimensions.forEach((key) => {
    if (typeof result[key] !== "number") {
      result[key] = 0;
    }
  });

  if (!result.document_type) {
    result.document_type = "研究方案";
  }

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
    const fileContent = await extractTextFromDocument(
      fileBuffer,
      doc.file_type,
      doc.file_name
    );

    // 进行AI分析
    const analysisResult = await analyzeDocument(fileContent, doc.file_name);

    // 兼容旧字段：将新维度分数映射到旧字段，移除表里没有的 document_type 字段
    const { document_type: _dt, ...restResult } = analysisResult;
    const compatResult = {
      ...restResult,
      scientific_score: analysisResult.background_score,
      division_score: analysisResult.plan_score,
      accuracy_score: analysisResult.method_score,
    };

    // 保存分析结果
    const { data: analysis, error: analysisError } = await client
      .from("analyses")
      .insert({
        project_id: projectId,
        document_id: documentId,
        ...compatResult,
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
