"use client";

import { useState, useEffect, useCallback } from "react";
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
} from "lucide-react";

interface Project {
  id: string;
  name: string;
  description: string | null;
  group_name: string;
  status: string;
  created_at: string;
  documents?: { count: number }[];
  analyses?: { total_score: string }[];
}

interface Document {
  id: string;
  project_id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  created_at: string;
}

interface Analysis {
  id: string;
  project_id: string;
  document_id: string;
  scientific_score: string;
  division_score: string;
  accuracy_score: string;
  innovation_score: string;
  total_score: string;
  analysis_content: string;
  suggestions: string;
  created_at: string;
  projects?: { name: string; group_name: string };
  documents?: { file_name: string };
}

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  // 新建项目表单
  const [newProject, setNewProject] = useState({
    name: "",
    group_name: "",
    description: "",
  });
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  // 文件上传
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  // 详情弹窗
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedAnalysis, setSelectedAnalysis] = useState<Analysis | null>(null);

  // 加载项目列表
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      const data = await res.json();
      if (data.projects) {
        setProjects(data.projects);
      }
    } catch (error) {
      console.error("加载项目失败:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 加载分析结果
  const fetchAnalyses = useCallback(async () => {
    try {
      const res = await fetch("/api/analyze");
      const data = await res.json();
      if (data.analyses) {
        setAnalyses(data.analyses);
      }
    } catch (error) {
      console.error("加载分析结果失败:", error);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
    fetchAnalyses();
  }, [fetchProjects, fetchAnalyses]);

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

  // 创建项目
  const createProject = async () => {
    if (!newProject.name || !newProject.group_name) {
      alert("请填写项目名称和小组名称");
      return;
    }

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProject),
      });
      const data = await res.json();
      if (data.project) {
        setCreateDialogOpen(false);
        setNewProject({ name: "", group_name: "", description: "" });
        fetchProjects();
      }
    } catch (error) {
      console.error("创建项目失败:", error);
    }
  };

  // 删除项目
  const deleteProject = async (id: string) => {
    try {
      await fetch(`/api/projects?id=${id}`, { method: "DELETE" });
      fetchProjects();
      if (selectedProject?.id === id) {
        setSelectedProject(null);
        setDocuments([]);
      }
    } catch (error) {
      console.error("删除项目失败:", error);
    }
  };

  // 上传文件
  const uploadDocument = async () => {
    if (!uploadFile || !selectedProject) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("projectId", selectedProject.id);

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setUploadFile(null);
        fetchDocuments(selectedProject.id);
        fetchProjects();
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
  const analyzeDocument = async (documentId: string) => {
    if (!selectedProject) return;

    setAnalyzing(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProject.id,
          documentId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchProjects();
        fetchAnalyses();
        fetchDocuments(selectedProject.id);
      } else {
        alert(data.error || "分析失败");
      }
    } catch (error) {
      console.error("分析失败:", error);
      alert("分析失败");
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
        fetchProjects();
      }
    } catch (error) {
      console.error("删除文档失败:", error);
    }
  };

  // 选择项目
  const selectProject = (project: Project) => {
    setSelectedProject(project);
    fetchDocuments(project.id);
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

  // 获取状态颜色
  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary";
      case "analyzing":
        return "default";
      case "completed":
        return "default";
      default:
        return "secondary";
    }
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
    if (score >= 90) return "text-emerald-600";
    if (score >= 80) return "text-green-600";
    if (score >= 70) return "text-yellow-600";
    if (score >= 60) return "text-orange-600";
    return "text-red-600";
  };

  return (
    <div className="min-h-screen bg-gradient-mesh">
      {/* 装饰性背景 */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-200/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-200/20 rounded-full blur-3xl animate-float delay-500" />
        <div className="absolute top-1/3 right-1/3 w-64 h-64 bg-green-200/20 rounded-full blur-3xl animate-float delay-300" />
      </div>

      {/* 头部 */}
      <header className="sticky top-0 z-50 glass border-b border-emerald-100/50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 animate-fade-in-up">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-xl blur-lg opacity-50 animate-pulse" />
                <div className="relative bg-gradient-to-br from-emerald-500 to-teal-500 p-2.5 rounded-xl shadow-lg">
                  <BarChart3 className="h-7 w-7 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-700 bg-clip-text text-transparent">
                  智能项目评审系统
                </h1>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  AI 驱动的多维度文档分析
                </p>
              </div>
            </div>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="btn-ripple bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg hover:shadow-emerald-500/25 transition-all duration-300 hover:scale-105">
                  <Plus className="h-4 w-4 mr-2" />
                  新建项目
                </Button>
              </DialogTrigger>
              <DialogContent className="glass animate-scale-in">
                <DialogHeader>
                  <DialogTitle className="text-xl bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                    新建项目
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-emerald-700">项目名称</Label>
                    <Input
                      id="name"
                      value={newProject.name}
                      onChange={(e) =>
                        setNewProject({ ...newProject, name: e.target.value })
                      }
                      placeholder="请输入项目名称"
                      className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="group" className="text-emerald-700">小组名称</Label>
                    <Input
                      id="group"
                      value={newProject.group_name}
                      onChange={(e) =>
                        setNewProject({
                          ...newProject,
                          group_name: e.target.value,
                        })
                      }
                      placeholder="请输入小组名称"
                      className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="desc" className="text-emerald-700">项目描述</Label>
                    <Textarea
                      id="desc"
                      value={newProject.description}
                      onChange={(e) =>
                        setNewProject({
                          ...newProject,
                          description: e.target.value,
                        })
                      }
                      placeholder="请输入项目描述（可选）"
                      className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    onClick={createProject}
                    className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600"
                  >
                    创建
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* 统计卡片 */}
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[
            { icon: FolderOpen, label: "项目总数", value: projects.length, color: "from-blue-400 to-cyan-400" },
            { icon: FileText, label: "文档数量", value: documents.length, color: "from-purple-400 to-pink-400" },
            { icon: CheckCircle2, label: "已完成分析", value: analyses.length, color: "from-emerald-400 to-teal-400" },
            { icon: Award, label: "平均分数", value: analyses.length > 0 ? (analyses.reduce((sum, a) => sum + parseFloat(a.total_score), 0) / analyses.length).toFixed(1) : "-", color: "from-orange-400 to-red-400" },
          ].map((stat, index) => (
            <Card 
              key={stat.label}
              className={`card-gradient hover-lift animate-fade-in-up border-0 shadow-lg`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardContent className="pt-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl bg-gradient-to-br ${stat.color} shadow-lg`}>
                    <stat.icon className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 主内容 */}
        <Tabs defaultValue="projects" className="space-y-4">
          <TabsList className="glass grid w-full grid-cols-2 max-w-md mx-auto">
            <TabsTrigger 
              value="projects"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500 data-[state=active]:to-teal-500 data-[state=active]:text-white transition-all duration-300"
            >
              <FolderOpen className="h-4 w-4 mr-2" />
              项目管理
            </TabsTrigger>
            <TabsTrigger 
              value="scores"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500 data-[state=active]:to-teal-500 data-[state=active]:text-white transition-all duration-300"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              评分排行
            </TabsTrigger>
          </TabsList>

          {/* 项目管理 */}
          <TabsContent value="projects" className="space-y-4 animate-fade-in-up">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* 项目列表 */}
              <Card className="lg:col-span-1 card-gradient shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FolderOpen className="h-5 w-5 text-emerald-600" />
                    项目列表
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
                    </div>
                  ) : projects.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <FolderOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>暂无项目，请先创建</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {projects.map((project, index) => (
                        <div
                          key={project.id}
                          className={`p-3 rounded-xl cursor-pointer transition-all duration-300 animate-slide-in-right card-shine ${
                            selectedProject?.id === project.id
                              ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30"
                              : "bg-white/50 hover:bg-white/80 border border-emerald-100/50 hover:border-emerald-200 hover:shadow-md"
                          }`}
                          style={{ animationDelay: `${index * 50}ms` }}
                          onClick={() => selectProject(project)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate flex items-center gap-2">
                                {project.name}
                                <Badge
                                  variant={selectedProject?.id === project.id ? "secondary" : "outline"}
                                  className={`text-xs ${
                                    selectedProject?.id === project.id 
                                      ? "bg-white/20 text-white border-white/30" 
                                      : "border-emerald-200 text-emerald-700"
                                  }`}
                                >
                                  {getStatusIcon(project.status)}
                                  <span className="ml-1">
                                    {project.status === "pending"
                                      ? "待分析"
                                      : project.status === "analyzing"
                                      ? "分析中"
                                      : "已完成"}
                                  </span>
                                </Badge>
                              </div>
                              <div className={`flex items-center gap-2 mt-1 text-sm ${
                                selectedProject?.id === project.id ? "text-white/80" : "text-muted-foreground"
                              }`}>
                                <Users className="h-3 w-3" />
                                {project.group_name}
                              </div>
                            </div>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className={`h-7 w-7 hover-scale ${
                                    selectedProject?.id === project.id 
                                      ? "text-white hover:bg-white/20" 
                                      : "text-red-400 hover:text-red-500 hover:bg-red-50"
                                  }`}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="glass animate-scale-in">
                                <AlertDialogHeader>
                                  <AlertDialogTitle>确认删除</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    确定要删除项目 &quot;{project.name}&quot; 吗？相关的文档和分析结果也会被删除。
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>取消</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteProject(project.id)}
                                    className="bg-red-500 hover:bg-red-600"
                                  >
                                    删除
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 项目详情 */}
              <Card className="lg:col-span-2 card-gradient shadow-lg border-0">
                {selectedProject ? (
                  <>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Zap className="h-5 w-5 text-emerald-600" />
                          {selectedProject.name}
                        </CardTitle>
                        <Badge variant="outline" className="border-emerald-200 text-emerald-700">
                          {selectedProject.group_name}
                        </Badge>
                      </div>
                      {selectedProject.description && (
                        <p className="text-sm text-muted-foreground mt-2">
                          {selectedProject.description}
                        </p>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* 文件上传 */}
                      <div className="border-2 border-dashed border-emerald-200 rounded-xl p-6 bg-gradient-to-br from-emerald-50/50 to-teal-50/50 hover:border-emerald-400 transition-colors duration-300">
                        <div className="flex items-center gap-4">
                          <Input
                            type="file"
                            accept=".pdf,.doc,.docx,.ppt,.pptx"
                            onChange={(e) =>
                              setUploadFile(e.target.files?.[0] || null)
                            }
                            className="flex-1 bg-white/50"
                          />
                          <Button
                            onClick={uploadDocument}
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
                          支持 PDF, DOC, DOCX, PPT, PPTX 格式，最大 50MB
                        </p>
                      </div>

                      {/* 文档列表 */}
                      <div>
                        <h4 className="font-medium mb-3 flex items-center gap-2 text-emerald-700">
                          <FileText className="h-4 w-4" />
                          已上传文档
                        </h4>
                        {documents.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-8 bg-white/30 rounded-xl">
                            暂无文档，请上传
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {documents.map((doc, index) => (
                              <div
                                key={doc.id}
                                className="flex items-center justify-between p-3 rounded-xl bg-white/50 border border-emerald-100/50 hover:bg-white/80 hover:shadow-md transition-all duration-300 animate-slide-in-right"
                                style={{ animationDelay: `${index * 50}ms` }}
                              >
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                  <span className="text-2xl">{getFileIcon(doc.file_type)}</span>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium truncate">{doc.file_name}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {formatFileSize(doc.file_size)} · {new Date(doc.created_at).toLocaleDateString()}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    size="sm"
                                    className="btn-ripple bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-md hover:shadow-emerald-500/20 transition-all duration-300 hover:scale-105"
                                    onClick={() => analyzeDocument(doc.id)}
                                    disabled={analyzing}
                                  >
                                    {analyzing ? (
                                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                    ) : (
                                      <Sparkles className="h-3 w-3 mr-1" />
                                    )}
                                    分析
                                  </Button>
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
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </>
                ) : (
                  <CardContent className="flex items-center justify-center py-16">
                    <div className="text-center text-muted-foreground">
                      <div className="relative inline-block">
                        <div className="absolute inset-0 bg-emerald-200 rounded-full blur-xl opacity-50 animate-pulse" />
                        <FileText className="h-16 w-16 mx-auto mb-4 text-emerald-300 relative" />
                      </div>
                      <p className="text-lg">请选择一个项目查看详情</p>
                    </div>
                  </CardContent>
                )}
              </Card>
            </div>
          </TabsContent>

          {/* 评分排行 */}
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
                    <Award className="h-16 w-16 mx-auto mb-4 opacity-30" />
                    <p>暂无分析结果</p>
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
                          className={`p-4 rounded-xl transition-all duration-300 animate-slide-in-right hover-lift ${
                            index < 3
                              ? "bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200/50 shadow-md"
                              : "bg-white/50 border border-emerald-100/50"
                          }`}
                          style={{ animationDelay: `${index * 50}ms` }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className={`text-3xl font-bold ${index < 3 ? "text-amber-500" : "text-muted-foreground"}`}>
                                #{index + 1}
                              </div>
                              <div>
                                <p className="font-medium">{analysis.projects?.name || "-"}</p>
                                <p className="text-sm text-muted-foreground">{analysis.projects?.group_name || "-"}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-6">
                              <div className="grid grid-cols-4 gap-3 text-center">
                                {[
                                  { label: "科学性", score: analysis.scientific_score },
                                  { label: "分工", score: analysis.division_score },
                                  { label: "准确性", score: analysis.accuracy_score },
                                  { label: "创新性", score: analysis.innovation_score },
                                ].map((item) => (
                                  <div key={item.label}>
                                    <p className="text-xs text-muted-foreground">{item.label}</p>
                                    <p className={`font-bold ${getScoreColor(parseFloat(item.score))}`}>
                                      {parseFloat(item.score).toFixed(1)}
                                    </p>
                                  </div>
                                ))}
                              </div>
                              <div className="text-center">
                                <p className="text-xs text-muted-foreground">总分</p>
                                <p className={`text-2xl font-bold ${getScoreColor(parseFloat(analysis.total_score))}`}>
                                  {parseFloat(analysis.total_score).toFixed(1)}
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover-scale"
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
      </div>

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
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50">
                  <Label className="text-muted-foreground">项目名称</Label>
                  <p className="font-medium text-emerald-700">
                    {selectedAnalysis.projects?.name}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50">
                  <Label className="text-muted-foreground">小组</Label>
                  <p className="font-medium text-emerald-700">
                    {selectedAnalysis.projects?.group_name}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50">
                <Label className="text-muted-foreground">总分</Label>
                <div className="flex items-center gap-4 mt-2">
                  <Progress
                    value={parseFloat(selectedAnalysis.total_score)}
                    className="flex-1 h-3"
                  />
                  <span className={`font-bold text-3xl ${getScoreColor(parseFloat(selectedAnalysis.total_score))}`}>
                    {parseFloat(selectedAnalysis.total_score).toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {[
                  {
                    label: "科学性",
                    score: selectedAnalysis.scientific_score,
                    icon: "🔬",
                  },
                  {
                    label: "分工合理性",
                    score: selectedAnalysis.division_score,
                    icon: "👥",
                  },
                  { label: "准确性", score: selectedAnalysis.accuracy_score, icon: "🎯" },
                  {
                    label: "创新性",
                    score: selectedAnalysis.innovation_score,
                    icon: "💡",
                  },
                ].map((item) => (
                  <Card key={item.label} className="card-gradient shadow-md hover-lift">
                    <CardContent className="pt-4 text-center">
                      <span className="text-2xl">{item.icon}</span>
                      <div className="text-sm text-muted-foreground mt-1">
                        {item.label}
                      </div>
                      <div className={`font-bold text-xl mt-1 ${getScoreColor(parseFloat(item.score))}`}>
                        {parseFloat(item.score).toFixed(1)}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-white/50 border border-emerald-100/50">
                <Label className="text-emerald-700 font-medium">详细分析</Label>
                <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
                  {selectedAnalysis.analysis_content}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200/50">
                <Label className="text-blue-700 font-medium">改进建议</Label>
                <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
                  {selectedAnalysis.suggestions}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
