import prisma from '../config/prisma';
import { ApiError } from '../utils/apiError';

export class TimeLogService {
  static async getTimeLogsByTaskId(taskId: number, userId?: number) {
    if (userId !== undefined) {
      const task = await prisma.task.findFirst({
        where: { id: taskId, user_id: userId },
      });
      if (!task) {
        throw ApiError.notFound(`Không tìm thấy công việc với ID = ${taskId} hoặc bạn không có quyền`);
      }
    }

    return prisma.timeLog.findMany({
      where: { task_id: taskId },
      orderBy: { start_time: 'desc' },
    });
  }

  static async getTimeLogById(id: number) {
    const log = await prisma.timeLog.findUnique({
      where: { id },
      include: {
        task: true,
      },
    });

    if (!log) {
      throw ApiError.notFound(`Không tìm thấy nhật ký thời gian với ID = ${id}`);
    }

    return log;
  }

  /**
   * Lấy task duy nhất đang trong trạng thái bật đếm giờ (end_time = null) của người dùng hiện tại
   */
  static async getActiveTimer(userId?: number) {
    const where: any = {
      end_time: null,
      task: userId !== undefined ? { user_id: userId } : { user_id: null },
    };

    const activeLog = await prisma.timeLog.findFirst({
      where,
      include: {
        task: {
          include: {
            tag: {
              include: {
                group: true,
              },
            },
          },
        },
      },
      orderBy: { start_time: 'desc' },
    });

    if (!activeLog) {
      return null;
    }

    const now = new Date();
    const currentElapsedSeconds = Math.max(
      0,
      Math.floor((now.getTime() - new Date(activeLog.start_time).getTime()) / 1000)
    );

    return {
      time_log_id: activeLog.id,
      task_id: activeLog.task_id,
      start_time: activeLog.start_time,
      current_elapsed_seconds: currentElapsedSeconds,
      task: activeLog.task,
    };
  }

  /**
   * Bắt đầu đếm giờ cho 1 task của người dùng
   * - Kiểm tra và tự động pause/stop các task khác của người dùng đang đếm giờ
   * - Tự động cập nhật task status sang 'in_progress' nếu đang là 'todo'
   */
  static async startTimer(taskId: number, userId?: number) {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        ...(userId !== undefined ? { user_id: userId } : {}),
      },
      include: {
        tag: {
          include: {
            group: true,
          },
        },
      },
    });

    if (!task) {
      throw ApiError.notFound(`Không tìm thấy công việc với ID = ${taskId} hoặc bạn không có quyền`);
    }

    // Kiểm tra xem task này đã có timer đang chạy chưa
    const currentActiveForThisTask = await prisma.timeLog.findFirst({
      where: { task_id: taskId, end_time: null },
    });

    if (currentActiveForThisTask) {
      const now = new Date();
      const elapsed = Math.max(
        0,
        Math.floor((now.getTime() - new Date(currentActiveForThisTask.start_time).getTime()) / 1000)
      );

      return {
        message: 'Bộ đếm giờ của công việc này đang hoạt động',
        time_log: currentActiveForThisTask,
        current_elapsed_seconds: elapsed,
        task,
        paused_tasks_count: 0,
      };
    }

    const now = new Date();

    return prisma.$transaction(async (tx) => {
      // 1. Tìm các task khác của chính người dùng này đang chạy timer và dừng lại
      const otherActiveLogs = await tx.timeLog.findMany({
        where: {
          end_time: null,
          ...(userId !== undefined ? { task: { user_id: userId } } : {}),
        },
      });

      let pausedCount = 0;
      for (const log of otherActiveLogs) {
        const duration = Math.max(
          0,
          Math.floor((now.getTime() - new Date(log.start_time).getTime()) / 1000)
        );

        await tx.timeLog.update({
          where: { id: log.id },
          data: {
            end_time: now,
            duration,
          },
        });

        if (duration > 0) {
          await tx.task.update({
            where: { id: log.task_id },
            data: {
              total_time_spent: {
                increment: duration,
              },
            },
          });
        }

        pausedCount++;
      }

      // 2. Chuyển trạng thái task sang 'in_progress' nếu task đang ở trạng thái 'todo'
      let updatedTask = task;
      if (task.status === 'todo') {
        updatedTask = await tx.task.update({
          where: { id: taskId },
          data: { status: 'in_progress' },
          include: {
            tag: {
              include: {
                group: true,
              },
            },
          },
        });
      }

      // 3. Tạo time log mới cho task này
      const newLog = await tx.timeLog.create({
        data: {
          task_id: taskId,
          start_time: now,
          end_time: null,
          duration: 0,
        },
      });

      return {
        message: 'Bắt đầu đếm giờ thành công',
        time_log: newLog,
        current_elapsed_seconds: 0,
        task: updatedTask,
        paused_tasks_count: pausedCount,
      };
    });
  }

  /**
   * Dừng đếm giờ cho 1 task của người dùng
   * - Tự động tính số giây thực tế trôi qua
   * - Cập nhật TimeLog (end_time, duration)
   * - Cộng dồn vào total_time_spent của Task
   */
  static async stopTimer(taskId: number, userId?: number) {
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        ...(userId !== undefined ? { user_id: userId } : {}),
      },
    });

    if (!task) {
      throw ApiError.notFound(`Không tìm thấy công việc với ID = ${taskId} hoặc bạn không có quyền`);
    }

    const activeLog = await prisma.timeLog.findFirst({
      where: {
        task_id: taskId,
        end_time: null,
      },
    });

    if (!activeLog) {
      throw ApiError.badRequest(`Công việc '${task.title}' hiện không có bộ đếm giờ nào đang chạy`);
    }

    const now = new Date();
    const duration = Math.max(
      0,
      Math.floor((now.getTime() - new Date(activeLog.start_time).getTime()) / 1000)
    );

    return prisma.$transaction(async (tx) => {
      // 1. Cập nhật TimeLog
      const updatedLog = await tx.timeLog.update({
        where: { id: activeLog.id },
        data: {
          end_time: now,
          duration,
        },
      });

      // 2. Cộng dồn vào total_time_spent của Task
      const updatedTask = await tx.task.update({
        where: { id: taskId },
        data: {
          total_time_spent: {
            increment: duration,
          },
        },
        include: {
          tag: {
            include: {
              group: true,
            },
          },
        },
      });

      return {
        message: 'Đã dừng đếm giờ thành công',
        time_log: updatedLog,
        session_duration_seconds: duration,
        task: updatedTask,
      };
    });
  }

  static async createTimeLog(data: {
    task_id: number;
    start_time: Date | string;
    end_time?: Date | string | null;
    duration?: number;
  }) {
    const task = await prisma.task.findUnique({ where: { id: data.task_id } });
    if (!task) {
      throw ApiError.badRequest(`Công việc với ID = ${data.task_id} không tồn tại`);
    }

    const startTime = new Date(data.start_time);
    const endTime = data.end_time ? new Date(data.end_time) : null;

    let duration = data.duration || 0;
    if (endTime && !data.duration) {
      duration = Math.max(0, Math.floor((endTime.getTime() - startTime.getTime()) / 1000));
    }

    return prisma.$transaction(async (tx) => {
      const timeLog = await tx.timeLog.create({
        data: {
          task_id: data.task_id,
          start_time: startTime,
          end_time: endTime,
          duration,
        },
      });

      if (duration > 0) {
        await tx.task.update({
          where: { id: data.task_id },
          data: {
            total_time_spent: {
              increment: duration,
            },
          },
        });
      }

      return timeLog;
    });
  }

  static async updateTimeLog(
    id: number,
    data: {
      start_time?: Date | string;
      end_time?: Date | string | null;
      duration?: number;
    }
  ) {
    const oldLog = await this.getTimeLogById(id);

    const startTime = data.start_time ? new Date(data.start_time) : oldLog.start_time;
    const endTime = data.end_time !== undefined
      ? (data.end_time ? new Date(data.end_time) : null)
      : oldLog.end_time;

    let newDuration = data.duration !== undefined ? data.duration : oldLog.duration;
    if (data.end_time && data.duration === undefined) {
      newDuration = Math.max(0, Math.floor((new Date(data.end_time).getTime() - startTime.getTime()) / 1000));
    }

    const durationDiff = newDuration - oldLog.duration;

    return prisma.$transaction(async (tx) => {
      const updatedLog = await tx.timeLog.update({
        where: { id },
        data: {
          ...(data.start_time !== undefined && { start_time: startTime }),
          ...(data.end_time !== undefined && { end_time: endTime }),
          duration: newDuration,
        },
      });

      if (durationDiff !== 0) {
        await tx.task.update({
          where: { id: oldLog.task_id },
          data: {
            total_time_spent: {
              increment: durationDiff,
            },
          },
        });
      }

      return updatedLog;
    });
  }

  static async deleteTimeLog(id: number, userId?: number) {
    const oldLog = await this.getTimeLogById(id);

    if (userId !== undefined && oldLog.task && oldLog.task.user_id !== userId) {
      throw ApiError.forbidden('Bạn không có quyền xóa nhật ký thời gian của công việc này');
    }

    return prisma.$transaction(async (tx) => {
      const deleted = await tx.timeLog.delete({
        where: { id },
      });

      if (oldLog.duration > 0) {
        await tx.task.update({
          where: { id: oldLog.task_id },
          data: {
            total_time_spent: {
              decrement: oldLog.duration,
            },
          },
        });
      }

      return deleted;
    });
  }
}
