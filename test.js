require("dotenv").config({ path: "./config.env" });
const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_PREFIX + process.env.MONGODB_USERNAME + ":" +
    process.env.MONGODB_PASSWORD + process.env.MONGODB_URL;
const client = new MongoClient(uri);

async function connectToMongoDB() {
    try {
        await client.connect();
        console.log("You successfully connected to MongoDB!");
        const lessons = await client.db("AfterSchool").collection("lessons").countDocuments();
        console.log("Lessons found: " + lessons);
    } catch (err) {
        console.dir(err);
    } finally {
        await client.close();
    }
}

connectToMongoDB();