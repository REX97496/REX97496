"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import {
  Upload,
  FileText,
  Trash2,
  Eye,
  BarChart3,
  Plus,
  FolderOpen,
  Users,
  CheckCircle2,
  Clock,
  Loader2,
  Sparkles,
  TrendingUp,
  Award,
  Zap,
  LogOut,
  User,
  MessageSquare,
  UserPlus,
  GraduationCap,
  Shield,
  Heart,
  Camera,
  ChevronRight,
  ThumbsUp,
  Mail,
  Send,
  Inbox,
  Globe,
  Menu,
  X,
  Route,
  SunMoon,
  Star,
  BookOpen,
  Lock,
  LockOpen,
  ArrowLeft,
  MessageCircle,
} from "lucide-react";

interface User {
  id: string;
  name: string;
  role: string;
  group_id?: string;
  route?: string;
  avatar_url?: string;
  groups?: {
    id: string;
    name: string;
  };
}

interface Group {
  id: string;
  name: string;
  description: string | null;
  route?: string;
  members?: User[];
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  group_id: string;
  created_by: string;
  status: string;
  route?: string;
  created_at: string;
  groups?: {
    id: string;
    name: string;
  };
  users?: {
    id: string;
    name: string;
  };
  documents?: { count: number }[] | { id: string }[];
  analyses?: { total_score: string }[];
}

interface Document {
  id: string;
  project_id: string;
  file_name: string;
  file_key: string;
  file_type: string;
  file_size: number;
  doc_type?: string;
  created_at: string;
}

interface Analysis {
  id: string;
  project_id: string;
  document_id: string;
  doc_type?: string;
  background_score: string;
  objective_score: string;
  method_score: string;
  feasibility_score: string;
  plan_score: string;
  result_score: string;
  innovation_score: string;
  extra_score: string;
  scientific_score: string;
  division_score: string;
  accuracy_score: string;
  total_score: string;
  analysis_content: string;
  suggestions: string;
  created_at: string;
  projects?: { name: string; groups: { name: string } };
  documents?: { file_name: string };
}

interface Comment {
  id: string;
  project_id: string;
  user_id: string;
  content: string;
  doc_type?: string;
  created_at: string;
  users?: {
    name: string;
    role: string;
    avatar_url?: string;
  };
}

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  // 新建项目表单
  const [newProject, setNewProject] = useState({
    description: "",
  });
  const [createProjectDialogOpen, setCreateProjectDialogOpen] = useState(false);

  // 新建小组表单
  const [newGroup, setNewGroup] = useState({
    name: "",
    description: "",
    route: "A" as "A" | "B" | "C",
  });
  const [createGroupDialogOpen, setCreateGroupDialogOpen] = useState(false);

  // 文件上传
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  // 详情弹窗
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedAnalysis, setSelectedAnalysis] = useState<Analysis | null>(null);

  // AI文档摘要弹窗
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);
  const [summaryContent, setSummaryContent] = useState("");
  const [summaryFileName, setSummaryFileName] = useState("");
  const [summarizing, setSummarizing] = useState(false);

  // 评论
  const [commentContent, setCommentContent] = useState("");

  // 用户管理
  const [newUser, setNewUser] = useState({
    name: "",
    role: "student" as "teacher" | "student",
    password: "",
    groupId: "",
    route: "A" as "A" | "B" | "C",
  });
  const [createUserDialogOpen, setCreateUserDialogOpen] = useState(false);
  const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editPassword, setEditPassword] = useState("");

  // 小组成员管理
  const [memberDialogOpen, setMemberDialogOpen] = useState(false);
  const [memberDialogGroup, setMemberDialogGroup] = useState<Group | null>(null);
  const [allStudents, setAllStudents] = useState<User[]>([]);

  // 设置弹窗
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);

  // 点赞数据
  const [likesMap, setLikesMap] = useState<Record<string, { liked: boolean; count: number; users: { id: string; name: string; avatar_url?: string }[] }>>({});
  const [likeAnimatingKey, setLikeAnimatingKey] = useState<string | null>(null); // 当前正在播放点赞动画的 key

  // 头像 URL 缓存（userId -> resolved URL）
  const [avatarUrlCache, setAvatarUrlCache] = useState<Record<string, string>>({});

  // 私信相关状态
  const [mailOpen, setMailOpen] = useState(false);
  const [mailTab, setMailTab] = useState<"inbox" | "compose">("inbox");
  const [messages, setMessages] = useState<Record<string, unknown>[]>([]);
  const [sentMessages, setSentMessages] = useState<Record<string, unknown>[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [composeReceiver, setComposeReceiver] = useState("");
  const [composeContent, setComposeContent] = useState("");
  const [sending, setSending] = useState(false);
  const [messageRecipients, setMessageRecipients] = useState<User[]>([]);
  const [expandedMessage, setExpandedMessage] = useState<Record<string, unknown> | null>(null);

  // 标签页选中状态（用于滑块动画）
  const [adminTab, setAdminTab] = useState("users");
  const [teacherTab, setTeacherTab] = useState("groups");
  const [studentTab, setStudentTab] = useState("projects");
  const [projectDocTab, setProjectDocTab] = useState<"opening" | "process" | "closing">("opening");
  const [teacherDocTypeTab, setTeacherDocTypeTab] = useState<"opening" | "process" | "closing">("opening");
  const [unlockingAnim, setUnlockingAnim] = useState<"process" | "closing" | null>(null);
  const [browseProjects, setBrowseProjects] = useState<Project[]>([]);
  const [browseSelectedProject, setBrowseSelectedProject] = useState<Project | null>(null);
  const [browseDocuments, setBrowseDocuments] = useState<Document[]>([]);
  const [browseComments, setBrowseComments] = useState<Comment[]>([]);
  const [browseDocTypeTab, setBrowseDocTypeTab] = useState<"opening" | "process" | "closing">("opening");

  // 当前路线
  const [currentRoute, setCurrentRoute] = useState<string>("A");

  // 检查登录状态
  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) {
      router.push("/login");
      return;
    }
    try {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
    } catch {
      router.push("/login");
    }
  }, [router]);

  // 设备检测：识别手机竖屏
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // 加载数据
  const fetchData = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    try {
      const route = user.role === "admin" ? currentRoute : (user.route || "A");

      // 根据角色加载不同的数据
      if (user.role === "admin") {
        // 管理员：加载当前路线的所有数据
        const [groupsRes, projectsRes, analysesRes, usersRes] = await Promise.all([
          fetch(`/api/groups?route=${route}`),
          fetch(`/api/projects?route=${route}`),
          fetch("/api/analyze"),
          fetch(`/api/users?adminId=${user.id}&route=${route}`),
        ]);

        const groupsData = await groupsRes.json();
        const projectsData = await projectsRes.json();
        const analysesData = await analysesRes.json();
        const usersData = await usersRes.json();

        if (groupsData.groups) setGroups(groupsData.groups);
        if (projectsData.projects) {
          setProjects(projectsData.projects);
          // 加载项目点赞数据
          loadLikes(projectsData.projects.map((p: Project) => p.id));
        }
        if (analysesData.analyses) setAnalyses(analysesData.analyses);
        if (usersData.users) {
          setAllUsers(usersData.users);
          setAllStudents(usersData.users.filter((u: User) => u.role === "student"));
        }
      } else if (user.role === "teacher") {
        // 教师：加载自己路线的小组、项目、评分和学生列表
        const [groupsRes, projectsRes, analysesRes, studentsRes] = await Promise.all([
          fetch(`/api/groups?route=${route}`),
          fetch(`/api/projects?route=${route}`),
          fetch("/api/analyze"),
          fetch(`/api/users?teacherId=${user.id}&role=student`),
        ]);

        const groupsData = await groupsRes.json();
        const projectsData = await projectsRes.json();
        const analysesData = await analysesRes.json();
        const studentsData = await studentsRes.json();

        if (groupsData.groups) setGroups(groupsData.groups);
        if (projectsData.projects) {
          setProjects(projectsData.projects);
          loadLikes(projectsData.projects.map((p: Project) => p.id));
        }
        if (analysesData.analyses) setAnalyses(analysesData.analyses);
        if (studentsData.users) setAllStudents(studentsData.users);
      } else {
        // 学生：通过自己所属小组加载项目
        const params = new URLSearchParams();
        params.set("route", route);
        if (user.group_id) {
          params.set("groupId", user.group_id);
        }
        const [projectsRes, analysesRes] = await Promise.all([
          fetch(`/api/projects?${params.toString()}`),
          fetch("/api/analyze"),
        ]);

        const projectsData = await projectsRes.json();
        const analysesData = await analysesRes.json();

        if (projectsData.projects) {
          setProjects(projectsData.projects);
          loadLikes(projectsData.projects.map((p: Project) => p.id));
        }
        if (analysesData.analyses) setAnalyses(analysesData.analyses);
      }
    } catch (error) {
      console.error("加载数据失败:", error);
    } finally {
      setLoading(false);
    }
  }, [user, currentRoute]);

  // 学生自动选择自己小组的项目
  useEffect(() => {
    if (user?.role === "student" && projects.length > 0 && !selectedProject) {
      selectProject(projects[0]);
    }
  }, [user?.role, projects]);

  // 从用户数据初始化路线
  useEffect(() => {
    if (user?.route) {
      setCurrentRoute(user.route);
    }
  }, [user?.route]);

  // 加载未读私信数量
  useEffect(() => {
    if (!user) return;
    const loadUnread = async () => {
      try {
        const res = await fetch(`/api/messages?userId=${user.id}&unread=count`);
        const data = await res.json();
        if (typeof data.unreadCount === "number") setUnreadCount(data.unreadCount);
      } catch {}
    };
    loadUnread();
    const interval = setInterval(loadUnread, 30000); // 30秒轮询
    return () => clearInterval(interval);
  }, [user?.id]);

  // 解析当前用户的头像
  useEffect(() => {
    if (!user?.avatar_url) return;
    // 如果已经是 http URL，直接使用
    if (user.avatar_url.includes("://")) {
      setAvatarUrlCache((prev) => ({ ...prev, [user.id]: user.avatar_url! }));
      return;
    }
    // 否则通过 API 解析
    fetch(`/api/avatar?key=${encodeURIComponent(user.avatar_url)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.url) {
          setAvatarUrlCache((prev) => ({ ...prev, [user.id]: data.url }));
        }
      })
      .catch(() => {});
  }, [user?.id, user?.avatar_url]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 加载项目文档
  const fetchDocuments = async (projectId: string) => {
    try {
      const res = await fetch(`/api/documents?projectId=${projectId}`);
      const data = await res.json();
      if (data.documents) {
        setDocuments(data.documents);
      }
    } catch (error) {
      console.error("加载文档失败:", error);
    }
  };

  // 加载浏览项目（同路线所有项目）
  const loadBrowseProjects = async () => {
    if (!user) return;
    try {
      const route = currentRoute || user.route || "A";
      const res = await fetch(`/api/projects?route=${route}`);
      const data = await res.json();
      if (data.projects) {
        setBrowseProjects(data.projects);
        loadLikes(data.projects.map((p: Project) => p.id));
      }
    } catch (error) {
      console.error("加载浏览项目失败:", error);
    }
  };

  // 选择浏览项目
  const selectBrowseProject = async (project: Project) => {
    setBrowseSelectedProject(project);
    // 加载文档
    try {
      const res = await fetch(`/api/documents?projectId=${project.id}`);
      const data = await res.json();
      setBrowseDocuments(data.documents || []);
    } catch (error) {
      console.error("加载文档失败:", error);
    }
    // 加载评论（按当前doc_type过滤）
    try {
      const res = await fetch(`/api/comments?projectId=${project.id}&docType=${browseDocTypeTab}`);
      const data = await res.json();
      setBrowseComments(data.comments || []);
    } catch (error) {
      console.error("加载评论失败:", error);
    }
  };

  // 浏览页评论
  const submitBrowseComment = async () => {
    if (!browseSelectedProject || !user || !commentContent.trim()) return;
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: browseSelectedProject.id,
          userId: user.id,
          content: commentContent,
          docType: browseDocTypeTab,
        }),
      });
      const data = await res.json();
      if (data.comment) {
        setCommentContent("");
        // 重新加载当前doc_type的评论
        const res2 = await fetch(`/api/comments?projectId=${browseSelectedProject.id}&docType=${browseDocTypeTab}`);
        const data2 = await res2.json();
        if (data2.comments) setBrowseComments(data2.comments);
      }
    } catch (error) {
      console.error("评论失败:", error);
    }
  };

 // 加载项目评论
  const fetchComments = async (projectId: string, docType?: string) => {
    try {
      const url = docType
        ? `/api/comments?projectId=${projectId}&docType=${docType}`
        : `/api/comments?projectId=${projectId}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.comments) {
        setComments(data.comments);
      }
    } catch (error) {
      console.error("加载评论失败:", error);
    }
  };

  // 登出
  const handleLogout = () => {
    localStorage.removeItem("user");
    router.push("/login");
  };

  // 创建用户（管理员功能）
  const createUser = async () => {
    if (!user || !newUser.name || !newUser.password) return;

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminId: user.id,
          name: newUser.name,
          role: newUser.role,
          password: newUser.password,
          groupId: newUser.groupId || null,
          route: newUser.route,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCreateUserDialogOpen(false);
        setNewUser({ name: "", role: "student", password: "", groupId: "", route: "A" });
        fetchData();
      } else {
        alert(data.error || "创建失败");
      }
    } catch (error) {
      console.error("创建用户失败:", error);
    }
  };

  // 更新用户密码
  const updateUserPassword = async () => {
    if (!user || !editingUser || !editPassword) return;

    try {
      const res = await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminId: user.id,
          userId: editingUser.id,
          password: editPassword,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEditUserDialogOpen(false);
        setEditingUser(null);
        setEditPassword("");
        fetchData();
      } else {
        alert(data.error || "更新失败");
      }
    } catch (error) {
      console.error("更新用户失败:", error);
    }
  };

  // 删除用户
  const deleteUser = async (userId: string) => {
    if (!user) return;

    try {
      const res = await fetch(`/api/users?adminId=${user.id}&userId=${userId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      } else {
        alert(data.error || "删除失败");
      }
    } catch (error) {
      console.error("删除用户失败:", error);
    }
  };

  // 创建小组
  const createGroup = async () => {
    if (!newGroup.name || !user) return;

    try {
      const route = user.role === "admin" ? newGroup.route : (user.route || "A");
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newGroup.name,
          description: newGroup.description,
          createdBy: user.id,
          route,
        }),
      });
      const data = await res.json();
      if (data.group) {
        setCreateGroupDialogOpen(false);
        setNewGroup({ name: "", description: "", route: "A" });
        fetchData();
      } else {
        alert(data.error || "创建失败");
      }
    } catch (error) {
      console.error("创建小组失败:", error);
    }
  };

  // 创建项目
  const createProject = async () => {
    if (!user) return;

    const groupId = user.role === "student" ? user.group_id : null;
    if (!groupId) {
      alert("您还没有加入小组");
      return;
    }

    // 自动使用小组名称作为项目名称
    const groupName = user.groups?.name || groups.find(g => g.id === groupId)?.name || "未命名项目";

    try {
      const route = user.role === "admin" ? currentRoute : (user.route || "A");
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: groupName,
          description: newProject.description,
          groupId,
          createdBy: user.id,
          route,
        }),
      });
      const data = await res.json();
      if (data.project) {
        setCreateProjectDialogOpen(false);
        setNewProject({ description: "" });
        fetchData();
      } else {
        alert(data.error || "创建失败");
      }
    } catch (error) {
      console.error("创建项目失败:", error);
    }
  };

  // 删除项目

  // 上传文件
  const uploadDocument = async (docType?: string) => {
    if (!uploadFile || !selectedProject || !user) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("projectId", selectedProject.id);
      formData.append("uploadedBy", user.id);
      if (docType) {
        formData.append("docType", docType);
      }

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setUploadFile(null);
        fetchDocuments(selectedProject.id);
        // 触发解锁动画
        if (docType === "opening") {
          setUnlockingAnim("process");
          setTimeout(() => setUnlockingAnim(null), 1500);
        } else if (docType === "process") {
          setUnlockingAnim("closing");
          setTimeout(() => setUnlockingAnim(null), 1500);
        }
      } else {
        alert(data.error || "上传失败");
      }
    } catch (error) {
      console.error("上传失败:", error);
      alert("上传失败");
    } finally {
      setUploading(false);
    }
  };

  // 分析文档
  const analyzeDocument = async (documentId: string, docType?: string) => {
    if (!selectedProject || !user) return;

    setAnalyzing(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProject.id,
          documentId,
          ...(docType ? { docType } : {}),
        }),
      });
      let data: { success?: boolean; error?: string; analysis?: Analysis };
      try {
        data = await res.json();
      } catch {
        throw new Error("服务器返回了非JSON响应，请稍后重试");
      }
      if (data.success) {
        await fetchData();
        fetchDocuments(selectedProject.id);
        // 分析成功后自动打开分析详情
        if (data.analysis) {
          setSelectedAnalysis(data.analysis);
          setDetailDialogOpen(true);
        }
      } else {
        alert(data.error || "分析失败");
      }
    } catch (error) {
      console.error("分析失败:", error);
      alert(error instanceof Error ? error.message : "分析失败，请检查文档格式是否正确");
    } finally {
      setAnalyzing(false);
    }
  };

  // 删除文档
  const deleteDocument = async (id: string) => {
    try {
      await fetch(`/api/documents?id=${id}`, { method: "DELETE" });
      if (selectedProject) {
        fetchDocuments(selectedProject.id);
      }
    } catch (error) {
      console.error("删除文档失败:", error);
    }
  };

  // 删除项目
  const deleteProject = async (id: string) => {
    try {
      const res = await fetch(`/api/projects?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
        return;
      }
      if (selectedProject?.id === id) {
        setSelectedProject(null);
      }
      fetchData();
    } catch (error) {
      console.error("删除项目失败:", error);
      alert("删除项目失败");
    }
  };

  // 双击打开文档
  const openDocument = async (doc: Document) => {
    try {
      const res = await fetch(`/api/documents/preview?key=${encodeURIComponent(doc.file_key)}&name=${encodeURIComponent(doc.file_name)}`);
      const data = await res.json();
      if (data.url) {
        window.open(data.url, "_blank");
      } else {
        alert(data.error || "无法打开文档");
      }
    } catch (error) {
      console.error("打开文档失败:", error);
      alert("打开文档失败");
    }
  };

  // AI文档摘要
  const summarizeDocument = async (doc: Document) => {
    setSummarizing(true);
    setSummaryFileName(doc.file_name);
    setSummaryContent("");
    setSummaryDialogOpen(true);

    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: doc.id }),
      });
      const data = await res.json();
      if (data.success) {
        setSummaryContent(data.summary);
      } else {
        setSummaryContent(data.error || "生成摘要失败");
      }
    } catch (error) {
      console.error("生成摘要失败:", error);
      setSummaryContent("生成摘要失败，请稍后重试");
    } finally {
      setSummarizing(false);
    }
  };

  // 选择项目
  const selectProject = (project: Project) => {
    setSelectedProject(project);
    fetchDocuments(project.id);
    // 获取评论和点赞（按doc_type分开）
    fetchComments(project.id, teacherDocTypeTab);
    loadLikes([project.id]);
  };

  // 添加评论
  const addComment = async (docType?: string) => {
    if (!commentContent.trim() || !selectedProject || !user) return;

    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProject.id,
          userId: user.id,
          content: commentContent.trim(),
          docType: docType || "opening",
        }),
      });
      const data = await res.json();
      if (data.comment) {
        setCommentContent("");
        fetchComments(selectedProject.id, docType);
      }
    } catch (error) {
      console.error("添加评论失败:", error);
    }
  };

  // 删除评论
  const deleteComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/comments?id=${commentId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success && selectedProject) {
        const currentDocType = user?.role === "student" ? projectDocTab : teacherDocTypeTab;
        fetchComments(selectedProject.id, currentDocType);
      }
    } catch (error) {
      console.error("删除评论失败:", error);
    }
  };

  // 删除小组
  const deleteGroup = async (id: string) => {
    try {
      await fetch(`/api/groups?id=${id}`, { method: "DELETE" });
      fetchData();
    } catch (error) {
      console.error("删除小组失败:", error);
    }
  };

  // 添加成员到小组
  const addMemberToGroup = async (groupId: string, studentId: string) => {
    if (!user) return;
    try {
      const res = await fetch("/api/groups", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: groupId, addMemberId: studentId, operatorId: user.id }),
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      } else {
        alert(data.error || "添加成员失败");
      }
    } catch (error) {
      console.error("添加成员失败:", error);
      alert("添加成员失败");
    }
  };

  // 从小组移除成员
  const removeMemberFromGroup = async (groupId: string, studentId: string) => {
    if (!user) return;
    try {
      const res = await fetch("/api/groups", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: groupId, removeMemberId: studentId, operatorId: user.id }),
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      } else {
        alert(data.error || "移除成员失败");
      }
    } catch (error) {
      console.error("移除成员失败:", error);
      alert("移除成员失败");
    }
  };

  // 加载项目的点赞数据（按docType分组）
  const loadLikes = async (projectIds: string[]) => {
    if (!user || projectIds.length === 0) return;
    try {
      const newLikesMap: Record<string, { liked: boolean; count: number; users: { id: string; name: string; avatar_url?: string }[] }> = {};
      await Promise.all(
        projectIds.map(async (pid) => {
          // 分别获取三种文档类型的点赞
          const docTypes = ['opening', 'process', 'closing'];
          for (const dt of docTypes) {
            const res = await fetch(`/api/likes?projectId=${pid}&docType=${dt}`);
            const data = await res.json();
            if (data.likes) {
              const users = data.likes.map((l: { users: { id: string; name: string; avatar_url?: string } }) => l.users);
              newLikesMap[`${pid}-${dt}`] = {
                liked: data.likes.some((l: { user_id: string }) => l.user_id === user.id),
                count: data.likes.length,
                users,
              };
            }
          }
          // 兼容旧数据：projectId键获取所有点赞
          const resAll = await fetch(`/api/likes?projectId=${pid}`);
          const dataAll = await resAll.json();
          if (dataAll.likes) {
            const users = dataAll.likes.map((l: { users: { id: string; name: string; avatar_url?: string } }) => l.users);
            newLikesMap[pid] = {
              liked: dataAll.likes.some((l: { user_id: string }) => l.user_id === user.id),
              count: dataAll.likes.length,
              users,
            };
          }
        })
      );
      setLikesMap((prev) => ({ ...prev, ...newLikesMap }));
    } catch (error) {
      console.error("加载点赞数据失败:", error);
    }
  };

  // 标记收件箱已读
  const markInboxRead = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/messages?userId=${user.id}&type=inbox&unread=true`);
      const data = await res.json();
      if (data.messages && data.messages.length > 0) {
        const ids = data.messages.map((m: Record<string, unknown>) => m.id as string);
        await markMessagesRead(ids);
        // 更新本地消息状态
        setMessages((prev) => prev.map((m) => ({ ...m, is_read: true })));
      }
    } catch (error) {
      console.error("标记已读失败:", error);
    }
  };

  // 加载私信
  const loadMessages = async () => {
    if (!user) return;
    try {
      // 获取收件箱
      const inboxRes = await fetch(`/api/messages?userId=${user.id}&type=inbox`);
      const inboxData = await inboxRes.json();
      if (inboxData.messages) setMessages(inboxData.messages);

      // 获取已发送
      const sentRes = await fetch(`/api/messages?userId=${user.id}&type=sent`);
      const sentData = await sentRes.json();
      if (sentData.messages) setSentMessages(sentData.messages);

      // 获取未读数量
      const countRes = await fetch(`/api/messages?userId=${user.id}&unread=count`);
      const countData = await countRes.json();
      if (typeof countData.unreadCount === "number") setUnreadCount(countData.unreadCount);
    } catch (error) {
      console.error("加载私信失败:", error);
    }
  };

  // 加载收件人列表
  const loadRecipients = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/messages/recipients?userId=${user.id}`);
      const data = await res.json();
      if (data.recipients) setMessageRecipients(data.recipients);
    } catch (error) {
      console.error("加载收件人列表失败:", error);
    }
  };

  // 标记私信已读
  const markMessagesRead = async (messageIds: string[]) => {
    if (!user || messageIds.length === 0) return;
    try {
      await fetch("/api/messages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageIds, userId: user.id }),
      });
      setUnreadCount(0);
    } catch (error) {
      console.error("标记已读失败:", error);
    }
  };

  // 发送私信
  const sendMessage = async () => {
    if (!user || !composeReceiver || !composeContent.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId: user.id,
          receiverId: composeReceiver,
          content: composeContent.trim(),
        }),
      });
      const data = await res.json();
      if (data.message) {
        setComposeReceiver("");
        setComposeContent("");
        await loadMessages();
        setMailTab("inbox");
      } else {
        alert(data.error || "发送失败");
      }
    } catch (error) {
      console.error("发送私信失败:", error);
      alert("发送失败");
    } finally {
      setSending(false);
    }
  };

  // 格式化时间
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "刚刚";
    if (diffMin < 60) return `${diffMin}分钟前`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour}小时前`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 7) return `${diffDay}天前`;
    return date.toLocaleDateString();
  };

  // 点赞/取消点赞
  const toggleLike = async (projectId: string, docType: string = "opening") => {
    if (!user) return;
    const likeKey = `${projectId}-${docType}`;
    const wasLiked = likesMap[likeKey]?.liked;
    try {
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, projectId, docType }),
      });
      const data = await res.json();
      if (data.error) {
        console.error("点赞API错误:", data.error);
        return;
      }
      // 重新加载该项目的点赞数据
      await loadLikes([projectId]);
      // 点赞动画：只有点赞（非取消）时播放
      if (!wasLiked) {
        setLikeAnimatingKey(likeKey);
        setTimeout(() => { setLikeAnimatingKey(null); }, 600);
      }
    } catch (error) {
      console.error("点赞操作失败:", error);
    }
  };

  // 头像上传
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setAvatarUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("userId", user.id);

      const res = await fetch("/api/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.success && data.avatarUrl) {
        // 更新头像缓存
        setAvatarUrlCache((prev) => ({ ...prev, [user.id]: data.avatarUrl }));
        // 更新本地用户信息（存储 key 用于持久化）
        const updatedUser = { ...user, avatar_url: data.avatarKey };
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
      } else {
        alert(data.error || "头像上传失败");
      }
    } catch (error) {
      console.error("头像上传失败:", error);
      alert("头像上传失败");
    } finally {
      setAvatarUploading(false);
    }
  };

  // 修改自己的密码
  const changePassword = async () => {
    if (!user) return;
    if (!newPassword || newPassword.length < 6) {
      alert("密码至少6位");
      return;
    }
    if (newPassword !== confirmPassword) {
      alert("两次输入的密码不一致");
      return;
    }
    try {
      const res = await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selfUpdate: true, userId: user.id, password: newPassword }),
      });
      const data = await res.json();
      if (data.success) {
        alert("密码修改成功");
        setNewPassword("");
        setConfirmPassword("");
        setSettingsOpen(false);
      } else {
        alert(data.error || "密码修改失败");
      }
    } catch (error) {
      console.error("密码修改失败:", error);
      alert("密码修改失败");
    }
  };

  // 获取用户头像 URL（优先从缓存取，否则用原始值）
  const getAvatarUrl = (userId: string, avatarUrl?: string | null): string | null => {
    if (avatarUrlCache[userId]) return avatarUrlCache[userId];
    if (avatarUrl && avatarUrl.includes("://")) return avatarUrl;
    return null;
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  // 获取文件类型图标
  const getFileIcon = (type: string) => {
    if (type.includes("pdf")) return "📄";
    if (type.includes("word") || type.includes("document")) return "📝";
    if (type.includes("presentation") || type.includes("powerpoint")) return "📊";
    return "📁";
  };

  // 查看分析详情
  const viewAnalysisDetail = (analysis: Analysis) => {
    setSelectedAnalysis(analysis);
    setDetailDialogOpen(true);
  };

  // 获取分数颜色
  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-emerald-600 dark:text-emerald-400";
    if (score >= 80) return "text-green-600 dark:text-green-400";
    if (score >= 70) return "text-yellow-600 dark:text-yellow-400";
    if (score >= 60) return "text-orange-600 dark:text-orange-400";
    return "text-red-600 dark:text-red-400";
  };

  // 获取状态图标
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "analyzing":
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case "completed":
        return <CheckCircle2 className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-emerald-50/30 to-teal-50/30 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors duration-300">
      {/* 装饰性背景 */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-200/20 dark:bg-emerald-500/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-200/20 dark:bg-teal-500/5 rounded-full blur-3xl animate-float delay-500" />
        <div className="absolute top-1/3 right-1/3 w-64 h-64 bg-green-200/20 dark:bg-green-500/5 rounded-full blur-3xl animate-float delay-300" />
      </div>

      {/* 侧边栏遮罩 - 仅手机/平板 */}
      {isMobile && (
        <div
          className={`mobile-sidebar-overlay ${mobileSidebarOpen ? "active" : ""}`}
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* 侧边栏 - 仅手机/平板 */}
      {isMobile && (
        <div className={`mobile-sidebar bg-white dark:bg-gray-800 border-r border-emerald-100/50 dark:border-gray-700 ${mobileSidebarOpen ? "active" : ""}`}>
          <div className="p-4 space-y-3">
            {/* 侧边栏头部 - logo + 关闭 */}
            <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-lg blur-md opacity-40" />
                  <div className="relative bg-gradient-to-br from-emerald-500 to-teal-500 p-1.5 rounded-lg shadow-lg">
                    <BarChart3 className="h-5 w-5 text-white" />
                  </div>
                </div>
                <div>
                  <span className="text-sm font-bold bg-gradient-to-r from-emerald-700 to-teal-600 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
                    智能项目评审系统
                  </span>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
                    <Sparkles className="h-2.5 w-2.5" /> AI 多维度分析
                  </p>
                </div>
              </div>
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {/* 用户信息卡片 */}
            <button
              onClick={() => { setSettingsOpen(true); setMobileSidebarOpen(false); }}
              className={
                "w-full flex items-center gap-3 px-3 py-3 rounded-xl border transition-all duration-200 cursor-pointer " +
                (user.role === "admin"
                  ? "border-red-200 text-red-700 dark:border-red-500/60 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 bg-red-50/50 dark:bg-red-900/10"
                  : "border-emerald-200 text-emerald-700 dark:border-emerald-500/60 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 bg-emerald-50/50 dark:bg-emerald-900/10")
              }
            >
              <div className="h-10 w-10 rounded-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-800 dark:to-teal-800 flex items-center justify-center shrink-0">
                {getAvatarUrl(user.id, user.avatar_url) ? (
                  <img src={getAvatarUrl(user.id, user.avatar_url)!} alt={user.name} className="h-full w-full object-cover" />
                ) : (
                  <User className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
                )}
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{user.role === "admin" ? "管理员" : user.role === "teacher" ? "教师" : "学生"}</p>
              </div>
              <ChevronRight className="h-4 w-4 opacity-50" />
            </button>

            {/* 侧边栏菜单项 */}
            <div className="space-y-1 pt-1">
              {/* 私信 */}
              <button
                onClick={() => { setMailOpen(true); loadMessages(); markInboxRead(); setMobileSidebarOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700/70 transition-all duration-200"
              >
                <div className="relative h-9 w-9 rounded-full bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/30 dark:to-orange-900/30 border border-amber-200 dark:border-amber-700/50 flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </div>
                <span className="text-sm text-gray-700 dark:text-gray-300">私信</span>
              </button>

              {/* 深色模式 */}
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700/70 transition-all duration-200">
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 border border-indigo-200 dark:border-indigo-700/50 flex items-center justify-center shrink-0">
                  <SunMoon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                </div>
                <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">深色模式</span>
                <ThemeToggle />
              </div>

              {/* 路线切换 */}
              {user.role === "admin" ? (
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/30 dark:to-cyan-900/30 border border-blue-200 dark:border-blue-700/50 flex items-center justify-center shrink-0">
                    <Route className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-700 dark:text-gray-300 mb-1.5">路线切换</p>
                    <div className="relative bg-blue-50/60 dark:bg-gray-700/70 rounded-lg p-0.5 flex">
                      <div
                        className="absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] bg-gradient-to-r from-blue-500 to-cyan-500 rounded-md shadow-sm transition-transform duration-300 ease-out z-10"
                        style={{
                          transform:
                            currentRoute === "B"
                              ? "translateX(100%)"
                              : currentRoute === "C"
                              ? "translateX(200%)"
                              : "translateX(0)",
                        }}
                      />
                      <div className="relative flex rounded-md z-20 w-full">
                        {(["A", "B", "C"] as const).map((r) => (
                          <button
                            key={r}
                            onClick={() => setCurrentRoute(r)}
                            className={`flex-1 px-2.5 py-1 text-xs transition-all duration-300 text-center ${
                              currentRoute === r
                                ? "text-white font-bold"
                                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white font-medium"
                            }`}
                          >
                            {r}线
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/30 dark:to-cyan-900/30 border border-blue-200 dark:border-blue-700/50 flex items-center justify-center shrink-0">
                    <Route className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">当前路线</span>
                  <Badge variant="outline" className="border-blue-200 text-blue-700 dark:border-blue-500 dark:text-blue-400">
                    {user.route || "A"}路线
                  </Badge>
                </div>
              )}
            </div>

            {/* 底部退出按钮 */}
            <div className="pt-3 mt-auto border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200"
              >
                <div className="h-9 w-9 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center shrink-0">
                  <LogOut className="h-4 w-4" />
                </div>
                <span className="text-sm">退出登录</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 桌面端头部 - 原始完整工具栏 */}
      {!isMobile && (
        <header className="sticky top-0 z-50 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-b border-emerald-100/50 dark:border-gray-700">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-xl blur-lg opacity-50 animate-pulse" />
                  <div className="relative bg-gradient-to-br from-emerald-500 to-teal-500 p-2 rounded-xl shadow-lg">
                    <BarChart3 className="h-6 w-6 text-white" />
                  </div>
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-700 dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-400 bg-clip-text text-transparent">
                    智能项目评审系统
                  </h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    AI 驱动的多维度文档分析
                  </p>
                </div>
              </div>

              {/* 信封图标 */}
              <button
                onClick={() => { setMailOpen(true); loadMessages(); markInboxRead(); }}
                className="relative h-9 w-9 rounded-full flex items-center justify-center bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/30 dark:to-orange-900/30 hover:from-amber-100 hover:to-orange-100 dark:hover:from-amber-800/40 dark:hover:to-orange-800/40 transition-all duration-200 border border-amber-200 dark:border-amber-700/50"
                title="私信"
              >
                <Mail className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* 用户信息 */}
              <div className="flex items-center gap-3 flex-nowrap shrink-0">
                <ThemeToggle />
                {/* 路线显示/切换 */}
                {user.role === "admin" ? (
                  <div className="relative bg-blue-50/60 dark:bg-gray-700/70 rounded-lg p-0.5 flex">
                    <div
                      className="absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] bg-gradient-to-r from-blue-500 to-cyan-500 rounded-md shadow-sm transition-transform duration-300 ease-out z-10"
                      style={{
                        transform:
                          currentRoute === "B"
                            ? "translateX(100%)"
                            : currentRoute === "C"
                            ? "translateX(200%)"
                            : "translateX(0)",
                      }}
                    />
                    <div className="relative flex rounded-md z-20">
                      {(["A", "B", "C"] as const).map((r) => (
                        <button
                          key={r}
                          onClick={() => setCurrentRoute(r)}
                          className={`px-2.5 py-1 text-xs transition-all duration-300 ${
                            currentRoute === r
                              ? "text-white font-bold"
                              : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white font-medium"
                          }`}
                        >
                          {r}线
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <Badge variant="outline" className="border-blue-200 text-blue-700 dark:border-blue-500 dark:text-blue-400">
                    {user.route || "A"}路线
                  </Badge>
                )}
                <button
                  onClick={() => setSettingsOpen(true)}
                  className={
                    "flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-all duration-200 cursor-pointer whitespace-nowrap " +
                    (user.role === "admin"
                      ? "border-red-200 text-red-700 dark:border-red-500/60 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 bg-red-50/50 dark:bg-red-900/10"
                      : "border-emerald-200 text-emerald-700 dark:border-emerald-500/60 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 bg-emerald-50/50 dark:bg-emerald-900/10")
                  }
                >
                  <div className="h-5 w-5 rounded-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-800 dark:to-teal-800 flex items-center justify-center shrink-0">
                    {getAvatarUrl(user.id, user.avatar_url) ? (
                      <img src={getAvatarUrl(user.id, user.avatar_url)!} alt={user.name} className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-2.5 w-2.5 text-emerald-700 dark:text-emerald-300" />
                    )}
                  </div>
                  <span className="text-xs font-medium">{user.role === "admin" ? "管理员" : user.role === "teacher" ? "教师" : "学生"}</span>
                  <ChevronRight className="h-3 w-3 opacity-50" />
                </button>
                <button
                  onClick={handleLogout}
                  className="h-8 px-3 rounded-lg text-xs text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 flex items-center gap-1 whitespace-nowrap shrink-0"
                  title="退出登录"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  退出
                </button>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* 手机/平板顶部栏 - 菜单键 + 简化 */}
      {isMobile && (
        <header className="sticky top-0 z-40 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-b border-emerald-100/50 dark:border-gray-700">
          <div className="flex items-center justify-between px-3 py-2">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="h-9 w-9 rounded-lg flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                title="打开菜单"
              >
                <Menu className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              </button>
              <div className="flex items-center gap-2">
                <div className="relative bg-gradient-to-br from-emerald-500 to-teal-500 p-1.5 rounded-lg shadow-lg">
                  <BarChart3 className="h-4 w-4 text-white" />
                </div>
                <h1 className="text-sm font-bold bg-gradient-to-r from-emerald-700 to-teal-600 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
                  智能项目评审
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setMailOpen(true); loadMessages(); markInboxRead(); }}
                className="relative h-8 w-8 rounded-full flex items-center justify-center bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700/50"
              >
                <Mail className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-red-500 text-white text-[8px] font-bold flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="h-8 w-8 rounded-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-800 dark:to-teal-800 flex items-center justify-center border border-emerald-200 dark:border-emerald-600"
              >
                {getAvatarUrl(user.id, user.avatar_url) ? (
                  <img src={getAvatarUrl(user.id, user.avatar_url)!} alt={user.name} className="h-full w-full object-cover" />
                ) : (
                  <User className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* 主内容 */}
      <main className={`container mx-auto relative z-10 ${isMobile ? "px-2 py-3" : "px-4 py-4"}`}>
        {user.role === "student" && !user.group_id ? (
          // 未绑定小组的学生 - 仅显示提示
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-10 max-w-md w-full text-center">
              <div className="h-20 w-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900 dark:to-orange-900 flex items-center justify-center">
                <Users className="h-10 w-10 text-amber-600 dark:text-amber-400" />
              </div>
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-3">尚未绑定小组</h2>
              <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                请联系管理员或教师将您绑定到小组，<br />绑定后即可使用全部功能。
              </p>
            </div>
          </div>
        ) : user.role === "admin" ? (
          // 管理员视图
          <Tabs value={adminTab} onValueChange={setAdminTab} className="space-y-4">
            <div className={`relative mx-auto bg-red-50/60 dark:bg-gray-700/70 rounded-lg ${isMobile ? "p-1 max-w-full" : "p-1.5 max-w-2xl"}`}>
              {/* 滑块 */}
              <div
                className={`absolute bg-gradient-to-r from-red-500 to-orange-500 rounded-md shadow-md transition-transform duration-300 ease-out z-10 ${
                  isMobile ? "top-1 bottom-1 left-1" : "top-1.5 bottom-1.5 left-1.5"
                }`}
                style={{
                  width: isMobile ? "calc((100% - 8px) / 4)" : "calc((100% - 12px) / 4)",
                  transform:
                    adminTab === "groups"
                      ? "translateX(100%)"
                      : adminTab === "projects"
                      ? "translateX(200%)"
                      : adminTab === "scores"
                      ? "translateX(300%)"
                      : "translateX(0)",
                }}
              />
              <div className="relative flex rounded-md z-20">
                {[
                  { key: "users", icon: UserPlus, label: isMobile ? "用户" : "用户管理" },
                  { key: "groups", icon: Users, label: isMobile ? "小组" : "小组管理" },
                  { key: "projects", icon: FolderOpen, label: isMobile ? "项目" : "项目浏览" },
                  { key: "scores", icon: BarChart3, label: isMobile ? "排行" : "评分排行" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setAdminTab(tab.key as typeof adminTab)}
                    className={`flex-1 flex items-center justify-center ${isMobile ? "gap-1 py-1.5 px-1" : "gap-2 py-2.5 px-3"} transition-all duration-300 ${
                      adminTab === tab.key
                        ? "text-white font-bold"
                        : "text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white font-medium"
                    }`}
                  >
                    <tab.icon className={isMobile ? "h-3.5 w-3.5" : "h-4 w-4"} />
                    <span className={`${isMobile ? "text-xs" : "text-sm"} whitespace-nowrap`}>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 用户管理 */}
            <TabsContent value="users" className="animate-fade-in-up">
              <Card className="bg-card shadow-lg border border-border">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-gray-800 dark:text-gray-100">
                      <UserPlus className="h-5 w-5 text-red-500" />
                      用户管理
                    </CardTitle>
                    <Dialog
                      open={createUserDialogOpen}
                      onOpenChange={setCreateUserDialogOpen}
                    >
                      <DialogTrigger asChild>
                        <Button className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 shadow-lg transition-all duration-300">
                          <Plus className="h-4 w-4 mr-2" />
                          创建用户
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="bg-white dark:bg-gray-800 max-w-md animate-scale-in">
                        <DialogHeader>
                          <DialogTitle className="text-xl text-gray-800">
                            创建用户
                          </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label className="text-gray-700 dark:text-gray-300">姓名</Label>
                            <Input
                              value={newUser.name}
                              onChange={(e) =>
                                setNewUser({ ...newUser, name: e.target.value })
                              }
                              placeholder="请输入姓名"
                              className="border-gray-300 dark:border-gray-600 focus:border-red-400"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-gray-700 dark:text-gray-300">角色</Label>
                            <select
                              value={newUser.role}
                              onChange={(e) =>
                                setNewUser({
                                  ...newUser,
                                  role: e.target.value as "teacher" | "student",
                                })
                              }
                              className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-red-400 focus:outline-none"
                            >
                              <option value="student">学生</option>
                              <option value="teacher">教师</option>
                            </select>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-gray-700 dark:text-gray-300">路线</Label>
                            <div className="flex gap-2">
                              {(["A", "B", "C"] as const).map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setNewUser({ ...newUser, route: r })}
                                  className={
                                    "flex-1 py-2 rounded-md text-sm font-medium transition-all duration-200 border " +
                                    (newUser.route === r
                                      ? "bg-gradient-to-r from-red-500 to-orange-500 text-white border-transparent shadow-sm"
                                      : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-red-300")
                                  }
                                >
                                  {r} 路线
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-gray-700 dark:text-gray-300">密码</Label>
                            <Input
                              type="password"
                              value={newUser.password}
                              onChange={(e) =>
                                setNewUser({ ...newUser, password: e.target.value })
                              }
                              placeholder="请输入密码"
                              className="border-gray-300 dark:border-gray-600 focus:border-red-400"
                            />
                          </div>
                          {newUser.role === "student" && (
                            <>
                              <div className="space-y-2">
                                <Label className="text-gray-700 dark:text-gray-300">所属小组 <span className="text-gray-400 text-xs">(可选，可由教师后续绑定)</span></Label>
                                <select
                                  value={newUser.groupId}
                                  onChange={(e) =>
                                    setNewUser({ ...newUser, groupId: e.target.value })
                                  }
                                  className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-red-400 focus:outline-none"
                                >
                                  <option value="">不指定小组</option>
                                  {groups.map((g) => (
                                    <option key={g.id} value={g.id}>
                                      {g.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </>
                          )}
                        </div>
                        <DialogFooter>
                          <Button
                            onClick={createUser}
                            className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600"
                          >
                            创建
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {allUsers.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <User className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>暂无用户</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {allUsers.map((u, index) => (
                        <div
                          key={u.id}
                          className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:bg-white hover:shadow-md transition-all duration-300"
                          style={{ animationDelay: `${index * 50}ms` }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                  u.role === "teacher"
                                    ? "bg-blue-100 text-blue-600"
                                    : "bg-purple-100 text-purple-600"
                                }`}
                              >
                                {u.role === "teacher" ? (
                                  <GraduationCap className="h-5 w-5" />
                                ) : (
                                  <Users className="h-5 w-5" />
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{u.name}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  {u.role === "teacher" ? "教师" : `学生 - ${u.groups?.name || "未分配小组"}`}
                                  {u.route && u.role !== "admin" && <span className="ml-2 text-blue-500">{u.route}路线</span>}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Dialog
                                open={editUserDialogOpen && editingUser?.id === u.id}
                                onOpenChange={(open) => {
                                  setEditUserDialogOpen(open);
                                  if (open) setEditingUser(u);
                                  else {
                                    setEditingUser(null);
                                    setEditPassword("");
                                  }
                                }}
                              >
                                <DialogTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600"
                                    onClick={() => setEditingUser(u)}
                                  >
                                    修改密码
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="bg-white dark:bg-gray-800 max-w-sm animate-scale-in">
                                  <DialogHeader>
                                    <DialogTitle className="text-gray-800 dark:text-gray-200">
                                      修改 {u.name} 的密码
                                    </DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                      <Label className="text-gray-700 dark:text-gray-300">新密码</Label>
                                      <Input
                                        type="password"
                                        value={editPassword}
                                        onChange={(e) => setEditPassword(e.target.value)}
                                        placeholder="请输入新密码"
                                        className="border-gray-300 dark:border-gray-600 focus:border-red-400"
                                      />
                                    </div>
                                  </div>
                                  <DialogFooter>
                                    <Button
                                      onClick={updateUserPassword}
                                      className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600"
                                    >
                                      保存
                                    </Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="border-red-200 text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="bg-white dark:bg-gray-800">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>确认删除</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      确定要删除用户 {u.name} 吗？此操作不可撤销。
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deleteUser(u.id)}
                                      className="bg-red-500 hover:bg-red-600"
                                    >
                                      删除
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* 小组管理（管理员） */}
            <TabsContent value="groups" className="animate-fade-in-up">
              <Card className="bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-gray-800 dark:text-gray-200">
                      <Users className="h-5 w-5 text-red-500" />
                      小组列表
                    </CardTitle>
                    <Dialog
                      open={createGroupDialogOpen}
                      onOpenChange={setCreateGroupDialogOpen}
                    >
                      <DialogTrigger asChild>
                        <Button className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 shadow-lg hover:shadow-red-500/25 transition-all duration-300">
                          <Plus className="h-4 w-4 mr-2" />
                          创建小组
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="glass animate-scale-in">
                        <DialogHeader>
                          <DialogTitle className="text-xl bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
                            创建小组
                          </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label className="text-gray-700 dark:text-gray-300">小组名称</Label>
                            <Input
                              value={newGroup.name}
                              onChange={(e) =>
                                setNewGroup({ ...newGroup, name: e.target.value })
                              }
                              placeholder="请输入小组名称"
                              className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 focus:border-red-400"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-gray-700 dark:text-gray-300">小组描述</Label>
                            <Textarea
                              value={newGroup.description}
                              onChange={(e) =>
                                setNewGroup({
                                  ...newGroup,
                                  description: e.target.value,
                                })
                              }
                              placeholder="请输入小组描述（可选）"
                              className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 focus:border-red-400"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-gray-700 dark:text-gray-300">所属路线</Label>
                            <div className="flex gap-2">
                              {(["A", "B", "C"] as const).map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setNewGroup({ ...newGroup, route: r })}
                                  className={
                                    "flex-1 py-2 rounded-md text-sm font-medium transition-all duration-200 border " +
                                    (newGroup.route === r
                                      ? "bg-gradient-to-r from-red-500 to-orange-500 text-white border-transparent shadow-sm"
                                      : "bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-red-300")
                                  }
                                >
                                  {r} 路线
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button
                            onClick={createGroup}
                            className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600"
                          >
                            创建
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {groups.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>暂无小组</p>
                    </div>
                  ) : (
                    <div className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"} gap-4`}>
                      {groups.map((group) => (
                        <div
                          key={group.id}
                          className="p-4 rounded-xl bg-muted/50 border border-border hover:bg-muted transition-all duration-300"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="font-medium text-foreground">{group.name}</h3>
                                {group.route && (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-blue-200 text-blue-500 dark:border-blue-500 dark:text-blue-400">
                                    {group.route}线
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                {group.description || "暂无描述"}
                              </p>
                              <div className="flex items-center gap-2 mt-2">
                                <UserPlus className="h-4 w-4 text-gray-400" />
                                <span className="text-sm text-gray-500 dark:text-gray-400">
                                  {group.members?.length || 0} 名成员
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
                                onClick={() => {
                                  setMemberDialogGroup(group);
                                  setMemberDialogOpen(true);
                                }}
                                title="管理成员"
                              >
                                <UserPlus className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30"
                                onClick={() => {
                                  if (confirm(`确定要删除小组 "${group.name}" 吗？`)) {
                                    deleteGroup(group.id);
                                  }
                                }}
                                title="删除小组"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          {group.members && group.members.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                              <p className="text-xs text-gray-400 mb-2">成员列表：</p>
                              <div className="flex flex-wrap gap-1.5">
                                {group.members.map((member) => (
                                  <div
                                    key={member.id}
                                    className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-600 text-xs group/badge cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                                    onClick={() => removeMemberFromGroup(group.id, member.id)}
                                  >
                                    <div className="h-4 w-4 rounded-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-700 dark:to-teal-700 flex items-center justify-center shrink-0">
                                      {member.avatar_url ? (
                                        <img src={member.avatar_url} alt={member.name} className="h-full w-full object-cover" />
                                      ) : (
                                        <User className="h-2.5 w-2.5 text-emerald-600 dark:text-emerald-300" />
                                      )}
                                    </div>
                                    <span className="text-gray-700 dark:text-gray-200">{member.name}</span>
                                    <span className="opacity-0 group-hover/badge:opacity-100 transition-opacity text-red-400 ml-0.5">×</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* 项目浏览 - 管理员视图 */}
            <TabsContent value="projects" className="animate-fade-in-up">
              <Card className="bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-foreground">
                    <FolderOpen className="h-5 w-5 text-red-500" />
                    所有项目
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {projects.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <FolderOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>暂无项目</p>
                    </div>
                  ) : (
                    <div className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"} gap-4`}>
                      {projects.map((project, index) => (
                        <div
                          key={project.id}
                          className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:bg-white dark:hover:bg-gray-600 hover:shadow-md transition-all duration-300"
                        >
                          <div
                            className="cursor-pointer"
                            onClick={() => selectProject(project)}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-medium text-foreground">{project.groups?.name || "未知小组"}</h3>
                                  <Badge
                                    variant="outline"
                                    className="text-xs border-gray-200 text-gray-600 dark:border-gray-500 dark:text-gray-400"
                                  >
                                    {getStatusIcon(project.status)}
                                  </Badge>
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                  创建者: {project.users?.name || "未知"}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100 dark:border-gray-600">
                            {/* 删除按钮 */}
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                if (confirm(`确定删除「${project.groups?.name || "未知小组"}」的项目吗？相关文档和分析数据将一并删除。`)) {
                                  deleteProject(project.id);
                                }
                              }}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (confirm(`确定删除「${project.groups?.name || "未知小组"}」的项目吗？`)) deleteProject(project.id); } }}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-all duration-300 cursor-pointer select-none bg-gray-100 text-gray-400 dark:bg-gray-600/50 dark:text-gray-500 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              删除
                            </div>
                            {/* 点赞按钮 */}
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => toggleLike(project.id)}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLike(project.id); } }}
                              className={`group flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-all duration-300 hover:shadow-md select-none cursor-pointer ${
                                likesMap[project.id]?.liked
                                  ? "bg-red-50 text-red-500 dark:bg-red-900/30 dark:text-red-400 shadow-sm"
                                  : "bg-gray-100 text-gray-400 dark:bg-gray-600/50 dark:text-gray-500 hover:bg-red-50 hover:text-red-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                              } ${likeAnimatingKey === project.id ? "animate-like-ring" : ""}`}
                            >
                              <Heart
                                className={`h-3.5 w-3.5 transition-all duration-300 ${
                                  likesMap[project.id]?.liked
                                    ? "fill-current text-red-500 dark:text-red-400"
                                    : "text-gray-400 dark:text-gray-500 group-hover:text-red-400 group-hover:scale-110"
                                } ${likeAnimatingKey === project.id ? "animate-heart-pop" : ""}`}
                              />
                              <span className={`transition-colors duration-300 ${likesMap[project.id]?.liked ? "text-red-500 dark:text-red-400" : ""}`}>
                                {likesMap[project.id]?.count || 0}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 项目详情 - 管理员视图 */}
              {selectedProject && (
                <Card className="bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700 mt-4">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2 text-gray-800">
                        <Zap className="h-5 w-5 text-red-500" />
                        {selectedProject.groups?.name || "未知小组"}
                      </CardTitle>
                      <Badge variant="outline" className="border-gray-200 text-gray-600 dark:border-gray-500 dark:text-gray-400">
                        {getStatusIcon(selectedProject.status)}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* 文档列表 */}
                    <div>
                      <h4 className="font-medium mb-3 flex items-center gap-2 text-gray-700 dark:text-gray-300">
                        <FileText className="h-4 w-4" />
                        文档列表
                      </h4>
                      {documents.length === 0 ? (
                        <p className="text-sm text-gray-400 text-center py-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl">
                          暂无文档
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {documents.map((doc) => (
                            <div
                              key={doc.id}
                              className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 hover:bg-white dark:hover:bg-gray-600 transition-all cursor-pointer"
                              onDoubleClick={() => openDocument(doc)}
                              title="双击打开文档"
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <span className="text-2xl shrink-0">
                                  {getFileIcon(doc.file_type)}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-foreground truncate">{doc.file_name}</p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {formatFileSize(doc.file_size)} ·{" "}
                                    {new Date(doc.created_at).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={(e) => { e.stopPropagation(); summarizeDocument(doc); }}
                                disabled={summarizing}
                                className="hover-scale text-xs text-blue-600 border-blue-200 hover:bg-blue-50 dark:text-blue-400 dark:border-blue-700 dark:hover:bg-blue-900/30 shrink-0"
                              >
                                <FileText className="h-3 w-3 mr-1" />
                                {summarizing ? "..." : "AI总结"}
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* AI 评价 */}
                    {(() => {
                      const projectAnalyses = analyses.filter((a) => a.project_id === selectedProject.id);
                      if (projectAnalyses.length === 0) return null;
                      return (
                        <div>
                          <h4 className="font-medium mb-3 flex items-center gap-2 text-gray-700 dark:text-gray-300">
                            <Sparkles className="h-4 w-4" />
                            AI 评价
                          </h4>
                          <div className="space-y-3">
                            {projectAnalyses.map((analysis) => (
                              <div key={analysis.id} className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600">
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-3">
                                    <span className={`${isMobile ? "text-2xl" : "text-3xl"} font-bold text-foreground dark:text-gray-200`}>
                                      {parseFloat(analysis.total_score).toFixed(1)}
                                    </span>
                                    <span className="text-sm text-gray-500 dark:text-gray-400">总分</span>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-500 dark:text-gray-400 dark:hover:bg-gray-700"
                                    onClick={() => viewAnalysisDetail(analysis)}
                                  >
                                    <Eye className="h-3 w-3 mr-1" />
                                    查看详情
                                  </Button>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                  {[
                                    { label: "背景与意义", score: analysis.background_score || analysis.scientific_score, max: 15 },
                                    { label: "研究目的", score: analysis.objective_score || 0, max: 10 },
                                    { label: "方法与内容", score: analysis.method_score || analysis.accuracy_score, max: 15 },
                                    { label: "可行性", score: analysis.feasibility_score || 0, max: 10 },
                                    { label: "计划与分工", score: analysis.plan_score || analysis.division_score, max: 10 },
                                    { label: "预期成果", score: analysis.result_score || 0, max: 15 },
                                    { label: "创新性", score: analysis.innovation_score, max: 15 },
                                    { label: "额外评估", score: analysis.extra_score || 0, max: 15 },
                                  ].map((item) => (
                                    <div key={item.label} className="flex justify-between p-2 rounded-lg bg-white dark:bg-gray-600/50">
                                      <span className="text-gray-600 dark:text-gray-400">{item.label}</span>
                                      <span className="font-medium text-foreground">{parseFloat(String(item.score || 0)).toFixed(1)}<span className="text-gray-400 text-xs">/{item.max}</span></span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {/* 评论 */}
                    <div>
                      <h4 className="font-medium mb-3 flex items-center gap-2 text-gray-700 dark:text-gray-300">
                        <MessageSquare className="h-4 w-4" />
                        评论
                      </h4>
                      <div className="space-y-2 mb-3">
                        {comments.map((comment) => (
                          <div key={comment.id} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="h-6 w-6 rounded-full overflow-hidden bg-gradient-to-br from-red-100 to-orange-100 dark:from-red-800 dark:to-orange-800 flex items-center justify-center shrink-0">
                                {comment.users?.avatar_url ? (
                                  <img src={comment.users.avatar_url} alt={comment.users.name} className="h-full w-full object-cover" />
                                ) : (
                                  <User className="h-3 w-3 text-red-600 dark:text-red-300" />
                                )}
                              </div>
                              <span className="font-medium text-sm text-gray-800 dark:text-gray-200">
                                {comment.users?.name || "未知"}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {comment.users?.role === "teacher" ? "教师" : comment.users?.role === "admin" ? "管理员" : "学生"}
                              </Badge>
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {new Date(comment.created_at).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 pl-8">{comment.content}</p>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="输入评论..."
                          value={commentContent}
                          onChange={(e) => setCommentContent(e.target.value)}
                          className="border-gray-200 focus:border-red-400 dark:border-gray-600"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && commentContent.trim()) {
                              addComment(teacherDocTypeTab);
                            }
                          }}
                        />
                        <Button
                          className="bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 shrink-0"
                          onClick={() => addComment(teacherDocTypeTab)}
                          disabled={!commentContent.trim()}
                        >
                          <MessageSquare className="h-4 w-4 mr-2" />
                          提交评价
                        </Button>
                      </div>
                    </div>

                    {/* 点赞 */}
                    <div>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => toggleLike(selectedProject.id)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLike(selectedProject.id); } }}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm transition-all duration-300 cursor-pointer select-none ${
                          likesMap[selectedProject.id]?.liked
                            ? "bg-red-50 text-red-500 dark:bg-red-900/30 dark:text-red-400 shadow-sm"
                            : "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400 hover:bg-red-50 hover:text-red-400"
                        } ${likeAnimatingKey === selectedProject.id ? "animate-like-ring" : ""}`}
                      >
                        <Heart className={`h-4 w-4 ${likesMap[selectedProject.id]?.liked ? "fill-current" : ""} ${likeAnimatingKey === selectedProject.id ? "animate-heart-pop" : ""}`} />
                        点赞 ({likesMap[selectedProject.id]?.count || 0})
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* 评分排行（管理员） */}
            <TabsContent value="scores" className="animate-fade-in-up">
              <Card className="bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-gray-800">
                    <BarChart3 className="h-5 w-5 text-red-500" />
                    评分排行
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {analyses.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>暂无评分数据</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {analyses
                        .sort(
                          (a, b) =>
                            parseFloat(b.total_score) - parseFloat(a.total_score)
                        )
                        .map((analysis, index) => (
                          <div
                            key={analysis.id}
                            className={`${isMobile ? "p-3" : "p-4"} rounded-xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 hover:bg-white dark:hover:bg-gray-600 hover:shadow-md transition-all duration-300`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                                    index === 0
                                      ? "bg-yellow-100 text-yellow-600 dark:bg-yellow-900/40 dark:text-yellow-400"
                                      : index === 1
                                      ? "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                                      : index === 2
                                      ? "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400"
                                      : "bg-muted text-muted-foreground"
                                  }`}
                                >
                                  #{index + 1}
                                </div>
                                <div>
                                  <p className="font-medium text-foreground">
                                    {analysis.projects?.groups?.name || "-"}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className={`${isMobile ? "text-xl" : "text-2xl"} font-bold text-foreground`}>
                                  {parseFloat(analysis.total_score).toFixed(1)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        ) : user.role === "teacher" ? (
          // 教师视图
          <Tabs value={teacherTab} onValueChange={setTeacherTab} className="space-y-4">
            <div className={`relative mx-auto bg-emerald-100/60 dark:bg-gray-700/70 rounded-lg ${isMobile ? "p-1 max-w-full" : "p-1.5 max-w-xl"}`}>
              {/* 滑块 */}
              <div
                className={`absolute bg-gradient-to-r from-emerald-500 to-teal-500 rounded-md shadow-md transition-transform duration-300 ease-out z-10 ${
                  isMobile ? "top-1 bottom-1 left-1" : "top-1.5 bottom-1.5 left-1.5"
                }`}
                style={{
                  width: isMobile ? "calc((100% - 8px) / 3)" : "calc((100% - 12px) / 3)",
                  transform:
                    teacherTab === "projects"
                      ? "translateX(100%)"
                      : teacherTab === "scores"
                      ? "translateX(200%)"
                      : "translateX(0)",
                }}
              />
              <div className="relative flex rounded-md z-20">
                {[
                  { key: "groups", icon: Users, label: isMobile ? "小组" : "小组管理" },
                  { key: "projects", icon: FolderOpen, label: isMobile ? "项目" : "项目浏览" },
                  { key: "scores", icon: BarChart3, label: isMobile ? "排行" : "评分排行" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setTeacherTab(tab.key as typeof teacherTab)}
                    className={`flex-1 flex items-center justify-center ${isMobile ? "gap-1 py-1.5 px-1" : "gap-2 py-2.5 px-3"} transition-all duration-300 ${
                      teacherTab === tab.key
                        ? "text-white font-bold"
                        : "text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white font-medium"
                    }`}
                  >
                    <tab.icon className={isMobile ? "h-3.5 w-3.5" : "h-4 w-4"} />
                    <span className={`${isMobile ? "text-xs" : "text-sm"} whitespace-nowrap`}>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 小组管理 */}
            <TabsContent value="groups" className="animate-fade-in-up">
              <Card className="card-gradient shadow-lg border-0">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-emerald-600" />
                      小组管理
                    </CardTitle>
                    <Dialog
                      open={createGroupDialogOpen}
                      onOpenChange={setCreateGroupDialogOpen}
                    >
                      <DialogTrigger asChild>
                        <Button className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg hover:shadow-emerald-500/25 transition-all duration-300 btn-ripple">
                          <Plus className="h-4 w-4 mr-2" />
                          创建小组
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="glass animate-scale-in">
                        <DialogHeader>
                          <DialogTitle className="text-xl bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                            创建小组
                          </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label className="text-emerald-700">小组名称</Label>
                            <Input
                              value={newGroup.name}
                              onChange={(e) =>
                                setNewGroup({ ...newGroup, name: e.target.value })
                              }
                              placeholder="请输入小组名称"
                              className="border-emerald-200 focus:border-emerald-400"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-emerald-700">小组描述</Label>
                            <Textarea
                              value={newGroup.description}
                              onChange={(e) =>
                                setNewGroup({
                                  ...newGroup,
                                  description: e.target.value,
                                })
                              }
                              placeholder="请输入小组描述（可选）"
                              className="border-emerald-200 focus:border-emerald-400"
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button
                            onClick={createGroup}
                            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                          >
                            创建
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {groups.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>暂无小组，请先创建</p>
                    </div>
                  ) : (
                    <div className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"} gap-4`}>
                      {groups.map((group, index) => (
                        <div
                          key={group.id}
                          className="p-4 rounded-xl bg-white/50 dark:bg-gray-700/50 border border-emerald-100/50 dark:border-emerald-800/50 hover:bg-white/80 dark:hover:bg-gray-600/80 hover:shadow-md transition-all duration-300 animate-slide-in-right"
                          style={{ animationDelay: `${index * 50}ms` }}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-medium text-lg">
                                {group.name}
                              </h3>
                              {group.description && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {group.description}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <UserPlus className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm text-muted-foreground">
                                  {group.members?.length || 0} 名成员
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-emerald-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
                                onClick={() => {
                                  setMemberDialogGroup(group);
                                  setMemberDialogOpen(true);
                                }}
                              >
                                <UserPlus className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-red-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 animate-scale-in">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>确认删除</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      确定要删除小组 &quot;{group.name}&quot;
                                      吗？相关的成员和项目也会被删除。
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>取消</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deleteGroup(group.id)}
                                      className="bg-red-500 hover:bg-red-600"
                                    >
                                      删除
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </div>
                          {group.members && group.members.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-emerald-100 dark:border-emerald-800/50">
                              <p className="text-xs text-muted-foreground mb-2">
                                成员列表：
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {group.members.map((member) => (
                                  <Badge
                                    key={member.id}
                                    variant="secondary"
                                    className="text-xs group/badge cursor-pointer pr-1"
                                    onClick={() => removeMemberFromGroup(group.id, member.id)}
                                  >
                                    {member.name}
                                    <span className="ml-1 opacity-0 group-hover/badge:opacity-100 transition-opacity text-red-400">×</span>
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* 项目浏览 - 教师视图 */}
            <TabsContent value="projects" className="animate-fade-in-up">
              <Card className="card-gradient shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FolderOpen className="h-5 w-5 text-emerald-600" />
                    所有项目
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {projects.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <FolderOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>暂无项目</p>
                    </div>
                  ) : (
                    <div className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"} gap-4`}>
                      {projects.map((project, index) => (
                        <div
                          key={project.id}
                          className="relative p-4 rounded-xl bg-white/50 dark:bg-gray-700/50 border border-emerald-100/50 dark:border-emerald-800/50 hover:bg-white/80 dark:hover:bg-gray-600/80 hover:shadow-md transition-all duration-300 animate-slide-in-right"
                          style={{ animationDelay: `${index * 50}ms` }}
                        >
                          <div
                            className="cursor-pointer"
                            onClick={() => selectProject(project)}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-medium">{project.groups?.name || "未知小组"}</h3>
                                  <Badge
                                    variant="outline"
                                    className="text-xs border-emerald-200 text-emerald-700"
                                  >
                                    {getStatusIcon(project.status)}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                  创建者: {project.users?.name || "未知"}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-3 pt-2 border-t border-emerald-100/30 dark:border-emerald-800/30">
                            {/* 删除按钮 - 教师/管理员 */}
                            {(user?.role === "teacher" || user?.role === "admin") && (
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => {
                                  if (confirm(`确定删除「${project.groups?.name || "未知小组"}」的项目吗？相关文档和分析数据将一并删除。`)) {
                                    deleteProject(project.id);
                                  }
                                }}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (confirm(`确定删除「${project.groups?.name || "未知小组"}」的项目吗？`)) deleteProject(project.id); } }}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-all duration-300 cursor-pointer select-none bg-gray-100 text-gray-400 dark:bg-gray-600/50 dark:text-gray-500 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                删除
                              </div>
                            )}
                            {/* 点赞按钮 */}
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => toggleLike(project.id)}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLike(project.id); } }}
                              className={`group flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-all duration-300 hover:shadow-md select-none cursor-pointer ${
                                likesMap[project.id]?.liked
                                  ? "bg-red-50 text-red-500 dark:bg-red-900/30 dark:text-red-400 shadow-sm shadow-red-200/60 dark:shadow-red-900/50"
                                  : "bg-gray-100 text-gray-400 dark:bg-gray-600/50 dark:text-gray-500 hover:bg-red-50 hover:text-red-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                              }`}
                            >
                              <Heart
                                className={`h-3.5 w-3.5 transition-all duration-300 ${
                                  likesMap[project.id]?.liked
                                    ? "fill-current text-red-500 dark:text-red-400"
                                    : "text-gray-400 dark:text-gray-500 group-hover:text-red-400 group-hover:scale-110"
                                }`}
                              />
                              <span className={`transition-colors duration-300 ${likesMap[project.id]?.liked ? "text-red-500 dark:text-red-400" : ""}`}>
                                {likesMap[project.id]?.count || 0}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 项目详情 - 教师/管理员视图 */}
              {selectedProject && (user?.role === "teacher" || user?.role === "admin") && teacherTab === "projects" && (
                <Card className="border-border">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" onClick={() => { setSelectedProject(null); setTeacherDocTypeTab("opening"); }} className="hover-scale">
                          <ArrowLeft className="h-4 w-4 mr-1" />返回
                        </Button>
                        <div>
                          <h2 className="text-lg font-semibold text-foreground">{selectedProject.groups?.name || selectedProject.name}</h2>
                          <p className="text-xs text-muted-foreground">{selectedProject.status === "completed" ? "已完成" : selectedProject.status === "analyzing" ? "分析中" : "待分析"}</p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* 三段式滑动栏 */}
                    <div className="relative mx-auto bg-emerald-100/60 dark:bg-gray-700/70 rounded-lg p-1.5 max-w-lg">
                      <div className="grid grid-cols-3 gap-1.5 relative z-10">
                        {[
                          { key: "opening" as const, label: "开题报告", icon: <FileText className="h-3.5 w-3.5" /> },
                          { key: "process" as const, label: "过程性文件", icon: <FolderOpen className="h-3.5 w-3.5" /> },
                          { key: "closing" as const, label: "结题报告", icon: <BookOpen className="h-3.5 w-3.5" /> },
                        ].map((tab) => (
                          <button
                            key={tab.key}
                            onClick={() => { setTeacherDocTypeTab(tab.key); fetchComments(selectedProject.id, tab.key); }}
                            className={`relative z-10 flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-sm font-medium transition-colors ${
                              teacherDocTypeTab === tab.key
                                ? "text-emerald-700 dark:text-emerald-300"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {tab.icon}
                            {tab.label}
                          </button>
                        ))}
                      </div>
                      <div
                        className="absolute top-1.5 left-1.5 h-[calc(100%-12px)] bg-white dark:bg-gray-600 rounded-md shadow-sm transition-all duration-300 ease-in-out"
                        style={{
                          width: "calc((100% - 12px) / 3)",
                          transform: `translateX(calc(${teacherDocTypeTab === "opening" ? "0" : teacherDocTypeTab === "process" ? "100%" : "200%"}))`,
                        }}
                      />
                    </div>

                    {/* 开题报告 */}
                    {teacherDocTypeTab === "opening" && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="h-4 w-4 text-emerald-600" />
                          <span className="font-medium text-foreground">开题报告</span>
                        </div>
                        {/* 文档列表 */}
                        {documents.filter(d => d.doc_type === "opening").length > 0 ? (
                          <div className="space-y-2">
                            {documents.filter(d => d.doc_type === "opening").map((doc) => (
                              <div key={doc.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border cursor-pointer hover:bg-muted/50 transition-colors" onDoubleClick={() => openDocument(doc)} title="双击打开文档">
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                                  <span className="text-sm text-foreground truncate">{doc.file_name}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Button size="sm" variant="outline" onClick={() => summarizeDocument(doc)} disabled={summarizing} className="hover-scale text-xs text-blue-600 border-blue-200 hover:bg-blue-50">
                                    <FileText className="h-3 w-3 mr-1" />
                                    {summarizing ? "..." : "AI总结"}
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={() => analyzeDocument(doc.id, "opening")} disabled={analyzing} className="hover-scale text-xs">
                                    {analyzing ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Sparkles className="h-3 w-3 mr-1" />}
                                    {analyzing ? "分析中" : "分析"}
                                  </Button>
                                  <Button size="sm" variant="ghost" onClick={() => deleteDocument(doc.id)} className="hover-scale text-destructive">
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-muted-foreground">
                            <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                            <p className="text-sm">暂未上传开题报告</p>
                          </div>
                        )}
                        {/* AI评价 */}
                        {analyses.filter((a: Analysis) => a.project_id === selectedProject.id && a.doc_type === "opening").length > 0 && (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <Sparkles className="h-4 w-4 text-amber-500" />
                              <span className="font-medium text-foreground">AI 评价</span>
                            </div>
                            {analyses.filter((a: Analysis) => a.project_id === selectedProject.id && a.doc_type === "opening").map((analysis: Analysis) => (
                              <div key={analysis.id} className="p-4 bg-amber-50/50 dark:bg-amber-950/20 rounded-lg border border-amber-200/50 dark:border-amber-800/30">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-bold text-foreground text-lg">{analysis.total_score}<span className="text-sm font-normal text-muted-foreground">/100</span></span>
                                  <Button size="sm" variant="outline" onClick={() => { setSelectedAnalysis(analysis); setDetailDialogOpen(true); }} className="hover-scale text-xs">查看详情</Button>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                  {[
                                    { label: "背景与意义", score: analysis.background_score || analysis.scientific_score || 0, max: 15 },
                                    { label: "研究目的", score: analysis.objective_score || 0, max: 10 },
                                    { label: "方法与内容", score: analysis.method_score || analysis.accuracy_score || 0, max: 15 },
                                    { label: "可行性", score: analysis.feasibility_score || 0, max: 10 },
                                    { label: "计划与分工", score: analysis.plan_score || analysis.division_score || 0, max: 10 },
                                    { label: "预期成果", score: analysis.result_score || 0, max: 15 },
                                    { label: "创新性", score: analysis.innovation_score || 0, max: 15 },
                                    { label: "额外评估", score: analysis.extra_score || 0, max: 15 },
                                  ].map((item, i) => (
                                    <div key={i} className="text-center">
                                      <div className={`text-sm font-medium ${getScoreColor(parseFloat(String(item.score)))}`}>{parseFloat(String(item.score))}<span className="text-xs text-muted-foreground">/{item.max}</span></div>
                                      <div className="text-xs text-muted-foreground">{item.label}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {/* 点赞 */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Heart className="h-4 w-4 text-rose-500" />
                            <span className="font-medium text-foreground">点赞</span>
                          </div>
                          {(() => { const lk = likesMap[`${selectedProject.id}-opening`]; return lk && lk.count > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {lk.users.map((liker) => (
                                <div key={liker.id} className="flex items-center gap-1.5 px-2 py-1 bg-rose-50 dark:bg-rose-950/20 rounded-full">
                                  <div className="h-5 w-5 rounded-full overflow-hidden bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-800 dark:to-pink-800 flex items-center justify-center shrink-0">
                                    {liker.avatar_url ? (
                                      <img src={liker.avatar_url} alt={liker.name} className="h-full w-full object-cover" />
                                    ) : (
                                      <User className="h-2.5 w-2.5 text-rose-600 dark:text-rose-300" />
                                    )}
                                  </div>
                                  <span className="text-xs text-foreground">{liker.name}</span>
                                </div>
                              ))}
                            </div>
                          ) : <p className="text-sm text-muted-foreground">暂无点赞</p>; })()}
                          <Button size="sm" variant="outline" onClick={() => toggleLike(selectedProject.id, "opening")} className={`hover-scale ${likesMap[`${selectedProject.id}-opening`]?.liked ? "border-rose-300 text-rose-600" : ""} ${likeAnimatingKey === `${selectedProject.id}-opening` ? "animate-like-ring" : ""}`}>
                            <Heart className={`h-3.5 w-3.5 mr-1 ${likesMap[`${selectedProject.id}-opening`]?.liked ? "fill-rose-500 text-rose-500" : ""} ${likeAnimatingKey === `${selectedProject.id}-opening` ? "animate-heart-pop" : ""}`} />
                            {likesMap[`${selectedProject.id}-opening`]?.liked ? "已点赞" : "点赞"} ({likesMap[`${selectedProject.id}-opening`]?.count || 0})
                          </Button>
                        </div>
                        {/* 评论 */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <MessageCircle className="h-4 w-4 text-blue-500" />
                            <span className="font-medium text-foreground">评论</span>
                          </div>
                          {comments.filter((c: Comment) => c.doc_type === "opening").length > 0 ? (
                            <div className="space-y-2">
                              {comments.filter((c: Comment) => c.doc_type === "opening").map((comment: Comment) => (
                                <div key={comment.id} className="flex gap-2 p-2 bg-muted/30 rounded-lg">
                                  <div className="h-6 w-6 rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-cyan-100 dark:from-blue-800 dark:to-cyan-800 flex items-center justify-center shrink-0">
                                    {comment.users?.avatar_url ? (
                                      <img src={comment.users.avatar_url} alt={comment.users.name} className="h-full w-full object-cover" />
                                    ) : (
                                      <User className="h-3 w-3 text-blue-600 dark:text-blue-300" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium text-foreground">{comment.users?.name || "用户"}</span>
                                      <Badge variant="secondary" className="text-xs">{comment.users?.role === "teacher" ? "教师" : "学生"}</Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-0.5">{comment.content}</p>
                                  </div>
                                  {comment.user_id === user?.id && (
                                    <Button size="sm" variant="ghost" onClick={() => deleteComment(comment.id)} className="text-destructive hover-scale"><Trash2 className="h-3 w-3" /></Button>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : <p className="text-sm text-muted-foreground">暂无评论</p>}
                          <div className="flex gap-2">
                            <Input
                              className="flex-1 border-border focus:ring-emerald-500/50"
                              placeholder="输入评论..."
                              value={commentContent}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCommentContent(e.target.value)}
                              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter" && commentContent.trim()) { addComment("opening"); } }}
                            />
                            <Button size="sm" onClick={() => addComment("opening")} disabled={!commentContent.trim()} className="hover-scale">发送</Button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 过程性文件 */}
                    {teacherDocTypeTab === "process" && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                          <FolderOpen className="h-4 w-4 text-emerald-600" />
                          <span className="font-medium text-foreground">过程性文件</span>
                        </div>
                        {documents.filter(d => d.doc_type === "process").length > 0 ? (
                          <div className="space-y-2">
                            {documents.filter(d => d.doc_type === "process").map((doc) => (
                              <div key={doc.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border cursor-pointer hover:bg-muted/50 transition-colors" onDoubleClick={() => openDocument(doc)} title="双击打开文档">
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <FolderOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                                  <span className="text-sm text-foreground truncate">{doc.file_name}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Button size="sm" variant="outline" onClick={() => summarizeDocument(doc)} disabled={summarizing} className="hover-scale text-xs text-blue-600 border-blue-200 hover:bg-blue-50">
                                    <FileText className="h-3 w-3 mr-1" />
                                    {summarizing ? "..." : "AI总结"}
                                  </Button>
                                  <Button size="sm" variant="ghost" onClick={() => deleteDocument(doc.id)} className="hover-scale text-destructive">
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                            <Button className="w-full btn-ripple bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-md" onClick={() => { const docIds = documents.filter(d => d.doc_type === "process").map(d => d.id); analyzeDocument(docIds.join(","), "process"); }} disabled={analyzing}>
                              {analyzing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
                              AI 统一分析所有过程性文件
                            </Button>
                          </div>
                        ) : (
                          <div className="text-center py-8 text-muted-foreground">
                            <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-40" />
                            <p className="text-sm">暂未上传过程性文件</p>
                          </div>
                        )}
                        {/* AI评价 */}
                        {analyses.filter((a: Analysis) => a.project_id === selectedProject.id && a.doc_type === "process").length > 0 && (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <Sparkles className="h-4 w-4 text-amber-500" />
                              <span className="font-medium text-foreground">AI 评价</span>
                            </div>
                            {analyses.filter((a: Analysis) => a.project_id === selectedProject.id && a.doc_type === "process").map((analysis: Analysis) => (
                              <div key={analysis.id} className="p-4 bg-amber-50/50 dark:bg-amber-950/20 rounded-lg border border-amber-200/50 dark:border-amber-800/30">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-bold text-foreground text-lg">{analysis.total_score}<span className="text-sm font-normal text-muted-foreground">/100</span></span>
                                  <Button size="sm" variant="outline" onClick={() => { setSelectedAnalysis(analysis); setDetailDialogOpen(true); }} className="hover-scale text-xs">查看详情</Button>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                  {[
                                    { label: "背景与意义", score: analysis.background_score || analysis.scientific_score || 0, max: 15 },
                                    { label: "研究目的", score: analysis.objective_score || 0, max: 10 },
                                    { label: "方法与内容", score: analysis.method_score || analysis.accuracy_score || 0, max: 15 },
                                    { label: "可行性", score: analysis.feasibility_score || 0, max: 10 },
                                    { label: "计划与分工", score: analysis.plan_score || analysis.division_score || 0, max: 10 },
                                    { label: "预期成果", score: analysis.result_score || 0, max: 15 },
                                    { label: "创新性", score: analysis.innovation_score || 0, max: 15 },
                                    { label: "额外评估", score: analysis.extra_score || 0, max: 15 },
                                  ].map((item, i) => (
                                    <div key={i} className="text-center">
                                      <div className={`text-sm font-medium ${getScoreColor(parseFloat(String(item.score)))}`}>{parseFloat(String(item.score))}<span className="text-xs text-muted-foreground">/{item.max}</span></div>
                                      <div className="text-xs text-muted-foreground">{item.label}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {/* 点赞 */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Heart className="h-4 w-4 text-rose-500" />
                            <span className="font-medium text-foreground">点赞</span>
                          </div>
                          {(() => { const lk = likesMap[`${selectedProject.id}-process`]; return lk && lk.count > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {lk.users.map((liker) => (
                                <div key={liker.id} className="flex items-center gap-1.5 px-2 py-1 bg-rose-50 dark:bg-rose-950/20 rounded-full">
                                  <div className="h-5 w-5 rounded-full overflow-hidden bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-800 dark:to-pink-800 flex items-center justify-center shrink-0">
                                    {liker.avatar_url ? (
                                      <img src={liker.avatar_url} alt={liker.name} className="h-full w-full object-cover" />
                                    ) : (
                                      <User className="h-2.5 w-2.5 text-rose-600 dark:text-rose-300" />
                                    )}
                                  </div>
                                  <span className="text-xs text-foreground">{liker.name}</span>
                                </div>
                              ))}
                            </div>
                          ) : <p className="text-sm text-muted-foreground">暂无点赞</p>; })()}
                          <Button size="sm" variant="outline" onClick={() => toggleLike(selectedProject.id, "process")} className={`hover-scale ${likesMap[`${selectedProject.id}-process`]?.liked ? "border-rose-300 text-rose-600" : ""} ${likeAnimatingKey === `${selectedProject.id}-process` ? "animate-like-ring" : ""}`}>
                            <Heart className={`h-3.5 w-3.5 mr-1 ${likesMap[`${selectedProject.id}-process`]?.liked ? "fill-rose-500 text-rose-500" : ""} ${likeAnimatingKey === `${selectedProject.id}-process` ? "animate-heart-pop" : ""}`} />
                            {likesMap[`${selectedProject.id}-process`]?.liked ? "已点赞" : "点赞"} ({likesMap[`${selectedProject.id}-process`]?.count || 0})
                          </Button>
                        </div>
                        {/* 评论 */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <MessageCircle className="h-4 w-4 text-blue-500" />
                            <span className="font-medium text-foreground">评论</span>
                          </div>
                          {comments.filter((c: Comment) => c.doc_type === "process").length > 0 ? (
                            <div className="space-y-2">
                              {comments.filter((c: Comment) => c.doc_type === "process").map((comment: Comment) => (
                                <div key={comment.id} className="flex gap-2 p-2 bg-muted/30 rounded-lg">
                                  <div className="h-6 w-6 rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-cyan-100 dark:from-blue-800 dark:to-cyan-800 flex items-center justify-center shrink-0">
                                    {comment.users?.avatar_url ? (
                                      <img src={comment.users.avatar_url} alt={comment.users.name} className="h-full w-full object-cover" />
                                    ) : (
                                      <User className="h-3 w-3 text-blue-600 dark:text-blue-300" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium text-foreground">{comment.users?.name || "用户"}</span>
                                      <Badge variant="secondary" className="text-xs">{comment.users?.role === "teacher" ? "教师" : "学生"}</Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-0.5">{comment.content}</p>
                                  </div>
                                  {comment.user_id === user?.id && (
                                    <Button size="sm" variant="ghost" onClick={() => deleteComment(comment.id)} className="text-destructive hover-scale"><Trash2 className="h-3 w-3" /></Button>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : <p className="text-sm text-muted-foreground">暂无评论</p>}
                          <div className="flex gap-2">
                            <Input
                              className="flex-1 border-border focus:ring-emerald-500/50"
                              placeholder="输入评论..."
                              value={commentContent}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCommentContent(e.target.value)}
                              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter" && commentContent.trim()) { addComment("process"); } }}
                            />
                            <Button size="sm" onClick={() => addComment("process")} disabled={!commentContent.trim()} className="hover-scale">发送</Button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 结题报告 */}
                    {teacherDocTypeTab === "closing" && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                          <BookOpen className="h-4 w-4 text-emerald-600" />
                          <span className="font-medium text-foreground">结题报告</span>
                        </div>
                        {documents.filter(d => d.doc_type === "closing").length > 0 ? (
                          <div className="space-y-2">
                            {documents.filter(d => d.doc_type === "closing").map((doc) => (
                              <div key={doc.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border cursor-pointer hover:bg-muted/50 transition-colors" onDoubleClick={() => openDocument(doc)} title="双击打开文档">
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                                  <span className="text-sm text-foreground truncate">{doc.file_name}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Button size="sm" variant="outline" onClick={() => summarizeDocument(doc)} disabled={summarizing} className="hover-scale text-xs text-blue-600 border-blue-200 hover:bg-blue-50">
                                    <FileText className="h-3 w-3 mr-1" />
                                    {summarizing ? "..." : "AI总结"}
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={() => analyzeDocument(doc.id, "closing")} disabled={analyzing} className="hover-scale text-xs">
                                    {analyzing ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Sparkles className="h-3 w-3 mr-1" />}
                                    {analyzing ? "分析中" : "分析"}
                                  </Button>
                                  <Button size="sm" variant="ghost" onClick={() => deleteDocument(doc.id)} className="hover-scale text-destructive">
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-muted-foreground">
                            <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-40" />
                            <p className="text-sm">暂未上传结题报告</p>
                          </div>
                        )}
                        {/* AI评价 */}
                        {analyses.filter((a: Analysis) => a.project_id === selectedProject.id && a.doc_type === "closing").length > 0 && (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <Sparkles className="h-4 w-4 text-amber-500" />
                              <span className="font-medium text-foreground">AI 评价</span>
                            </div>
                            {analyses.filter((a: Analysis) => a.project_id === selectedProject.id && a.doc_type === "closing").map((analysis: Analysis) => (
                              <div key={analysis.id} className="p-4 bg-amber-50/50 dark:bg-amber-950/20 rounded-lg border border-amber-200/50 dark:border-amber-800/30">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-bold text-foreground text-lg">{analysis.total_score}<span className="text-sm font-normal text-muted-foreground">/100</span></span>
                                  <Button size="sm" variant="outline" onClick={() => { setSelectedAnalysis(analysis); setDetailDialogOpen(true); }} className="hover-scale text-xs">查看详情</Button>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                  {[
                                    { label: "背景与意义", score: analysis.background_score || analysis.scientific_score || 0, max: 15 },
                                    { label: "研究目的", score: analysis.objective_score || 0, max: 10 },
                                    { label: "方法与内容", score: analysis.method_score || analysis.accuracy_score || 0, max: 15 },
                                    { label: "可行性", score: analysis.feasibility_score || 0, max: 10 },
                                    { label: "计划与分工", score: analysis.plan_score || analysis.division_score || 0, max: 10 },
                                    { label: "预期成果", score: analysis.result_score || 0, max: 15 },
                                    { label: "创新性", score: analysis.innovation_score || 0, max: 15 },
                                    { label: "额外评估", score: analysis.extra_score || 0, max: 15 },
                                  ].map((item, i) => (
                                    <div key={i} className="text-center">
                                      <div className={`text-sm font-medium ${getScoreColor(parseFloat(String(item.score)))}`}>{parseFloat(String(item.score))}<span className="text-xs text-muted-foreground">/{item.max}</span></div>
                                      <div className="text-xs text-muted-foreground">{item.label}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {/* 点赞 */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Heart className="h-4 w-4 text-rose-500" />
                            <span className="font-medium text-foreground">点赞</span>
                          </div>
                          {(() => { const lk = likesMap[`${selectedProject.id}-closing`]; return lk && lk.count > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {lk.users.map((liker) => (
                                <div key={liker.id} className="flex items-center gap-1.5 px-2 py-1 bg-rose-50 dark:bg-rose-950/20 rounded-full">
                                  <div className="h-5 w-5 rounded-full overflow-hidden bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-800 dark:to-pink-800 flex items-center justify-center shrink-0">
                                    {liker.avatar_url ? (
                                      <img src={liker.avatar_url} alt={liker.name} className="h-full w-full object-cover" />
                                    ) : (
                                      <User className="h-2.5 w-2.5 text-rose-600 dark:text-rose-300" />
                                    )}
                                  </div>
                                  <span className="text-xs text-foreground">{liker.name}</span>
                                </div>
                              ))}
                            </div>
                          ) : <p className="text-sm text-muted-foreground">暂无点赞</p>; })()}
                          <Button size="sm" variant="outline" onClick={() => toggleLike(selectedProject.id, "closing")} className={`hover-scale ${likesMap[`${selectedProject.id}-closing`]?.liked ? "border-rose-300 text-rose-600" : ""} ${likeAnimatingKey === `${selectedProject.id}-closing` ? "animate-like-ring" : ""}`}>
                            <Heart className={`h-3.5 w-3.5 mr-1 ${likesMap[`${selectedProject.id}-closing`]?.liked ? "fill-rose-500 text-rose-500" : ""} ${likeAnimatingKey === `${selectedProject.id}-closing` ? "animate-heart-pop" : ""}`} />
                            {likesMap[`${selectedProject.id}-closing`]?.liked ? "已点赞" : "点赞"} ({likesMap[`${selectedProject.id}-closing`]?.count || 0})
                          </Button>
                        </div>
                        {/* 评论 */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <MessageCircle className="h-4 w-4 text-blue-500" />
                            <span className="font-medium text-foreground">评论</span>
                          </div>
                          {comments.filter((c: Comment) => c.doc_type === "closing").length > 0 ? (
                            <div className="space-y-2">
                              {comments.filter((c: Comment) => c.doc_type === "closing").map((comment: Comment) => (
                                <div key={comment.id} className="flex gap-2 p-2 bg-muted/30 rounded-lg">
                                  <div className="h-6 w-6 rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-cyan-100 dark:from-blue-800 dark:to-cyan-800 flex items-center justify-center shrink-0">
                                    {comment.users?.avatar_url ? (
                                      <img src={comment.users.avatar_url} alt={comment.users.name} className="h-full w-full object-cover" />
                                    ) : (
                                      <User className="h-3 w-3 text-blue-600 dark:text-blue-300" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium text-foreground">{comment.users?.name || "用户"}</span>
                                      <Badge variant="secondary" className="text-xs">{comment.users?.role === "teacher" ? "教师" : "学生"}</Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-0.5">{comment.content}</p>
                                  </div>
                                  {comment.user_id === user?.id && (
                                    <Button size="sm" variant="ghost" onClick={() => deleteComment(comment.id)} className="text-destructive hover-scale"><Trash2 className="h-3 w-3" /></Button>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : <p className="text-sm text-muted-foreground">暂无评论</p>}
                          <div className="flex gap-2">
                            <Input
                              className="flex-1 border-border focus:ring-emerald-500/50"
                              placeholder="输入评论..."
                              value={commentContent}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCommentContent(e.target.value)}
                              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter" && commentContent.trim()) { addComment("closing"); } }}
                            />
                            <Button size="sm" onClick={() => addComment("closing")} disabled={!commentContent.trim()} className="hover-scale">发送</Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>
            </Tabs>
          ) : (
          // 学生视图
          <Tabs value={studentTab} onValueChange={setStudentTab} className="space-y-4">
            <div className={`relative mx-auto bg-emerald-100/60 dark:bg-gray-700/70 rounded-lg ${isMobile ? "p-1 max-w-full" : "p-1.5 max-w-lg"}`}>
              {/* 滑块 */}
              <div
                className={`absolute bg-gradient-to-r from-emerald-500 to-teal-500 rounded-md shadow-md transition-transform duration-300 ease-out z-10 ${
                  isMobile ? "top-1 bottom-1 left-1" : "top-1.5 bottom-1.5 left-1.5"
                }`}
                style={{
                  width: isMobile ? "calc((100% - 8px) / 3)" : "calc((100% - 12px) / 3)",
                  transform:
                    studentTab === "projects"
                      ? "translateX(0)"
                      : studentTab === "browse"
                      ? "translateX(100%)"
                      : "translateX(200%)",
                }}
              />
              <div className="relative flex rounded-md z-20">
                {[
                  { key: "projects", icon: FolderOpen, label: isMobile ? "我的" : "我的项目", onClick: () => setStudentTab("projects") },
                  { key: "browse", icon: Globe, label: isMobile ? "浏览" : "浏览项目", onClick: () => { setStudentTab("browse"); loadBrowseProjects(); } },
                  { key: "scores", icon: BarChart3, label: isMobile ? "排行" : "评分排行", onClick: () => setStudentTab("scores") },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={tab.onClick}
                    className={`flex-1 flex items-center justify-center ${isMobile ? "gap-1 py-1.5 px-1" : "gap-2 py-2.5 px-3"} transition-all duration-300 ${
                      studentTab === tab.key
                        ? "text-white font-bold"
                        : "text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white font-medium"
                    }`}
                  >
                    <tab.icon className={isMobile ? "h-3.5 w-3.5" : "h-4 w-4"} />
                    <span className={`${isMobile ? "text-xs" : "text-sm"} whitespace-nowrap`}>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 我的项目 - 学生视图 */}
            <TabsContent value="projects" className="space-y-4 animate-fade-in-up">
              {selectedProject ? (
                <>
                  {/* 项目标题 */}
                  <div className="flex items-center gap-3">
                    <Zap className="h-5 w-5 text-emerald-600" />
                    <h2 className="text-lg font-medium">{selectedProject.groups?.name || "我的项目"}</h2>
                    <Badge variant="outline" className="border-emerald-200 text-emerald-700">
                      {getStatusIcon(selectedProject.status)}
                    </Badge>
                  </div>

                  {/* 三段滑动栏：开题报告 / 过程性文件 / 结题报告 */}
                  <div className="relative">
                    <div className={`flex ${isMobile ? "p-0.5 gap-0.5" : "p-1.5 gap-2"} bg-muted/50 rounded-xl`}>
                      <div
                        className="absolute top-0 bottom-0 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg shadow-md transition-all duration-300 ease-out"
                        style={{
                          width: `calc((100% - ${isMobile ? "2px" : "12px"}) / 3)`,
                          left: `${["opening", "process", "closing"].indexOf(projectDocTab) * 33.333}%`,
                          top: isMobile ? "2px" : "6px",
                          height: `calc(100% - ${isMobile ? "4px" : "12px"})`,
                        }}
                      />
                      {[
                        { key: "opening", label: "开题报告", icon: FileText },
                        { key: "process", label: "过程性文件", icon: FolderOpen },
                        { key: "closing", label: "结题报告", icon: BookOpen },
                      ].map((tab) => {
                        const hasDocs = documents.some((d) => d.doc_type === tab.key);
                        const isOpeningUploaded = documents.some((d) => d.doc_type === "opening");
                        const isProcessUploaded = documents.some((d) => d.doc_type === "process");
                        const isLocked = tab.key === "process" ? !isOpeningUploaded : tab.key === "closing" ? !isProcessUploaded : false;
                        const isUnlocking = unlockingAnim === tab.key;
                        return (
                          <button
                            key={tab.key}
                            onClick={() => { if (!isLocked) { setProjectDocTab(tab.key as "opening" | "process" | "closing"); if (selectedProject) { fetchComments(selectedProject.id, tab.key); } } }}
                            disabled={isLocked}
                            className={`relative z-10 flex-1 flex items-center justify-center gap-1.5 ${isMobile ? "py-1.5 px-1 text-xs" : "py-2.5 px-3 text-sm"} font-medium rounded-lg transition-all duration-200 ${
                              projectDocTab === tab.key
                                ? "text-white"
                                : isLocked
                                  ? "text-muted-foreground/40 cursor-not-allowed"
                                  : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {isLocked ? (
                              <Lock className={`${isMobile ? "h-3.5 w-3.5" : "h-4 w-4"} shrink-0`} />
                            ) : isUnlocking ? (
                              <LockOpen className={`${isMobile ? "h-3.5 w-3.5" : "h-4 w-4"} shrink-0 animate-unlock`} />
                            ) : (
                              <tab.icon className={`${isMobile ? "h-3.5 w-3.5" : "h-4 w-4"} shrink-0`} />
                            )}
                            <span className="whitespace-nowrap">{tab.label}</span>
                            {hasDocs && !isLocked && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 当前类型的文件上传区 */}
                  <Card className="card-gradient shadow-lg border-0">
                    <CardContent className="pt-6 space-y-4">
                      <div className={`border-2 border-dashed border-emerald-200 rounded-xl ${isMobile ? "p-4" : "p-6"} bg-gradient-to-br from-emerald-50/50 to-teal-50/50 hover:border-emerald-400 transition-colors duration-300`}>
                        <div className="flex items-center gap-4">
                          <Input
                            type="file"
                            accept={projectDocTab === "process" ? ".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.webp,.mp4,.mov,.avi" : ".pdf,.doc,.docx,.ppt,.pptx"}
                            multiple={projectDocTab === "process"}
                            onChange={(e) =>
                              setUploadFile(e.target.files?.[0] || null)
                            }
                            className="flex-1 bg-white/50"
                          />
                          <Button
                            onClick={() => uploadDocument(projectDocTab)}
                            disabled={!uploadFile || uploading}
                            className="btn-ripple bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg hover:shadow-emerald-500/25 transition-all duration-300"
                          >
                            {uploading ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <Upload className="h-4 w-4 mr-2" />
                            )}
                            上传
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2 text-center">
                          {projectDocTab === "process"
                            ? "支持 PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, GIF, WebP, MP4, MOV, AVI 格式，可上传多个文件，最大 50MB"
                            : "支持 PDF, DOC, DOCX, PPT, PPTX 格式，最大 50MB"}
                        </p>
                      </div>

                      {/* 当前类型的已上传文档 */}
                      <div>
                        <h4 className="font-medium mb-3 flex items-center gap-2 text-emerald-700">
                          {projectDocTab === "opening" ? <FileText className="h-4 w-4" /> : projectDocTab === "process" ? <FolderOpen className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                          {projectDocTab === "opening" ? "开题报告" : projectDocTab === "process" ? "过程性文件" : "结题报告"}
                        </h4>
                        {(() => {
                          const filteredDocs = documents.filter((d) => d.doc_type === projectDocTab);
                          if (filteredDocs.length === 0) {
                            return (
                              <p className="text-sm text-muted-foreground text-center py-8 bg-white/30 rounded-xl">
                                暂无{projectDocTab === "opening" ? "开题报告" : projectDocTab === "process" ? "过程性文件" : "结题报告"}，请上传
                              </p>
                            );
                          }
                          return (
                            <div className="space-y-2">
                              {filteredDocs.map((doc, index) => (
                                <div
                                  key={doc.id}
                                  className="flex items-center justify-between p-3 rounded-xl bg-white/50 border border-emerald-100/50 hover:bg-white/80 hover:shadow-md transition-all duration-300 animate-slide-in-right cursor-pointer"
                                  style={{ animationDelay: `${index * 50}ms` }}
                                  onDoubleClick={() => openDocument(doc)}
                                  title="双击打开文档"
                                >
                                  <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <span className="text-2xl">
                                      {getFileIcon(doc.file_type)}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium truncate">
                                        {doc.file_name}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        {formatFileSize(doc.file_size)} ·{" "}
                                        {new Date(doc.created_at).toLocaleDateString()}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => summarizeDocument(doc)}
                                      disabled={summarizing}
                                      className="hover-scale text-xs text-blue-600 border-blue-200 hover:bg-blue-50"
                                    >
                                      <FileText className="h-3 w-3 mr-1" />
                                      {summarizing ? "..." : "AI总结"}
                                    </Button>
                                    {projectDocTab === "process" ? (
                                      <></>
                                    ) : (
                                      <Button
                                        size="sm"
                                        className="btn-ripple bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-md hover:shadow-emerald-500/20 transition-all duration-300 hover:scale-105"
                                        onClick={() => analyzeDocument(doc.id, projectDocTab)}
                                        disabled={analyzing}
                                      >
                                        {analyzing ? (
                                          <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                        ) : (
                                          <Sparkles className="h-3 w-3 mr-1" />
                                        )}
                                        分析
                                      </Button>
                                    )}
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="text-red-400 hover:text-red-500 hover:bg-red-50 hover-scale"
                                      onClick={() => deleteDocument(doc.id)}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {/* 过程性文件：统一分析按钮 */}
                              {projectDocTab === "process" && filteredDocs.length > 0 && (
                                <Button
                                  className="w-full btn-ripple bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-md mt-3"
                                  onClick={() => {
                                    const docIds = filteredDocs.map((d) => d.id);
                                    analyzeDocument(docIds.join(","), "process");
                                  }}
                                  disabled={analyzing}
                                >
                                  {analyzing ? (
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                  ) : (
                                    <Sparkles className="h-4 w-4 mr-2" />
                                  )}
                                  AI 统一分析所有过程性文件
                                </Button>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </CardContent>
                  </Card>

                  {/* 项目评价 */}
                  <Card className="card-gradient shadow-lg border-0">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Star className="h-5 w-5 text-amber-500" />
                        项目评价
                        <Badge variant="outline" className="ml-2 text-xs">
                          {projectDocTab === "opening" ? "开题报告" : projectDocTab === "process" ? "过程性文件" : "结题报告"}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      {/* 点赞区 */}
                      <div>
                        <h4 className="font-medium mb-2 text-sm text-muted-foreground flex items-center gap-1.5">
                          <Heart className="h-3.5 w-3.5" />
                          点赞
                        </h4>
                        <div className="flex items-center gap-3 flex-wrap">
                          {(() => { const lk = likesMap[`${selectedProject.id}-${projectDocTab}`]; return (
                            <>
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => toggleLike(selectedProject.id, projectDocTab)}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLike(selectedProject.id, projectDocTab); } }}
                                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-300 cursor-pointer select-none ${
                                  lk?.liked
                                    ? "bg-red-50 text-red-500 dark:bg-red-900/30 dark:text-red-400 shadow-sm shadow-red-200/60"
                                    : "bg-gray-100 text-gray-400 dark:bg-gray-600/50 dark:text-gray-500 hover:bg-red-50 hover:text-red-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                                } ${likeAnimatingKey === `${selectedProject.id}-${projectDocTab}` ? "animate-like-ring" : ""}`}
                              >
                                <Heart className={`h-4 w-4 transition-all duration-300 ${lk?.liked ? "fill-current" : "group-hover:scale-110"} ${likeAnimatingKey === `${selectedProject.id}-${projectDocTab}` ? "animate-heart-pop" : ""}`} />
                                {lk?.liked ? "已赞" : "点赞"} ({lk?.count || 0})
                              </div>
                              {lk && lk.count > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {lk.users.map((liker) => (
                                    <div
                                      key={liker.id}
                                      className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/50 text-xs"
                                    >
                                      <div className="h-5 w-5 rounded-full overflow-hidden bg-gradient-to-br from-red-100 to-pink-100 dark:from-red-800 dark:to-pink-800 flex items-center justify-center shrink-0">
                                        {liker.avatar_url ? (
                                          <img src={liker.avatar_url} alt={liker.name} className="h-full w-full object-cover" />
                                        ) : (
                                          <User className="h-2.5 w-2.5 text-red-600 dark:text-red-300" />
                                        )}
                                      </div>
                                      <span className="text-red-600 dark:text-red-400">{liker.name}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </>
                          ); })()}
                        </div>
                      </div>

                      {/* AI 评价 */}
                      {(() => {
                        const projectAnalyses = analyses.filter((a) => a.project_id === selectedProject.id && a.doc_type === projectDocTab);
                        if (projectAnalyses.length === 0) return null;
                        return (
                          <div>
                            <h4 className="font-medium mb-2 text-sm text-muted-foreground flex items-center gap-1.5">
                              <Sparkles className="h-3.5 w-3.5" />
                              AI 评价
                            </h4>
                            <div className="space-y-2">
                              {projectAnalyses.map((analysis) => (
                                <div
                                  key={analysis.id}
                                  className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border border-amber-200/50 dark:border-amber-700/30 cursor-pointer hover:shadow-md transition-all duration-300"
                                  onClick={() => viewAnalysisDetail(analysis)}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                                        {parseFloat(analysis.total_score).toFixed(1)}
                                      </span>
                                      <span className="text-sm text-amber-700 dark:text-amber-300">/ 100 分</span>
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="border-amber-300 dark:border-amber-600 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/30"
                                      onClick={(e) => { e.stopPropagation(); viewAnalysisDetail(analysis); }}
                                    >
                                      <Eye className="h-3 w-3 mr-1" />
                                      查看详情
                                    </Button>
                                  </div>
                                  <div className="mt-2 grid grid-cols-4 gap-1">
                                    {[
                                      { label: "背景", score: analysis.background_score || analysis.scientific_score },
                                      { label: "目的", score: analysis.objective_score || 0 },
                                      { label: "方法", score: analysis.method_score || analysis.accuracy_score },
                                      { label: "可行性", score: analysis.feasibility_score || 0 },
                                      { label: "分工", score: analysis.plan_score || analysis.division_score },
                                      { label: "成果", score: analysis.result_score || 0 },
                                      { label: "创新", score: analysis.innovation_score },
                                      { label: "额外", score: analysis.extra_score || 0 },
                                    ].map((item) => (
                                      <span key={item.label} className="text-xs text-amber-600 dark:text-amber-400">
                                        {item.label} {parseFloat(String(item.score || 0)).toFixed(0)}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      {/* 评论区 */}
                      <div>
                        <h4 className="font-medium mb-2 text-sm text-muted-foreground flex items-center gap-1.5">
                          <MessageSquare className="h-3.5 w-3.5" />
                          评论
                        </h4>
                        {/* 发表评论 */}
                        <div className="flex gap-2 mb-3">
                          <Input
                            value={commentContent}
                            onChange={(e) => setCommentContent(e.target.value)}
                            placeholder="写下你的评论..."
                            className="flex-1 bg-white/50 border-emerald-200 focus:border-emerald-400"
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && commentContent.trim()) {
                                addComment(projectDocTab);
                              }
                            }}
                          />
                          <Button
                            onClick={() => addComment(projectDocTab)}
                            disabled={!commentContent.trim()}
                            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                          >
                            发送
                          </Button>
                        </div>
                        {/* 评论列表 */}
                        {comments.filter((c) => c.doc_type === projectDocTab).length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-4 bg-white/30 rounded-xl">
                            暂无评论
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {comments.filter((c) => c.doc_type === projectDocTab).map((comment) => (
                              <div
                                key={comment.id}
                                className="p-3 rounded-xl bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/10 dark:to-cyan-900/10 border border-blue-100 dark:border-blue-800/30"
                              >
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="h-6 w-6 rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-cyan-100 dark:from-blue-800 dark:to-cyan-800 flex items-center justify-center shrink-0">
                                    {comment.users?.avatar_url ? (
                                      <img src={comment.users.avatar_url} alt={comment.users?.name} className="h-full w-full object-cover" />
                                    ) : (
                                      <User className="h-3 w-3 text-blue-600 dark:text-blue-300" />
                                    )}
                                  </div>
                                  <span className="font-medium text-sm">
                                    {comment.users?.name}
                                  </span>
                                  <Badge
                                    variant="secondary"
                                    className="text-xs"
                                  >
                                    {comment.users?.role === "teacher" ? "教师" : "同学"}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(comment.created_at).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-sm pl-8">{comment.content}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card className="card-gradient shadow-lg border-0">
                  <CardContent className="flex items-center justify-center py-16">
                    <div className="text-center text-muted-foreground">
                      <div className="relative inline-block">
                        <div className="absolute inset-0 bg-emerald-200 rounded-full blur-xl opacity-50 animate-pulse" />
                        <FileText className="h-16 w-16 mx-auto mb-4 text-emerald-300 relative" />
                      </div>
                      <p className="text-lg">您的小组暂无项目</p>
                      <p className="text-sm mt-1">请联系教师创建小组</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* 浏览项目 - 学生视图 */}
            <TabsContent value="browse" className="space-y-4 animate-fade-in-up">
              <h2 className="text-lg font-medium flex items-center gap-2">
                <Globe className="h-5 w-5 text-emerald-600" />
                浏览项目
              </h2>

              <div className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"} gap-4`}>
                {/* 项目列表 */}
                <Card className="lg:col-span-1 card-gradient shadow-lg border-0">
                  <CardHeader>
                    <CardTitle className="text-lg">同路线项目</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {browseProjects.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Globe className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p>暂无项目</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {browseProjects.map((project, index) => (
                          <div
                            key={project.id}
                            className={`relative p-3 rounded-xl transition-all duration-300 animate-slide-in-right ${
                              browseSelectedProject?.id === project.id
                                ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30"
                                : "bg-white/50 hover:bg-white/80 border border-emerald-100/50 hover:shadow-md"
                            }`}
                            style={{ animationDelay: `${index * 50}ms` }}
                          >
                            <div
                              className="cursor-pointer flex items-start justify-between"
                              onClick={() => selectBrowseProject(project)}
                            >
                              <div className="flex-1 min-w-0">
                                <div className="font-medium break-words">{project.groups?.name || "未知小组"}</div>
                              </div>
                            </div>
                            <div className="flex items-center justify-end mt-2 pt-2 border-t border-emerald-100/30 dark:border-emerald-800/30">
                              {/* 点赞按钮 */}
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => toggleLike(project.id)}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLike(project.id); } }}
                                className={`group flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-all duration-300 hover:shadow-md select-none cursor-pointer ${
                                  browseSelectedProject?.id === project.id
                                    ? likesMap[project.id]?.liked
                                      ? "bg-white/30 text-red-300"
                                      : "bg-white/10 text-white/70 hover:text-red-300"
                                    : likesMap[project.id]?.liked
                                    ? "bg-red-50 text-red-500 dark:bg-red-900/30 dark:text-red-400 shadow-sm"
                                    : "bg-gray-100 text-gray-400 dark:bg-gray-600/50 dark:text-gray-500 hover:bg-red-50 hover:text-red-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                                } ${likeAnimatingKey === project.id ? "animate-like-ring" : ""}`}
                              >
                                <Heart
                                  className={`h-3 w-3 transition-all duration-300 ${
                                    likesMap[project.id]?.liked ? "fill-current" : "group-hover:scale-110"
                                  } ${likeAnimatingKey === project.id ? "animate-heart-pop" : ""}`}
                                />
                                <span>{likesMap[project.id]?.count || 0}</span>
                              </div>
                            </div>
                          </div>
                        ))}

                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* 项目详情 */}
                <Card className="lg:col-span-2 card-gradient shadow-lg border-0">
                  {browseSelectedProject ? (
                    <>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Zap className="h-5 w-5 text-emerald-600" />
                            {browseSelectedProject.groups?.name || "未知小组"}
                          </CardTitle>
                          <Badge variant="outline" className="border-emerald-200 text-emerald-700">
                            {getStatusIcon(browseSelectedProject.status)}
                          </Badge>
                        </div>
                        {browseSelectedProject.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {browseSelectedProject.description}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          创建者: {browseSelectedProject.users?.name || "未知"}
                        </p>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* 三段式文档分类栏 */}
                        <div className="relative mx-auto bg-emerald-100/60 dark:bg-gray-700/70 rounded-lg p-1.5 max-w-lg">
                          <div className="grid grid-cols-3 gap-1.5 relative z-10">
                            {[
                              { key: "opening" as const, label: "开题报告", icon: <FileText className="h-3.5 w-3.5" /> },
                              { key: "process" as const, label: "过程性文件", icon: <FolderOpen className="h-3.5 w-3.5" /> },
                              { key: "closing" as const, label: "结题报告", icon: <BookOpen className="h-3.5 w-3.5" /> },
                            ].map((tab) => (
                              <button
                                key={tab.key}
                                onClick={() => { setBrowseDocTypeTab(tab.key); if (browseSelectedProject) { fetchComments(browseSelectedProject.id, tab.key); } }}
                                className={`relative z-10 flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-sm font-medium transition-colors ${
                                  browseDocTypeTab === tab.key
                                    ? "text-emerald-700 dark:text-emerald-300"
                                    : "text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {tab.icon}
                                {tab.label}
                              </button>
                            ))}
                          </div>
                          <div
                            className="absolute top-1.5 left-1.5 h-[calc(100%-12px)] bg-white dark:bg-gray-600 rounded-md shadow-sm transition-all duration-300 ease-in-out"
                            style={{
                              width: "calc((100% - 12px) / 3)",
                              transform: `translateX(calc(${browseDocTypeTab === "opening" ? "0" : browseDocTypeTab === "process" ? "100%" : "200%"}))`,
                            }}
                          />
                        </div>

                        {/* 文档列表 - 按类型筛选 */}
                        <div>
                          <h4 className="font-medium mb-2 flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                            {browseDocTypeTab === "opening" ? <FileText className="h-4 w-4" /> : browseDocTypeTab === "process" ? <FolderOpen className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                            {browseDocTypeTab === "opening" ? "开题报告" : browseDocTypeTab === "process" ? "过程性文件" : "结题报告"}
                          </h4>
                          {browseDocuments.filter(d => d.doc_type === browseDocTypeTab).length === 0 ? (
                            <p className="text-sm text-gray-400 pl-6">暂无文档</p>
                          ) : (
                            <div className="space-y-2">
                              {browseDocuments.filter(d => d.doc_type === browseDocTypeTab).map((doc, index) => (
                                <div
                                  key={doc.id}
                                  className="flex items-center justify-between p-3 rounded-xl bg-white/50 dark:bg-gray-700/50 border border-emerald-100/50 dark:border-emerald-800/50 hover:bg-white/80 dark:hover:bg-gray-600/80 transition-all cursor-pointer"
                                  style={{ animationDelay: `${index * 50}ms` }}
                                  onDoubleClick={() => openDocument(doc)}
                                  title="双击打开文档"
                                >
                                  <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-800 dark:to-teal-800 flex items-center justify-center shrink-0">
                                      {getFileIcon(doc.file_type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium truncate">{doc.file_name}</p>
                                      <p className="text-xs text-gray-400">
                                        {formatFileSize(doc.file_size)} · {new Date(doc.created_at).toLocaleDateString()}
                                      </p>
                                    </div>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => { e.stopPropagation(); summarizeDocument(doc); }}
                                    disabled={summarizing}
                                    className="hover-scale text-xs text-blue-600 border-blue-200 hover:bg-blue-50 dark:text-blue-400 dark:border-blue-700 dark:hover:bg-blue-900/30 shrink-0"
                                  >
                                    <FileText className="h-3 w-3 mr-1" />
                                    {summarizing ? "..." : "AI总结"}
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* AI 评价结果 - 按类型筛选 */}
                        {(() => {
                          const projectAnalyses = analyses.filter((a) => a.project_id === browseSelectedProject.id && a.doc_type === browseDocTypeTab);
                          if (projectAnalyses.length === 0) return null;
                          return (
                            <div className="pt-4 border-t border-emerald-100 dark:border-emerald-800/50">
                              <h4 className="font-medium mb-3 flex items-center gap-2 text-amber-600 dark:text-amber-400">
                                <Sparkles className="h-4 w-4" />
                                AI 评价
                              </h4>
                              <div className="space-y-3">
                                {projectAnalyses.map((analysis) => (
                                  <div
                                    key={analysis.id}
                                    className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border border-amber-200/50 dark:border-amber-700/30"
                                  >
                                    <div className="flex items-center justify-between mb-3">
                                      <div className="flex items-center gap-3">
                                        <span className={`${isMobile ? "text-2xl" : "text-3xl"} font-bold text-amber-600 dark:text-amber-400`}>
                                          {parseFloat(analysis.total_score).toFixed(1)}
                                        </span>
                                        <span className="text-sm text-amber-700 dark:text-amber-300">总分</span>
                                      </div>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="border-amber-300 dark:border-amber-600 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/30"
                                        onClick={() => viewAnalysisDetail(analysis)}
                                      >
                                        <Eye className="h-3 w-3 mr-1" />
                                        查看详情
                                      </Button>
                                    </div>
                                    <div className="grid grid-cols-4 gap-2">
                                      {[
                                        { label: "背景与意义", score: analysis.background_score || analysis.scientific_score },
                                        { label: "研究目的", score: analysis.objective_score || 0 },
                                        { label: "方法与内容", score: analysis.method_score || analysis.accuracy_score },
                                        { label: "可行性", score: analysis.feasibility_score || 0 },
                                        { label: "计划与分工", score: analysis.plan_score || analysis.division_score },
                                        { label: "预期成果", score: analysis.result_score || 0 },
                                        { label: "创新性", score: analysis.innovation_score },
                                        { label: "额外评估", score: analysis.extra_score || 0 },
                                      ].map((item) => (
                                        <div key={item.label} className="flex items-center justify-between text-sm">
                                          <span className="text-gray-600 dark:text-gray-400">{item.label}</span>
                                          <span className={`font-medium ${getScoreColor(parseFloat(String(item.score || 0)))}`}>
                                            {parseFloat(String(item.score || 0)).toFixed(1)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })()}

                        {/* 评论区 - 按类型筛选 */}
                        <div className="pt-4 border-t border-emerald-100 dark:border-emerald-800/50">
                          <h4 className="font-medium mb-3 flex items-center gap-2 text-blue-600 dark:text-blue-400">
                            <MessageSquare className="h-4 w-4" />
                            评论
                            <Badge variant="outline" className="text-[10px] px-1 py-0">
                              {browseDocTypeTab === "opening" ? "开题报告" : browseDocTypeTab === "process" ? "过程性文件" : "结题报告"}
                            </Badge>
                          </h4>
                          <div className="space-y-3 mb-3">
                            {browseComments.filter((c) => c.doc_type === browseDocTypeTab).length === 0 ? (
                              <p className="text-sm text-gray-400 pl-6">暂无评论</p>
                            ) : (
                              browseComments.filter((c) => c.doc_type === browseDocTypeTab).map((c) => {
                                const commentUser = c.users as Record<string, unknown> | null;
                                return (
                                  <div key={c.id} className="flex gap-3 p-3 rounded-xl bg-white/50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
                                    <div className="h-8 w-8 rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-cyan-100 dark:from-blue-800 dark:to-cyan-800 flex items-center justify-center shrink-0">
                                      {commentUser?.avatar_url ? (
                                        <img src={commentUser.avatar_url as string} alt="" className="h-full w-full object-cover" />
                                      ) : (
                                        <User className="h-4 w-4 text-blue-600 dark:text-blue-300" />
                                      )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="text-sm font-medium">{commentUser?.name as string || "未知"}</span>
                                        <Badge variant="outline" className="text-[10px] px-1 py-0">
                                          {commentUser?.role === "admin" ? "管理员" : commentUser?.role === "teacher" ? "教师" : "学生"}
                                        </Badge>
                                        <span className="text-xs text-gray-400">{formatTime(c.created_at)}</span>
                                      </div>
                                      <p className="text-sm text-gray-700 dark:text-gray-300 break-words">{c.content}</p>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                          {/* 发表评论 */}
                          <div className="flex gap-2">
                            <Input
                              value={commentContent}
                              onChange={(e) => setCommentContent(e.target.value)}
                              placeholder="发表评论..."
                              className="flex-1 border-emerald-200 dark:border-emerald-700 focus:border-emerald-400"
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  submitBrowseComment();
                                }
                              }}
                            />
                            <Button
                              onClick={submitBrowseComment}
                              disabled={!commentContent.trim()}
                              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                            >
                              <Send className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        {/* 点赞 - 按类型筛选 */}
                        {(() => { const lk = likesMap[`${browseSelectedProject.id}-${browseDocTypeTab}`]; return lk ? (
                          <div className="pt-4 border-t border-emerald-100 dark:border-emerald-800/50">
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => toggleLike(browseSelectedProject.id, browseDocTypeTab)}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLike(browseSelectedProject.id, browseDocTypeTab); } }}
                              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-300 cursor-pointer select-none mb-3 ${
                                lk?.liked
                                  ? "bg-red-50 text-red-500 dark:bg-red-900/30 dark:text-red-400 shadow-sm shadow-red-200/60"
                                  : "bg-gray-100 text-gray-400 dark:bg-gray-600/50 dark:text-gray-500 hover:bg-red-50 hover:text-red-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                              } ${likeAnimatingKey === `${browseSelectedProject.id}-${browseDocTypeTab}` ? "animate-like-ring" : ""}`}
                            >
                              <Heart className={`h-4 w-4 transition-all duration-300 ${lk?.liked ? "fill-current" : "group-hover:scale-110"} ${likeAnimatingKey === `${browseSelectedProject.id}-${browseDocTypeTab}` ? "animate-heart-pop" : ""}`} />
                              点赞 ({lk?.count || 0})
                            </div>
                            {lk && lk.count > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {lk.users.map((liker) => (
                                  <div
                                    key={liker.id}
                                    className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/50"
                                  >
                                    <div className="h-5 w-5 rounded-full overflow-hidden bg-gradient-to-br from-red-100 to-pink-100 dark:from-red-800 dark:to-pink-800 flex items-center justify-center shrink-0">
                                      {liker.avatar_url ? (
                                        <img src={liker.avatar_url} alt={liker.name} className="h-full w-full object-cover" />
                                      ) : (
                                        <User className="h-2.5 w-2.5 text-red-600 dark:text-red-300" />
                                      )}
                                    </div>
                                    <span className="text-xs text-red-700 dark:text-red-300 font-medium">{liker.name}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-gray-400">暂无点赞</p>
                            )}
                          </div>
                        ) : (
                          <div className="pt-4 border-t border-emerald-100 dark:border-emerald-800/50">
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => toggleLike(browseSelectedProject.id, browseDocTypeTab)}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLike(browseSelectedProject.id, browseDocTypeTab); } }}
                              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-300 cursor-pointer select-none mb-3 bg-gray-100 text-gray-400 dark:bg-gray-600/50 dark:text-gray-500 hover:bg-red-50 hover:text-red-400 dark:hover:bg-red-900/20 dark:hover:text-red-400 ${likeAnimatingKey === `${browseSelectedProject.id}-${browseDocTypeTab}` ? "animate-like-ring" : ""}`}
                            >
                              <Heart className={`h-4 w-4 ${likeAnimatingKey === `${browseSelectedProject.id}-${browseDocTypeTab}` ? "animate-heart-pop" : ""}`} />
                              点赞 (0)
                            </div>
                          </div>
                        ); })()}
                      </CardContent>
                    </>
                  ) : (
                    <CardContent className="flex items-center justify-center py-16">
                      <div className="text-center text-muted-foreground">
                        <Globe className="h-16 w-16 mx-auto mb-4 text-emerald-300" />
                        <p className="text-lg">选择一个项目查看详情</p>
                        <p className="text-sm mt-1">可以浏览其他小组的项目、文档和AI评价</p>
                      </div>
                    </CardContent>
                  )}
                </Card>
              </div>
            </TabsContent>

            {/* 评分排行 - 学生视图 */}
            <TabsContent value="scores" className="animate-fade-in-up">
              <Card className="card-gradient shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-emerald-600" />
                    评分排行
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {analyses.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Award className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>暂无分析结果</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {analyses
                        .sort(
                          (a, b) =>
                            parseFloat(b.total_score) -
                            parseFloat(a.total_score)
                        )
                        .map((analysis, index) => (
                          <div
                            key={analysis.id}
                            className={`p-4 rounded-xl transition-all duration-300 animate-slide-in-right hover-lift ${
                              index < 3
                                ? "bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border-2 border-amber-200/50 dark:border-amber-800/50 shadow-md"
                                : "bg-white/50 dark:bg-muted/50 border border-emerald-100/50 dark:border-border"
                            }`}
                            style={{ animationDelay: `${index * 50}ms` }}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div
                                  className={`${isMobile ? "text-2xl" : "text-3xl"} font-bold ${
                                    index < 3
                                      ? "text-amber-500"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  #{index + 1}
                                </div>
                                <div>
                                  <p className="font-medium">
                                    {analysis.projects?.groups?.name || "-"}
                                  </p>
                                </div>
                              </div>
                              <div className={`flex items-center ${isMobile ? "gap-3" : "gap-6"}`}>
                                <div className="text-center">
                                  <p className="text-xs text-muted-foreground">
                                    总分
                                  </p>
                                  <p
                                    className={`${isMobile ? "text-xl" : "text-2xl"} font-bold ${getScoreColor(
                                      parseFloat(analysis.total_score)
                                    )}`}
                                  >
                                    {parseFloat(analysis.total_score).toFixed(
                                      1
                                    )}
                                  </p>
                                </div>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover-scale"
                                  onClick={() => viewAnalysisDetail(analysis)}
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  详情
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* AI文档摘要弹窗 */}
      <Dialog open={summaryDialogOpen} onOpenChange={setSummaryDialogOpen}>
        <DialogContent className="glass max-w-lg max-h-[70vh] flex flex-col animate-scale-in">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4 text-emerald-600" />
              AI 文档摘要
            </DialogTitle>
            <DialogDescription className="text-xs truncate">
              {summaryFileName}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto min-h-0">
            {summarizing ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
                <p className="text-sm text-muted-foreground">AI 正在阅读文档并生成摘要...</p>
              </div>
            ) : (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                {summaryContent.split("\n").map((line, i) => (
                  <p key={i} className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
                    {line}
                  </p>
                ))}
              </div>
            )}
          </div>
          <DialogFooter className="shrink-0">
            <Button variant="outline" onClick={() => setSummaryDialogOpen(false)} className="hover-scale">
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 分析详情弹窗 */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="glass max-w-2xl max-h-[80vh] overflow-y-auto animate-scale-in">
          <DialogHeader>
            <DialogTitle className="text-xl bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
              分析详情
            </DialogTitle>
          </DialogHeader>
          {selectedAnalysis && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50">
                <Label className="text-muted-foreground">总分</Label>
                <div className="flex items-center gap-4 mt-2">
                  <Progress
                    value={parseFloat(selectedAnalysis.total_score)}
                    className="flex-1 h-3"
                  />
                  <span
                    className={`font-bold text-3xl ${getScoreColor(
                      parseFloat(selectedAnalysis.total_score)
                    )}`}
                  >
                    {parseFloat(selectedAnalysis.total_score).toFixed(1)}
                  </span>
                </div>
              </div>

              <div className={`grid ${isMobile ? "grid-cols-2" : "grid-cols-4"} gap-3`}>
                {[
                  { label: "背景与意义", score: selectedAnalysis.background_score || selectedAnalysis.scientific_score, icon: "📋", max: 15 },
                  { label: "研究目的", score: selectedAnalysis.objective_score || 0, icon: "🎯", max: 10 },
                  { label: "方法与内容", score: selectedAnalysis.method_score || selectedAnalysis.accuracy_score, icon: "🔬", max: 15 },
                  { label: "可行性", score: selectedAnalysis.feasibility_score || 0, icon: "📊", max: 10 },
                  { label: "计划与分工", score: selectedAnalysis.plan_score || selectedAnalysis.division_score, icon: "👥", max: 10 },
                  { label: "预期成果", score: selectedAnalysis.result_score || 0, icon: "🏆", max: 15 },
                  { label: "创新性", score: selectedAnalysis.innovation_score, icon: "💡", max: 15 },
                  { label: "额外评估", score: selectedAnalysis.extra_score || 0, icon: "🤖", max: 15 },
                ].map((item) => (
                  <Card key={item.label} className="card-gradient shadow-md hover-lift">
                    <CardContent className="pt-4 text-center">
                      <span className="text-2xl">{item.icon}</span>
                      <div className="text-sm text-muted-foreground mt-1">
                        {item.label}
                      </div>
                      <div
                        className={`font-bold text-xl mt-1 ${getScoreColor(
                          parseFloat(String(item.score || 0))
                        )}`}
                      >
                        {parseFloat(String(item.score || 0)).toFixed(1)}
                        <span className="text-xs text-muted-foreground font-normal">/{item.max}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-white/50 dark:bg-gray-700/50 border border-emerald-100/50 dark:border-emerald-700/30">
                <Label className="text-emerald-700 dark:text-emerald-400 font-medium">详细分析</Label>
                <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                  {selectedAnalysis.analysis_content}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/30 dark:to-cyan-900/30 border border-blue-200/50 dark:border-blue-700/30">
                <Label className="text-blue-700 dark:text-blue-400 font-medium">改进建议</Label>
                <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                  {selectedAnalysis.suggestions}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 私信弹窗 */}
      <Dialog open={mailOpen} onOpenChange={setMailOpen}>
        <DialogContent className="glass animate-scale-in max-w-lg max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
              <Mail className="h-5 w-5 text-amber-500" />
              私信中心
            </DialogTitle>
          </DialogHeader>

          {/* 标签切换 */}
          <div className="flex gap-2 mb-4 shrink-0">
            <button
              onClick={() => setMailTab("inbox")}
              className={
                "flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 " +
                (mailTab === "inbox"
                  ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600")
              }
            >
              <Inbox className="h-4 w-4 inline mr-1" />
              收件箱 {unreadCount > 0 && `(${unreadCount})`}
            </button>
            <button
              onClick={() => { setMailTab("compose"); loadRecipients(); }}
              className={
                "flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 " +
                (mailTab === "compose"
                  ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600")
              }
            >
              <Send className="h-4 w-4 inline mr-1" />
              发送消息
            </button>
          </div>

          {/* 收件箱 */}
          {mailTab === "inbox" && (
            <div className="space-y-2 overflow-y-auto flex-1 pr-1">
              {messages.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <Inbox className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p>暂无消息</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const sender = msg.sender as Record<string, unknown> | null;
                  return (
                    <div
                      key={msg.id as string}
                      className={
                        "p-3 rounded-lg border transition-all cursor-pointer select-none hover:shadow-md " +
                        (msg.is_read
                          ? "bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                          : "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700/50")
                      }
                      onClick={() => setExpandedMessage(msg)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (sender?.id) {
                          setComposeReceiver(sender.id as string);
                          const content = (msg.content as string) || "";
                          setComposeContent("Re: " + content + "\n————————\n");
                          setMailTab("compose");
                          loadRecipients();
                        }
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-8 w-8 rounded-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-800 dark:to-teal-800 flex items-center justify-center shrink-0">
                          {sender?.avatar_url ? (
                            <img src={sender.avatar_url as string} alt={sender.name as string} className="h-full w-full object-cover" />
                          ) : (
                            <User className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {sender?.name as string || "未知"}
                            </span>
                            <Badge variant="outline" className="text-[9px] px-1 py-0 border-gray-300 dark:border-gray-500 text-gray-500 dark:text-gray-400">
                              {sender?.role === "admin" ? "管理员" : sender?.role === "teacher" ? "教师" : "学生"}
                            </Badge>
                            {!msg.is_read && (
                              <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                            )}
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 break-words whitespace-pre-wrap line-clamp-3">
                            {msg.content as string}
                          </p>
                          <div className="flex items-center justify-between mt-1">
                            <p className="text-xs text-gray-400">{formatTime(msg.created_at as string)}</p>
                            <p className="text-[10px] text-gray-300 dark:text-gray-500">左键查看 · 右键回复</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 发送消息 */}
          {mailTab === "compose" && (
            <div className="overflow-y-auto flex-1 space-y-4 min-h-0">
              <div className="space-y-2">
                <Label className="text-gray-700 dark:text-gray-300">收件人</Label>
                <select
                  value={composeReceiver}
                  onChange={(e) => setComposeReceiver(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="">请选择收件人</option>
                  {messageRecipients
                    .filter((u) => u.id !== user?.id)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role === "admin" ? "管理员" : u.role === "teacher" ? "教师" : "学生"})
                      </option>
                    ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label className="text-gray-700 dark:text-gray-300">消息内容</Label>
                <Textarea
                  value={composeContent}
                  onChange={(e) => setComposeContent(e.target.value)}
                  placeholder="请输入消息内容..."
                  rows={4}
                  maxLength={2000}
                  className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 focus:border-amber-400 resize-none"
                />
                <p className="text-xs text-gray-400 text-right">{composeContent.length}/2000</p>
              </div>
              <Button
                onClick={sendMessage}
                disabled={!composeReceiver || !composeContent.trim() || sending}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shrink-0"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                发送
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 消息详情弹窗 */}
      <Dialog open={!!expandedMessage} onOpenChange={(open) => { if (!open) setExpandedMessage(null); }}>
        <DialogContent className="glass animate-scale-in max-w-lg" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
              消息详情
            </DialogTitle>
          </DialogHeader>
          {expandedMessage && (() => {
            const sender = expandedMessage.sender as Record<string, unknown> | null;
            return (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-800 dark:to-teal-800 flex items-center justify-center shrink-0">
                    {sender?.avatar_url ? (
                      <img src={sender.avatar_url as string} alt={sender.name as string} className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        {sender?.name as string || "未知"}
                      </span>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-gray-300 dark:border-gray-500 text-gray-500 dark:text-gray-400">
                        {sender?.role === "admin" ? "管理员" : sender?.role === "teacher" ? "教师" : "学生"}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{formatTime(expandedMessage.created_at as string)}</p>
                  </div>
                </div>
                <div className="bg-white/60 dark:bg-gray-700/60 rounded-lg p-4 border border-gray-100 dark:border-gray-600">
                  <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words leading-relaxed">
                    {expandedMessage.content as string}
                  </p>
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    variant="outline"
                    className="flex-1 border-amber-300 dark:border-amber-600 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                    onClick={() => {
                      if (sender?.id) {
                        setComposeReceiver(sender.id as string);
                        const content = (expandedMessage.content as string) || "";
                        setComposeContent("Re: " + content + "\n————————\n");
                        setExpandedMessage(null);
                        setMailTab("compose");
                        loadRecipients();
                      }
                    }}
                  >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    回复
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 border-gray-300 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700"
                    onClick={() => setExpandedMessage(null)}
                  >
                    关闭
                  </Button>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* 小组成员管理弹窗 */}
      <Dialog open={memberDialogOpen} onOpenChange={setMemberDialogOpen}>
        <DialogContent className="glass animate-scale-in max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
              管理小组成员 - {memberDialogGroup?.name}
            </DialogTitle>
          </DialogHeader>
          {memberDialogGroup && (
            <div className="space-y-4 py-4">
              {/* 当前成员列表 */}
              <div>
                <Label className="text-emerald-700 dark:text-emerald-400 font-medium mb-2 block">
                  当前成员
                </Label>
                {memberDialogGroup.members && memberDialogGroup.members.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {memberDialogGroup.members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700 text-sm"
                      >
                        <div className="h-5 w-5 rounded-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-700 dark:to-teal-700 flex items-center justify-center shrink-0">
                          {member.avatar_url ? (
                            <img src={member.avatar_url} alt={member.name} className="h-full w-full object-cover" />
                          ) : (
                            <User className="h-3 w-3 text-emerald-600 dark:text-emerald-300" />
                          )}
                        </div>
                        <span className="text-emerald-800 dark:text-emerald-300">{member.name}</span>
                        <button
                          onClick={() => {
                            removeMemberFromGroup(memberDialogGroup.id, member.id);
                            setMemberDialogOpen(false);
                          }}
                          className="ml-1 text-red-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">暂无成员</p>
                )}
              </div>

              {/* 添加成员 */}
              <div>
                <Label className="text-emerald-700 dark:text-emerald-400 font-medium mb-2 block">
                  添加成员（未分组的学生）
                </Label>
                {allStudents.filter(
                  (s) => !s.group_id || s.group_id === memberDialogGroup.id
                ).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    没有可添加的学生，请先在用户管理中创建学生账户
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto space-y-1.5">
                    {allStudents
                      .filter((s) => !s.group_id)
                      .map((student) => (
                        <div
                          key={student.id}
                          className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-700 dark:to-teal-700 flex items-center justify-center shrink-0">
                              {student.avatar_url ? (
                                <img src={student.avatar_url} alt={student.name} className="h-full w-full object-cover" />
                              ) : (
                                <GraduationCap className="h-3 w-3 text-emerald-600 dark:text-emerald-300" />
                              )}
                            </div>
                            <span className="text-sm text-gray-800 dark:text-gray-200">{student.name}</span>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs border-emerald-300 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-600 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                            onClick={() => {
                              addMemberToGroup(memberDialogGroup.id, student.id);
                              setMemberDialogOpen(false);
                            }}
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            添加
                          </Button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setMemberDialogOpen(false)}
            >
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 个人设置弹窗 */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="glass animate-scale-in max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
              个人设置
            </DialogTitle>
          </DialogHeader>
          {user && (
            <div className="space-y-6 py-4">
              {/* 头像 + 用户名 + 身份徽章 */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative group">
                  <div className="h-20 w-20 rounded-full overflow-hidden bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-800 dark:to-teal-800 flex items-center justify-center border-2 border-emerald-200 dark:border-emerald-700">
                    {getAvatarUrl(user.id, user.avatar_url) ? (
                      <img src={getAvatarUrl(user.id, user.avatar_url)!} alt={user.name} className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-8 w-8 text-emerald-700 dark:text-emerald-300" />
                    )}
                  </div>
                  <label className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                    <Camera className="h-5 w-5 text-white" />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      className="hidden"
                      onChange={handleAvatarUpload}
                      disabled={avatarUploading}
                    />
                  </label>
                </div>
                {avatarUploading && <p className="text-xs text-emerald-500">上传中...</p>}
                <div className="text-center">
                  <p className="text-base font-semibold text-gray-800 dark:text-gray-200">{user.name}</p>
                  <div className="flex items-center justify-center gap-1.5 mt-1.5">
                    {user.role !== "admin" && (
                      <Badge variant="outline" className="text-[11px] px-2 py-0.5 border-blue-200 text-blue-600 dark:border-blue-500 dark:text-blue-400">
                        {user.route || "A"}路线
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className={
                        "text-[11px] px-2 py-0.5 " +
                        (user.role === "admin"
                          ? "border-red-200 text-red-600 dark:border-red-500 dark:text-red-400"
                          : "border-emerald-200 text-emerald-600 dark:border-emerald-500 dark:text-emerald-400")
                      }
                    >
                      {user.role === "admin" ? "管理员" : user.role === "teacher" ? "教师" : "学生"}
                    </Badge>
                    {user.role === "student" && user.groups?.name && (
                      <Badge variant="outline" className="text-[11px] px-2 py-0.5 border-amber-200 text-amber-600 dark:border-amber-500 dark:text-amber-400">
                        {user.groups.name}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* 用户信息 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700/60">
                  <span className="text-sm text-gray-500 dark:text-gray-400">姓名</span>
                  <span className="text-sm font-medium text-foreground">{user.name}</span>
                </div>
                {user.role !== "admin" && (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700/60">
                    <span className="text-sm text-gray-500 dark:text-gray-400">路线</span>
                    <Badge variant="outline" className="border-blue-200 text-blue-600 dark:border-blue-500 dark:text-blue-400">
                      {user.route || "A"}路线
                    </Badge>
                  </div>
                )}
                <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700/60">
                  <span className="text-sm text-gray-500 dark:text-gray-400">身份</span>
                  <Badge
                    variant="outline"
                    className={
                      user.role === "admin"
                        ? "border-red-200 text-red-600 dark:border-red-500 dark:text-red-400"
                        : "border-emerald-200 text-emerald-600 dark:border-emerald-500 dark:text-emerald-400"
                    }
                  >
                    {user.role === "admin" ? "管理员" : user.role === "teacher" ? "教师" : "学生"}
                  </Badge>
                </div>
                {user.role === "student" && user.groups?.name && (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700/60">
                    <span className="text-sm text-gray-500 dark:text-gray-400">小组</span>
                    <span className="text-sm font-medium text-foreground">{user.groups.name}</span>
                  </div>
                )}
              </div>

              {/* 修改密码 */}
              <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-gray-600">
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">修改密码</Label>
                <Input
                  type="password"
                  placeholder="输入新密码（至少6位）"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                />
                <Input
                  type="password"
                  placeholder="确认新密码"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                />
                <Button
                  onClick={changePassword}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white"
                >
                  修改密码
                </Button>
              </div>

              {/* 退出登录 */}
              <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <Button
                  variant="outline"
                  onClick={() => { setSettingsOpen(false); handleLogout(); }}
                  className="w-full text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-900/20"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  退出登录
                </Button>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettingsOpen(false)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
