# 项目上下文

## 项目概述

智能项目评审系统 - 自动分析文档并生成多维度评分。支持上传PPTX、PPT、PDF、DOCX、DOC等文档，自动分析项目的科学性、小组分工、准确性、创新性等维度并打分。

### 版本技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **Database**: Supabase (PostgreSQL)
- **Storage**: S3 对象存储
- **AI**: coze-coding-dev-sdk (LLM)

## 目录结构

```
├── public/                 # 静态资源
├── scripts/                # 构建与启动脚本
├── src/
│   ├── app/                # 页面路由与布局
│   │   ├── api/            # API 路由
│   │   │   ├── auth/       # 登录认证接口
│   │   │   ├── groups/     # 小组管理接口
│   │   │   ├── projects/   # 项目管理接口
│   │   │   ├── documents/  # 文档管理接口
│   │   │   │   └── upload/ # 文件上传接口
│   │   │   ├── analyze/    # 分析接口
│   │   │   ├── comments/   # 评论接口
│   │   │   ├── likes/      # 点赞接口
│   │   │   └── avatar/     # 头像接口
│   │   ├── login/          # 登录页面
│   │   ├── layout.tsx      # 根布局
│   │   └── page.tsx        # 主页面
│   ├── components/ui/      # Shadcn UI 组件库
│   ├── hooks/              # 自定义 Hooks
│   ├── lib/                # 工具库
│   └── storage/            # 数据库相关
│       └── database/       # Supabase 客户端和Schema
├── next.config.ts          # Next.js 配置
├── package.json            # 项目依赖管理
└── tsconfig.json           # TypeScript 配置
```

## 功能模块

### 1. 用户认证
- 管理员登录（用户名 + 密码）
- 教师登录（姓名 + 密码）
- 学生登录（姓名、电话、小组名 + 密码）
- 路线选择（A/B/C），教师和学生按路线数据隔离
- 密码使用 SHA-256 加密存储
- 默认管理员账户：admin / admin123（首次登录自动创建）
- 会话管理（localStorage）

### 2. 小组管理（教师）
- 创建/删除小组
- 查看小组成员
- 管理小组信息

### 3. 用户管理（管理员）
- 创建教师/学生账户
- 设置用户密码
- 修改用户密码
- 删除用户
- 分配学生到小组

### 4. 项目管理
- 创建/删除项目
- 项目状态管理（待分析、分析中、已完成）
- 项目列表展示

### 5. 文档管理
- 支持 PDF, DOC, DOCX, PPT, PPTX 格式
- 文件上传到对象存储
- 文档与项目关联

### 6. 智能分析
- 八维度评分：研究背景与意义(15分)、研究目的(10分)、研究方法与内容(15分)、可行性分析(10分)、研究计划与分工(10分)、预期成果(15分)、创新性(15分)、AI额外评估维度(15分)
- 自动识别文档类型（研究方案/研究报告），使用对应评估量表
- 自动生成总分（满分100分，各维度得分之和）
- 详细分析内容和改进建议

### 7. 教师评论
- 对项目成果进行评论
- 提供反馈建议
- 显示评论者头像和名称

### 8. 点赞功能
- 跨组点赞（学生和教师均可点赞其他组的作品）
- 点赞/取消点赞切换
- 显示点赞人头像和名称
- 点赞计数

### 9. 用户头像
- 上传个人头像（JPG/PNG/GIF/WebP，最大5MB）
- 头像存储到 S3 对象存储
- 通过 presigned URL 访问头像
- 设置弹窗中可更改头像

### 10. 私信系统
- 管理员/教师可向学生发送私信
- 学生可向管理员/教师发送私信
- 右上角信封图标显示未读数量
- 点击信封可查看收件箱或发送消息
- 打开收件箱自动标记已读
- 30秒轮询刷新未读数量

### 11. 评分排行
- 按总分排序展示
- 查看详细分析报告

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| /api/auth | POST | 登录验证（支持管理员、教师、学生） |
| /api/auth | GET | 获取用户信息 |
| /api/users | GET | 获取用户列表（管理员） |
| /api/users | POST | 创建用户（管理员） |
| /api/users | PUT | 更新用户密码（管理员） |
| /api/users | DELETE | 删除用户（管理员） |
| /api/groups | GET | 获取小组列表 |
| /api/groups | POST | 创建小组 |
| /api/groups | PUT | 更新小组 |
| /api/groups | DELETE | 删除小组 |
| /api/projects | GET | 获取项目列表 |
| /api/projects | POST | 创建项目 |
| /api/projects | PUT | 更新项目 |
| /api/projects | DELETE | 删除项目 |
| /api/documents | GET | 获取文档列表 |
| /api/documents | DELETE | 删除文档 |
| /api/documents/upload | POST | 上传文档 |
| /api/analyze | GET | 获取分析结果 |
| /api/analyze | POST | 执行分析 |
| /api/comments | GET | 获取评论列表 |
| /api/comments | POST | 创建评论 |
| /api/comments | DELETE | 删除评论 |
| /api/likes | GET | 获取点赞列表 |
| /api/likes | POST | 点赞/取消点赞 |
| /api/avatar | POST | 上传头像 |
| /api/avatar | GET | 获取头像签名URL |
| /api/avatar/batch | POST | 批量获取头像签名URL |
| /api/messages | GET | 获取私信列表（收件箱/已发送/未读数量） |
| /api/messages | POST | 发送私信 |
| /api/messages | PUT | 标记私信已读 |
| /api/messages | DELETE | 删除私信 |

## 包管理规范

**仅允许使用 pnpm** 作为包管理器，**严禁使用 npm 或 yarn**。
**常用命令**：
- 安装依赖：`pnpm add <package>`
- 安装开发依赖：`pnpm add -D <package>`
- 安装所有依赖：`pnpm install`
- 移除依赖：`pnpm remove <package>`

## 开发规范

### 编码规范

- 默认按 TypeScript `strict` 心智写代码；优先复用当前作用域已声明的变量、函数、类型和导入，禁止引用未声明标识符或拼错变量名。
- 禁止隐式 `any` 和 `as any`；函数参数、返回值、解构项、事件对象、`catch` 错误在使用前应有明确类型或先完成类型收窄，并清理未使用的变量和导入。

### next.config 配置规范

- 配置的路径不要写死绝对路径，必须使用 path.resolve(__dirname, ...)、import.meta.dirname 或 process.cwd() 动态拼接。

### Hydration 问题防范

1. 严禁在 JSX 渲染逻辑中直接使用 typeof window、Date.now()、Math.random() 等动态数据。**必须使用 'use client' 并配合 useEffect + useState 确保动态内容仅在客户端挂载后渲染**；同时严禁非法 HTML 嵌套（如 <p> 嵌套 <div>）。
2. **禁止使用 head 标签**，优先使用 metadata，详见文档：https://nextjs.org/docs/app/api-reference/functions/generate-metadata
   1. 三方 CSS、字体等资源可在 `globals.css` 中顶部通过 `@import` 引入或使用 next/font
   2. preload, preconnect, dns-prefetch 通过 ReactDOM 的 preload、preconnect、dns-prefetch 方法引入
   3. json-ld 可阅读 https://nextjs.org/docs/app/guides/json-ld

## UI 设计与组件规范 (UI & Styling Standards)

- 模板默认预装核心组件库 `shadcn/ui`，位于`src/components/ui/`目录下
- Next.js 项目**必须默认**采用 shadcn/ui 组件、风格和规范，**除非用户指定用其他的组件和规范。**

## 数据库 Schema

### users 表
- id: UUID 主键
- name: 姓名
- role: 角色 (teacher/student)
- phone: 电话（学生）
- group_id: 所属小组（学生）
- route: 路线 (A/B/C)
- avatar_url: 头像（S3 key）
- created_at: 创建时间

### groups 表
- id: UUID 主键
- name: 小组名称
- description: 小组描述
- created_by: 创建者（教师）
- route: 路线 (A/B/C)
- created_at: 创建时间

### projects 表
- id: UUID 主键
- name: 项目名称
- description: 项目描述
- group_id: 所属小组
- created_by: 创建者（学生）
- status: 状态 (pending/analyzing/completed)
- route: 路线 (A/B/C)
- created_at, updated_at: 时间戳

### documents 表
- id: UUID 主键
- project_id: 关联项目
- file_name: 文件名
- file_key: 对象存储key
- file_type: 文件类型
- file_size: 文件大小
- uploaded_by: 上传者
- created_at: 上传时间

### analyses 表
- id: UUID 主键
- project_id: 关联项目
- document_id: 关联文档
- background_score: 背景与意义评分(0-15)
- objective_score: 研究目的评分(0-10)
- method_score: 方法与内容评分(0-15)
- feasibility_score: 可行性评分(0-10)
- plan_score: 计划与分工评分(0-10)
- result_score: 预期成果评分(0-15)
- innovation_score: 创新性评分(0-15)
- extra_score: AI额外评估维度评分(0-15)
- total_score: 总分(0-100)
- analysis_content: 详细分析
- suggestions: 改进建议
- created_at: 分析时间
- (兼容旧字段: scientific_score, division_score, accuracy_score)

### comments 表
- id: UUID 主键
- project_id: 关联项目
- user_id: 评论者
- content: 评论内容
- created_at: 评论时间

### likes 表
- id: UUID 主键
- user_id: 点赞者
- project_id: 关联项目
- created_at: 点赞时间
- UNIQUE(user_id, project_id): 同一用户同一项目只能点赞一次

### messages 表
- id: UUID 主键
- sender_id: 发送者
- receiver_id: 接收者
- content: 消息内容
- is_read: 是否已读
- created_at: 发送时间
