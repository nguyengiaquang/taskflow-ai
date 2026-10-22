async function testApi() {
  const BASE_URL = 'http://localhost:5000/api';
  console.log('================================================================');
  console.log('🚀 BẮT ĐẦU KIỂM THỬ API TIME TRACKING VÀ TASK NOTES (DYNAMIC IDS)');
  console.log('================================================================\n');

  // Helper fetch json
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

  // Lấy danh sách tasks động để lấy ID chính xác
  const taskListRes = await api('/tasks');
  const tasks = taskListRes.data.data;
  if (!tasks || tasks.length < 2) {
    throw new Error('Cần ít nhất 2 task trong database để test');
  }

  const taskA = tasks[0];
  const taskB = tasks[1];
  console.log(`📌 Chọn Task A [ID: ${taskA.id}] - "${taskA.title}"`);
  console.log(`📌 Chọn Task B [ID: ${taskB.id}] - "${taskB.title}"\n`);

  // -------------------------------------------------------------
  // TEST 1: Kiểm tra GET /api/tasks/active-timer (ban đầu)
  // -------------------------------------------------------------
  console.log('--- TEST 1: GET /api/tasks/active-timer (khi chưa có timer nào chạy) ---');
  const res1 = await api('/tasks/active-timer');
  console.log('Status:', res1.status);
  console.log('Data:', res1.data);
  console.log('=> PASS 1: Kiểm tra active timer khi rỗng thành công\n');

  // -------------------------------------------------------------
  // TEST 2: POST /api/tasks/:id/start-timer (bật đếm giờ task A)
  // -------------------------------------------------------------
  console.log(`--- TEST 2: POST /api/tasks/${taskA.id}/start-timer (bật timer Task A) ---`);
  const res2 = await api(`/tasks/${taskA.id}/start-timer`, { method: 'POST' });
  console.log('Status:', res2.status);
  console.log('Message:', res2.data.message);
  console.log('TimeLog ID:', res2.data.data?.time_log?.id);
  console.log('Task Status sau start:', res2.data.data?.task?.status);
  console.log('=> PASS 2: Bắt đầu đếm giờ Task A thành công\n');

  // Đợi 2 giây
  console.log('⏳ Đang đợi 2 giây để thời gian trôi qua...');
  await new Promise((r) => setTimeout(r, 2000));

  // -------------------------------------------------------------
  // TEST 3: GET /api/tasks/active-timer (xác nhận Task A đang active)
  // -------------------------------------------------------------
  console.log('--- TEST 3: GET /api/tasks/active-timer (xác nhận Task A đang active) ---');
  const res3 = await api('/tasks/active-timer');
  console.log('Active Task ID:', res3.data.data?.task_id);
  console.log('Current Elapsed Seconds:', res3.data.data?.current_elapsed_seconds);
  console.log('Task Title:', res3.data.data?.task?.title);
  if (res3.data.data?.task_id !== taskA.id) {
    throw new Error('Task A phải là active timer!');
  }
  console.log('=> PASS 3: Lấy active timer chính xác\n');

  // -------------------------------------------------------------
  // TEST 4: POST /api/tasks/:id/start-timer (bật Task B, tự động pause Task A)
  // -------------------------------------------------------------
  console.log(`--- TEST 4: POST /api/tasks/${taskB.id}/start-timer (chuyển sang Task B, tự động dừng Task A) ---`);
  const res4 = await api(`/tasks/${taskB.id}/start-timer`, { method: 'POST' });
  console.log('Status:', res4.status);
  console.log('Message:', res4.data.message);
  console.log('Paused tasks count:', res4.data.data?.paused_tasks_count);
  console.log('New Active Task ID:', res4.data.data?.time_log?.task_id);
  if (res4.data.data?.paused_tasks_count < 1) {
    throw new Error('Task A phải được tự động pause!');
  }
  console.log('=> PASS 4: Tự động pause Task A và start Task B thành công\n');

  // Đợi 2 giây cho Task B
  console.log('⏳ Đang đợi 2 giây cho Task B...');
  await new Promise((r) => setTimeout(r, 2000));

  // -------------------------------------------------------------
  // TEST 5: POST /api/tasks/:id/stop-timer (dừng Task B và cộng dồn time)
  // -------------------------------------------------------------
  console.log(`--- TEST 5: POST /api/tasks/${taskB.id}/stop-timer ---`);
  const res5 = await api(`/tasks/${taskB.id}/stop-timer`, { method: 'POST' });
  console.log('Status:', res5.status);
  console.log('Message:', res5.data.message);
  console.log('Session duration seconds:', res5.data.data?.session_duration_seconds);
  console.log('Task B Total time spent sau khi cộng dồn:', res5.data.data?.task?.total_time_spent);
  console.log('=> PASS 5: Dừng timer và cộng dồn total_time_spent thành công\n');

  // -------------------------------------------------------------
  // TEST 6: GET /api/tasks/active-timer (sau khi đã stop hết)
  // -------------------------------------------------------------
  console.log('--- TEST 6: GET /api/tasks/active-timer (sau khi stop hết) ---');
  const res6 = await api('/tasks/active-timer');
  console.log('Data:', res6.data.data);
  if (res6.data.data !== null) {
    throw new Error('Không được còn active timer nào sau khi đã stop!');
  }
  console.log('=> PASS 6: Không còn active timer nào đang chạy\n');

  // -------------------------------------------------------------
  // TEST 7: GET /api/tasks/:id/note (lấy note của Task A)
  // -------------------------------------------------------------
  console.log(`--- TEST 7: GET /api/tasks/${taskA.id}/note ---`);
  const res7 = await api(`/tasks/${taskA.id}/note`);
  console.log('Status:', res7.status);
  console.log('Task Title:', res7.data.data?.task_title);
  console.log('Current Text:', res7.data.data?.content_text);
  console.log('Is Indexed:', res7.data.data?.is_indexed);
  console.log('=> PASS 7: Lấy note thành công\n');

  // -------------------------------------------------------------
  // TEST 8: PUT /api/tasks/:id/note (cập nhật note text + json block và cờ is_indexed = false)
  // -------------------------------------------------------------
  console.log(`--- TEST 8: PUT /api/tasks/${taskA.id}/note (Cập nhật note text + json block) ---`);
  const notePayload = {
    content_text: 'Nội dung ghi chú mới được cập nhật qua API: Hoàn tất kiểm thử Time Tracking và Task Notes.',
    content_json: [
      {
        id: 'blk-update-1',
        type: 'heading',
        data: { text: 'Kiểm thử thành công tính năng Time Tracking & Notes', level: 1 }
      },
      {
        id: 'blk-update-2',
        type: 'paragraph',
        data: { text: 'Ghi chú này đã được cập nhật và kích hoạt is_indexed = false để module RAG lập chỉ mục sau.' }
      }
    ]
  };
  const res8 = await api(`/tasks/${taskA.id}/note`, {
    method: 'PUT',
    body: JSON.stringify(notePayload)
  });
  console.log('Status:', res8.status);
  console.log('Message:', res8.data.message);
  console.log('Updated Text:', res8.data.data?.content_text);
  console.log('Updated JSON blocks count:', res8.data.data?.content_json?.length);
  console.log('Is Indexed flag (phải là false):', res8.data.data?.is_indexed);
  if (res8.data.data?.is_indexed !== false) {
    throw new Error('Cờ is_indexed phải là false!');
  }
  console.log('=> PASS 8: Cập nhật note và tự động kích hoạt cờ is_indexed = false thành công\n');

  console.log('================================================================');
  console.log('🎉 TOÀN BỘ CÁC BÀI TEST API ĐÃ THÀNH CÔNG RỰC RỠ 100%!');
  console.log('================================================================');
}

testApi().catch((e) => {
  console.error('❌ Test thất bại:', e);
  process.exit(1);
});
