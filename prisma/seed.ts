import { PrismaClient, TaskStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Bắt đầu gieo dữ liệu mẫu (Seeding mock data)...');

  // Xóa dữ liệu cũ theo thứ tự ràng buộc khóa ngoại
  await prisma.timeLog.deleteMany();
  await prisma.note.deleteMany();
  await prisma.task.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.group.deleteMany();
  await prisma.userSettings.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Đã dọn dẹp sạch dữ liệu cũ.');

  // 0. Tạo User mẫu (Demo Account)
  const hashedPassword = await bcrypt.hash('123456', 10);
  const demoUser = await prisma.user.create({
    data: {
      email: 'admin@taskflow.ai',
      password: hashedPassword,
      name: 'Admin TaskFlow',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    },
  });
  console.log('✅ Đã tạo User mẫu: admin@taskflow.ai / 123456');

  // 1. Tạo Groups
  const groupWork = await prisma.group.create({
    data: {
      name: 'Dự án & Công việc',
      color: '#4F46E5', // Indigo
      user_id: demoUser.id,
    },
  });

  const groupStudy = await prisma.group.create({
    data: {
      name: 'Học tập & Nghiên cứu',
      color: '#0ea5e9', // Sky blue
      user_id: demoUser.id,
    },
  });

  const groupPersonal = await prisma.group.create({
    data: {
      name: 'Cá nhân & Phát triển',
      color: '#10B981', // Emerald
      user_id: demoUser.id,
    },
  });

  console.log('✅ Đã tạo 3 Groups mẫu.');

  // 2. Tạo Tags theo từng Group
  const tagBackend = await prisma.tag.create({
    data: {
      name: 'Backend API',
      color: '#6366F1',
      group_id: groupWork.id,
    },
  });

  const tagFrontend = await prisma.tag.create({
    data: {
      name: 'Frontend UI',
      color: '#3B82F6',
      group_id: groupWork.id,
    },
  });

  const tagMeeting = await prisma.tag.create({
    data: {
      name: 'Họp & Báo cáo',
      color: '#8B5CF6',
      group_id: groupWork.id,
    },
  });

  const tagDatabase = await prisma.tag.create({
    data: {
      name: 'PostgreSQL & Prisma',
      color: '#0284C7',
      group_id: groupStudy.id,
    },
  });

  const tagReading = await prisma.tag.create({
    data: {
      name: 'Đọc sách & Thói quen',
      color: '#059669',
      group_id: groupPersonal.id,
    },
  });

  console.log('✅ Đã tạo 5 Tags mẫu.');

  // 3. Tạo Tasks
  const task1 = await prisma.task.create({
    data: {
      title: 'Thiết kế Database Schema PostgreSQL & cấu hình Prisma ORM',
      status: TaskStatus.done,
      tag_id: tagDatabase.id,
      user_id: demoUser.id,
      total_time_spent: 3600, // 1 giờ = 3600s
    },
  });

  const task2 = await prisma.task.create({
    data: {
      title: 'Xây dựng REST API CRUD cho Groups, Tags, Tasks với Express',
      status: TaskStatus.in_progress,
      tag_id: tagBackend.id,
      user_id: demoUser.id,
      total_time_spent: 2400, // 40 phút = 2400s
    },
  });

  const task3 = await prisma.task.create({
    data: {
      title: 'Thiết kế giao diện bảng Kanban và tích hợp API',
      status: TaskStatus.todo,
      tag_id: tagFrontend.id,
      user_id: demoUser.id,
      total_time_spent: 0,
    },
  });

  const task4 = await prisma.task.create({
    data: {
      title: 'Báo cáo tiến độ đồ án thực tập tốt nghiệp tuần 1',
      status: TaskStatus.done,
      tag_id: tagMeeting.id,
      user_id: demoUser.id,
      total_time_spent: 1800, // 30 phút = 1800s
    },
  });

  const task5 = await prisma.task.create({
    data: {
      title: 'Đọc 30 trang sách Clean Architecture & Design Patterns',
      status: TaskStatus.todo,
      tag_id: tagReading.id,
      user_id: demoUser.id,
      total_time_spent: 0,
    },
  });

  console.log('✅ Đã tạo 5 Tasks mẫu.');

  // 4. Tạo Notes (dạng block json & text)
  await prisma.note.create({
    data: {
      task_id: task1.id,
      content_text: 'Đã hoàn thành cấu trúc các bảng Groups, Tags, Tasks, Notes, TimeLogs, UserSettings. Đã test migration và seed dữ liệu chuẩn xác.',
      content_json: [
        {
          id: 'blk-1',
          type: 'heading',
          data: {
            text: 'Tổng kết thiết kế Database Schema',
            level: 2,
          },
        },
        {
          id: 'blk-2',
          type: 'paragraph',
          data: {
            text: 'Mô hình liên kết quan hệ 1-N chặt chẽ với onDelete Cascade / SetNull, hỗ trợ quản lý vòng đời dữ liệu an toàn.',
          },
        },
        {
          id: 'blk-3',
          type: 'checklist',
          data: {
            items: [
              { text: 'Table Groups (id, name, color, created_at)', checked: true },
              { text: 'Table Tags (id, name, color, group_id, created_at)', checked: true },
              { text: 'Table Tasks (id, title, status, tag_id, total_time_spent)', checked: true },
              { text: 'Table Notes (id, task_id, content_json, content_text)', checked: true },
              { text: 'Table TimeLogs (id, task_id, start_time, end_time, duration)', checked: true },
              { text: 'Table UserSettings (id, gemini_api_key, system_instruction)', checked: true },
            ],
          },
        },
      ],
    },
  });

  await prisma.note.create({
    data: {
      task_id: task2.id,
      content_text: 'Áp dụng mô hình chuẩn Controllers, Services, Routes, Middlewares, Schemas validation.',
      content_json: [
        {
          id: 'blk-4',
          type: 'paragraph',
          data: {
            text: 'Cần chú ý xử lý lỗi tập trung qua errorHandler middleware và chuẩn hóa response định dạng JSON { success, data, message }.',
          },
        },
      ],
    },
  });

  console.log('✅ Đã tạo Notes mẫu với cấu trúc Block JSON.');

  // 5. Tạo TimeLogs
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const twoHoursAgo = new Date(now.getTime() - 120 * 60 * 1000);

  await prisma.timeLog.create({
    data: {
      task_id: task1.id,
      start_time: twoHoursAgo,
      end_time: oneHourAgo,
      duration: 3600,
    },
  });

  await prisma.timeLog.create({
    data: {
      task_id: task2.id,
      start_time: oneHourAgo,
      end_time: new Date(oneHourAgo.getTime() + 40 * 60 * 1000),
      duration: 2400,
    },
  });

  console.log('✅ Đã tạo TimeLogs mẫu.');

  // 6. Tạo UserSettings
  await prisma.userSettings.create({
    data: {
      user_id: demoUser.id,
      gemini_api_key: 'AIzaSyDemoKeyMockForProjectSetup123456789',
      system_instruction: 'Bạn là chuyên gia cố vấn lập trình và quản lý dự án. Hãy đưa ra gợi ý phân rã task và ước lượng thời gian hợp lý.',
    },
  });

  console.log('✅ Đã tạo UserSettings mẫu.');
  console.log('🎉 Hoàn thành seed dữ liệu mẫu vào PostgreSQL thành công!');
}

main()
  .catch((e) => {
    console.error('❌ Lỗi khi seed database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
