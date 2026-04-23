import { Request, Response } from "express";
import { ReviewSchema } from "../validations/schemas";
import { prisma } from "../lib/prisma";
import { bookingStatus } from "../types/types";

export const submitReview = async (req: Request, res: Response) => {
  const parsedData = ReviewSchema.safeParse(req.body);
  const userId = req.id;

  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }
  const { bookingId, rating, comment, title, cleanliness, service, location, value } = parsedData.data;

  try {
    const booking = await prisma.bookings.findUnique({
      where: {
        id: bookingId,
      },
      include: {
        reviews: {
          where: {
            user_id: userId!,
          },
          select: {
            id: true,
          },
        },
        hotel: {
          select: {
            rating: true,
            total_reviews: true,
          },
        },
      },
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "BOOKING_NOT_FOUND",
      });
    }

    if (booking.user_id !== userId) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN",
      });
    }

    if (booking.reviews.length > 0) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "ALREADY_REVIEWED",
      });
    }

    const now = new Date();
    const isCompleted = new Date(booking.check_out_date) < now;

    const canReview = isCompleted && booking.status === bookingStatus.CONFIRMED;

    if (!canReview) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "BOOKING_NOT_ELIGIBLE",
      });
    }

    const review = await prisma.reviews.create({
      data: {
        user_id: userId,
        hotel_id: booking.hotel_id,
        booking_id: bookingId,
        rating,
        title,
        comment,
        cleanliness,
        service,
        location,
        value,
      },
    });

    const oldRating = booking?.hotel.rating!.toNumber();
    const totalReviews = booking?.hotel.total_reviews!;

    const newRating = ((oldRating * totalReviews) + rating) / (totalReviews + 1);

    await prisma.hotels.update({
      where: {
        id: booking.hotel_id,
      },
      data: {
        rating: newRating,
        total_reviews: totalReviews + 1,
      },
    });

    return res.status(201).json({
      success: true,
      data: review,
      error: null,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      data: null,
      error: "INTERNAL_ERROR",
    });
  }
};
