import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const uploadedBy = searchParams.get("uploadedBy");

    const client = getSupabaseClient();

    let query = client
      .from("documents")
      .select(
        `
        *,
        users (id, name)
      `
      )
      .order("created_at", { ascending: false });

    if (projectId) {
      query = query.eq("project_id", projectId);
    }

    if (uploadedBy) {
      query = query.eq("uploaded_by", uploadedBy);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询文档失败: ${error.message}`);
    }

    return NextResponse.json({ documents: data });
  } catch (error) {
    console.error("查询文档失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const documentId = searchParams.get("id");

    if (!documentId) {
      return NextResponse.json({ error: "缺少文档ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    // 先获取文档信息
    const { data: doc, error: fetchError } = await client
      .from("documents")
      .select("file_key")
      .eq("id", documentId)
      .single();

    if (fetchError) {
      throw new Error(`获取文档失败: ${fetchError.message}`);
    }

    // 删除关联的分析结果
    const { error: analysisDeleteError } = await client
      .from("analyses")
      .delete()
      .eq("document_id", documentId);

    if (analysisDeleteError) {
      console.error("删除关联分析结果失败:", analysisDeleteError.message);
      // 不阻塞，继续删除文档
    }

    // 删除数据库记录
    const { error: deleteError } = await client
      .from("documents")
      .delete()
      .eq("id", documentId);

    if (deleteError) {
      throw new Error(`删除文档记录失败: ${deleteError.message}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("删除文档失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "删除失败" },
      { status: 500 }
    );
  }
}
