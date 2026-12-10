# 智联人事 · HR 管理平台（hr-web-admin）

基于 Vue 3 + TypeScript + Vite 的人力资源后台管理系统，提供报表看板、员工、角色、部门、薪资与考勤管理能力。

## 功能模块

| 模块 | 说明 |
| --- | --- |
| 报表看板 | 人事概览 KPI、部门人数分布、部门人力成本对比、考勤月度汇总、考勤异常报表，支持按月份切换与部门筛选 |
| 员工管理 | 员工列表查询（编号/姓名/部门）、新增、编辑、删除（归档）、详情查看 |
| 角色管理 | 角色列表、新增、修改、删除、详情（含绑定人数） |
| 部门管理 | 部门列表、新增、修改、删除、详情（含指定月份薪资总额与考勤异常人数） |
| 薪资管理 | 薪资记录查询（员工编号/部门/月份/金额区间）、录入、更正、删除、详情（部门月度汇总） |
| 考勤管理 | 考勤记录查询（员工编号/部门/日期区间/状态）、录入、修改、删除、详情 |
| 通用能力 | 右上角一键刷新当前页面数据；操作成功/失败统一顶部提示 |

## 技术栈

- Vue 3（`<script setup>` + TypeScript）
- Vite 8、vue-router
- Element Plus（按需引入：日期选择器、下拉选择、消息提示）
- ECharts 6（封装 `BaseChart` 自适应容器尺寸）
- Sass（全局注入 `src/styles/variables.scss`，无需逐文件引入）
- dayjs

## 环境要求

- Node.js `^22.18.0` 或 `>=24.12.0`
- pnpm（推荐）

## 快速开始

```sh
# 安装依赖
pnpm install

# 启动开发服务（默认 5173，已开启 --host）
pnpm dev

# 类型检查并构建生产包
pnpm build

# 预览构建产物
pnpm preview

# 仅执行类型检查
pnpm type-check
```

> 若提示端口被占用或存在其他 Vite 进程，可先停止占用进程，或使用
> `pnpm dev --port 5174 --bypass-lock` 临时换端口启动。

## 接口与代理

所有接口通过 Vite 代理访问，前端统一使用同源 `/api` 前缀，无需处理跨域：

| 前缀 | 目标地址 | 说明 |
| --- | --- | --- |
| `/api/v1` | `http://192.168.2.203:8000` | 员工、角色、部门、薪资、考勤、报表接口 |
| `/api` | `http://127.0.0.1:8080`（重写去掉前缀） | 兼容旧接口，当前页面未使用 |

代理配置位于 [vite.config.ts](./vite.config.ts)，后端地址变更时修改 `server.proxy` 即可。

接口约定：

- 统一返回 `{ code, message, data }`，成功码兼容 `200` 与 `2000`。
- 请求封装在 `src/api/request.ts`：`requestFull<T>` 返回完整响应（用于需要根级元数据的接口），`request<T>` 仅返回 `data`。
- 接口非 2xx 时优先使用响应体 `detail`（FastAPI 风格，支持字符串或数组）作为错误提示，其次使用 `message`。

> 使用前请确认后端服务可访问，否则列表会显示「数据加载失败 / 请求失败」等提示。

## 目录结构

```text
src/
├─ api/                 # 接口封装（request、报表、员工、角色、部门、薪资、考勤）
├─ components/          # 通用组件（AppIcon、AppModal、BaseChart、布局组件）
├─ composables/         # 组合式函数（全局刷新 useRefresh、顶部提示 useErrorNotice）
├─ router/              # 路由配置
├─ styles/              # 全局样式与 Sass 变量
├─ views/               # 页面模块，每个模块一个文件夹
│  ├─ dashboard/        # 报表看板
│  ├─ employee/         # 员工管理
│  ├─ role/             # 角色管理
│  ├─ department/       # 部门管理
│  ├─ salary/           # 薪资管理
│  └─ attendance/       # 考勤管理
├─ App.vue              # 布局骨架与全局提示
└─ main.ts
```

## 使用说明

- **查询与分页**：列表页均为服务端分页，底部分页栏支持每页 10 / 20 / 50 条，展示「共 N 条」。
- **全局刷新**：点击右上角刷新按钮，会重新请求当前页面数据（看板保留当前月份与部门筛选）。
- **操作提示**：新增、编辑成功后在页面顶部居中显示「操作成功」；接口异常时展示后端返回的错误信息，2 秒后自动消失。
- **员工删除**：为归档语义，删除后员工出现在「离职」标签页。
- **薪资删除**：同一员工同一月份仅有一条记录时，后端不允许删除，会提示「该员工该月份只有一条记录，不满足删除条件」。
- **报表看板**：考勤月度汇总与异常报表的部门筛选默认为空（查询全部部门），选择部门后请求会携带 `dept_id`。

## 推荐 IDE 配置

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar)（关闭 Vetur）。

`.vue` 文件的类型检查由 `vue-tsc` 完成，编辑器中依赖 Volar 提供 TypeScript 语言服务。
