"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  GraduationCap,
  Users,
  BookOpen,
  Sparkles,
  Loader2,
  User,
  Phone,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"teacher" | "student">("teacher");
  const [teacherForm, setTeacherForm] = useState({ name: "" });
  const [studentForm, setStudentForm] = useState({
    name: "",
    phone: "",
    groupName: "",
  });

  const handleTeacherLogin = async () => {
    if (!teacherForm.name.trim()) {
      alert("请输入姓名");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "teacher",
          name: teacherForm.name.trim(),
        }),
      });

      const data = await res.json();
      if (data.success) {
        localStorage.setItem("user", JSON.stringify(data.user));
        router.push("/");
      } else {
        alert(data.error || "登录失败");
      }
    } catch (error) {
      console.error("登录失败:", error);
      alert("登录失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleStudentLogin = async () => {
    if (
      !studentForm.name.trim() ||
      !studentForm.phone.trim() ||
      !studentForm.groupName.trim()
    ) {
      alert("请填写完整信息");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "student",
          name: studentForm.name.trim(),
          phone: studentForm.phone.trim(),
          groupName: studentForm.groupName.trim(),
        }),
      });

      const data = await res.json();
      if (data.success) {
        localStorage.setItem("user", JSON.stringify(data.user));
        router.push("/");
      } else {
        alert(data.error || "登录失败");
      }
    } catch (error) {
      console.error("登录失败:", error);
      alert("登录失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-mesh flex items-center justify-center p-4 relative overflow-hidden">
      {/* 装饰性背景 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-200/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-200/20 rounded-full blur-3xl animate-float delay-500" />
        <div className="absolute top-1/3 right-1/3 w-64 h-64 bg-green-200/20 rounded-full blur-3xl animate-float delay-300" />
      </div>

      <div className="w-full max-w-md relative z-10 animate-fade-in-up">
        {/* Logo区域 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-2xl blur-lg opacity-50 animate-pulse" />
              <div className="relative bg-gradient-to-br from-emerald-500 to-teal-500 p-4 rounded-2xl shadow-lg">
                <GraduationCap className="h-10 w-10 text-white" />
              </div>
            </div>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-700 bg-clip-text text-transparent">
            智能项目评审系统
          </h1>
          <p className="text-sm text-muted-foreground mt-2 flex items-center justify-center gap-1">
            <Sparkles className="h-3 w-3" />
            AI 驱动的多维度文档分析
          </p>
        </div>

        {/* 登录卡片 */}
        <Card className="glass shadow-2xl border-0 animate-scale-in overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-center text-lg">选择登录身份</CardTitle>
          </CardHeader>
          <CardContent>
            {/* 自定义滑动切换按钮 */}
            <div className="relative mb-6">
              {/* 滑动背景指示器 */}
              <div
                className="absolute top-0 left-0 w-1/2 h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-lg shadow-lg transition-transform duration-300 ease-out"
                style={{
                  transform: activeTab === "student" ? "translateX(100%)" : "translateX(0)",
                }}
              />
              
              {/* 按钮容器 */}
              <div className="relative flex glass rounded-lg p-1">
                <button
                  onClick={() => setActiveTab("teacher")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md transition-colors duration-300 relative z-10 ${
                    activeTab === "teacher" ? "text-white" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <User className="h-4 w-4" />
                  <span className="font-medium">教师</span>
                </button>
                <button
                  onClick={() => setActiveTab("student")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-md transition-colors duration-300 relative z-10 ${
                    activeTab === "student" ? "text-white" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span className="font-medium">学生</span>
                </button>
              </div>
            </div>

            {/* 内容区域 */}
            <div className="relative overflow-hidden">
              {/* 教师登录 */}
              <div
                className={`transition-all duration-300 ease-out ${
                  activeTab === "teacher"
                    ? "opacity-100 translate-x-0"
                    : "opacity-0 -translate-x-4 absolute inset-0 pointer-events-none"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-100">
                    <BookOpen className="h-5 w-5 text-blue-500 flex-shrink-0" />
                    <p className="text-sm text-blue-700">
                      教师可以创建小组、管理学生、评论项目成果
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="teacherName" className="text-emerald-700">
                      姓名
                    </Label>
                    <Input
                      id="teacherName"
                      placeholder="请输入您的姓名"
                      value={teacherForm.name}
                      onChange={(e) =>
                        setTeacherForm({ name: e.target.value })
                      }
                      className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
                      onKeyDown={(e) => e.key === "Enter" && handleTeacherLogin()}
                    />
                  </div>
                  <Button
                    onClick={handleTeacherLogin}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg hover:shadow-emerald-500/25 transition-all duration-300 btn-ripple"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <GraduationCap className="h-4 w-4 mr-2" />
                    )}
                    教师登录
                  </Button>
                </div>
              </div>

              {/* 学生登录 */}
              <div
                className={`transition-all duration-300 ease-out ${
                  activeTab === "student"
                    ? "opacity-100 translate-x-0"
                    : "opacity-0 translate-x-4 absolute inset-0 pointer-events-none"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100">
                    <Users className="h-5 w-5 text-purple-500 flex-shrink-0" />
                    <p className="text-sm text-purple-700">
                      学生可以上传文档、查看分析结果、管理小组项目
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="studentName" className="text-emerald-700">
                      姓名
                    </Label>
                    <Input
                      id="studentName"
                      placeholder="请输入您的姓名"
                      value={studentForm.name}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, name: e.target.value })
                      }
                      className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-emerald-700">
                      <Phone className="h-3 w-3 inline mr-1" />
                      电话
                    </Label>
                    <Input
                      id="phone"
                      placeholder="请输入您的电话号码"
                      value={studentForm.phone}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, phone: e.target.value })
                      }
                      className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="groupName" className="text-emerald-700">
                      小组名称
                    </Label>
                    <Input
                      id="groupName"
                      placeholder="请输入您的小组名称"
                      value={studentForm.groupName}
                      onChange={(e) =>
                        setStudentForm({
                          ...studentForm,
                          groupName: e.target.value,
                        })
                      }
                      className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-400"
                      onKeyDown={(e) => e.key === "Enter" && handleStudentLogin()}
                    />
                  </div>
                  <Button
                    onClick={handleStudentLogin}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg hover:shadow-emerald-500/25 transition-all duration-300 btn-ripple"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Users className="h-4 w-4 mr-2" />
                    )}
                    学生登录
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          首次登录将自动创建账户
        </p>
      </div>
    </div>
  );
}
