// ---- plugin:base_work_record ----
// ============================================================
// 插件 base_work_record (工作记录源表) 的类型定义
// 由 get_plugin_ai_json 自动生成
// ============================================================

export type BaseWorkRecordAddrecordcommentInput = {
  recordID: string;
  commentID?: string;
  content: unknown[];
};

/**
 * const input: BaseWorkRecordAddrecordcommentInput = { recordID, commentID, content };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordAddrecordcommentOutput>('addRecordComment', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { replyID, commentID } = result;
 * 返回值形如：
 *   {"replyID":"示例文本","commentID":"示例文本"}
 */
export type BaseWorkRecordAddrecordcommentOutput = {
  replyID: string;
  commentID: string;
};

export type BaseWorkRecordAggregatequeryInput = {
  pageToken?: string;
  pageSize?: number;
  sort?: {
    fieldName: string;
    desc?: boolean;
  }[];
  filter?: {
    conjunction?: string;
    conditions?: {
      operator: string;
      value?: string[];
      fieldName: string;
    }[];
  };
  expandArrayDimension?: boolean;
  dimensions?: string[];
  measures?: {
    fieldName: string;
    aggregation: string;
    alias?: string;
  }[];
};

/**
 * const input: BaseWorkRecordAggregatequeryInput = { pageToken, pageSize, sort, ... };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordAggregatequeryOutput>('aggregateQuery', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { result, hasMore, pageToken } = result;
 * 返回值形如：
 *   {"result":[{}],"hasMore":false,"pageToken":"示例文本"}
 */
export type BaseWorkRecordAggregatequeryOutput = {
  result: {

  }[];
  hasMore: boolean;
  pageToken?: string;
};

export type BaseWorkRecordBatchaddrecordsInput = {
  records: {
    record: {

    };
  }[];
};

/**
 * const input: BaseWorkRecordBatchaddrecordsInput = { records };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordBatchaddrecordsOutput>('batchAddRecords', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { records } = result;
 * 返回值形如：
 *   {"records":[{"id":"示例文本"}]}
 */
export type BaseWorkRecordBatchaddrecordsOutput = {
  records: {
    id: string;
  }[];
};

export type BaseWorkRecordBatchupdaterecordsInput = {
  records: {
    id: string;
    record: {

    };
  }[];
};

/**
 * const input: BaseWorkRecordBatchupdaterecordsInput = { records };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordBatchupdaterecordsOutput>('batchUpdateRecords', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { records } = result;
 * 返回值形如：
 *   {"records":[{"id":"示例文本"}]}
 */
export type BaseWorkRecordBatchupdaterecordsOutput = {
  records: {
    id: string;
  }[];
};

export type BaseWorkRecordDeleterecordcommentInput = {
  recordID: string;
  commentID: string;
  replyID?: string;
};

/**
 * const input: BaseWorkRecordDeleterecordcommentInput = { recordID, commentID, replyID };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordDeleterecordcommentOutput>('deleteRecordComment', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { commentDeleted, commentID } = result;
 * 返回值形如：
 *   {"commentDeleted":false,"commentID":"示例文本"}
 */
export type BaseWorkRecordDeleterecordcommentOutput = {
  commentDeleted: boolean;
  commentID: string;
};

export type BaseWorkRecordDeleterecordsInput = {
  recordIDs: string[];
};

/**
 * const input: BaseWorkRecordDeleterecordsInput = { recordIDs };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordDeleterecordsOutput>('deleteRecords', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { success } = result;
 * 返回值形如：
 *   {"success":false}
 */
export type BaseWorkRecordDeleterecordsOutput = {
  success: boolean;
};

export type BaseWorkRecordGetrecordInput = {
  textFormat?: string;
  recordID: string;
};

/**
 * const input: BaseWorkRecordGetrecordInput = { textFormat, recordID };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordGetrecordOutput>('getRecord', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { id, record } = result;
 * 返回值形如：
 *   {"id":"示例文本","record":{"事项":{"text":"示例文本","originalValue":[{}]},"发生时间":null,"来源":null,"日期":0,"类型":"示例文本","证据链接":{"link":"示例文本","text":"示例文本"},"关联对象":null,"我的动作":null,"状态":"示例文本"}}
 */
export type BaseWorkRecordGetrecordOutput = {
  id: string;
  record?: {
    '事项'?: {
      text: string;
      originalValue?: {
        type: string;
        text: string;
        link?: string;
        mentionType?: unknown;
        token?: string;
      }[];
    };
    '发生时间'?: unknown;
    '来源'?: unknown;
    '日期'?: number;
    '类型'?: string;
    '证据链接'?: {
      link: string;
      text: string;
    };
    '关联对象'?: unknown;
    '我的动作'?: unknown;
    '状态'?: string;
  };
};

export type BaseWorkRecordListrecordcommentsInput = {
  pageSize?: number;
  pageToken?: string;
  recordID: string;
  commentID?: string;
};

/**
 * const input: BaseWorkRecordListrecordcommentsInput = { pageSize, pageToken, recordID, ... };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordListrecordcommentsOutput>('listRecordComments', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { comments, hasMore, pageToken } = result;
 * 返回值形如：
 *   {"comments":[{"commentID":"示例文本","creator":0,"createTime":0,"isSolved":false,"replies":[{}]}],"hasMore":false,"pageToken":"示例文本"}
 */
export type BaseWorkRecordListrecordcommentsOutput = {
  comments: {
    commentID: string;
    creator?: number;
    createTime: number;
    isSolved: boolean;
    replies: {
      replyID: string;
      creator?: unknown;
      createTime: unknown;
      content: unknown[];
    }[];
  }[];
  hasMore: boolean;
  pageToken: string;
};

export type BaseWorkRecordSearchrecordsInput = {
  sort?: {
    fieldName: string;
    desc?: boolean;
  }[];
  filter?: {
    conjunction?: string;
    conditions?: {
      fieldName: string;
      operator: string;
      value?: string[];
    }[];
  };
  textFormat?: string;
  pageToken?: string;
  pageSize?: number;
  fieldNames?: string[];
};

/**
 * const input: BaseWorkRecordSearchrecordsInput = { sort, filter, textFormat, ... };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordSearchrecordsOutput>('searchRecords', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { hasMore, pageToken, total, ... } = result;
 * 返回值形如：
 *   {"hasMore":false,"pageToken":"示例文本","total":0,"records":[{"record":{"日期":0,"发生时间":null,"类型":"示例文本","来源":null,"关联对象":null,"事项":{},"证据链接":{},"我的动作":null,"状态":"示例文本"},"id":"示例文本"}]}
 */
export type BaseWorkRecordSearchrecordsOutput = {
  hasMore: boolean;
  pageToken?: string;
  total?: number;
  records: {
    record: {
      '日期'?: number;
      '发生时间'?: unknown;
      '类型'?: string;
      '来源'?: unknown;
      '关联对象'?: unknown;
      '事项'?: {
        text: string;
        originalValue?: {
          text: string;
          link?: string;
          mentionType?: unknown;
          token?: string;
          type: string;
        }[];
      };
      '证据链接'?: {
        text: string;
        link: string;
      };
      '我的动作'?: unknown;
      '状态'?: string;
    };
    id: string;
  }[];
};

export type BaseWorkRecordUpdaterecordcommentInput = {
  content: unknown[];
  recordID: string;
  commentID: string;
  replyID: string;
};

/**
 * const input: BaseWorkRecordUpdaterecordcommentInput = { content, recordID, commentID, ... };
 * capabilityClient.load('base_work_record').call<BaseWorkRecordUpdaterecordcommentOutput>('updateRecordComment', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { commentID, replyID } = result;
 * 返回值形如：
 *   {"commentID":"示例文本","replyID":"示例文本"}
 */
export type BaseWorkRecordUpdaterecordcommentOutput = {
  commentID: string;
  replyID: string;
};
// ---- end:base_work_record ----

// ---- plugin:base_tracked_todo ----
// ============================================================
// 插件 base_tracked_todo (待办跟踪源表) 的类型定义
// 由 get_plugin_ai_json 自动生成
// ============================================================

export type BaseTrackedTodoAddrecordcommentInput = {
  content: unknown[];
  recordID: string;
  commentID?: string;
};

/**
 * const input: BaseTrackedTodoAddrecordcommentInput = { content, recordID, commentID };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoAddrecordcommentOutput>('addRecordComment', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { commentID, replyID } = result;
 * 返回值形如：
 *   {"commentID":"示例文本","replyID":"示例文本"}
 */
export type BaseTrackedTodoAddrecordcommentOutput = {
  commentID: string;
  replyID: string;
};

export type BaseTrackedTodoAggregatequeryInput = {
  pageSize?: number;
  sort?: {
    fieldName: string;
    desc?: boolean;
  }[];
  filter?: {
    conjunction?: string;
    conditions?: {
      fieldName: string;
      operator: string;
      value?: string[];
    }[];
  };
  expandArrayDimension?: boolean;
  dimensions?: string[];
  measures?: {
    aggregation: string;
    alias?: string;
    fieldName: string;
  }[];
  pageToken?: string;
};

/**
 * const input: BaseTrackedTodoAggregatequeryInput = { pageSize, sort, filter, ... };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoAggregatequeryOutput>('aggregateQuery', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { result, hasMore, pageToken } = result;
 * 返回值形如：
 *   {"result":[{}],"hasMore":false,"pageToken":"示例文本"}
 */
export type BaseTrackedTodoAggregatequeryOutput = {
  result: {

  }[];
  hasMore: boolean;
  pageToken?: string;
};

export type BaseTrackedTodoBatchaddrecordsInput = {
  records: {
    record: {

    };
  }[];
};

/**
 * const input: BaseTrackedTodoBatchaddrecordsInput = { records };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoBatchaddrecordsOutput>('batchAddRecords', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { records } = result;
 * 返回值形如：
 *   {"records":[{"id":"示例文本"}]}
 */
export type BaseTrackedTodoBatchaddrecordsOutput = {
  records: {
    id: string;
  }[];
};

export type BaseTrackedTodoBatchupdaterecordsInput = {
  records: {
    id: string;
    record: {

    };
  }[];
};

/**
 * const input: BaseTrackedTodoBatchupdaterecordsInput = { records };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoBatchupdaterecordsOutput>('batchUpdateRecords', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { records } = result;
 * 返回值形如：
 *   {"records":[{"id":"示例文本"}]}
 */
export type BaseTrackedTodoBatchupdaterecordsOutput = {
  records: {
    id: string;
  }[];
};

export type BaseTrackedTodoDeleterecordcommentInput = {
  commentID: string;
  replyID?: string;
  recordID: string;
};

/**
 * const input: BaseTrackedTodoDeleterecordcommentInput = { commentID, replyID, recordID };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoDeleterecordcommentOutput>('deleteRecordComment', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { commentID, commentDeleted } = result;
 * 返回值形如：
 *   {"commentID":"示例文本","commentDeleted":false}
 */
export type BaseTrackedTodoDeleterecordcommentOutput = {
  commentID: string;
  commentDeleted: boolean;
};

export type BaseTrackedTodoDeleterecordsInput = {
  recordIDs: string[];
};

/**
 * const input: BaseTrackedTodoDeleterecordsInput = { recordIDs };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoDeleterecordsOutput>('deleteRecords', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { success } = result;
 * 返回值形如：
 *   {"success":false}
 */
export type BaseTrackedTodoDeleterecordsOutput = {
  success: boolean;
};

export type BaseTrackedTodoGetrecordInput = {
  recordID: string;
  textFormat?: string;
};

/**
 * const input: BaseTrackedTodoGetrecordInput = { recordID, textFormat };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoGetrecordOutput>('getRecord', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { id, record } = result;
 * 返回值形如：
 *   {"id":"示例文本","record":{"状态":"示例文本","逾期天数":0,"负责人":[0],"链接":{"text":"示例文本","link":"示例文本"},"待办":{"text":"示例文本","originalValue":[{}]},"来源":"示例文本","截止日期":0}}
 */
export type BaseTrackedTodoGetrecordOutput = {
  id: string;
  record?: {
    '状态'?: string;
    '逾期天数'?: number;
    '负责人'?: number[];
    '链接'?: {
      text: string;
      link: string;
    };
    '待办'?: {
      text: string;
      originalValue?: {
        type: string;
        text: string;
        link?: string;
        mentionType?: unknown;
        token?: string;
      }[];
    };
    '来源'?: string;
    '截止日期'?: number;
  };
};

export type BaseTrackedTodoListrecordcommentsInput = {
  pageSize?: number;
  pageToken?: string;
  recordID: string;
  commentID?: string;
};

/**
 * const input: BaseTrackedTodoListrecordcommentsInput = { pageSize, pageToken, recordID, ... };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoListrecordcommentsOutput>('listRecordComments', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { comments, hasMore, pageToken } = result;
 * 返回值形如：
 *   {"comments":[{"commentID":"示例文本","creator":0,"createTime":0,"isSolved":false,"replies":[{}]}],"hasMore":false,"pageToken":"示例文本"}
 */
export type BaseTrackedTodoListrecordcommentsOutput = {
  comments: {
    commentID: string;
    creator?: number;
    createTime: number;
    isSolved: boolean;
    replies: {
      replyID: string;
      creator?: unknown;
      createTime: unknown;
      content: unknown[];
    }[];
  }[];
  hasMore: boolean;
  pageToken: string;
};

export type BaseTrackedTodoSearchrecordsInput = {
  fieldNames?: string[];
  sort?: {
    fieldName: string;
    desc?: boolean;
  }[];
  filter?: {
    conjunction?: string;
    conditions?: {
      value?: string[];
      fieldName: string;
      operator: string;
    }[];
  };
  textFormat?: string;
  pageToken?: string;
  pageSize?: number;
};

/**
 * const input: BaseTrackedTodoSearchrecordsInput = { fieldNames, sort, filter, ... };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoSearchrecordsOutput>('searchRecords', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { hasMore, pageToken, total, ... } = result;
 * 返回值形如：
 *   {"hasMore":false,"pageToken":"示例文本","total":0,"records":[{"id":"示例文本","record":{"负责人":[],"链接":{},"待办":{},"来源":"示例文本","截止日期":0,"状态":"示例文本","逾期天数":0}}]}
 */
export type BaseTrackedTodoSearchrecordsOutput = {
  hasMore: boolean;
  pageToken?: string;
  total?: number;
  records: {
    id: string;
    record: {
      '负责人'?: number[];
      '链接'?: {
        link: string;
        text: string;
      };
      '待办'?: {
        text: string;
        originalValue?: {
          text: string;
          link?: string;
          mentionType?: unknown;
          token?: string;
          type: string;
        }[];
      };
      '来源'?: string;
      '截止日期'?: number;
      '状态'?: string;
      '逾期天数'?: number;
    };
  }[];
};

export type BaseTrackedTodoUpdaterecordcommentInput = {
  recordID: string;
  commentID: string;
  replyID: string;
  content: unknown[];
};

/**
 * const input: BaseTrackedTodoUpdaterecordcommentInput = { recordID, commentID, replyID, ... };
 * capabilityClient.load('base_tracked_todo').call<BaseTrackedTodoUpdaterecordcommentOutput>('updateRecordComment', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { commentID, replyID } = result;
 * 返回值形如：
 *   {"commentID":"示例文本","replyID":"示例文本"}
 */
export type BaseTrackedTodoUpdaterecordcommentOutput = {
  commentID: string;
  replyID: string;
};
// ---- end:base_tracked_todo ----

// ---- plugin:base_daily_review ----
// ============================================================
// 插件 base_daily_review (每日复盘源表) 的类型定义
// 由 get_plugin_ai_json 自动生成
// ============================================================

export type BaseDailyReviewInput = {
  textFormat?: string;
  pageToken?: string;
  pageSize?: number;
  fieldNames?: string[];
  sort?: {
    fieldName: string;
    desc?: boolean;
  }[];
  filter?: {
    conjunction?: string;
    conditions?: {
      fieldName: string;
      operator: string;
      value?: string[];
    }[];
  };
};

/**
 * const input: BaseDailyReviewInput = { textFormat, pageToken, pageSize, ... };
 * capabilityClient.load('base_daily_review').call<BaseDailyReviewOutput>('searchRecords', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { hasMore, pageToken, total, ... } = result;
 * 返回值形如：
 *   {"hasMore":false,"pageToken":"示例文本","total":0,"records":[{"id":"示例文本","record":{"今天做完的":null,"还欠着的":null,"明天先做三件":null,"生成时间":0,"推送状态":"示例文本","接收人":[],"复盘标题":{},"日期":0,"完成数":0,"遗留数":0}}]}
 */
export type BaseDailyReviewOutput = {
  hasMore: boolean;
  pageToken?: string;
  total?: number;
  records: {
    id: string;
    record: {
      '今天做完的'?: unknown;
      '还欠着的'?: unknown;
      '明天先做三件'?: unknown;
      '生成时间'?: number;
      '推送状态'?: string;
      '接收人'?: number[];
      '复盘标题'?: {
        text: string;
        originalValue?: {
          type: string;
          text: string;
          link?: string;
          mentionType?: unknown;
          token?: string;
        }[];
      };
      '日期'?: number;
      '完成数'?: number;
      '遗留数'?: number;
    };
  }[];
};
// ---- end:base_daily_review ----