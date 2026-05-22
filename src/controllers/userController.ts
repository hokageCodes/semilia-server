import { Request, Response } from 'express';
import User from '../models/User';
import Order from '../models/Order';
import Cart from '../models/Cart';
import bcrypt from 'bcryptjs';

async function cascadeDeleteUser(userId: string) {
    await Promise.all([
        User.findByIdAndDelete(userId),
        Order.deleteMany({ userId }),
        Cart.deleteMany({ userId }),
    ]);
}

// User: Get own profile
export const getUserProfile = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const user = await User.findById(userId).select('-password');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

// User: Update own profile
export const updateUserProfile = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const { name, email, password, addresses } = req.body;

        // Email changes require a dedicated verified flow — silently reject to avoid
        // account squatting (attacker claiming another user's email via profile update).
        if (email) {
            return res.status(400).json({ message: 'Email address cannot be changed here. Please contact support.' });
        }

        const update: any = {};
        if (name) update.name = name;
        if (password) update.password = await bcrypt.hash(password, 12);
        if (Array.isArray(addresses)) {
            if (addresses.length > 5) {
                return res.status(400).json({ message: 'Maximum 5 addresses allowed' });
            }
            update.addresses = addresses;
        }
        const updated = await User.findByIdAndUpdate(userId, update, { new: true }).select('-password');
        if (!updated) return res.status(404).json({ message: 'User not found' });
        res.status(200).json(updated);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

// User: Delete own account (cascades orders + cart)
export const deleteUser = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const existing = await User.findById(userId).lean();
        if (!existing) return res.status(404).json({ message: 'User not found' });
        await cascadeDeleteUser(userId.toString());
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

// Admin: List all customers (non-admin users) with pagination + search
export const getAllCustomers = async (req: Request, res: Response) => {
    try {
        const { page = 1, limit = 20, search, role } = req.query;
        const match: any = {};
        if (role) {
            match.role = role;
        }
        if (search) {
            const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 100);
            const re = new RegExp(escaped, 'i');
            match.$or = [{ name: re }, { email: re }];
        }
        const safeLimit = Math.min(Number(limit), 100);
        const skip = (Number(page) - 1) * safeLimit;
        const [customers, total, usersCount, adminsCount] = await Promise.all([
            User.find(match).select('-password').sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
            User.countDocuments(match),
            User.countDocuments({ role: 'user' }),
            User.countDocuments({ role: 'admin' }),
        ]);
        res.status(200).json({
            customers,
            page: Number(page),
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit) || 1,
            stats: {
                total: usersCount + adminsCount,
                users: usersCount,
                admins: adminsCount,
            },
        });
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving customers' });
    }
};

// Admin: Get single user by ID
export const getCustomerById = async (req: Request, res: Response) => {
    try {
        const user = await User.findById(req.params.id).select('-password').lean();
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving user' });
    }
};

// Admin: Update any user (name, email, role)
export const updateCustomer = async (req: Request, res: Response) => {
    try {
        const { name, email, role, password } = req.body;
        const update: any = {};
        if (name) update.name = name;
        if (email) update.email = email;
        if (role !== undefined) {
            if (!['user', 'admin'].includes(role)) {
                return res.status(400).json({ message: 'Invalid role. Must be "user" or "admin".' });
            }
            update.role = role;
        }
        if (password) update.password = await bcrypt.hash(password, 12);
        const updated = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select('-password');
        if (!updated) return res.status(404).json({ message: 'User not found' });
        res.status(200).json(updated);
    } catch (error) {
        res.status(500).json({ message: 'Error updating user' });
    }
};

// Admin: Delete any user (cascades orders + cart)
export const deleteCustomer = async (req: Request, res: Response) => {
    try {
        const existing = await User.findById(req.params.id).lean();
        if (!existing) return res.status(404).json({ message: 'User not found' });
        await cascadeDeleteUser(req.params.id);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting user' });
    }
};
