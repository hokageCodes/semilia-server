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