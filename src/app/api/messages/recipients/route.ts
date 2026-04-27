import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { resolveAvatarUrls } from "@/lib/avatar";

// 获取可发送私信的收件人列表
// 学生: 自己路线的任意老师、任意其他学生、任意管理员
// 教师: 自己路线的任意学生、任意管理员
// 管理员: 任意教师和学生
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "缺少用户ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    // 查询当前用户信息
    const { data: currentUser, error: userError } = await client
      .from("users")
      .select("id, role, route")
      .eq("id", userId)
      .single();

    if (userError || !currentUser) {
      return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    }

    const { role, route } = currentUser;

    let recipients: Array<Record<string, unknown>> = [];

    if (role === "student") {
      // 学生: 自己路线的老师 + 自己路线的其他学生 + 所有管理员
      const [teachersRes, studentsRes, adminsRes] = await Promise.all([
        client
          .from("users")
          .select("id, name, role, route, avatar_url")
          .eq("role", "teacher")
          .eq("route", route || "A"),
        client
          .from("users")
          .select("id, name, role, route, avatar_url")
          .eq("role", "student")
          .eq("route", route || "A")
          .neq("id", userId),
        client
          .from("users")
          .select("id, name, role, route, avatar_url")
          .eq("role", "admin"),
      ]);

      recipients = [
        ...(adminsRes.data || []),
        ...(teachersRes.data || []),
        ...(studentsRes.data || []),
      ];
    } else if (role === "teacher") {
      // 教师: 自己路线的学生 + 所有管理员
      const [studentsRes, adminsRes] = await Promise.all([
        client
          .from("users")
          .select("id, name, role, route, avatar_url")
          .eq("role", "student")
          .eq("route", route || "A"),
        client
          .from("users")
          .select("id, name, role, route, avatar_url")
          .eq("role", "admin"),
      ]);

      recipients = [
        ...(adminsRes.data || []),
        ...(studentsRes.data || []),
      ];
    } else {
      // 管理员: 任意教师和学生
      const [teachersRes, studentsRes] = await Promise.all([
        client
          .from("users")
          .select("id, name, role, route, avatar_url")
          .eq("role", "teacher"),
        client
          .from("users")
          .select("id, name, role, route, avatar_url")
          .eq("role", "student"),
      ]);

      recipients = [
        ...(teachersRes.data || []),
        ...(studentsRes.data || []),
      ];
    }

    // 解析头像 URL
    const recipientsWithAvatars = await resolveAvatarUrls(recipients);

    // 按角色排序: admin -> teacher -> student
    const roleOrder: Record<string, number> = { admin: 0, teacher: 1, student: 2 };
    recipientsWithAvatars.sort((a, b) => {
      const orderA = roleOrder[a.role as string] ?? 99;
      const orderB = roleOrder[b.role as string] ?? 99;
      return orderA - orderB;
    });

    return NextResponse.json({ recipients: recipientsWithAvatars });
  } catch (error) {
    console.error("获取收件人列表失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}
