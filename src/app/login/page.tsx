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
  Sparkles,
  Loader2,
  User,
  Phone,
  Shield,
  Lock,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

type Role = "admin" | "teacher" | "student";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<Role>("teacher");
  const [activeRoute, setActiveRoute] = useState<"A" | "B" | "C">("A");
  const [adminForm, setAdminForm] = useState({ name: "", password: "" });
  const [teacherForm, setTeacherForm] = useState({ name: "", password: "" });
  const [studentForm, setStudentForm] = useState({
    name: "",
    phone: "",
    groupName: "",
    password: "",
  });

  const handleLogin = async () => {
    let payload: { role: Role; name: string; password: string; phone?: string; groupName?: string; route?: string } | null = null;

    if (activeTab === "admin") {
      if (!adminForm.name.trim() || !adminForm.password.trim()) {
        alert("请输入用户名和密码");
        return;
      }
      payload = { role: "admin", name: adminForm.name.trim(), password: adminForm.password, route: "A" };
    } else if (activeTab === "teacher") {
      if (!teacherForm.name.trim() || !teacherForm.password.trim()) {
        alert("请输入姓名和密码");
        return;
      }
      payload = { role: "teacher", name: teacherForm.name.trim(), password: teacherForm.password, route: activeRoute };
    } else {
      if (
        !studentForm.name.trim() ||
        !studentForm.phone.trim() ||
        !studentForm.password.trim()
      ) {
        alert("请填写完整信息");
        return;
      }
      payload = {
        role: "student",
        name: studentForm.name.trim(),
        password: studentForm.password,
        phone: studentForm.phone.trim(),
        groupName: studentForm.groupName.trim() || undefined,
        route: activeRoute,
      };
    }

    setLoading(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await res.json();

      if (data.success) {
        localStorage.setItem("user", JSON.stringify(data.user));
        router.push("/");
      } else {
        alert(data.error || "登录失败");
      }
    } catch (error) {
      console.error("登录失败:", error);
      if (error instanceof Error) {
        if (error.name === "AbortError") {
          alert("请求超时，请检查网络连接后重试");
        } else if (error.message.includes("Failed to fetch")) {
          alert("网络连接失败，请检查网络后重试");
        } else {
          alert(error.message || "登录失败，请重试");
        }
      } else {
        alert("登录失败，请重试");
      }
    } finally {
      setLoading(false);
    }
  };

  const tabs: { value: Role; label: string; icon: typeof User }[] = [
    { value: "admin", label: "管理员", icon: Shield },
    { value: "teacher", label: "教师", icon: User },
    { value: "student", label: "学生", icon: Users },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300">
      {/* 主题切换按钮 */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      {/* 装饰性背景 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-200/30 dark:bg-emerald-500/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-200/30 dark:bg-teal-500/10 rounded-full blur-3xl animate-float delay-500" />
        <div className="absolute top-1/3 right-1/3 w-64 h-64 bg-green-200/30 dark:bg-green-500/10 rounded-full blur-3xl animate-float delay-300" />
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
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-700 dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-400 bg-clip-text text-transparent">
            智能项目评审系统
          </h1>
          <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-2 flex items-center justify-center gap-1">
            <Sparkles className="h-3 w-3" />
            AI 驱动的多维度文档分析
          </p>
        </div>

        {/* 登录卡片 */}
        <Card className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm shadow-2xl border border-emerald-100 dark:border-gray-700 animate-scale-in overflow-hidden">
          <CardHeader className="pb-3 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-gray-800 dark:to-gray-800 border-b border-emerald-100 dark:border-gray-700">
            <CardTitle className="text-center text-lg text-emerald-800 dark:text-gray-200">选择登录身份</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 bg-gradient-to-b from-emerald-50/60 to-white/0 dark:from-gray-800 dark:to-gray-800">
            {/* 自定义滑动切换按钮 */}
            <div className="relative mb-6 bg-emerald-100/60 dark:bg-gray-700/70 rounded-lg p-1.5">
              {/* 绿色滑动滑框 */}
              <div
                className="absolute top-1.5 bottom-1.5 left-1.5 w-[calc(33.333%-4px)] bg-gradient-to-r from-emerald-500 to-teal-500 rounded-md shadow-md transition-transform duration-300 ease-out z-20"
                style={{
                  transform:
                    activeTab === "teacher"
                      ? "translateX(calc(100% + 2px))"
                      : activeTab === "student"
                      ? "translateX(calc(200% + 4px))"
                      : "translateX(0)",
                }}
              />

              {/* 按钮容器 */}
              <div className="relative flex rounded-md z-30">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.value}
                      onClick={() => setActiveTab(tab.value)}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 transition-all duration-300 ${
                        activeTab === tab.value
                          ? "text-white font-bold"
                          : "text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white font-medium"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="text-sm whitespace-nowrap">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 路线选择（仅教师和学生需要选择） */}
            {activeTab !== "admin" && (
            <div className="relative mb-4 bg-blue-50/60 dark:bg-gray-700/70 rounded-lg p-1.5">
              <Label className="block text-xs text-gray-500 dark:text-gray-400 mb-1.5 pl-1">选择路线</Label>
              {/* 路线滑块 */}
              <div
                className="absolute bottom-1.5 left-1.5 w-[calc(33.333%-4px)] bg-gradient-to-r from-blue-500 to-cyan-500 rounded-md shadow-md transition-transform duration-300 ease-out z-10"
                style={{
                  top: "26px",
                  transform:
                    activeRoute === "B"
                      ? "translateX(calc(100% + 2px))"
                      : activeRoute === "C"
                      ? "translateX(calc(200% + 4px))"
                      : "translateX(0)",
                }}
              />
              <div className="relative flex rounded-md z-20">
                <button
                  onClick={() => setActiveRoute("A")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 transition-all duration-300 ${
                    activeRoute === "A"
                      ? "text-white font-bold"
                      : "text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white font-medium"
                  }`}
                >
                  <span className="text-sm whitespace-nowrap">A 路线</span>
                </button>
                <button
                  onClick={() => setActiveRoute("B")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 transition-all duration-300 ${
                    activeRoute === "B"
                      ? "text-white font-bold"
                      : "text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white font-medium"
                  }`}
                >
                  <span className="text-sm whitespace-nowrap">B 路线</span>
                </button>
                <button
                  onClick={() => setActiveRoute("C")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 transition-all duration-300 ${
                    activeRoute === "C"
                      ? "text-white font-bold"
                      : "text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white font-medium"
                  }`}
                >
                  <span className="text-sm whitespace-nowrap">C 路线</span>
                </button>
              </div>
            </div>
            )}

            {/* 内容区域 */}
            <div className="relative overflow-hidden min-h-[280px]">
              {/* 管理员登录 */}
              <div
                className={`transition-all duration-300 ease-out ${
                  activeTab === "admin"
                    ? "opacity-100 translate-x-0"
                    : "opacity-0 -translate-x-4 absolute inset-0 pointer-events-none"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/30 dark:to-orange-900/30 border border-red-100 dark:border-red-800">
                    <Shield className="h-5 w-5 text-red-500 flex-shrink-0" />
                    <p className="text-sm text-red-700 dark:text-red-300">
                      管理员可以管理所有用户、设置密码、分配权限
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="adminName" className="text-gray-700 dark:text-gray-300 font-medium">
                      用户名
                    </Label>
                    <Input
                      id="adminName"
                      placeholder="请输入管理员用户名"
                      value={adminForm.name}
                      onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                      className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="adminPassword" className="text-gray-700 dark:text-gray-300 font-medium">
                      <Lock className="h-3 w-3 inline mr-1" />
                      密码
                    </Label>
                    <Input
                      id="adminPassword"
                      type="password"
                      placeholder="请输入密码"
                      value={adminForm.password}
                      onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                      className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-emerald-400 focus:ring-emerald-400"
                      onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                    />
                  </div>
                  <Button
                    onClick={handleLogin}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 shadow-lg transition-all duration-300"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Shield className="h-4 w-4 mr-2" />
                    )}
                    管理员登录
                  </Button>
                </div>
              </div>

              {/* 教师登录 */}
              <div
                className={`transition-all duration-300 ease-out ${
                  activeTab === "teacher"
                    ? "opacity-100 translate-x-0"
                    : "opacity-0 translate-x-4 absolute inset-0 pointer-events-none"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/30 dark:to-cyan-900/30 border border-blue-100 dark:border-blue-800">
                    <GraduationCap className="h-5 w-5 text-blue-500 flex-shrink-0" />
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      教师可以创建小组、管理学生、评论项目成果
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="teacherName" className="text-gray-700 dark:text-gray-300 font-medium">
                      姓名
                    </Label>
                    <Input
                      id="teacherName"
                      placeholder="请输入您的姓名"
                      value={teacherForm.name}
                      onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
                      className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="teacherPassword" className="text-gray-700 dark:text-gray-300 font-medium">
                      <Lock className="h-3 w-3 inline mr-1" />
                      密码
                    </Label>
                    <Input
                      id="teacherPassword"
                      type="password"
                      placeholder="请输入密码"
                      value={teacherForm.password}
                      onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })}
                      className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-emerald-400 focus:ring-emerald-400"
                      onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                    />
                  </div>
                  <Button
                    onClick={handleLogin}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg transition-all duration-300"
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
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/30 dark:to-pink-900/30 border border-purple-100 dark:border-purple-800">
                    <Users className="h-5 w-5 text-purple-500 flex-shrink-0" />
                    <p className="text-sm text-purple-700 dark:text-purple-300">
                      学生可以上传文档、查看分析结果、管理小组项目
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="studentName" className="text-gray-700 dark:text-gray-300 font-medium">
                      姓名
                    </Label>
                    <Input
                      id="studentName"
                      placeholder="请输入您的姓名"
                      value={studentForm.name}
                      onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                      className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-gray-700 dark:text-gray-300 font-medium">
                      <Phone className="h-3 w-3 inline mr-1" />
                      电话
                    </Label>
                    <Input
                      id="phone"
                      placeholder="请输入您的电话号码"
                      value={studentForm.phone}
                      onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })}
                      className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="groupName" className="text-gray-700 dark:text-gray-300 font-medium">
                      小组名称 <span className="text-gray-400 font-normal text-xs">(未绑定小组可不填)</span>
                    </Label>
                    <Input
                      id="groupName"
                      placeholder="未绑定小组可不填"
                      value={studentForm.groupName}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, groupName: e.target.value })
                      }
                      className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-emerald-400 focus:ring-emerald-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="studentPassword" className="text-gray-700 dark:text-gray-300 font-medium">
                      <Lock className="h-3 w-3 inline mr-1" />
                      密码
                    </Label>
                    <Input
                      id="studentPassword"
                      type="password"
                      placeholder="请输入密码"
                      value={studentForm.password}
                      onChange={(e) =>
                        setStudentForm({ ...studentForm, password: e.target.value })
                      }
                      className="border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:border-emerald-400 focus:ring-emerald-400"
                      onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                    />
                  </div>
                  <Button
                    onClick={handleLogin}
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg transition-all duration-300"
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

        <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-6">
          首次登录请联系管理员设置账户和密码
        </p>
      </div>
    </div>
  );
}
