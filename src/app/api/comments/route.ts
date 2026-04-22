import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

// 获取评论列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");

    const client = getSupabaseClient();

    let query = client
      .from("comments")
      .select(
        `
        *,
        users (id, name, role)
      `
      )
      .order("created_at", { ascending: false });

    if (projectId) {
      query = query.eq("project_id", projectId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询评论失败: ${error.message}`);
    }

    return NextResponse.json({ comments: data });
  } catch (error) {
    console.error("查询评论失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}

// 创建评论
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { projectId, userId, content } = body;

    if (!projectId || !userId || !content) {
      return NextResponse.json(
        { error: "缺少必要参数" },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from("comments")
      .insert({
        project_id: projectId,
        user_id: userId,
        content,
      })
      .select(
        `
        *,
        users (id, name, role)
      `
      )
      .single();

    if (error) {
      throw new Error(`创建评论失败: ${error.message}`);
    }

    return NextResponse.json({ comment: data });
  } catch (error) {
    console.error("创建评论失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "创建失败" },
      { status: 500 }
    );
  }
}

// 删除评论
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "缺少评论ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    const { error } = await client.from("comments").delete().eq("id", id);

    if (error) {
      throw new Error(`删除评论失败: ${error.message}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("删除评论失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "删除失败" },
      { status: 500 }
    );
  }
}
