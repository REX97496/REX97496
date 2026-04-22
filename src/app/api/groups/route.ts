import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

// 获取小组列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const createdBy = searchParams.get("createdBy"); // 教师ID
    const groupId = searchParams.get("id"); // 小组ID

    const client = getSupabaseClient();

    // 查询单个小组
    if (groupId) {
      const { data, error } = await client
        .from("groups")
        .select(
          `
          *,
          users!groups_created_by_fkey (id, name, role),
          members:users!users_group_id_fkey (id, name, phone, role)
        `
        )
        .eq("id", groupId)
        .single();

      if (error) {
        throw new Error(`查询小组失败: ${error.message}`);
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
        members:users!users_group_id_fkey (id, name, phone, role)
      `
      )
      .order("created_at", { ascending: false });

    if (createdBy) {
      query = query.eq("created_by", createdBy);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询小组列表失败: ${error.message}`);
    }

    return NextResponse.json({ groups: data });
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
    const { name, description, createdBy } = body;

    if (!name || !createdBy) {
      return NextResponse.json(
        { error: "小组名称和创建者不能为空" },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 检查小组名是否已存在
    const { data: existingGroup, error: checkError } = await client
      .from("groups")
      .select("id")
      .eq("name", name)
      .single();

    if (existingGroup) {
      return NextResponse.json({ error: "小组名称已存在" }, { status: 400 });
    }

    const { data, error } = await client
      .from("groups")
      .insert({
        name,
        description,
        created_by: createdBy,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`创建小组失败: ${error.message}`);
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

// 更新小组
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description } = body;

    if (!id) {
      return NextResponse.json({ error: "缺少小组ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    const updateData: Record<string, unknown> = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;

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

    // 先删除小组成员
    await client.from("users").delete().eq("group_id", id);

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
