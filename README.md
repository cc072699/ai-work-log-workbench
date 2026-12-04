# AI 工作记录与复盘工作台

记录工作事项、查看待办与统计，生成阶段复盘，并根据已有记录进行问答。

## 版本

主工程 bea66ab；个人实验版 b79f0c5；导入版 2ccadb3。

## 使用

从对应版本的根目录启动，先验证新增事项、完成状态和生成报告。需要 Base 汇总的版本，配置自有数据表。

本地启动：

```bash
npm ci
npm run dev
```

完整体验需要按工程配置接入相应的平台能力、数据源和应用权限。私有依赖按可访问的包源安装。

生产构建使用 `npm run build`。

## 配套目录

- [`variants/personal`](variants/personal)
- [`variants/base-import`](variants/base-import)
- [`variants/import-template`](variants/import-template)

## 数据与部署

各版本的数据模型和工作记录独立。导入工程中的 Base 绑定需按实际环境重设。
