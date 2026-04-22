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

  return (
    <div className="min-h-screen bg-background">
      {/* 头部 */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BarChart3 className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">智能项目评审系统</h1>
                <p className="text-sm text-muted-foreground">
                  自动分析文档并生成多维度评分
                </p>
              </div>
            </div>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  新建项目
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>新建项目</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">项目名称</Label>
                    <Input
                      id="name"
                      value={newProject.name}
                      onChange={(e) =>
                        setNewProject({ ...newProject, name: e.target.value })
                      }
                      placeholder="请输入项目名称"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="group">小组名称</Label>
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
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="desc">项目描述</Label>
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
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={createProject}>创建</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* 主内容 */}
      <main className="container mx-auto px-4 py-6">
        <Tabs defaultValue="projects" className="space-y-4">
          <TabsList>
            <TabsTrigger value="projects">
              <FolderOpen className="h-4 w-4 mr-2" />
              项目管理
            </TabsTrigger>
            <TabsTrigger value="scores">
              <BarChart3 className="h-4 w-4 mr-2" />
              评分排行
            </TabsTrigger>
          </TabsList>

          {/* 项目管理 */}
          <TabsContent value="projects" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* 项目列表 */}
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="text-lg">项目列表</CardTitle>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  ) : projects.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      暂无项目，请先创建
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {projects.map((project) => (
                        <div
                          key={project.id}
                          className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                            selectedProject?.id === project.id
                              ? "bg-primary/10 border-primary"
                              : "hover:bg-muted"
                          }`}
                          onClick={() => selectProject(project)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">
                                {project.name}
                              </div>
                              <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                                <Users className="h-3 w-3" />
                                {project.group_name}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={getStatusColor(project.status) as "default" | "secondary"}
                                className="text-xs"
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
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Trash2 className="h-3 w-3 text-destructive" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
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

              {/* 项目详情 */}
              <Card className="lg:col-span-2">
                {selectedProject ? (
                  <>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">
                          {selectedProject.name}
                        </CardTitle>
                        <Badge variant="outline">
                          {selectedProject.group_name}
                        </Badge>
                      </div>
                      {selectedProject.description && (
                        <p className="text-sm text-muted-foreground">
                          {selectedProject.description}
                        </p>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* 文件上传 */}
                      <div className="border-2 border-dashed rounded-lg p-4">
                        <div className="flex items-center gap-4">
                          <Input
                            type="file"
                            accept=".pdf,.doc,.docx,.ppt,.pptx"
                            onChange={(e) =>
                              setUploadFile(e.target.files?.[0] || null)
                            }
                            className="flex-1"
                          />
                          <Button
                            onClick={uploadDocument}
                            disabled={!uploadFile || uploading}
                          >
                            {uploading ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <Upload className="h-4 w-4 mr-2" />
                            )}
                            上传
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          支持 PDF, DOC, DOCX, PPT, PPTX 格式，最大 50MB
                        </p>
                      </div>

                      {/* 文档列表 */}
                      <div>
                        <h4 className="font-medium mb-2">已上传文档</h4>
                        {documents.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            暂无文档
                          </p>
                        ) : (
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>文件名</TableHead>
                                <TableHead>大小</TableHead>
                                <TableHead>上传时间</TableHead>
                                <TableHead className="text-right">操作</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {documents.map((doc) => (
                                <TableRow key={doc.id}>
                                  <TableCell>
                                    <div className="flex items-center gap-2">
                                      <span>{getFileIcon(doc.file_type)}</span>
                                      <span className="truncate max-w-[200px]">
                                        {doc.file_name}
                                      </span>
                                    </div>
                                  </TableCell>
                                  <TableCell>{formatFileSize(doc.file_size)}</TableCell>
                                  <TableCell>
                                    {new Date(doc.created_at).toLocaleDateString()}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Button
                                      size="sm"
                                      variant="default"
                                      className="mr-2"
                                      onClick={() => analyzeDocument(doc.id)}
                                      disabled={analyzing}
                                    >
                                      {analyzing ? (
                                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                      ) : (
                                        <BarChart3 className="h-3 w-3 mr-1" />
                                      )}
                                      分析
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => deleteDocument(doc.id)}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        )}
                      </div>
                    </CardContent>
                  </>
                ) : (
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>请选择一个项目查看详情</p>
                    </div>
                  </CardContent>
                )}
              </Card>
            </div>
          </TabsContent>

          {/* 评分排行 */}
          <TabsContent value="scores">
            <Card>
              <CardHeader>
                <CardTitle>评分排行</CardTitle>
              </CardHeader>
              <CardContent>
                {analyses.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    暂无分析结果
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>排名</TableHead>
                        <TableHead>项目名称</TableHead>
                        <TableHead>小组</TableHead>
                        <TableHead className="text-center">总分</TableHead>
                        <TableHead className="text-center">科学性</TableHead>
                        <TableHead className="text-center">分工合理性</TableHead>
                        <TableHead className="text-center">准确性</TableHead>
                        <TableHead className="text-center">创新性</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analyses
                        .sort(
                          (a, b) =>
                            parseFloat(b.total_score) - parseFloat(a.total_score)
                        )
                        .map((analysis, index) => (
                          <TableRow key={analysis.id}>
                            <TableCell>
                              <span
                                className={`font-bold ${
                                  index < 3 ? "text-primary" : ""
                                }`}
                              >
                                #{index + 1}
                              </span>
                            </TableCell>
                            <TableCell>
                              {analysis.projects?.name || "-"}
                            </TableCell>
                            <TableCell>
                              {analysis.projects?.group_name || "-"}
                            </TableCell>
                            <TableCell className="text-center">
                              <span className="font-bold text-lg">
                                {parseFloat(analysis.total_score).toFixed(1)}
                              </span>
                            </TableCell>
                            <TableCell className="text-center">
                              {parseFloat(analysis.scientific_score).toFixed(1)}
                            </TableCell>
                            <TableCell className="text-center">
                              {parseFloat(analysis.division_score).toFixed(1)}
                            </TableCell>
                            <TableCell className="text-center">
                              {parseFloat(analysis.accuracy_score).toFixed(1)}
                            </TableCell>
                            <TableCell className="text-center">
                              {parseFloat(analysis.innovation_score).toFixed(1)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => viewAnalysisDetail(analysis)}
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                详情
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* 分析详情弹窗 */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>分析详情</DialogTitle>
          </DialogHeader>
          {selectedAnalysis && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">项目名称</Label>
                  <p className="font-medium">
                    {selectedAnalysis.projects?.name}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">小组</Label>
                  <p className="font-medium">
                    {selectedAnalysis.projects?.group_name}
                  </p>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">总分</Label>
                <div className="flex items-center gap-4 mt-2">
                  <Progress
                    value={parseFloat(selectedAnalysis.total_score)}
                    className="flex-1"
                  />
                  <span className="font-bold text-2xl">
                    {parseFloat(selectedAnalysis.total_score).toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4">
                {[
                  {
                    label: "科学性",
                    score: selectedAnalysis.scientific_score,
                  },
                  {
                    label: "分工合理性",
                    score: selectedAnalysis.division_score,
                  },
                  { label: "准确性", score: selectedAnalysis.accuracy_score },
                  {
                    label: "创新性",
                    score: selectedAnalysis.innovation_score,
                  },
                ].map((item) => (
                  <Card key={item.label}>
                    <CardContent className="pt-4">
                      <div className="text-center">
                        <div className="text-sm text-muted-foreground">
                          {item.label}
                        </div>
                        <div className="font-bold text-xl mt-1">
                          {parseFloat(item.score).toFixed(1)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div>
                <Label className="text-muted-foreground">详细分析</Label>
                <div className="mt-2 p-4 bg-muted rounded-lg whitespace-pre-wrap">
                  {selectedAnalysis.analysis_content}
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">改进建议</Label>
                <div className="mt-2 p-4 bg-muted rounded-lg whitespace-pre-wrap">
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
