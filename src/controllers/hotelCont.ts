import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";
import { createHotelSchema, createRoomSchema } from "../validations/schemas";

export const create = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const parsedData = createHotelSchema.safeParse(req.body);
  const id = req.id?.toString();

  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { name, description, city, country, amenities } = parsedData.data;

  try {
    const data = await prisma.hotels.create({
      data: {
        name,
        description,
        city,
        country,
        amenities,
        owner_id: id!,
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        data,
      },
      error: null,
    });
  } catch (error) {
    console.log(error);

    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }
};

export const rooms = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const userId = req.id;
  const hotelId = req.params.hotelId;

  if (!hotelId) {
    return;
  }

  const parsedData = createRoomSchema.safeParse(req.body);
  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { roomNumber, roomType, pricePerNight, maxOccupancy } = parsedData.data;

  try {
    const hotel = await prisma.hotels.findUnique({
      where: {
        id: hotelId.toString(),
      },
      include: {
        rooms: {
          where: {
            room_number: roomNumber,
          },
        },
      },
    });

    if (!hotel) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "HOTEL_NOT_FOUND",
      });
    }

    if (hotel.owner_id !== userId) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN",
      });
    }

    if (hotel.rooms.length > 0) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "ROOM_ALREADY_EXISTS",
      });
    }

    const room = await prisma.rooms.create({
      data: {
        room_number: roomNumber,
        room_type: roomType,
        price_per_night: pricePerNight,
        max_occupancy: maxOccupancy,
        hotel_id: hotelId.toString(),
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        id: room.id,
        hotelId: room.hotel_id,
        roomNumber: room.room_number,
        roomType: room.room_type,
        pricePerNight: room.price_per_night,
        maxOccupancy: room.max_occupancy,
      },
      error: null,
    });
  } catch (error) {
    console.log(error);

    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }
};

export const allHotels = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { city, country, minPrice, maxPrice, minRating } = req.query;

  const where: any = {};

  if (city) {
    where.city = {
      equals: city as string,
    };
  }

  if (country) {
    where.country = {
      equals: country as string,
      mode: "insensitive",
    };
  }

  if (minRating) {
    where.rating = {
      gte: Number(minRating),
    };
  }

  if (minPrice || maxPrice) {
    where.rooms = {
      some: {
        price_per_night: {
          gte: minPrice ? Number(minPrice) : undefined,
          lte: maxPrice ? Number(maxPrice) : undefined,
        },
      },
    };
  }

  try {
    const allHotels = await prisma.hotels.findMany({
      where,
      select: {
        id: true,
        owner_id: true,
        city: true,
        name: true,
        description: true,
        country: true,
        amenities: true,
        rating: true,
        total_reviews: true,
        rooms: {
          select: {
            id: true,
            room_number: true,
            room_type: true,
            price_per_night: true,
            max_occupancy: true,
          },
          orderBy: {
            room_number: "asc",
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: allHotels?.map((h) => ({
        id: h.id,
        ownerId: h.owner_id,
        name: h.name,
        description: h.description,
        city: h.city,
        country: h.country,
        amenities: h.amenities,
        rating: h.rating,
        totalReviews: h.total_reviews,
        rooms: h.rooms.map(r => ({
          id: r.id,
          roomNumber: r.room_number,
          roomType: r.room_type,
          pricePerNight: r.price_per_night.toNumber(),
          maxOccupancy: r.max_occupancy,
        })),
        minPricePerNight: h.rooms.reduce((min: number | null, r) => {
          const price = r.price_per_night.toNumber();
          return min === null || price < min ? price : min;
        }, null as number | null),
      })),
      error: null,
    });
  } catch (error) {
    console.log(error);
  }
};

export const hotelInfo = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const hotelId = req.params.hotelId;
  if (!hotelId) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "UNAUTHORIZED",
    });
  }

  try {
    const hotel = await prisma.hotels.findUnique({
      where: {
        id: hotelId.toString(),
      },
      include: {
        rooms: true,
        reviews: {
          include: {
            user: {
              select: {
                name: true
              }
            }
          },
          orderBy: {
            created_at: 'desc'
          }
        }
      },
    });

    if (!hotel) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "HOTEL_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: hotel.id,
        ownerId: hotel.owner_id,
        name: hotel.name,
        description: hotel.description,
        city: hotel.city,
        country: hotel.country,
        amenities: hotel.amenities,
        rating: hotel.rating,
        totalReviews: hotel.total_reviews,
        rooms: hotel.rooms.map((x) => ({
          id: x.id,
          roomNumber: x.room_number,
          roomType: x.room_type,
          pricePerNight: x.price_per_night.toNumber(),
          maxOccupancy: x.max_occupancy,
        })),
        reviews: hotel.reviews.map((r) => ({
          id: r.id,
          userName: r.user.name,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          cleanliness: r.cleanliness,
          service: r.service,
          location: r.location,
          value: r.value,
          createdAt: r.created_at,
        })),
      },
      error: null,
    });
  } catch (error) {
    console.log(error);
  }
};
