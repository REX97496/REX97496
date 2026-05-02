import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { resolveAvatarUrls } from "@/lib/avatar";

// 获取小组列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const createdBy = searchParams.get("createdBy"); // 教师ID
    const groupId = searchParams.get("id"); // 小组ID
    const route = searchParams.get("route"); // 路线过滤

    const client = getSupabaseClient();

    // 查询单个小组
    if (groupId) {
      const { data, error } = await client
        .from("groups")
        .select(
          `
          *,
          users!groups_created_by_fkey (id, name, role),
          members:users!users_group_id_fkey (id, name, phone, role, route, avatar_url)
        `
        )
        .eq("id", groupId)
        .single();

      if (error) {
        throw new Error(`查询小组失败: ${error.message}`);
      }

      // 解析成员头像
      if (data?.members && Array.isArray(data.members)) {
        data.members = await resolveAvatarUrls(data.members);
      }

      return NextResponse.json({ group: data });
    }

    // 查询列表
    let query = client
      .from("groups")
      .select(
        `
        *,
        users!groups_created_by_fkey (id, name, role),
        members:users!users_group_id_fkey (id, name, phone, role, route, avatar_url)
      `
      )
      .order("created_at", { ascending: false });

    if (createdBy) {
      query = query.eq("created_by", createdBy);
    }

    if (route) {
      query = query.eq("route", route);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询小组列表失败: ${error.message}`);
    }

    // 解析所有小组的成员头像
    const groupsWithAvatars = await Promise.all(
      (data || []).map(async (group: Record<string, unknown>) => {
        if (group.members && Array.isArray(group.members)) {
          const resolvedMembers = await resolveAvatarUrls(
            group.members as { avatar_url?: string | null }[]
          );
          return { ...group, members: resolvedMembers };
        }
        return group;
      })
    );

    return NextResponse.json({ groups: groupsWithAvatars });
  } catch (error) {
    console.error("查询小组失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}

// 创建小组
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, createdBy, route } = body;

    if (!name || !createdBy) {
      return NextResponse.json(
        { error: "小组名称和创建者不能为空" },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 检查同路线下小组名是否已存在
    let checkQuery = client
      .from("groups")
      .select("id")
      .eq("name", name);

    if (route) {
      checkQuery = checkQuery.eq("route", route);
    }

    const { data: existingGroup } = await checkQuery.single();

    if (existingGroup) {
      return NextResponse.json({ error: "该路线下小组名称已存在" }, { status: 400 });
    }

    const { data, error } = await client
      .from("groups")
      .insert({
        name,
        description,
        created_by: createdBy,
        route: route || null,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`创建小组失败: ${error.message}`);
    }

    // 自动为小组创建同名项目
    if (data) {
      const { error: projectError } = await client
        .from("projects")
        .insert({
          name: data.name,
          description: description || null,
          group_id: data.id,
          created_by: createdBy,
          route: route || null,
          status: "pending",
        });

      if (projectError) {
        console.error("自动创建项目失败:", projectError.message);
        // 不阻止小组创建，仅记录错误
      }
    }

    return NextResponse.json({ group: data });
  } catch (error) {
    console.error("创建小组失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "创建失败" },
      { status: 500 }
    );
  }
}

// 更新小组（支持修改名称/描述、添加/移除成员）
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, addMemberId, removeMemberId, operatorId } = body;

    if (!id) {
      return NextResponse.json({ error: "缺少小组ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    // 验证操作者权限（管理员或教师）
    if (operatorId) {
      const { data: operator, error: opError } = await client
        .from("users")
        .select("id, role")
        .eq("id", operatorId)
        .single();

      if (opError || (operator?.role !== "admin" && operator?.role !== "teacher")) {
        return NextResponse.json({ error: "需要管理员或教师权限" }, { status: 403 });
      }

      // 教师只能管理自己创建的小组
      if (operator?.role === "teacher") {
        const { data: group } = await client
          .from("groups")
          .select("created_by")
          .eq("id", id)
          .single();

        if (!group || group.created_by !== operatorId) {
          return NextResponse.json({ error: "只能管理自己创建的小组" }, { status: 403 });
        }
      }
    }

    // 添加成员到小组
    if (addMemberId) {
      // 验证该学生是否已注册且是学生角色
      const { data: student, error: studentError } = await client
        .from("users")
        .select("id, role, group_id")
        .eq("id", addMemberId)
        .single();

      if (studentError || !student) {
        return NextResponse.json({ error: "用户不存在" }, { status: 400 });
      }

      if (student.role !== "student") {
        return NextResponse.json({ error: "只能添加学生到小组" }, { status: 400 });
      }

      if (student.group_id) {
        return NextResponse.json({ error: "该学生已在其他小组中，请先移除" }, { status: 400 });
      }

      const { error: addError } = await client
        .from("users")
        .update({ group_id: id })
        .eq("id", addMemberId);

      if (addError) {
        throw new Error(`添加成员失败: ${addError.message}`);
      }

      return NextResponse.json({ success: true, action: "added" });
    }

    // 从小组移除成员
    if (removeMemberId) {
      // 验证该用户确实是该小组成员
      const { data: member, error: memberError } = await client
        .from("users")
        .select("id, group_id")
        .eq("id", removeMemberId)
        .single();

      if (memberError || !member) {
        return NextResponse.json({ error: "用户不存在" }, { status: 400 });
      }

      if (member.group_id !== id) {
        return NextResponse.json({ error: "该用户不在此小组中" }, { status: 400 });
      }

      const { error: removeError } = await client
        .from("users")
        .update({ group_id: null })
        .eq("id", removeMemberId);

      if (removeError) {
        throw new Error(`移除成员失败: ${removeError.message}`);
      }

      return NextResponse.json({ success: true, action: "removed" });
    }

    // 更新小组基本信息
    const updateData: Record<string, unknown> = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "没有需要更新的内容" }, { status: 400 });
    }

    const { data, error } = await client
      .from("groups")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`更新小组失败: ${error.message}`);
    }

    return NextResponse.json({ group: data });
  } catch (error) {
    console.error("更新小组失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "更新失败" },
      { status: 500 }
    );
  }
}

// 删除小组
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "缺少小组ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    // 先将小组成员的 group_id 设为 null
    await client.from("users").update({ group_id: null }).eq("group_id", id);

    // 再删除小组
    const { error } = await client.from("groups").delete().eq("id", id);

    if (error) {
      throw new Error(`删除小组失败: ${error.message}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("删除小组失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "删除失败" },
      { status: 500 }
    );
  }
}
