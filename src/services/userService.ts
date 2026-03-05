import { User } from '../models/User';
import { hash, compare } from 'bcrypt';
import { sign } from 'jsonwebtoken';

const createUser = async (userData) => {
    const hashedPassword = await hash(userData.password, 10);
    const user = new User({ ...userData, password: hashedPassword });
    return await user.save();
};

const getUserById = async (userId) => {
    return await User.findById(userId).select('-password');
};

const updateUser = async (userId, updateData) => {
    return await User.findByIdAndUpdate(userId, updateData, { new: true }).select('-password');
};

const deleteUser = async (userId) => {
    return await User.findByIdAndDelete(userId);
};

const authenticateUser = async (email, password) => {
    const user = await User.findOne({ email });
    if (user && await compare(password, user.password)) {
        const token = sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
        return { user: { id: user._id, email: user.email }, token };
    }
    throw new Error('Invalid credentials');
};

export { createUser, getUserById, updateUser, deleteUser, authenticateUser };