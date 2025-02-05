const mongoose = require('mongoose');
require('dotenv').config();

// Charger l'URI depuis le fichier .env
const uri = process.env.DATABASE_URL || "mongodb+srv://EQUIPE301:qvWYHLpNledPl8PA@domdb.ohnqo.mongodb.net/?retryWrites=true&w=majority&appName=DOMDB";

const clientOptions = { serverApi: { version: '1', strict: true, deprecationErrors: true } };

async function run() {
  try {
    await mongoose.connect(uri, clientOptions);
    await mongoose.connection.db.admin().command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
  } finally {
    await mongoose.disconnect();
  }
}

run().catch(console.dir);
