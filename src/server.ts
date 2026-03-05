import express from 'express';
import mongoose from 'mongoose';
import { MONGODB_URI, PORT } from './config/environment';
import app from './app';

const server = express();

const startServer = async () => {
    try {
        await mongoose.connect(MONGODB_URI, {});
        console.log('Connected to MongoDB');

        const port = PORT || 5000;
        server.listen(port, () => {
            console.log(`Server is running on http://localhost:${port}`);
        });
    } catch (error) {
        console.error('Error connecting to MongoDB:', error);
        process.exit(1);
    }
};

startServer();