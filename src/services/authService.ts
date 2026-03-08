import User from '../models/User';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { CustomError } from '../utils/CustomError';

const SALT_ROUNDS = 10;
const TOKEN_EXPIRY = '7d';

export const registerUser = async (userData: {
    name: string;
    email: string;
    password: string;
    role?: string;
}) => {
    const hashedPassword = await bcrypt.hash(userData.password, SALT_ROUNDS);
    // Only allow trusted role assignment — public registration always gets 'user'
    const role = 'user';
    const newUser = new User({ ...userData, password: hashedPassword, role });
    return await newUser.save(); // Mongoose throws E11000 on duplicate email — caught by errorHandler
};

export const loginUser = async (email: string, password: string) => {
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
        // Generic message to avoid email enumeration
        throw new CustomError('Invalid email or password', 401);
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw new CustomError('Invalid email or password', 401);
    }
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new CustomError('Server configuration error', 500);
    }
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
