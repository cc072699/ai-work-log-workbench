import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';

interface StreamChunk {
  content?: string;
  done?: boolean;
}

async function streamPost(
  url: string,
  body: Record<string, unknown>,
  onChunk?: (text: string) => void,
): Promise<string> {
  const response = await axiosForBackend.post(url, body, {
    responseType: 'stream',
    adapter: 'fetch',
  });

  const stream: ReadableStream<Uint8Array> = response.data;
  const reader = stream.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // Process ndjson: each line is a JSON object
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        // Skip SSE "data:" prefix if present
        const jsonStr = trimmed.startsWith('data: ')
          ? trimmed.slice(6)
          : trimmed;
        if (jsonStr === '[DONE]') continue;

        try {
          const chunk: StreamChunk = JSON.parse(jsonStr);
          if (chunk.content) {
            fullText += chunk.content;
            onChunk?.(chunk.content);
          }
          if (chunk.done) {
            return fullText;
          }
        } catch {
          // Skip non-JSON lines
        }
      }
    }

    // Flush remaining buffer
    if (buffer.trim()) {
      const trimmed = buffer.trim();
      const jsonStr = trimmed.startsWith('data: ')
        ? trimmed.slice(6)
        : trimmed;
      try {
        const chunk: StreamChunk = JSON.parse(jsonStr);
        if (chunk.content) {
          fullText += chunk.content;
          onChunk?.(chunk.content);
        }
      } catch {
        // ignore
      }
    }

    return fullText;
  } finally {
    reader.releaseLock();
  }
}

export async function chatWithAi(
  message: string,
  onChunk: (text: string) => void,
): Promise<void> {
  await streamPost('/api/ai-assistant/chat', { message }, onChunk);
}

export async function generateReport(
  params?: { dateFrom?: string; dateTo?: string },
  onChunk?: (text: string) => void,
): Promise<string> {
  return streamPost(
    '/api/ai-assistant/generate-report',
    params ?? {},
    onChunk,
  );
}
