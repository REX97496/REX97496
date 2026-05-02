import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { resolveAvatarUrl } from "@/lib/avatar";

// 获取评论列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const docType = searchParams.get("docType") || "opening";

    const client = getSupabaseClient();

    let query = client
      .from("comments")
      .select(
        `
        *,
        users (id, name, role, avatar_url)
      `
      )
      .order("created_at", { ascending: false });

    if (projectId) {
      query = query.eq("project_id", projectId);
    }
    query = query.eq("doc_type", docType);

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询评论失败: ${error.message}`);
    }

    // 解析评论者头像 URL
    const commentsWithAvatars = await Promise.all(
      (data || []).map(async (comment: Record<string, unknown>) => {
        if (comment.users && typeof comment.users === "object" && !Array.isArray(comment.users)) {
          const userObj = comment.users as Record<string, unknown>;
          const avatarUrl = await resolveAvatarUrl(userObj.avatar_url as string | null | undefined);
          return { ...comment, users: { ...userObj, avatar_url: avatarUrl } };
        }
        return comment;
      })
    );

    return NextResponse.json({ comments: commentsWithAvatars });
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
    const { projectId, userId, content, docType } = body;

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
        doc_type: docType || "opening",
      })
      .select(
        `
        *,
        users (id, name, role, avatar_url)
      `
      )
      .single();

    if (error) {
      throw new Error(`创建评论失败: ${error.message}`);
    }

    // 解析头像
    if (data?.users && typeof data.users === "object" && !Array.isArray(data.users)) {
      const userObj = data.users as Record<string, unknown>;
      const avatarUrl = await resolveAvatarUrl(userObj.avatar_url as string | null | undefined);
      data.users = { ...userObj, avatar_url: avatarUrl };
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
