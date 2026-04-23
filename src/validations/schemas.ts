import z from "zod";
import { role } from "../types/types";

export const signupSchema = z.object({
  name: z.string().min(1),
  email: z.email(),
  password: z.string().min(3),
  role: z.enum(role).optional().default(role.CUSTOMER),
  phone: z.string().min(10).max(13).optional(),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(3),
});

export const createHotelSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().default(""),
  city: z.string().min(3),
  country: z.string().min(3),
  amenities: z.array(z.string()).optional().default([]),
  rating: z.float32().optional().default(0.0),
});

export const createRoomSchema = z.object({
  roomNumber: z.string().min(1),
  roomType: z.string().min(1),
  pricePerNight: z.int().min(1),
  maxOccupancy: z.int().min(0),
});

export const createBookingSchema = z.object({
  roomId: z.string().min(3),
  checkInDate: z.string().min(2),
  checkOutDate: z.string().min(2),
  guests: z.int().min(0),
});

export const ReviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.int().min(1).max(5),
  title: z.string().optional(),
  comment: z.string().min(1),
  cleanliness: z.int().min(1).max(5).optional(),
  service: z.int().min(1).max(5).optional(),
  location: z.int().min(1).max(5).optional(),
  value: z.int().min(1).max(5).optional(),
});
