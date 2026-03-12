import { Request, Response } from "express";
import { loginSchema, signupSchema } from "../validations/schemas";
import { prisma } from "../lib/prisma";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import "dotenv/config";

export const signup = async (req: Request, res: Response) => {
  const parsedData = signupSchema.safeParse(req.body);
  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { name, email, password, role, phone } = parsedData.data;

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const uniqueEmail = await prisma.users.findUnique({
      where: {
        email,
      },
    });

    if (uniqueEmail) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "EMAIL_ALREADY_EXISTS",
      });
    }

    const data = await prisma.users.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        phone: phone ? phone : null,
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        phone: data.phone,
      },
      error: null,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      data: null,
      error: "INTERNAL_ERROR",
    });
  }
};

export const login = async (req: Request, res: Response) => {
  const parsedData = loginSchema.safeParse(req.body);
  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { email, password } = parsedData.data;

  try {
    const user = await prisma.users.findUnique({
      where: {
        email,
      },
    });
    if (!user) {
      return res.status(401).json({
        success: false,
        data: null,
        error: "INVALID_CREDENTIALS",
      });
    }

    const correctPassword = await bcrypt.compare(password, user.password);
    if (!correctPassword) {
      return res.status(401).json({
        success: false,
        data: null,
        error: "INVALID_CREDENTIALS",
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: "7d" },
    );

    return res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      error: null,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      data: null,
      error: "INTERNAL_ERROR",
    });
  }
};
