// Shared interfaces for models
import mongoose from 'mongoose';

export interface IAddress {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
    type?: 'shipping' | 'billing';
}

export interface IVariantOption {
    value: string;
}

export interface IVariant {
    name: string;
    options: IVariantOption[];
    required?: boolean;
}

export interface IOrderItem {
    productId: mongoose.Types.ObjectId;
    productSnapshot?: any;
    quantity: number;
    price: number;
    /** Set when the product had preorder enabled at checkout */
    isPreorder?: boolean;
    variant?: {
        size?: string;
        color?: string;
        [key: string]: any;
    };
}

// ...existing code...
export interface User {
    id: string;
    name: string;
    email: string;
    password: string;
    role: 'user' | 'admin';
    addresses: Address[];
}

export interface Address {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
}

export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    variants: Variant[];
    images: string[];
    stock: number;
}

export interface Variant {
    size: string;
    color: string;
}

export interface Order {
    id: string;
    userId: string;
    items: OrderItem[];
    totalPrice: number;
    status: 'pending' | 'completed' | 'canceled';
}

export interface OrderItem {
    productId: string;
    quantity: number;
    price: number;
}