import Product from '../models/Product';

export const createProduct = async (productData: any) => {
    const product = new Product(productData);
    return await product.save();
};

export const getProductById = async (productId: string) => {
    return await Product.findById(productId);
};

export const getAllProducts = async () => {
    return await Product.find();
};

export const updateProduct = async (productId: string, productData: any) => {
    return await Product.findByIdAndUpdate(productId, productData, { new: true });
};

export const deleteProduct = async (productId: string) => {
    return await Product.findByIdAndDelete(productId);
};