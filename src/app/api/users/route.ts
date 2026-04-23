import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { createHash } from "crypto";
import { resolveAvatarUrls } from "@/lib/avatar";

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
    const teacherId = searchParams.get("teacherId");
    const operatorId = adminId || teacherId;

    // 验证操作者权限
    if (!operatorId) {
      return NextResponse.json({ error: "需要管理员或教师权限" }, { status: 403 });
    }

    const client = getSupabaseClient();

    // 验证是否是管理员或教师
    const { data: operator, error: operatorError } = await client
      .from("users")
      .select("role, route")
      .eq("id", operatorId)
      .single();

    if (operatorError || (operator?.role !== "admin" && operator?.role !== "teacher")) {
      return NextResponse.json({ error: "需要管理员或教师权限" }, { status: 403 });
    }

    // 确定路线过滤：教师只能看自己路线的，管理员看当前选择的路线
    const routeFilter = searchParams.get("route") || operator.route || "A";

    // 先获取用户列表
    let usersQuery = client
      .from("users")
      .select("id, name, role, phone, group_id, route, avatar_url, created_at")
      .order("created_at", { ascending: false });

    if (role) {
      usersQuery = usersQuery.eq("role", role);
    }

    // 教师只能看自己路线的学生
    if (operator.role === "teacher") {
      usersQuery = usersQuery.eq("route", operator.route || "A");
    } else if (routeFilter) {
      // 管理员按当前选择的路线过滤
      usersQuery = usersQuery.eq("route", routeFilter);
    }

    const { data: users, error: usersError } = await usersQuery;

    if (usersError) {
      throw new Error(`查询用户失败: ${usersError.message}`);
    }

    // 如果有用户，获取小组信息
    const groupsData: Record<string, { id: string; name: string }> = {};
    const groupIds = users?.filter((u) => u.group_id).map((u) => u.group_id) || [];

    if (groupIds.length > 0) {
      const { data: groups } = await client
        .from("groups")
        .select("id, name")
        .in("id", groupIds);

      if (groups) {
        groups.forEach((g) => {
          groupsData[g.id] = g;
        });
      }
    }

    // 合并数据并解析头像
    const usersWithGroups = await resolveAvatarUrls(
      users?.map((u) => ({
        ...u,
        groups: u.group_id ? groupsData[u.group_id] || null : null,
      })) || []
    );

    return NextResponse.json({ users: usersWithGroups });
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
    const { adminId, name, role, password, phone, groupId, route } = body;

    // 验证管理员权限
    if (!adminId) {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

    const client = getSupabaseClient();

    // 验证是否是管理员
    const { data: admin, error: adminError } = await client
      .from("users")
      .select("role, route")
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

    // 使用管理员的当前路线
    const userRoute = route || admin.route || "A";

    // 检查同路线下用户名是否已存在
    const { data: existingUser } = await client
      .from("users")
      .select("id")
      .eq("name", name)
      .eq("route", userRoute)
      .single();

    if (existingUser) {
      return NextResponse.json({ error: "该路线下用户名已存在" }, { status: 400 });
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
        route: userRoute,
      })
      .select("id, name, role, phone, group_id, route, created_at")
      .single();

    if (createError) {
      throw new Error(`创建用户失败: ${createError.message}`);
    }

    // 获取小组信息
    let groupInfo = null;
    if (newUser.group_id) {
      const { data: group } = await client
        .from("groups")
        .select("id, name")
        .eq("id", newUser.group_id)
        .single();
      groupInfo = group;
    }

    return NextResponse.json({
      success: true,
      user: { ...newUser, groups: groupInfo },
    });
  } catch (error) {
    console.error("创建用户失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "创建失败" },
      { status: 500 }
    );
  }
}

// 更新用户（修改密码、头像等）
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { adminId, userId, name, password, phone, groupId, selfUpdate, avatarUrl } = body;

    const client = getSupabaseClient();

    // 自我更新（修改自己的密码/头像）
    if (selfUpdate && userId) {
      const updateData: Record<string, string | null> = {};
      if (password) updateData.password_hash = hashPassword(password);
      if (avatarUrl !== undefined) updateData.avatar_url = avatarUrl || null;

      if (Object.keys(updateData).length === 0) {
        return NextResponse.json({ error: "没有需要更新的内容" }, { status: 400 });
      }

      const { data: updatedUser, error: updateError } = await client
        .from("users")
        .update(updateData)
        .eq("id", userId)
        .select("id, name, role, phone, group_id, route, avatar_url, created_at")
        .single();

      if (updateError) {
        throw new Error(`更新失败: ${updateError.message}`);
      }

      return NextResponse.json({ success: true, user: updatedUser });
    }

    // 管理员更新
    if (!adminId) {
      return NextResponse.json({ error: "需要管理员权限" }, { status: 403 });
    }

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
      .select("id, name, role, phone, group_id, route, avatar_url, created_at")
      .single();

    if (updateError) {
      throw new Error(`更新用户失败: ${updateError.message}`);
    }

    // 获取小组信息
    let groupInfo = null;
    if (updatedUser.group_id) {
      const { data: group } = await client
        .from("groups")
        .select("id, name")
        .eq("id", updatedUser.group_id)
        .single();
      groupInfo = group;
    }

    return NextResponse.json({
      success: true,
      user: { ...updatedUser, groups: groupInfo },
    });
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
