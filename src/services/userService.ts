import User from '../models/User';
import { hash, compare } from 'bcryptjs';
import { sign } from 'jsonwebtoken';

const createUser = async (userData: any) => {
    const hashedPassword = await hash(userData.password, 10);
    const user = new User({ ...userData, password: hashedPassword });
    return await user.save();
};

const getUserById = async (userId: string) => {
    return await User.findById(userId).select('-password');
};

const updateUser = async (userId: string, updateData: any) => {
    return await User.findByIdAndUpdate(userId, updateData, { new: true }).select('-password');
};

const deleteUser = async (userId: string) => {
    return await User.findByIdAndDelete(userId);
};

const authenticateUser = async (email: string, password: string) => {
    const user = await User.findOne({ email }).select('+password');
    if (user && await compare(password, user.password)) {
        const token = sign({ id: user._id, email: user.email }, process.env.JWT_SECRET || '', { expiresIn: '1h' });
        return { user: { id: user._id, email: user.email }, token };
    }
    throw new Error('Invalid credentials');
};

export { createUser, getUserById, updateUser, deleteUser, authenticateUser };