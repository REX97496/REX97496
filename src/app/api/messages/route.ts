import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import { resolveAvatarUrl } from "@/lib/avatar";

// 获取私信列表
// ?userId=xxx&type=inbox|sent  获取收件箱或已发送
// ?unread=true  仅获取未读数量
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const type = searchParams.get("type") || "inbox"; // inbox | sent
    const unreadOnly = searchParams.get("unread") === "true";

    if (!userId) {
      return NextResponse.json({ error: "缺少用户ID" }, { status: 400 });
    }

    // 仅获取未读数量
    if (searchParams.get("unread") === "count") {
      const client = getSupabaseClient();
      const { count, error } = await client
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("receiver_id", userId)
        .eq("is_read", false);

      if (error) throw new Error(`查询未读数量失败: ${error.message}`);
      return NextResponse.json({ unreadCount: count || 0 });
    }

    const client = getSupabaseClient();

    let query;
    if (type === "sent") {
      query = client
        .from("messages")
        .select("id, content, is_read, created_at, receiver:users!messages_receiver_id_fkey(id, name, role, avatar_url)")
        .eq("sender_id", userId)
        .order("created_at", { ascending: false });
    } else {
      query = client
        .from("messages")
        .select("id, content, is_read, created_at, sender:users!messages_sender_id_fkey(id, name, role, avatar_url)")
        .eq("receiver_id", userId)
        .order("created_at", { ascending: false });
    }

    if (unreadOnly) {
      query = query.eq("is_read", false);
    }

    const { data, error } = await query;

    if (error) throw new Error(`查询私信失败: ${error.message}`);

    // 解析头像 URL
    const messagesWithAvatars = await Promise.all(
      (data || []).map(async (msg: Record<string, unknown>) => {
        const userField = type === "sent" ? msg.receiver : msg.sender;
        if (userField && typeof userField === "object" && !Array.isArray(userField)) {
          const userObj = userField as Record<string, unknown>;
          const avatarUrl = await resolveAvatarUrl(userObj.avatar_url as string | null | undefined);
          return { ...msg, [type === "sent" ? "receiver" : "sender"]: { ...userObj, avatar_url: avatarUrl } };
        }
        return msg;
      })
    );

    return NextResponse.json({ messages: messagesWithAvatars });
  } catch (error) {
    console.error("查询私信失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "查询失败" },
      { status: 500 }
    );
  }
}

// 发送私信
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { senderId, receiverId, content } = body;

    if (!senderId || !receiverId || !content) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    if (content.trim().length === 0) {
      return NextResponse.json({ error: "消息内容不能为空" }, { status: 400 });
    }

    if (content.length > 2000) {
      return NextResponse.json({ error: "消息内容不能超过2000字" }, { status: 400 });
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from("messages")
      .insert({
        sender_id: senderId,
        receiver_id: receiverId,
        content: content.trim(),
      })
      .select("id, content, is_read, created_at, receiver:users!messages_receiver_id_fkey(id, name, role, avatar_url)")
      .single();

    if (error) throw new Error(`发送私信失败: ${error.message}`);

    // 解析头像
    const messageData = data as Record<string, unknown>;
    if (messageData?.receiver && typeof messageData.receiver === "object" && !Array.isArray(messageData.receiver)) {
      const userObj = messageData.receiver as Record<string, unknown>;
      const avatarUrl = await resolveAvatarUrl(userObj.avatar_url as string | null | undefined);
      messageData.receiver = { ...userObj, avatar_url: avatarUrl };
    }

    return NextResponse.json({ message: messageData });
  } catch (error) {
    console.error("发送私信失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "发送失败" },
      { status: 500 }
    );
  }
}

// 标为已读
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { messageIds, userId } = body;

    if (!messageIds || !Array.isArray(messageIds) || !userId) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    const client = getSupabaseClient();

    const { error } = await client
      .from("messages")
      .update({ is_read: true })
      .in("id", messageIds)
      .eq("receiver_id", userId); // 只能标记自己收到的消息

    if (error) throw new Error(`标记已读失败: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("标记已读失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "操作失败" },
      { status: 500 }
    );
  }
}

// 删除私信
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const userId = searchParams.get("userId");

    if (!id || !userId) {
      return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
    }

    const client = getSupabaseClient();

    // 只能删除自己收到或发出的消息
    const { error } = await client
      .from("messages")
      .delete()
      .eq("id", id)
      .or(`receiver_id.eq.${userId},sender_id.eq.${userId}`);

    if (error) throw new Error(`删除私信失败: ${error.message}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("删除私信失败:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "删除失败" },
      { status: 500 }
    );
  }
}
