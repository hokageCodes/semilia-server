# SEMILIA - Modern African Fashion E-commerce Platform

SEMILIA is a modern e-commerce platform dedicated to showcasing and selling African fashion. This project is built using Node.js and MongoDB, providing a robust backend architecture to support user management, product handling, order processing, and secure authentication.

## Featuress

- **User Management**: 
  - User registration and login
  - Profile management
  - Role-based access control

- **Product Handling**: 
  - Create, update, and retrieve products
  - Manage product variants and stock
  - Upload product images

- **Order Processing**: 
  - Create and manage orders
  - Retrieve order history
  - Calculate total prices and order statuses

- **Secure Authentication**: 
  - JWT-based authentication
  - Password hashing and secure storage

## Project Structure

```
semilia
├── src
│   ├── app.ts
│   ├── server.ts
│   ├── config
│   │   ├── database.ts
│   │   └── environment.ts
│   ├── controllers
│   │   ├── authController.ts
│   │   ├── userController.ts
│   │   ├── productController.ts
│   │   └── orderController.ts
│   ├── models
│   │   ├── User.ts
│   │   ├── Product.ts
│   │   ├── Order.ts
│   │   └── OrderItem.ts
│   ├── routes
│   │   ├── authRoutes.ts
│   │   ├── userRoutes.ts
│   │   ├── productRoutes.ts
│   │   └── orderRoutes.ts
│   ├── middleware
│   │   ├── authMiddleware.ts
│   │   └── errorHandler.ts
│   ├── services
│   │   ├── authService.ts
│   │   ├── userService.ts
│   │   ├── productService.ts
│   │   └── orderService.ts
│   ├── utils
│   │   ├── validators.ts
│   │   └── helpers.ts
│   └── types
│       └── index.ts
├── package.json
├── tsconfig.json
└── README.md
```

## Getting Started

1. **Clone the repository**:
   ```
   git clone <repository-url>
   cd semilia
   ```

2. **Install dependencies**:
   ```
   npm install
   ```

3. **Set up environment variables**:
   Create a `.env` file in the root directory and add your MongoDB connection string and other necessary configurations.

4. **Run the application**:
   ```
   npm start
   ```

## Production (Vercel)

**CORS:** `FRONTEND_URL=https://semilia.org` (no trailing slash).

**Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` from [console.cloudinary.com](https://console.cloudinary.com) → API Keys. If upload fails with “rejected the API key”, rotate keys in Cloudinary, update Vercel, redeploy. `/api/health` shows `cloudinary.configured` when vars exist (not whether keys are valid).

**Admin login:** always returns `token` in JSON; do not set `AUTH_OMIT_JWT_BODY=true`.

## Contributing

Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License

This project is licensed under the MIT License. See the LICENSE file for details.