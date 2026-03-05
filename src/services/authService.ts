import User from '../models/User';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const saltRounds = 10;

export const registerUser = async (userData: any) => {
    const hashedPassword = await bcrypt.hash(userData.password, saltRounds);
    // Only allow role assignment if explicitly provided and is 'admin' or 'shopOwner', else default to 'user'
    let role = 'user';
    if (userData.role && ['admin', 'shopOwner'].includes(userData.role)) {
        role = userData.role;
    }
    const newUser = new User({ ...userData, password: hashedPassword, role });
    return await newUser.save();
};

export const loginUser = async (email: string, password: string) => {
    const user = await User.findOne({ email });
    if (!user) {
        throw new Error('User not found');
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw new Error('Invalid credentials');
    }
    // Include role in JWT payload
    const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, process.env.JWT_SECRET || '', { expiresIn: '1h' });
    return { token, user };
};

export const verifyToken = (token: string) => {
    return jwt.verify(token, process.env.JWT_SECRET || '');
};