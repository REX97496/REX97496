import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, S3Storage } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { extractTextFromDocument } from "@/lib/document-parser";

// ============ 开题报告评估维度（研究方案） ============
const OPENING_REPORT_DIMENSIONS = [
  {
    key: "background",
    name: "研究背景与意义",
    maxScore: 15,
    subItems: [
      { name: "问题来源清晰，有现实背景", score: 5, standard: "1=问题模糊无背景；3=有背景但不具体；5=来源清晰、有社会/校园实际场景", suggestion: "建议从身边现象或社会问题出发引出研究问题" },
      { name: "文献/现状梳理充分", score: 5, standard: "1=无现状分析；3=有提及但不深入；5=已查阅资料并有梳理", suggestion: "建议查阅2-3篇相关文章或案例" },
      { name: "研究意义有实际价值", score: 5, standard: "1=意义空洞；3=意义笼统；5=对文化/社会/学习有具体参考价值", suggestion: "建议说明研究对当地的实际参考意义" },
    ],
  },
  {
    key: "objective",
    name: "研究目的",
    maxScore: 10,
    subItems: [
      { name: "目的明确、用动词引导", score: 5, standard: "1=目的模糊；3=较清楚但缺动词；5=动词开头、2-3条、可操作", suggestion: '建议用"了解…观察…探究…提出建议…"等动词引导' },
      { name: "目的与研究主题紧密匹配", score: 5, standard: "1=偏离主题；3=部分相关；5=紧密围绕课题核心", suggestion: "建议聚焦核心问题，避免过于宽泛" },
    ],
  },
  {
    key: "method",
    name: "研究方法与内容",
    maxScore: 15,
    subItems: [
      { name: "方法选择合理（问卷/访谈/考察等）", score: 5, standard: "1=方法不当或未说明；3=基本合理但缺理由；5=方法恰当并说明了选择原因", suggestion: "建议说明为什么选择这些方法，如何操作" },
      { name: "实施步骤具体可执行", score: 5, standard: "1=无步骤；3=有框架但缺细节；5=步骤具体到时间/地点/对象", suggestion: "建议补充每步的时间、地点、对象、工具等" },
      { name: "工具材料明确", score: 5, standard: "1=未列出；3=列出但不全；5=工具齐全、用途说明清楚", suggestion: "建议列出记录表、测量工具、软件等具体工具" },
    ],
  },
  {
    key: "feasibility",
    name: "可行性分析",
    maxScore: 10,
    subItems: [
      { name: "人员/时间/场地/设备分析到位", score: 5, standard: "1=未分析；3=部分分析；5=全面分析并提出应对策略", suggestion: "建议指出可能遇到的困难及解决办法" },
      { name: "获得支持说明", score: 5, standard: "1=无说明；3=有提及；5=明确教师/专家/家长等支持来源", suggestion: "建议明确需要哪些帮助，谁来提供" },
    ],
  },
  {
    key: "plan",
    name: "研究计划与分工",
    maxScore: 10,
    subItems: [
      { name: "时间安排合理、有节点", score: 5, standard: "1=无安排；3=基本合理但粗略；5=具体到周/阶段，有里程碑", suggestion: "建议细化关键节点和阶段性目标" },
      { name: "人员分工明确、任务到人", score: 5, standard: "1=无分工；3=有分工但不具体；5=任务到人、职责清晰", suggestion: "建议制作分工表，明确负责人与配合方式" },
    ],
  },
  {
    key: "result",
    name: "预期成果",
    maxScore: 10,
    subItems: [
      { name: "成果形式明确（报告/建议/设计等）", score: 5, standard: "1=无预期；3=有但模糊；5=具体说明成果形式和呈现方式", suggestion: "建议说明成果如何展示或使用" },
      { name: "预期成果与研究目的匹配", score: 5, standard: "1=不匹配；3=部分匹配；5=高度一致", suggestion: "建议调整成果形式以达成研究目标" },
    ],
  },
  {
    key: "innovation",
    name: "创新性",
    maxScore: 15,
    subItems: [
      { name: "选题视角新颖", score: 5, standard: "1=常见选题；3=略有新意；5=独特视角（如对比、跨学科、新问题）", suggestion: "建议尝试对比不同地区或引入多学科视角" },
      { name: "方法或思路有创意", score: 5, standard: "1=常规方法；3=有尝试创新；5=方法创新（如实地考察+数据分析）", suggestion: "建议引入技术工具或参与式方法" },
      { name: "预期成果有亮点", score: 5, standard: "1=无亮点；3=一般；5=有独特产出（如文创产品、建议书、纪录片）", suggestion: "建议设计可视化或可传播的成果" },
    ],
  },
  {
    key: "extra",
    name: "AI额外评估维度",
    maxScore: 15,
    subItems: [
      { name: "主题契合度", score: 5, standard: "1=偏离主题；3=部分相关；5=高度契合课题方向", suggestion: "建议聚焦核心研究问题" },
      { name: "跨学科整合度", score: 5, standard: "1=单一学科；3=有整合意识；5=自然融合多学科知识", suggestion: "建议引入地理/历史/数学/艺术等学科视角" },
      { name: "可执行性（学生水平）", score: 5, standard: "1=不可行；3=基本可行；5=完全适合学生能力", suggestion: "建议调整难度或明确辅助资源" },
    ],
  },
];

// ============ 过程性文档评估维度 ============
const PROCESS_DOC_DIMENSIONS = [
  {
    key: "background",
    name: "过程记录完整性",
    maxScore: 15,
    subItems: [
      { name: "活动记录完整", score: 5, standard: "1=无记录；3=部分记录；5=每次活动均有详细记录", suggestion: "建议每次活动后及时记录时间、地点、参与者" },
      { name: "数据收集规范", score: 5, standard: "1=无数据；3=数据零散；5=数据系统、格式统一", suggestion: "建议使用统一表格记录数据" },
      { name: "过程材料丰富（照片/视频/笔记等）", score: 5, standard: "1=无辅助材料；3=有少量；5=材料丰富、多样", suggestion: "建议多拍照、录视频、保留原始记录" },
    ],
  },
  {
    key: "objective",
    name: "过程与计划一致性",
    maxScore: 10,
    subItems: [
      { name: "按计划执行", score: 5, standard: "1=完全偏离；3=部分按计划；5=基本按计划推进", suggestion: "建议对照开题计划检查执行进度" },
      { name: "及时调整方向（如有偏差）", score: 5, standard: "1=未调整；3=有调整但无说明；5=调整合理并记录原因", suggestion: "如有偏差建议说明调整原因和新方案" },
    ],
  },
  {
    key: "method",
    name: "方法实施质量",
    maxScore: 15,
    subItems: [
      { name: "研究方法正确执行", score: 5, standard: "1=方法执行错误；3=基本正确但粗糙；5=规范执行", suggestion: "建议严格按照设计方案操作" },
      { name: "工具使用得当", score: 5, standard: "1=未使用工具；3=使用但不熟练；5=工具使用规范有效", suggestion: "建议提前熟悉工具使用方法" },
      { name: "团队协作有效", score: 5, standard: "1=无协作；3=有分工但协作少；5=分工明确、配合默契", suggestion: "建议定期开会讨论进展" },
    ],
  },
  {
    key: "feasibility",
    name: "问题解决能力",
    maxScore: 10,
    subItems: [
      { name: "遇到问题有应对", score: 5, standard: "1=遇问题放弃；3=有应对但效果一般；5=积极解决、有方案", suggestion: "建议记录遇到的问题和解决方案" },
      { name: "寻求帮助合理", score: 5, standard: "1=不求助；3=偶尔求助；5=适时求助教师/专家", suggestion: "建议遇到瓶颈及时请教指导老师" },
    ],
  },
  {
    key: "plan",
    name: "阶段成果",
    maxScore: 10,
    subItems: [
      { name: "有阶段性产出", score: 5, standard: "1=无产出；3=有少量产出；5=各阶段均有明确产出", suggestion: "建议每阶段结束整理成果" },
      { name: "产出质量逐步提升", score: 5, standard: "1=无提升；3=略有进步；5=明显进步、越来越规范", suggestion: "建议对比前期成果，找出改进点" },
    ],
  },
  {
    key: "result",
    name: "数据与证据",
    maxScore: 15,
    subItems: [
      { name: "数据真实可靠", score: 5, standard: "1=无数据或数据不可信；3=有数据但来源不清；5=数据真实、来源明确", suggestion: "建议保留原始数据记录" },
      { name: "多媒体材料充实", score: 5, standard: "1=无多媒体；3=有少量图片；5=图片/视频丰富且有说明", suggestion: "建议为每张照片/视频添加说明" },
      { name: "证据能支撑研究目的", score: 5, standard: "1=与目的无关；3=部分相关；5=证据直接支撑研究目的", suggestion: "建议聚焦与研究目的相关的证据" },
    ],
  },
  {
    key: "innovation",
    name: "过程创新",
    maxScore: 15,
    subItems: [
      { name: "方法创新尝试", score: 5, standard: "1=墨守成规；3=有尝试新方法；5=方法创新有效", suggestion: "建议尝试新技术或新方法" },
      { name: "发现问题的新角度", score: 5, standard: "1=无新发现；3=有初步发现；5=有独到见解", suggestion: "建议从不同角度分析数据" },
      { name: "过程反思深入", score: 5, standard: "1=无反思；3=有简单反思；5=反思深刻、有改进方向", suggestion: "建议每次活动后写反思日志" },
    ],
  },
  {
    key: "extra",
    name: "AI额外评估维度",
    maxScore: 15,
    subItems: [
      { name: "团队参与度", score: 5, standard: "1=少数人参与；3=大部分人参与；5=全员积极参与", suggestion: "建议确保每位成员都有贡献" },
      { name: "时间管理", score: 5, standard: "1=严重拖延；3=基本按时；5=高效利用时间", suggestion: "建议制定详细时间表并遵守" },
      { name: "沟通协调", score: 5, standard: "1=沟通不畅；3=基本沟通；5=沟通高效、协调良好", suggestion: "建议定期召开组内沟通会" },
    ],
  },
];

// ============ 结题报告评估维度（研究报告，结合开题报告对比） ============
const CLOSING_REPORT_DIMENSIONS = [
  {
    key: "background",
    name: "结构与规范性",
    maxScore: 15,
    subItems: [
      { name: "报告结构完整（摘要/引言/方法/结果/分析/结论）", score: 5, standard: "1=结构混乱；3=基本完整但缺部分；5=规范完整", suggestion: "建议补充缺失部分（如摘要、参考文献）" },
      { name: "格式规范（标题/图表/引用统一）", score: 5, standard: "1=不规范；3=部分规范；5=格式统一、清晰", suggestion: "建议统一图表编号和引用格式" },
      { name: "语言通顺、术语准确", score: 5, standard: "1=语病多；3=基本通顺；5=表达专业、流畅", suggestion: "建议修改语病，规范专业术语" },
    ],
  },
  {
    key: "objective",
    name: "研究目标达成度",
    maxScore: 10,
    subItems: [
      { name: "研究目的全部回应", score: 5, standard: "1=大部分未回应；3=回应了部分；5=逐条回应开题时设定的目的", suggestion: "建议对照开题报告逐条检查目的完成情况" },
      { name: "结论与开题目的一致", score: 5, standard: "1=结论偏离目的；3=部分一致；5=结论完全对应开题时提出的研究目的", suggestion: "建议结论部分明确回应每个研究问题" },
    ],
  },
  {
    key: "method",
    name: "分析与论证",
    maxScore: 15,
    subItems: [
      { name: "分析逻辑清晰", score: 5, standard: "1=无逻辑；3=基本合理；5=层次清晰、因果明确", suggestion: "建议使用对比、分类、因果等分析方法" },
      { name: "数据/证据支撑结论", score: 5, standard: "1=无证据；3=证据不足；5=数据充分、直接支持结论", suggestion: "建议引用具体数据支持每个结论" },
      { name: "与开题方案的方法对比", score: 5, standard: "1=未对比；3=简单提及；5=详细说明方法执行情况与原方案的差异", suggestion: "建议说明实际采用的方法与开题方案的异同" },
    ],
  },
  {
    key: "feasibility",
    name: "结论与建议",
    maxScore: 10,
    subItems: [
      { name: "结论有依据、不空泛", score: 5, standard: "1=结论凭空；3=有部分依据；5=结论完全来自数据/观察", suggestion: "建议用数据和事实支撑结论" },
      { name: "建议具体可行、有参考价值", score: 5, standard: "1=空泛建议；3=有建议但不具体；5=建议可操作、有针对性", suggestion: "建议给出可落地的具体措施" },
    ],
  },
  {
    key: "plan",
    name: "过程反思与成长",
    maxScore: 10,
    subItems: [
      { name: "对研究过程的反思", score: 5, standard: "1=无反思；3=有简单反思；5=深入反思成功与不足", suggestion: "建议总结研究过程中遇到的困难与收获" },
      { name: "与开题计划的对照反思", score: 5, standard: "1=未对照；3=简单提及；5=详细对比开题计划与实际执行，分析偏差原因", suggestion: "建议逐项对照开题计划，说明完成情况和偏差原因" },
    ],
  },
  {
    key: "result",
    name: "创新性与成果",
    maxScore: 15,
    subItems: [
      { name: "研究有独特发现", score: 5, standard: "1=无新发现；3=有初步发现；5=有独到见解或新发现", suggestion: "建议突出与已有研究不同的发现" },
      { name: "成果有实际价值", score: 5, standard: "1=无价值；3=有一定意义；5=有明确的实践或推广价值", suggestion: "建议说明成果的应用前景" },
      { name: "超越开题预期的成果", score: 5, standard: "1=未达预期；3=基本达到预期；5=有超出开题预期的额外成果", suggestion: "建议展示研究中的意外收获" },
    ],
  },
  {
    key: "innovation",
    name: "表达与呈现",
    maxScore: 15,
    subItems: [
      { name: "数据可视化效果好", score: 5, standard: "1=无图表；3=有图表但粗糙；5=图表清晰美观、可读性强", suggestion: "建议使用规范的图表展示关键数据" },
      { name: "成果呈现形式丰富", score: 5, standard: "1=纯文字；3=有配图；5=含照片/地图/设计图/视频等多种形式", suggestion: "建议增加可视化或互动元素" },
      { name: "报告整体可读性好", score: 5, standard: "1=难以阅读；3=基本可读；5=排版美观、逻辑流畅", suggestion: "建议优化排版和视觉层次" },
    ],
  },
  {
    key: "extra",
    name: "AI额外评估维度",
    maxScore: 10,
    subItems: [
      { name: "开题与结题的连贯性", score: 5, standard: "1=严重脱节；3=基本连贯；5=开题到结题逻辑链完整", suggestion: "建议确保结题报告完全回应开题提出的所有问题" },
      { name: "研究完整性（从开题到结题）", score: 5, standard: "1=不完整；3=基本完整；5=研究闭环完整、首尾呼应", suggestion: "建议确保研究形成完整闭环" },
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
  dimensions: typeof OPENING_REPORT_DIMENSIONS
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
  fileName: string,
  docType: string,
  openingContent?: string
): Promise<AnalysisResult> {
  const config = new Config();
  const client = new LLMClient(config);

  let dimensionsPrompt: string;
  let docTypeLabel: string;
  let extraContext = "";

  if (docType === "opening") {
    dimensionsPrompt = buildDimensionPrompt(OPENING_REPORT_DIMENSIONS);
    docTypeLabel = "开题报告";
  } else if (docType === "process") {
    dimensionsPrompt = buildDimensionPrompt(PROCESS_DOC_DIMENSIONS);
    docTypeLabel = "过程性文档";
  } else {
    dimensionsPrompt = buildDimensionPrompt(CLOSING_REPORT_DIMENSIONS);
    docTypeLabel = "结题报告";
    // 如果有开题报告内容，作为参考
    if (openingContent) {
      extraContext = `\n\n【参考：该项目的开题报告内容】\n${openingContent}\n\n请在评估结题报告时，结合开题报告的内容进行对比分析，特别关注：研究目的是否达成、方法是否按计划执行、预期成果是否实现、开题到结题的连贯性。`;
    }
  }

  const systemPrompt = `你是一位专业的项目评审专家，负责评估学生的研究项目文档。当前评估的是"${docTypeLabel}"，请使用对应的评估量表进行评分。

【${docTypeLabel}评估量表】（满分100分）
${dimensionsPrompt}
${extraContext}
评分要求：
1. 每个二级指标按1-5分评分
2. 各维度得分 = 各子项得分之和（不超过该维度满分）
3. 总分 = 各维度得分之和（满分100分）
4. 详细分析需涵盖每个维度的评价
5. 改进建议需针对不足之处给出具体、可操作的建议

请严格按照以下JSON格式输出分析结果（不要包含任何其他文字）：
{
  "document_type": "${docTypeLabel}",
  "background_score": <数字>,
  "objective_score": <数字>,
  "method_score": <数字>,
  "feasibility_score": <数字>,
  "plan_score": <数字>,
  "result_score": <数字>,
  "innovation_score": <数字>,
  "extra_score": <数字>,
  "total_score": <0-100的数字，各维度得分之和>,
  "analysis_content": "<详细的分析内容，包含各维度的具体评价>",
  "suggestions": "<改进建议，针对发现的问题提出具体可行的改进方案>"
}`;

  const messages = [
    { role: "system" as const, content: systemPrompt },
    {
      role: "user" as const,
      content: `请分析以下${docTypeLabel}内容（文件名: ${fileName}）：\n\n${fileContent}`,
    },
  ];

  let response;
  try {
    response = await client.invoke(messages, {
      model: "doubao-seed-1-8-251228",
      temperature: 0.3,
    });
  } catch (invokeError) {
    console.error("LLM调用失败:", invokeError);
    throw new Error(
      `AI模型调用失败: ${invokeError instanceof Error ? invokeError.message : "未知错误"}，请稍后重试`
    );
  }

  // 检查返回内容是否有效
  if (!response?.content || typeof response.content !== "string") {
    throw new Error("AI模型返回内容为空，请稍后重试");
  }

  // 解析JSON结果
  const jsonMatch = response.content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error("LLM返回非JSON内容:", response.content.substring(0, 200));
    throw new Error("AI返回格式异常，请稍后重试");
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
    result.document_type = docTypeLabel;
  }

  return result;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { projectId, documentId, docType } = body;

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

    const effectiveDocType = docType || doc.doc_type || "opening";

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
    let fileContent: string;
    try {
      fileContent = await extractTextFromDocument(
        fileBuffer,
        doc.file_type,
        doc.file_name
      );
    } catch {
      // 图片和视频无法提取文本，使用文件名和类型信息
      fileContent = `[该文件为${doc.file_type}类型的媒体文件: ${doc.file_name}，无法提取文本内容，请基于文件名和类型进行评估]`;
    }

    // 如果是结题报告，获取开题报告内容作为参考
    let openingContent: string | undefined;
    if (effectiveDocType === "closing") {
      const { data: openingDocs } = await client
        .from("documents")
        .select("file_key, file_type, file_name")
        .eq("project_id", projectId)
        .eq("doc_type", "opening");

      if (openingDocs && openingDocs.length > 0) {
        const openingDoc = openingDocs[0];
        try {
          const openingBuffer = await storage.readFile({ fileKey: openingDoc.file_key });
          openingContent = await extractTextFromDocument(
            openingBuffer,
            openingDoc.file_type,
            openingDoc.file_name
          );
        } catch {
          openingContent = `[开题报告文件: ${openingDoc.file_name}，无法提取文本]`;
        }
      }
    }

    // 如果是过程性文档，合并所有过程性文档内容统一分析
    if (effectiveDocType === "process") {
      const { data: processDocs } = await client
        .from("documents")
        .select("file_key, file_type, file_name")
        .eq("project_id", projectId)
        .eq("doc_type", "process");

      if (processDocs && processDocs.length > 1) {
        // 合并所有过程性文档内容
        const allContents: string[] = [fileContent];
        for (const pDoc of processDocs) {
          if (pDoc.file_key === doc.file_key) continue; // 跳过当前文档（已读取）
          try {
            const pBuffer = await storage.readFile({ fileKey: pDoc.file_key });
            const pContent = await extractTextFromDocument(pBuffer, pDoc.file_type, pDoc.file_name);
            allContents.push(`\n\n--- 文件: ${pDoc.file_name} ---\n${pContent}`);
          } catch {
            allContents.push(`\n\n--- 文件: ${pDoc.file_name} ---\n[无法提取文本内容的媒体文件]`);
          }
        }
        fileContent = allContents.join("");
      }
    }

    // 进行AI分析
    const analysisResult = await analyzeDocument(fileContent, doc.file_name, effectiveDocType, openingContent);

    // 移除表里没有的 document_type 字段，保存到 analyses 表
    const { document_type: _dt, ...restResult } = analysisResult;
    const compatResult = {
      ...restResult,
      document_type: _dt,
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
        documents (file_name, file_type, doc_type)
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
      throw new Error(`获取分析结果失败: ${error.message}`);
    }

    return NextResponse.json({
      analyses: data || [],
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "获取分析结果失败" },
      { status: 500 }
    );
  }
}
