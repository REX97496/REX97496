import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const id = searchParams.get("id");

    const client = getSupabaseClient();

    // 单个项目查询
    if (id) {
      const { data, error } = await client
        .from("projects")
        .select(
          `
          *,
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
        documents (count),
        analyses (total_score)
      `
      )
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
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
    const { name, description, group_name } = body;

    if (!name || !group_name) {
      return NextResponse.json(
        { error: "项目名称和小组名称不能为空" },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from("projects")
      .insert({
        name,
        description,
        group_name,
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
    const { id, name, description, group_name, status } = body;

    if (!id) {
      return NextResponse.json({ error: "缺少项目ID" }, { status: 400 });
    }

    const client = getSupabaseClient();

    const updateData: Record<string, unknown> = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (group_name) updateData.group_name = group_name;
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
