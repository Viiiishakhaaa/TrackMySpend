import { z } from "zod";

import ApiError from "../utils/ApiError.js";

import {
  getNotifications as getNotificationsService,
  markNotificationRead as markNotificationReadService,
  markAllNotificationsRead as markAllNotificationsReadService,
} from "../services/notificationService.js";

const markReadSchema = z.object({
  isRead: z.literal(true).optional(),
});

export const listNotifications = async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;

  if (page < 1 || limit < 1 || limit > 100) {
    throw new ApiError(400, "Invalid pagination values");
  }

  const result = await getNotificationsService(req.user.id, {
    page,
    limit,
  });

  res.status(200).json({
    success: true,
    message: "Notifications fetched successfully",
    data: result,
  });
};

export const markNotificationRead = async (req, res) => {
  const validation = markReadSchema.safeParse(req.body ?? {});

  if (!validation.success) {
    throw new ApiError(400, "Invalid notification update");
  }

  const notification = await markNotificationReadService(
    req.user.id,
    req.params.id
  );

  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  res.status(200).json({
    success: true,
    message: "Notification marked as read",
    data: { notification },
  });
};

export const markAllNotificationsRead = async (req, res) => {
  const result = await markAllNotificationsReadService(req.user.id);

  res.status(200).json({
    success: true,
    message: "All notifications marked as read",
    data: result,
  });
};