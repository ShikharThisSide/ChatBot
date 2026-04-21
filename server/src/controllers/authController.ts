import bcrypt from "bcryptjs";
import type { Response } from "express";
import { z } from "zod";
import { signToken } from "../lib/jwt";
import { User } from "../models/User";
import type { AuthenticatedRequest } from "../types/express";

const authSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email(),
  password: z.string().min(6)
});

export async function signup(req: AuthenticatedRequest, res: Response) {
  const { name, email, password } = authSchema.extend({ name: z.string().min(2) }).parse(req.body);
  const existing = await User.findOne({ email });

  if (existing) {
    return res.status(409).json({ message: "An account with that email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    avatar: `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(name)}`
  });

  const payload = { id: user.id, email: user.email, name: user.name };
  res.status(201).json({ token: signToken(payload), user: payload });
}

export async function login(req: AuthenticatedRequest, res: Response) {
  const { email, password } = authSchema.parse(req.body);
  const user = await User.findOne({ email });

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);

  if (!valid) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  await user.updateOne({ lastSeenAt: new Date() });
  const payload = { id: user.id, email: user.email, name: user.name };
  res.json({ token: signToken(payload), user: payload });
}

export async function getProfile(req: AuthenticatedRequest, res: Response) {
  const user = await User.findById(req.user?.id).select("-passwordHash");
  res.json(user);
}

