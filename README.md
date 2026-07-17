cd "c:\Users\Admin\Desktop\Projects\AI-Proctored-System-Final-main"

# 1. Install backend/root dependencies
npm install

# 2. Install frontend dependencies
cd frontend
npm install
cd ..

# 3. Make sure .env exists at project root with:
#    PORT=5000
#    NODE_ENV=development
#    MONGO_URL=<your MongoDB Atlas connection string>
#    JWT_SECRET=<any random string>

# 4. Start both backend and frontend together
npm run dev
