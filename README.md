# 舆情分析系统 - Git 实践项目

## 项目简介

这是一个基于 Python 和 TypeScript 的舆情分析系统，采用 Monorepo 架构，包含后端 API、前端应用和共享包。

## 项目结构

```
.
├── apps/                    # 应用目录
│   ├── api/                # NestJS 后端 API
│   └── web/                # Next.js Web 应用
├── frontend/               # Next.js 前端项目
├── packages/               # 共享包
│   └── shared/            # 共享类型和工具
├── analysis/              # Python 分析模块
├── api/                   # Python API 服务
├── core/                  # 核心配置和数据库
├── scrapers/              # 爬虫模块
├── pnpm-workspace.yaml    # PNPM 工作区配置
└── requirements.txt       # Python 依赖
```

## Git 实践流程

### 1. 项目初始化

本项目通过以下步骤完成 Git 初始化和远程仓库配置：

```bash
# 检查当前 Git 状态
git status

# 查看本地 Git 配置
git config user.name
git config user.email

# 查看远程仓库
git remote -v
```

### 2. 更改远程仓库地址

将远程仓库从 `opinion-web.git` 更改为 `work.git`：

```bash
# 更改远程仓库 URL
git remote set-url origin https://github.com/zhirunli05-code/work.git

# 验证更改
git remote -v
```

### 3. 添加文件到暂存区

```bash
# 添加新的 monorepo 结构文件
git add apps/ frontend/ packages/ pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json

# 处理嵌入的 Git 仓库（frontend 目录）
git rm --cached -f frontend
# 删除 frontend 目录下的 .git 文件夹
Remove-Item -Recurse -Force frontend\.git
# 重新添加 frontend 目录
git add frontend/
```

### 4. 提交更改

```bash
# 创建提交
git commit -m "Add monorepo structure with apps, frontend, and shared packages"
```

### 5. 推送到远程仓库

```bash
# 推送到 master 分支并设置上游跟踪
git push -u origin master
```

### 6. 清理无关文件

识别并移除不应该提交的文件：

```bash
# 移除旧项目目录
git rm -r opinion-web/
git rm -r src/
git rm -r public/
git rm -r static/

# 移除根目录下的旧配置文件
git rm index.html vite.config.js package.json package-lock.json midnight_job.bat

# 更新 .gitignore 文件
# 添加忽略规则：.cursor/, *.mp3, *.bat 等

# 提交清理更改
git commit -m "Clean up: remove obsolete files and update .gitignore"

# 推送到远程仓库
git push
```

## Git 学习心得

### Git 常用命令总结

#### 1. 配置相关

```bash
# 查看配置
git config --list                    # 查看所有配置
git config user.name                 # 查看用户名
git config user.email                # 查看邮箱

# 设置配置
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

#### 2. 仓库操作

```bash
# 初始化仓库
git init                            # 在当前目录初始化 Git 仓库

# 克隆仓库
git clone <url>                     # 克隆远程仓库到本地

# 查看状态
git status                          # 查看工作区状态
git log                             # 查看提交历史
git log --oneline                   # 简洁查看提交历史
```

#### 3. 文件操作

```bash
# 添加文件到暂存区
git add <file>                      # 添加指定文件
git add .                           # 添加所有文件
git add *.js                        # 添加所有 .js 文件

# 移除文件
git rm <file>                       # 删除文件并暂存删除操作
git rm --cached <file>              # 从 Git 中移除但保留本地文件
git rm -r <directory>               # 递归删除目录
git rm -f <file>                    # 强制删除（已暂存的文件）

# 查看文件列表
git ls-files                        # 查看所有被 Git 跟踪的文件
```

#### 4. 提交操作

```bash
# 提交更改
git commit -m "commit message"      # 提交暂存区的更改
git commit -am "message"            # 添加并提交已跟踪文件的更改

# 修改提交
git commit --amend                  # 修改最后一次提交
```

#### 5. 远程仓库操作

```bash
# 查看远程仓库
git remote -v                       # 查看远程仓库地址

# 添加远程仓库
git remote add origin <url>         # 添加远程仓库

# 修改远程仓库
git remote set-url origin <url>     # 修改远程仓库地址

# 推送到远程仓库
git push                            # 推送到默认远程分支
git push origin master              # 推送到指定分支
git push -u origin master           # 推送并设置上游跟踪

# 拉取远程更改
git pull                            # 拉取并合并远程更改
git fetch                           # 仅拉取远程更改，不合并
```

#### 6. 分支操作

```bash
# 查看分支
git branch                          # 查看本地分支
git branch -a                       # 查看所有分支（包括远程）

# 创建分支
git branch <branch-name>            # 创建新分支

# 切换分支
git checkout <branch-name>          # 切换到指定分支
git checkout -b <branch-name>       # 创建并切换到新分支

# 合并分支
git merge <branch-name>             # 合并指定分支到当前分支

# 删除分支
git branch -d <branch-name>         # 删除本地分支
```

### 实践中的重要经验

#### 1. .gitignore 的重要性

`.gitignore` 文件用于指定 Git 应该忽略的文件和目录，避免将不必要的文件提交到仓库：

- **依赖目录**：`node_modules/`, `.venv/`, `__pycache__/`
- **构建产物**：`dist/`, `build/`
- **环境配置**：`.env`, `.env.local`
- **编辑器配置**：`.vscode/`, `.idea/`, `.cursor/`
- **系统文件**：`.DS_Store`
- **媒体文件**：`*.mp3`, `*.mp4`（大文件不适合放在 Git 中）

#### 2. 处理嵌入的 Git 仓库

当一个 Git 仓库中包含另一个 Git 仓库时，需要特殊处理：

```bash
# 方法1：移除嵌入仓库的 .git 目录
git rm --cached -f <directory>
Remove-Item -Recurse -Force <directory>\.git
git add <directory>/

# 方法2：使用 Git 子模块（推荐用于需要独立管理的情况）
git submodule add <url> <directory>
```

#### 3. 提交信息规范

良好的提交信息有助于团队协作和项目维护：

- **格式**：`<type>: <subject>`
- **类型**：
  - `feat`: 新功能
  - `fix`: 修复 bug
  - `docs`: 文档更新
  - `style`: 代码格式调整
  - `refactor`: 代码重构
  - `test`: 测试相关
  - `chore`: 构建/工具链更新

示例：
```bash
git commit -m "feat: add user authentication module"
git commit -m "fix: resolve login timeout issue"
git commit -m "docs: update README with installation guide"
```

#### 4. 常见问题解决

**问题1：误提交了敏感文件**
```bash
# 从 Git 历史中完全删除文件
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch <file>" \
  --prune-empty --tag-name-filter cat -- --all
```

**问题2：需要撤销最后一次提交**
```bash
git reset --soft HEAD~1    # 保留更改，撤销提交
git reset --hard HEAD~1    # 丢弃更改，撤销提交
```

**问题3：合并冲突**
```bash
# 查看冲突文件
git status

# 手动解决冲突后
git add <resolved-file>
git commit -m "resolve merge conflict"
```

### 最佳实践建议

1. **频繁提交**：小步快跑，每完成一个小功能就提交
2. **清晰的提交信息**：让他人（和未来的自己）能快速理解每次提交的目的
3. **使用分支**：不要直接在 master/main 分支上开发
4. **定期推送**：避免本地代码丢失
5. **代码审查**：通过 Pull Request 进行代码审查
6. **保持仓库整洁**：定期清理无用的分支和文件

## 安装与使用

### Python 环境

```bash
# 创建虚拟环境
python -m venv .venv

# 激活虚拟环境（Windows）
.venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt
```

### Node.js 环境

```bash
# 安装 pnpm（如果未安装）
npm install -g pnpm

# 安装依赖
pnpm install

# 运行开发服务器
pnpm dev
```

## 项目成果

通过本次 Git 实践，完成了以下工作：

1. ✅ 成功配置本地 Git 身份
2. ✅ 将项目提交到新的远程仓库
3. ✅ 清理了无关文件，优化了项目结构
4. ✅ 配置了完善的 .gitignore 规则
5. ✅ 掌握了 Git 常用命令和最佳实践

## 参考资料

- [Git 官方文档](https://git-scm.com/doc)
- [GitHub 使用指南](https://docs.github.com/)
- [Pro Git 中文版](https://git-scm.com/book/zh/v2)

---

**作者**: lzr-g  
**邮箱**: zhirunli05@gmail.com  
**仓库**: https://github.com/zhirunli05-code/work.git



