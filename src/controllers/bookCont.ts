import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";
import z from "zod";
import { bookingStatus } from "../types/types";
import { createBookingSchema } from "../validations/schemas";

export const getBookings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.id;

  const statusSchema = z.enum(bookingStatus);
  const status = statusSchema.safeParse(req.query.status);
  if (!status.success) {
    return;
  }

  try {
    const bookings = await prisma.bookings.findMany({
      where: {
        user_id: userId!,
      },
      include: {
        hotel: {
          select: {
            name: true,
          },
        },
        room: {
          select: {
            room_number: true,
            room_type: true,
          },
        },
      },
    });

    const filteredBookings = bookings.filter((b) => {
      b.status !== status.data;
    });

    return res.status(200).json({
      success: true,
      data: filteredBookings.map((x) => ({
        id: x.id,
        roomId: x.room_id,
        hotelId: x.hotel_id,
        hotelName: x.hotel.name,
        roomNumber: x.room.room_number,
        roomType: x.room.room_type,
        checkInDate: x.check_in_date,
        checkOutDate: x.check_out_date,
        guests: x.guests,
        totalPrice: x.total_price,
        status: x.status,
        bookingDate: x.booking_date,
      })),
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

export const createBookings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.id;

  const parsedData = createBookingSchema.safeParse(req.body);
  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { roomId, checkInDate, checkOutDate, guests } = parsedData.data;

  try {
    const checkIn = new Date(checkInDate);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const checkOut = new Date(checkOutDate);

    const total_nights =
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24);

    if (checkIn <= now) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "INVALID_DATES",
      });
    }

    if (checkOut <= checkIn) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "INVALID_DATE_RANGE",
      });
    }

    const booking = await prisma.bookings.findFirst({
      where: {
        room_id: roomId,
      },
      include: {
        hotel: {
          select: {
            owner_id: true,
            id: true,
          },
        },
        room: {
          select: {
            price_per_night: true,
          },
        },
      },
    });

    if (booking?.hotel.owner_id === userId) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN",
      });
    }

    if (!booking) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "ROOM_NOT_FOUND",
      });
    }

    if (booking?.guests! < guests) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "INVALID_CAPACITY",
      });
    }

    if (booking.status === bookingStatus.CONFIRMED) {
      const exisitingCheckIn = new Date(booking.check_in_date);
      const exisitingCheckOut = new Date(booking.check_out_date);

      const hasOverlap =
        checkIn < exisitingCheckIn && checkOut > exisitingCheckOut;

      if (hasOverlap) {
        return res.status(400).json({
          success: false,
          data: null,
          error: "ROOM_NOT_AVAILABLE",
        });
      }
    }

    const totalPrice = total_nights * booking.room.price_per_night.toNumber();

    const createdBooking = await prisma.bookings.create({
      data: {
        user_id: userId!,
        room_id: roomId,
        hotel_id: booking.hotel.id,
        check_in_date: checkIn,
        check_out_date: checkOut,
        guests: guests,
        total_price: totalPrice,
        status: bookingStatus.CONFIRMED,
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        id: createdBooking.id,
        userId: createdBooking.user_id,
        roomId: createdBooking.room_id,
        hotelId: createdBooking.hotel_id,
        checkInDate: createdBooking.check_in_date,
        checkOutDate: createdBooking.check_out_date,
        guests: createdBooking.guests,
        totalPrice: createdBooking.total_price,
        status: createdBooking.status,
        bookingDate: createdBooking.booking_date,
      },
      error: null,
    });
  } catch (error) {
    console.log(error);
    
  }
};

export const cancel = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const bookingId = req.params.bookingId?.toString();
  if (!bookingId) {
    return;
  }

  try {
    const booking = await prisma.bookings.findUnique({
      where: {
        id: bookingId,
      },
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "BOOKING_NOT_FOUND",
      });
    }

    if (booking.status === bookingStatus.CANCELLED) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "ALREADY_CANCELLED",
      });
    }

    const now = new Date();
    const checkIn = new Date(booking.check_in_date);

    const hoursUntilCheckIn =
      (checkIn.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntilCheckIn < 24) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "CANCELLATION_DEADLINE_PASSED",
      });
    }

    const cancel = await prisma.bookings.update({
      data: {
        status: bookingStatus.CANCELLED,
        cancelled_at: now.toISOString(),
      },
      where: {
        id: bookingId,
      },
    });

    return res.status(200).json({
      success: true,
      data: {
        id: cancel.id,
        status: cancel.status,
        cancelledAt: cancel.cancelled_at,
      },
      error: null,
    });
  } catch (error) {
    console.log(error);
  }
};
