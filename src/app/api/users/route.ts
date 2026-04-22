import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { createHash } from "crypto";

// 密码哈希函数
function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

// 获取用户列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");
    const adminId = searchParams.get("adminId");

    // 验证管理员权限
    if (!adminId) {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

    const client = getSupabaseClient();

    // 验证是否是管理员
    const { data: admin, error: adminError } = await client
      .from("users")
      .select("role")
      .eq("id", adminId)
      .single();

    if (adminError || admin?.role !== "admin") {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

    let query = client
      .from("users")
      .select(
        `
        id,
        name,
        role,
        phone,
        group_id,
        created_at,
        groups (id, name)
      `
      )
      .order("created_at", { ascending: false });

    if (role) {
      query = query.eq("role", role);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询用户失败: ${error.message}`);
    }

    return NextResponse.json({ users: data });
  } catch (error) {
    console.error("查询用户失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}

// 创建用户
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { adminId, name, role, password, phone, groupId } = body;

    // 验证管理员权限
    if (!adminId) {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

    const client = getSupabaseClient();

    // 验证是否是管理员
    const { data: admin, error: adminError } = await client
      .from("users")
      .select("role")
      .eq("id", adminId)
      .single();

    if (adminError || admin?.role !== "admin") {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

    if (!name || !role || !password) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    if (!["teacher", "student"].includes(role)) {
      return NextResponse.json({ error: "无效的角色类型，只能创建教师或学生" }, { status: 400 });
    }

    // 学生必须有小组
    if (role === "student" && !groupId) {
      return NextResponse.json({ error: "学生必须指定小组" }, { status: 400 });
    }

    // 检查用户名是否已存在
    const { data: existingUser } = await client
      .from("users")
      .select("id")
      .eq("name", name)
      .single();

    if (existingUser) {
      return NextResponse.json({ error: "用户名已存在" }, { status: 400 });
    }

    const passwordHash = hashPassword(password);

    const { data: newUser, error: createError } = await client
      .from("users")
      .insert({
        name,
        role,
        password_hash: passwordHash,
        phone: phone || null,
        group_id: groupId || null,
      })
      .select(
        `
        id,
        name,
        role,
        phone,
        group_id,
        created_at,
        groups (id, name)
      `
      )
      .single();

    if (createError) {
      throw new Error(`创建用户失败: ${createError.message}`);
    }

    return NextResponse.json({ success: true, user: newUser });
  } catch (error) {
    console.error("创建用户失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "创建失败" },
      { status: 500 }
    );
  }
}

// 更新用户（修改密码）
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { adminId, userId, name, password, phone, groupId } = body;

    // 验证管理员权限
    if (!adminId) {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

    const client = getSupabaseClient();

    // 验证是否是管理员
    const { data: admin, error: adminError } = await client
      .from("users")
      .select("role")
      .eq("id", adminId)
      .single();

    if (adminError || admin?.role !== "admin") {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

    if (!userId) {
      return NextResponse.json({ error: "缺少用户ID" }, { status: 400 });
    }

    // 构建更新数据
    const updateData: Record<string, string | null> = {};
    
    if (name) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone || null;
    if (groupId !== undefined) updateData.group_id = groupId || null;
    if (password) updateData.password_hash = hashPassword(password);

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "没有需要更新的内容" }, { status: 400 });
    }

    const { data: updatedUser, error: updateError } = await client
      .from("users")
      .update(updateData)
      .eq("id", userId)
      .select(
        `
        id,
        name,
        role,
        phone,
        group_id,
        created_at,
        groups (id, name)
      `
      )
      .single();

    if (updateError) {
      throw new Error(`更新用户失败: ${updateError.message}`);
    }

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("更新用户失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "更新失败" },
      { status: 500 }
    );
  }
}

// 删除用户
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const adminId = searchParams.get("adminId");
    const userId = searchParams.get("userId");

    // 验证管理员权限
    if (!adminId) {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

    const client = getSupabaseClient();

    // 验证是否是管理员
    const { data: admin, error: adminError } = await client
      .from("users")
      .select("role")
      .eq("id", adminId)
      .single();

    if (adminError || admin?.role !== "admin") {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

    if (!userId) {
      return NextResponse.json({ error: "缺少用户ID" }, { status: 400 });
    }

    // 不允许删除自己
    if (userId === adminId) {
      return NextResponse.json({ error: "不能删除自己的账户" }, { status: 400 });
    }

    const { error: deleteError } = await client
      .from("users")
      .delete()
      .eq("id", userId);

    if (deleteError) {
      throw new Error(`删除用户失败: ${deleteError.message}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("删除用户失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "删除失败" },
      { status: 500 }
    );
  }
}
