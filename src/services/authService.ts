import User from '../models/User';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { CustomError } from '../utils/CustomError';

const SALT_ROUNDS = 10;
const TOKEN_EXPIRY = '7d';
const CODE_EXPIRY_MINUTES = 15;

export function generateVerificationCode(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
}

export const registerUser = async (userData: {
    name: string;
    email: string;
    password: string;
}) => {
    const hashedPassword = await bcrypt.hash(userData.password, SALT_ROUNDS);
    const code = generateVerificationCode();
    const expiry = new Date(Date.now() + CODE_EXPIRY_MINUTES * 60 * 1000);
    const newUser = new User({
        ...userData,
        password: hashedPassword,
        role: 'user',
        emailVerified: false,
        emailVerificationCode: code,
        emailVerificationExpiry: expiry,
    });
    await newUser.save();
    return { user: newUser, code };
};

export const loginUser = async (email: string, password: string) => {
    const user = await User.findOne({ email })
        .collation({ locale: 'en', strength: 2 })
        .select('+password +emailVerified');
    if (!user) {
        throw new CustomError('Invalid email or password', 401);
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw new CustomError('Invalid email or password', 401);
    }
    if (!user.emailVerified) {
        throw new CustomError('Please verify your email before signing in.', 403);
    }
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new CustomError('Server configuration error', 500);
    const token = jwt.sign(
        { id: user._id, email: user.email, role: user.role },
        secret,
        { expiresIn: TOKEN_EXPIRY },
    );
    return { token, user };
};

export const verifyToken = (token: string) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new CustomError('Server configuration error', 500);
    return jwt.verify(token, secret);
};
