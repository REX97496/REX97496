import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import JSZip from "jszip";

/**
 * 根据文件类型提取文档文本内容
 * @param fileBuffer 文件的 Buffer 数据
 * @param fileType 文件的 MIME 类型
 * @param fileName 文件名（用于日志）
 * @returns 提取出的纯文本内容
 */
export async function extractTextFromDocument(
  fileBuffer: Buffer,
  fileType: string,
  fileName: string
): Promise<string> {
  try {
    switch (fileType) {
      case "application/pdf":
        return await extractFromPdf(fileBuffer);

      case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        return await extractFromDocx(fileBuffer);

      case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
        return await extractFromPptx(fileBuffer);

      case "application/msword":
        // 旧版 .doc 格式，尝试用 mammoth 解析
        return await extractFromDoc(fileBuffer);

      case "application/vnd.ms-powerpoint":
        // 旧版 .ppt 格式，无法直接解析
        return "[旧版PPT格式(.ppt)暂不支持直接解析，建议转换为.pptx格式后重新上传]";

      default:
        // 尝试作为纯文本读取
        return fileBuffer.toString("utf-8");
    }
  } catch (error) {
    console.error(`提取文档内容失败 (${fileName}, ${fileType}):`, error);
    throw new Error(
      `无法解析文档内容: ${error instanceof Error ? error.message : "未知错误"}`
    );
  }
}

async function extractFromPdf(fileBuffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: fileBuffer });
  const result = await parser.getText();
  if (!result.text || result.text.trim().length === 0) {
    throw new Error("PDF文件中未提取到文本内容，可能是扫描件或图片PDF");
  }
  return result.text;
}

async function extractFromDocx(fileBuffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer: fileBuffer });
  if (!result.value || result.value.trim().length === 0) {
    throw new Error("DOCX文件中未提取到文本内容");
  }
  return result.value;
}

async function extractFromDoc(fileBuffer: Buffer): Promise<string> {
  // mammoth 也可以处理 .doc 格式
  const result = await mammoth.extractRawText({ buffer: fileBuffer });
  if (!result.value || result.value.trim().length === 0) {
    throw new Error("DOC文件中未提取到文本内容");
  }
  return result.value;
}

async function extractFromPptx(fileBuffer: Buffer): Promise<string> {
  // PPTX 本质是 ZIP 包，解析其中的 XML 提取文本
  const zip = await JSZip.loadAsync(fileBuffer);
  const slideTexts: string[] = [];

  // 收集所有 slide 文件并按编号排序
  const slideFiles: Array<{ num: number; path: string }> = [];
  zip.forEach((relativePath, zipEntry) => {
    const match = relativePath.match(/^ppt\/slides\/slide(\d+)\.xml$/);
    if (match && !zipEntry.dir) {
      slideFiles.push({ num: parseInt(match[1], 10), path: relativePath });
    }
  });

  slideFiles.sort((a, b) => a.num - b.num);

  for (const slideFile of slideFiles) {
    const xmlContent = await zip.file(slideFile.path)?.async("string");
    if (xmlContent) {
      const text = extractTextFromSlideXml(xmlContent);
      if (text.trim()) {
        slideTexts.push(`--- 第${slideFile.num}页 ---\n${text}`);
      }
    }
  }

  if (slideTexts.length === 0) {
    throw new Error("PPTX文件中未提取到文本内容");
  }

  return slideTexts.join("\n\n");
}

/**
 * 从 PPTX slide XML 中提取纯文本
 * 解析 <a:t> 标签中的文本内容
 */
function extractTextFromSlideXml(xml: string): string {
  const texts: string[] = [];
  // 匹配 <a:t>...</a:t> 标签
  const regex = /<a:t[^>]*>(.*?)<\/a:t>/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(xml)) !== null) {
    const text = decodeXmlEntities(match[1]);
    if (text.trim()) {
      texts.push(text);
    }
  }

  // 将同一 shape 内的文本合并（连续的 a:t 通常属于同一段落）
  return texts.join(" ");
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}
