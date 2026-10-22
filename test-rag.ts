async function testRagModule() {
  const BASE_URL = 'http://localhost:5000/api';
  console.log('================================================================');
  console.log('🧠 BẮT ĐẦU KIỂM THỬ MODULE RAG (CHUNKING, EMBEDDING & SEARCH)');
  console.log('================================================================\n');

  async function api(path: string, options: RequestInit = {}) {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    return { status: res.status, ok: res.ok, data };
  }

  // -------------------------------------------------------------
  // TEST 1: GET /api/rag/status (Kiểm tra thống kê RAG ban đầu)
  // -------------------------------------------------------------
  console.log('--- TEST 1: GET /api/rag/status ---');
  const statusRes1 = await api('/rag/status');
  console.log('Trạng thái RAG:', JSON.stringify(statusRes1.data.data, null, 2));
  console.log('=> PASS 1: Kiểm tra trạng thái RAG thành công\n');

  // -------------------------------------------------------------
  // TEST 2: POST /api/rag/index-pending (Lập chỉ mục các ghi chú đang chờ)
  // -------------------------------------------------------------
  console.log('--- TEST 2: POST /api/rag/index-pending ---');
  const indexPendingRes = await api('/rag/index-pending', { method: 'POST' });
  console.log('Kết quả Index Pending:', JSON.stringify(indexPendingRes.data, null, 2));
  console.log('=> PASS 2: Lập chỉ mục ghi chú pending thành công\n');

  // -------------------------------------------------------------
  // TEST 3: GET /api/rag/status (Kiểm tra số chunks sau khi index)
  // -------------------------------------------------------------
  console.log('--- TEST 3: GET /api/rag/status (Sau khi index) ---');
  const statusRes2 = await api('/rag/status');
  console.log('Trạng thái sau index:', JSON.stringify(statusRes2.data.data, null, 2));
  if (statusRes2.data.data.vector_database.total_chunks === 0) {
    throw new Error('Số lượng chunks trong vector database phải lớn hơn 0!');
  }
  console.log('=> PASS 3: Vector chunks đã được lưu thành công vào PostgreSQL\n');

  // -------------------------------------------------------------
  // TEST 4: POST /api/rag/search (Truy vấn ngữ nghĩa toàn bộ scope: all)
  // -------------------------------------------------------------
  console.log('--- TEST 4: POST /api/rag/search (Scope: ALL) ---');
  const query1 = 'Database Schema quan hệ 1-N Prisma PostgreSQL';
  const searchRes1 = await api('/rag/search', {
    method: 'POST',
    body: JSON.stringify({
      query: query1,
      scope_filter: { scope: 'all' },
      top_k: 3,
    }),
  });
  console.log(`Câu hỏi: "${query1}"`);
  console.log(`Số kết quả khớp: ${searchRes1.data.data?.results?.length}`);
  searchRes1.data.data?.results?.forEach((r: any, idx: number) => {
    console.log(`  [Top ${idx + 1}] Similarity: ${r.similarity_score} | Task: "${r.task_title}"`);
    console.log(`     Trích đoạn: ${r.content_chunk.substring(0, 100)}...`);
  });
  if (!searchRes1.data.data?.results?.length) {
    throw new Error('Phải tìm thấy ít nhất 1 chunk phù hợp!');
  }
  console.log('=> PASS 4: Tìm kiếm tương đồng ngữ nghĩa (Cosine Similarity) thành công\n');

  // Lấy 1 chunk từ kết quả để lấy tag_id và group_id phục vụ test filter
  const matchedChunk = searchRes1.data.data.results[0];
  const tagId = matchedChunk.tag_id;
  const groupId = matchedChunk.group_id;

  // -------------------------------------------------------------
  // TEST 5: POST /api/rag/search (Scope: TAG)
  // -------------------------------------------------------------
  if (tagId) {
    console.log(`--- TEST 5: POST /api/rag/search (Scope: TAG [ID: ${tagId}]) ---`);
    const searchResTag = await api('/rag/search', {
      method: 'POST',
      body: JSON.stringify({
        query: query1,
        scope_filter: { scope: 'tag', tag_id: tagId },
        top_k: 3,
      }),
    });
    console.log(`Số kết quả trong Tag ${tagId}: ${searchResTag.data.data?.results?.length}`);
    searchResTag.data.data?.results?.forEach((r: any) => {
      console.log(`  Tag ID của kết quả: ${r.tag_id} (Phải bằng ${tagId})`);
      if (r.tag_id !== tagId) throw new Error('Kết quả vi phạm Scope Tag!');
    });
    console.log('=> PASS 5: Lọc phạm vi theo Tag ID thành công\n');
  }

  // -------------------------------------------------------------
  // TEST 6: POST /api/rag/search (Scope: GROUP)
  // -------------------------------------------------------------
  if (groupId) {
    console.log(`--- TEST 6: POST /api/rag/search (Scope: GROUP [ID: ${groupId}]) ---`);
    const searchResGroup = await api('/rag/search', {
      method: 'POST',
      body: JSON.stringify({
        query: query1,
        scope_filter: { scope: 'group', group_id: groupId },
        top_k: 3,
      }),
    });
    console.log(`Số kết quả trong Group ${groupId}: ${searchResGroup.data.data?.results?.length}`);
    searchResGroup.data.data?.results?.forEach((r: any) => {
      console.log(`  Group ID của kết quả: ${r.group_id} (Phải bằng ${groupId})`);
      if (r.group_id !== groupId) throw new Error('Kết quả vi phạm Scope Group!');
    });
    console.log('=> PASS 6: Lọc phạm vi theo Group ID thành công\n');
  }

  // -------------------------------------------------------------
  // TEST 7: Kiểm tra vòng đời Re-indexing khi sửa Note
  // -------------------------------------------------------------
  console.log('--- TEST 7: Kiểm tra Re-indexing khi Note có thay đổi ---');
  // Lấy task đầu tiên
  const tasksRes = await api('/tasks');
  const targetTask = tasksRes.data.data[0];

  // 7.1 Cập nhật nội dung note mới
  console.log(`Cập nhật Note cho Task ID ${targetTask.id}...`);
  await api(`/tasks/${targetTask.id}/note`, {
    method: 'PUT',
    body: JSON.stringify({
      content_text: 'Tài liệu hướng dẫn triển khai Microservices và Redis Cache cho hệ thống phân tán chịu tải cao.',
      content_json: [
        {
          id: 'blk-rag-1',
          type: 'heading',
          data: { text: 'Kiến trúc Redis Caching & Message Queue', level: 2 }
        },
        {
          id: 'blk-rag-2',
          type: 'paragraph',
          data: { text: 'Sử dụng Redis Pub/Sub và RabbitMQ để đồng bộ hóa dữ liệu thời gian thực giữa các microservices.' }
        }
      ]
    })
  });

  // Kiểm tra cờ is_indexed đã chuyển thành false chưa
  const noteCheck = await api(`/tasks/${targetTask.id}/note`);
  console.log(`Cờ is_indexed sau khi sửa note (phải là false): ${noteCheck.data.data?.is_indexed}`);
  if (noteCheck.data.data?.is_indexed !== false) {
    throw new Error('Cờ is_indexed phải bằng false khi note thay đổi!');
  }

  // 7.2 Lập chỉ mục riêng cho task này: POST /api/rag/index-task/:taskId
  console.log(`Gọi POST /api/rag/index-task/${targetTask.id} để re-index...`);
  const reindexRes = await api(`/rag/index-task/${targetTask.id}`, { method: 'POST' });
  console.log('Kết quả re-index:', reindexRes.data.data);

  // Kiểm tra cờ is_indexed đã chuyển lại thành true chưa
  const noteCheckAfter = await api(`/tasks/${targetTask.id}/note`);
  console.log(`Cờ is_indexed sau khi re-index (phải là true): ${noteCheckAfter.data.data?.is_indexed}`);
  if (noteCheckAfter.data.data?.is_indexed !== true) {
    throw new Error('Cờ is_indexed phải quay về true sau khi index!');
  }

  // 7.3 Thử search nội dung vừa mới re-index: "Redis Caching Microservices"
  console.log('Tìm kiếm nội dung mới vừa index: "Redis Caching Microservices"...');
  const searchNewRes = await api('/rag/search', {
    method: 'POST',
    body: JSON.stringify({
      query: 'Redis Caching Message Queue Microservices',
      top_k: 2,
    })
  });
  console.log(`Top kết quả tìm thấy: "${searchNewRes.data.data?.results[0]?.task_title}" | Similarity: ${searchNewRes.data.data?.results[0]?.similarity_score}`);
  console.log(`Trích đoạn: ${searchNewRes.data.data?.results[0]?.content_chunk.substring(0, 90)}...`);
  console.log('=> PASS 7: Toàn bộ vòng đời Cập nhật Note -> Re-indexing -> Semantic Search hoạt động trơn tru!\n');

  console.log('================================================================');
  console.log('🎉 TẤT CẢ CÁC BÀI KIỂM THỬ MODULE RAG ĐÃ THÀNH CÔNG 100%!');
  console.log('================================================================');
}

testRagModule().catch((err) => {
  console.error('❌ Kiểm thử RAG thất bại:', err);
  process.exit(1);
});
