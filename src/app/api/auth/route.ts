import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { createHash } from "crypto";
import { resolveAvatarUrl } from "@/lib/avatar";

// 密码哈希函数（使用 SHA-256）
function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

// 验证密码
function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

// 默认管理员凭据
const DEFAULT_ADMIN = {
  name: "admin",
  password: "admin123",
};

// 解析用户头像并返回（去除密码哈希）
async function resolveUserResponse(user: Record<string, unknown>) {
  const { password_hash, ...userWithoutPassword } = user;
  if (userWithoutPassword.avatar_url) {
    userWithoutPassword.avatar_url = await resolveAvatarUrl(userWithoutPassword.avatar_url as string);
  }
  return userWithoutPassword;
}

// 登录验证
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { role, name, password, phone, groupName, route } = body;

    if (!role || !name || !password) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    if (!route && role !== "admin") {
      return NextResponse.json({ error: "请选择路线" }, { status: 400 });
    }

    const client = getSupabaseClient();

    // 管理员登录
    if (role === "admin") {
      // 检查是否有管理员存在
      const { data: existingAdmins, error: countError } = await client
        .from("users")
        .select("id")
        .eq("role", "admin");

      // 如果没有管理员，自动创建默认管理员
      if (!countError && (!existingAdmins || existingAdmins.length === 0)) {
        if (name === DEFAULT_ADMIN.name && password === DEFAULT_ADMIN.password) {
          const { data: newAdmin, error: createError } = await client
            .from("users")
            .insert({
              name: DEFAULT_ADMIN.name,
              role: "admin",
              password_hash: hashPassword(DEFAULT_ADMIN.password),
              route: "A",
            })
            .select()
            .single();

          if (!createError && newAdmin) {
            const userResponse = await resolveUserResponse(newAdmin);
            return NextResponse.json({
              success: true,
              user: userResponse,
              isFirstLogin: true,
            });
          }
        }
      }

      const { data: admin, error: searchError } = await client
        .from("users")
        .select("*")
        .eq("name", name)
        .eq("role", "admin")
        .single();

      if (searchError) {
        if (searchError.code === "PGRST116") {
          return NextResponse.json({ error: "管理员账户不存在" }, { status: 401 });
        }
        throw new Error(`查询失败: ${searchError.message}`);
      }

      if (!admin.password_hash || !verifyPassword(password, admin.password_hash)) {
        return NextResponse.json({ error: "密码错误" }, { status: 401 });
      }

      // 管理员不绑定路线，保留原有路线（管理员可管理所有路线）
      const userResponse = await resolveUserResponse(admin);
      return NextResponse.json({
        success: true,
        user: userResponse,
      });
    }

    // 教师登录
    if (role === "teacher") {
      const { data: teacher, error: searchError } = await client
        .from("users")
        .select("*")
        .eq("name", name)
        .eq("role", "teacher")
        .eq("route", route)
        .single();

      if (searchError) {
        if (searchError.code === "PGRST116") {
          return NextResponse.json({ error: "该路线下未找到教师账户，请确认路线是否正确" }, { status: 401 });
        }
        throw new Error(`查询失败: ${searchError.message}`);
      }

      if (!teacher.password_hash || !verifyPassword(password, teacher.password_hash)) {
        return NextResponse.json({ error: "密码错误" }, { status: 401 });
      }

      const userResponse = await resolveUserResponse(teacher);
      return NextResponse.json({
        success: true,
        user: userResponse,
      });
    }

    // 学生登录
    if (role === "student") {
      if (!phone) {
        return NextResponse.json(
          { error: "学生登录需要姓名和电话" },
          { status: 400 }
        );
      }

      // 查找学生（按路线过滤）
      const { data: student, error: searchError } = await client
        .from("users")
        .select("*")
        .eq("name", name)
        .eq("phone", phone)
        .eq("role", "student")
        .eq("route", route)
        .single();

      if (searchError) {
        if (searchError.code === "PGRST116") {
          return NextResponse.json({ error: "该路线下未找到学生账户，请联系管理员创建" }, { status: 401 });
        }
        throw new Error(`查询失败: ${searchError.message}`);
      }

      // 如果提供了小组名，验证是否匹配
      if (groupName) {
        const { data: existingGroup, error: groupSearchError } = await client
          .from("groups")
          .select("id")
          .eq("name", groupName)
          .eq("route", route)
          .single();

        if (groupSearchError) {
          if (groupSearchError.code === "PGRST116") {
            return NextResponse.json({ error: "该路线下未找到此小组，请确认路线和小组名" }, { status: 400 });
          }
          throw new Error(`查询小组失败: ${groupSearchError.message}`);
        }

        if (student.group_id !== existingGroup.id) {
          return NextResponse.json(
            { error: "小组名与账户不匹配，请确认小组名是否正确" },
            { status: 400 }
          );
        }
      } else {
        // 没有提供小组名，验证学生确实未绑定小组
        if (student.group_id) {
          return NextResponse.json(
            { error: "该账户已绑定小组，请输入小组名登录" },
            { status: 400 }
          );
        }
      }

      if (!student.password_hash || !verifyPassword(password, student.password_hash)) {
        return NextResponse.json({ error: "密码错误" }, { status: 401 });
      }

      const userResponse = await resolveUserResponse(student);
      return NextResponse.json({
        success: true,
        user: userResponse,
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
        id,
        name,
        role,
        phone,
        group_id,
        created_at,
        groups (id, name, description)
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
