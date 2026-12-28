import mongoose from "mongoose";

export async function connectDB() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    throw new Error("Missing MONGO_URI in environment");
  }
  await mongoose.connect(uri);
  console.log("MongoDB connected:", mongoose.connection.name);
}
