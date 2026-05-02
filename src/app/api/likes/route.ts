import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { resolveAvatarUrl } from "@/lib/avatar";

// 获取点赞列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const docType = searchParams.get("docType") || "opening";

    if (!projectId) {
      return NextResponse.json({ error: "缺少项目ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from("likes")
      .select("id, user_id, project_id, doc_type, created_at, users(id, name, avatar_url, role, route)")
      .eq("project_id", projectId)
      .eq("doc_type", docType)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`查询点赞失败: ${error.message}`);
    }

    // 解析头像 URL
    const likesWithAvatars = await Promise.all(
      (data || []).map(async (like: Record<string, unknown>) => {
        if (like.users && typeof like.users === "object" && !Array.isArray(like.users)) {
          const userObj = like.users as Record<string, unknown>;
          const avatarUrl = await resolveAvatarUrl(userObj.avatar_url as string | null | undefined);
          return { ...like, users: { ...userObj, avatar_url: avatarUrl } };
        }
        return like;
      })
    );

    return NextResponse.json({ likes: likesWithAvatars });
  } catch (error) {
    console.error("查询点赞失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}

// 点赞/取消点赞
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, projectId, docType } = body;

    if (!userId || !projectId) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    const client = getSupabaseClient();
    const likeDocType = docType || "opening";

    // 检查是否已点赞（同一用户+同一项目+同一文档类型）
    const { data: existing } = await client
      .from("likes")
      .select("id")
      .eq("user_id", userId)
      .eq("project_id", projectId)
      .eq("doc_type", likeDocType)
      .single();

    if (existing) {
      // 取消点赞
      const { error: deleteError } = await client
        .from("likes")
        .delete()
        .eq("id", existing.id);

      if (deleteError) {
        throw new Error(`取消点赞失败: ${deleteError.message}`);
      }

      return NextResponse.json({ liked: false });
    } else {
      // 点赞
      const { data, error: insertError } = await client
        .from("likes")
        .insert({ user_id: userId, project_id: projectId, doc_type: likeDocType })
        .select("id, user_id, project_id, doc_type, created_at, users(id, name, avatar_url, role, route)")
        .single();

      if (insertError) {
        throw new Error(`点赞失败: ${insertError.message}`);
      }

      // 构建响应并解析头像
      const likeData = data as Record<string, unknown>;
      let resolvedUsers = likeData?.users;
      if (resolvedUsers && typeof resolvedUsers === "object" && !Array.isArray(resolvedUsers)) {
        const userObj = resolvedUsers as Record<string, unknown>;
        const avatarUrl = await resolveAvatarUrl(userObj.avatar_url as string | null | undefined);
        resolvedUsers = { ...userObj, avatar_url: avatarUrl };
      }

      return NextResponse.json({ liked: true, like: { ...likeData, users: resolvedUsers } });
    }
  } catch (error) {
    console.error("点赞操作失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "操作失败" },
      { status: 500 }
    );
  }
}
