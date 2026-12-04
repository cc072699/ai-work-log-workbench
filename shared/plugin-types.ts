// ---- plugin:huili_smart_workbench_ai_assistant_1 ----
// ============================================================
// 插件 huili_smart_workbench_ai_assistant_1 (汇黎智能工作台AI助手) 的类型定义
// 由 get_plugin_ai_json 自动生成
// ============================================================

export type HuiliSmartWorkbenchAiAssistantOneInput = {
  /** 用户的提问内容，用于AI智能助手场景下回答问题和分析工作安排 */
  user_question?: string;
  /** 工作台数据上下文，包括任务列表、工作安排、项目进度等相关信息 */
  workbench_context?: string;
  /** 工作日志数据，用于分析报告生成场景下的多维数据分析 */
  work_log_data?: string;
  /** 场景类型：ai_assistant（AI智能助手）或 report_generation（分析报告生成） */
  scene_type: string;
  /** 用户的附加要求或补充说明（可选） */
  additional_requirements?: string;
};

/**
 * const input: HuiliSmartWorkbenchAiAssistantOneInput = { user_question, workbench_context, work_log_data, ... };
 * capabilityClient.load('huili_smart_workbench_ai_assistant_1').callStream<HuiliSmartWorkbenchAiAssistantOneOutput>('textGenerate', input)
 * 每个 chunk 就是下面这个扁平对象，字段名与 HuiliSmartWorkbenchAiAssistantOneOutput 一致，外面没有 data / choices / message 包装：
 *   {"content":"示例文本","response":"示例文本"}
 * 返回值可能是 AsyncIterable<chunk>，也可能是 { output: AsyncIterable<chunk> }，取流前先归一化。
 * 逐段累加：
 *   for await (const chunk of stream) { result += chunk.content ?? ''; }
 */
export type HuiliSmartWorkbenchAiAssistantOneOutput = {
  content: string;
  response?: string;
};
// ---- end:huili_smart_workbench_ai_assistant_1 ----