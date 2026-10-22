import { Block, BlockType } from './types';

export function generateId(): string {
  return 'b-' + Math.random().toString(36).substring(2, 9);
}

/**
 * Chuyển đổi danh sách Blocks thành chuỗi Markdown thô phục vụ RAG và tìm kiếm văn bản
 */
export function serializeBlocksToText(blocks: Block[]): string {
  return blocks
    .map((block) => {
      // Strip HTML tags for markdown conversion
      const rawText = block.content
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<b>(.*?)<\/b>/gi, '**$1**')
        .replace(/<strong>(.*?)<\/strong>/gi, '**$1**')
        .replace(/<i>(.*?)<\/i>/gi, '*$1*')
        .replace(/<em>(.*?)<\/em>/gi, '*$1*')
        .replace(/<mark.*?>(.*?)<\/mark>/gi, '==$1==')
        .replace(/<code.*?>(.*?)<\/code>/gi, '`$1`')
        .replace(/<[^>]+>/g, '')
        .trim();

      switch (block.type) {
        case 'heading-1':
          return `# ${rawText}`;
        case 'heading-2':
          return `## ${rawText}`;
        case 'bullet-list':
          return `- ${rawText}`;
        case 'checkbox-list':
          return `- [${block.checked ? 'x' : ' '}] ${rawText}`;
        case 'quote':
          return `> ${rawText}`;
        case 'code-block':
          return `\`\`\`${block.language || 'text'}\n${rawText}\n\`\`\``;
        case 'paragraph':
        default:
          return rawText;
      }
    })
    .filter((line) => line.length > 0)
    .join('\n\n');
}

/**
 * Đọc nội dung ghi chú từ Database (hỗ trợ cả JSON cấu trúc Block và chuỗi Markdown)
 */
export function deserializeNoteToBlocks(
  contentText?: string | null,
  contentJson?: any
): Block[] {
  // 1. Nếu có content_json dạng mảng hoặc đối tượng blocks
  if (contentJson) {
    try {
      const parsed = typeof contentJson === 'string' ? JSON.parse(contentJson) : contentJson;
      const rawList = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.blocks)
        ? parsed.blocks
        : null;

      if (rawList && rawList.length > 0) {
        const blocks: Block[] = [];
        for (const item of rawList) {
          if (!item) continue;

          // Hỗ trợ cả chuẩn Editor.js { type, data: { text, level, items } }
          if (item.data) {
            const type = item.type;
            if (type === 'heading') {
              blocks.push({
                id: item.id || generateId(),
                type: item.data.level === 1 ? 'heading-1' : 'heading-2',
                content: item.data.text || '',
              });
            } else if (type === 'checklist') {
              if (Array.isArray(item.data.items)) {
                for (const chk of item.data.items) {
                  blocks.push({
                    id: generateId(),
                    type: 'checkbox-list',
                    content: typeof chk === 'string' ? chk : chk.text || '',
                    checked: typeof chk === 'object' ? Boolean(chk.checked) : false,
                  });
                }
              }
            } else if (type === 'list') {
              if (Array.isArray(item.data.items)) {
                for (const itm of item.data.items) {
                  blocks.push({
                    id: generateId(),
                    type: 'bullet-list',
                    content: typeof itm === 'string' ? itm : itm.text || '',
                  });
                }
              }
            } else if (type === 'quote') {
              blocks.push({
                id: item.id || generateId(),
                type: 'quote',
                content: item.data.text || '',
              });
            } else if (type === 'code') {
              blocks.push({
                id: item.id || generateId(),
                type: 'code-block',
                content: item.data.code || item.data.text || '',
                language: item.data.language || 'javascript',
              });
            } else {
              blocks.push({
                id: item.id || generateId(),
                type: 'paragraph',
                content: item.data.text || '',
              });
            }
          } else {
            // Chuẩn Custom Block { id, type, content, checked, language }
            blocks.push({
              id: item.id || generateId(),
              type: (item.type as BlockType) || 'paragraph',
              content: item.content || '',
              checked: Boolean(item.checked),
              language: item.language || 'javascript',
            });
          }
        }

        if (blocks.length > 0) return blocks;
      }
    } catch (e) {
      console.warn('Lỗi parse content_json:', e);
    }
  }

  // 2. Fallback: Parse từ content_text (Markdown)
  if (contentText && typeof contentText === 'string' && contentText.trim()) {
    const lines = contentText.split('\n');
    const blocks: Block[] = [];
    let inCodeBlock = false;
    let codeBuffer: string[] = [];
    let codeLang = 'javascript';

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();

      if (line.startsWith('```')) {
        if (inCodeBlock) {
          blocks.push({
            id: generateId(),
            type: 'code-block',
            content: codeBuffer.join('\n'),
            language: codeLang,
          });
          codeBuffer = [];
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
          codeLang = line.replace('```', '').trim() || 'javascript';
        }
        continue;
      }

      if (inCodeBlock) {
        codeBuffer.push(line);
        continue;
      }

      const trimmed = line.trim();
      if (!trimmed) continue;

      if (trimmed.startsWith('# ')) {
        blocks.push({
          id: generateId(),
          type: 'heading-1',
          content: trimmed.substring(2).trim(),
        });
      } else if (trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
        blocks.push({
          id: generateId(),
          type: 'heading-2',
          content: trimmed.replace(/^#+\s*/, '').trim(),
        });
      } else if (trimmed.startsWith('- [ ] ')) {
        blocks.push({
          id: generateId(),
          type: 'checkbox-list',
          content: trimmed.substring(6).trim(),
          checked: false,
        });
      } else if (trimmed.startsWith('- [x] ') || trimmed.startsWith('- [X] ')) {
        blocks.push({
          id: generateId(),
          type: 'checkbox-list',
          content: trimmed.substring(6).trim(),
          checked: true,
        });
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        blocks.push({
          id: generateId(),
          type: 'bullet-list',
          content: trimmed.substring(2).trim(),
        });
      } else if (trimmed.startsWith('> ')) {
        blocks.push({
          id: generateId(),
          type: 'quote',
          content: trimmed.substring(2).trim(),
        });
      } else {
        blocks.push({
          id: generateId(),
          type: 'paragraph',
          content: trimmed,
        });
      }
    }

    if (inCodeBlock && codeBuffer.length > 0) {
      blocks.push({
        id: generateId(),
        type: 'code-block',
        content: codeBuffer.join('\n'),
        language: codeLang,
      });
    }

    if (blocks.length > 0) return blocks;
  }

  // 3. Mặc định trả về 1 block paragraph trống
  return [
    {
      id: generateId(),
      type: 'paragraph',
      content: '',
    },
  ];
}
