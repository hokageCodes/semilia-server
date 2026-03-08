import { PORT } from './config/environment';
import app from './app';

const port = PORT || 5000;
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});