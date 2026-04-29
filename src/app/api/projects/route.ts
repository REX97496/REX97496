import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const id = searchParams.get("id");
    const groupId = searchParams.get("groupId");
    const createdBy = searchParams.get("createdBy");
    const route = searchParams.get("route");

    const client = getSupabaseClient();

    // 单个项目查询
    if (id) {
      const { data, error } = await client
        .from("projects")
        .select(
          `
          *,
          groups (id, name, description),
          users!projects_created_by_fkey (id, name),
          documents (*),
          analyses (*)
        `
        )
        .eq("id", id)
        .single();

      if (error) {
        throw new Error(`查询项目失败: ${error.message}`);
      }

      return NextResponse.json({ project: data });
    }

    // 列表查询
    let query = client
      .from("projects")
      .select(
        `
        *,
        groups (id, name),
        users!projects_created_by_fkey (id, name),
        documents (count),
        analyses (total_score)
      `
      )
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    if (groupId) {
      query = query.eq("group_id", groupId);
    }

    if (createdBy) {
      query = query.eq("created_by", createdBy);
    }

    if (route) {
      query = query.eq("route", route);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询项目列表失败: ${error.message}`);
    }

    return NextResponse.json({ projects: data });
  } catch (error) {
    console.error("查询项目失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, groupId, createdBy, route } = body;

    if (!groupId || !createdBy) {
      return NextResponse.json(
        { error: "小组ID和创建者不能为空" },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 检查该小组是否已有项目
    const { data: existingProject } = await client
      .from("projects")
      .select("id, name")
      .eq("group_id", groupId)
      .maybeSingle();

    if (existingProject) {
      return NextResponse.json(
        { error: `该小组已有项目「${existingProject.name}」，一个小组只能有一个项目` },
        { status: 400 }
      );
    }

    // 如果没有提供项目名称，使用小组名称
    let projectName = name;
    if (!projectName) {
      const { data: groupData } = await client
        .from("groups")
        .select("name")
        .eq("id", groupId)
        .single();
      projectName = groupData?.name || "未命名项目";
    }

    const { data, error } = await client
      .from("projects")
      .insert({
        name: projectName,
        description,
        group_id: groupId,
        created_by: createdBy,
        route: route || null,
        status: "pending",
      })
      .select()
      .single();

    if (error) {
      throw new Error(`创建项目失败: ${error.message}`);
    }

    return NextResponse.json({ project: data });
  } catch (error) {
    console.error("创建项目失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "创建失败" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, status } = body;

    if (!id) {
      return NextResponse.json({ error: "缺少项目ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    const updateData: Record<string, unknown> = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (status) updateData.status = status;

    const { data, error } = await client
      .from("projects")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`更新项目失败: ${error.message}`);
    }

    return NextResponse.json({ project: data });
  } catch (error) {
    console.error("更新项目失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "更新失败" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "缺少项目ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    const { error } = await client.from("projects").delete().eq("id", id);

    if (error) {
      throw new Error(`删除项目失败: ${error.message}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("删除项目失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "删除失败" },
      { status: 500 }
    );
  }
}
