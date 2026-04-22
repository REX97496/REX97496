import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

// 登录/注册
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { role, name, phone, groupName } = body;

    if (!role || !name) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    const client = getSupabaseClient();

    // 教师登录
    if (role === "teacher") {
      // 查找教师
      const { data: existingTeacher, error: searchError } = await client
        .from("users")
        .select("*")
        .eq("name", name)
        .eq("role", "teacher")
        .single();

      if (searchError && searchError.code !== "PGRST116") {
        throw new Error(`查询失败: ${searchError.message}`);
      }

      // 如果教师不存在，创建新教师
      if (!existingTeacher) {
        const { data: newTeacher, error: createError } = await client
          .from("users")
          .insert({
            name,
            role: "teacher",
          })
          .select()
          .single();

        if (createError) {
          throw new Error(`创建教师失败: ${createError.message}`);
        }

        return NextResponse.json({
          success: true,
          user: newTeacher,
          isNewUser: true,
        });
      }

      return NextResponse.json({
        success: true,
        user: existingTeacher,
        isNewUser: false,
      });
    }

    // 学生登录
    if (role === "student") {
      if (!phone || !groupName) {
        return NextResponse.json(
          { error: "学生登录需要姓名、电话和小组名" },
          { status: 400 }
        );
      }

      // 查找或创建小组
      let groupId: string;
      const { data: existingGroup, error: groupSearchError } = await client
        .from("groups")
        .select("id")
        .eq("name", groupName)
        .single();

      if (groupSearchError && groupSearchError.code !== "PGRST116") {
        throw new Error(`查询小组失败: ${groupSearchError.message}`);
      }

      if (!existingGroup) {
        return NextResponse.json(
          { error: "小组不存在，请联系教师先创建小组" },
          { status: 400 }
        );
      }

      groupId = existingGroup.id;

      // 查找学生
      const { data: existingStudent, error: searchError } = await client
        .from("users")
        .select("*")
        .eq("name", name)
        .eq("phone", phone)
        .eq("role", "student")
        .single();

      if (searchError && searchError.code !== "PGRST116") {
        throw new Error(`查询失败: ${searchError.message}`);
      }

      // 如果学生不存在，创建新学生
      if (!existingStudent) {
        const { data: newStudent, error: createError } = await client
          .from("users")
          .insert({
            name,
            role: "student",
            phone,
            group_id: groupId,
          })
          .select()
          .single();

        if (createError) {
          throw new Error(`创建学生失败: ${createError.message}`);
        }

        return NextResponse.json({
          success: true,
          user: newStudent,
          isNewUser: true,
        });
      }

      // 验证小组是否匹配
      if (existingStudent.group_id !== groupId) {
        return NextResponse.json(
          { error: "小组名与账户不匹配，请确认小组名是否正确" },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        user: existingStudent,
        isNewUser: false,
      });
    }

    return NextResponse.json({ error: "无效的角色类型" }, { status: 400 });
  } catch (error) {
    console.error("登录失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "登录失败" },
      { status: 500 }
    );
  }
}

// 获取当前用户信息
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "缺少用户ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    const { data: user, error } = await client
      .from("users")
      .select(
        `
        *,
        groups (*)
      `
      )
      .eq("id", userId)
      .single();

    if (error) {
      throw new Error(`查询用户失败: ${error.message}`);
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("查询用户失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}
