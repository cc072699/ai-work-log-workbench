import { useCallback, useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Trash2, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Markdown } from '@/components/ui/markdown';
import { chatWithAi } from '@client/src/api/ai-assistant';
import { logger } from '@lark-apaas/client-toolkit/logger';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  hasError?: boolean;
}

const SUGGESTED_QUESTIONS = [
  '今天的工作安排合理吗？',
  '高优先级任务有哪些？',
  '帮我分析一下本周的工作效率',
  '接下来应该优先做什么？',
];

const WELCOME_MESSAGE = `你好！我是你的 **AI 工作助手** ✨

我可以结合你的工作台数据，帮你：

- **分析工作安排** — 评估今日任务分配是否合理
- **梳理优先级** — 找出需要优先处理的高优任务
- **效率分析** — 基于历史数据给出工作效率洞察
- **工作建议** — 推荐下一步行动方向

点击下方建议问题开始对话，或直接输入你的问题。`;

function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function AiAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: WELCOME_MESSAGE,
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      const userMessage: ChatMessage = {
        id: generateId(),
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      };

      const assistantMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setInputValue('');
      setIsLoading(true);

      try {
        await chatWithAi(trimmed, (chunk: string) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessage.id
                ? { ...msg, content: msg.content + chunk }
                : msg,
            ),
          );
        });
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessage.id
              ? { ...msg, isStreaming: false }
              : msg,
          ),
        );
      } catch (error: unknown) {
        logger.error('AI 对话请求失败', error);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessage.id
              ? {
                  ...msg,
                  content: '抱歉，请求失败了，请稍后再试。',
                  isStreaming: false,
                  hasError: true,
                }
              : msg,
          ),
        );
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        void handleSend(inputValue);
      }
    },
    [handleSend, inputValue],
  );

  const handleClear = useCallback(() => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: WELCOME_MESSAGE,
        timestamp: new Date(),
      },
    ]);
  }, []);

  const handleSuggestionClick = useCallback(
    (question: string) => {
      void handleSend(question);
    },
    [handleSend],
  );

  const showSuggestions = messages.length <= 1 && !isLoading;

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col px-6 py-6">
      {/* 顶部标题 */}
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h1 className="font-display text-[24px] font-semibold text-foreground">
            AI 智能助手
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            结合您的工作台数据，回答问题、分析工作安排
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleClear}
          disabled={isLoading}
          aria-label="清空对话"
        >
          <Trash2 strokeWidth={1.75} />
          清空对话
        </Button>
      </div>

      {/* 聊天消息区 */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {message.role === 'assistant' && (
              <div className="mr-3 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <Sparkles
                  strokeWidth={1.75}
                  className="h-4 w-4 text-primary"
                />
              </div>
            )}
            <div
              className={`max-w-[70%] whitespace-pre-wrap break-words px-4 py-3 text-sm leading-relaxed ${
                message.role === 'user'
                  ? 'rounded-tl-2xl rounded-tr-2xl rounded-bl-2xl bg-primary text-primary-foreground'
                  : message.hasError
                    ? 'rounded-tl-2xl rounded-tr-2xl rounded-br-2xl border border-destructive/30 bg-destructive/5 text-destructive'
                    : 'rounded-tl-2xl rounded-tr-2xl rounded-br-2xl border border-border bg-card text-foreground'
              }`}
            >
              {message.role === 'user' ? (
                message.content
              ) : message.isStreaming && !message.content ? (
                <div className="flex items-center gap-1 py-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60" />
                </div>
              ) : (
                <Markdown className="prose-sm">{message.content}</Markdown>
              )}
            </div>
          </div>
        ))}

        {/* 建议问题 */}
        {showSuggestions && (
          <div className="mt-6 flex flex-wrap gap-2 pl-11">
            {SUGGESTED_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => handleSuggestionClick(question)}
                className="rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground transition-all hover:border-primary hover:bg-primary/5 hover:text-primary"
              >
                {question}
              </button>
            ))}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 输入区 */}
      <div className="mt-4 border-t border-border pt-4">
        <div className="flex items-end gap-3">
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入你的问题，回车发送，Shift+Enter 换行"
            disabled={isLoading}
            rows={2}
            className="resize-none"
          />
          <Button
            variant="default"
            size="icon"
            onClick={() => handleSend(inputValue)}
            disabled={isLoading || !inputValue.trim()}
            aria-label="发送"
            className="h-10 w-10 shrink-0 rounded-full"
          >
            <Send strokeWidth={1.75} className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          AI 回答仅供参考，请结合实际情况判断
        </p>
      </div>
    </div>
  );
}

export default AiAssistantPage;
