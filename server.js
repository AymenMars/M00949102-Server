var express = require("express");
var cors = require("cors");
require("dotenv").config({ path: "./config.env" });
var { MongoClient, ObjectId } = require("mongodb");
var path = require("path");
var app = express();

app.use(cors());
app.use(express.json());

app.use(function (request, response, next) {
    console.log(new Date().toISOString() + " " + request.method + " " + request.url);
    next();
});

app.use("/images", function (request, response) {
    response.sendFile(request.path, { root: path.join(__dirname, "images") }, function (err) {
        if (err) {
            response.status(404).send("Image not found");
        }
    });
});

var uri = process.env.MONGODB_PREFIX + process.env.MONGODB_USERNAME + ":" +
    process.env.MONGODB_PASSWORD + process.env.MONGODB_URL;
var client = new MongoClient(uri);
var db = client.db("AfterSchool");

app.get("/", function (request, response) {
    response.send("Server is running");
});

app.get("/lessons", async function (request, response) {
    try {
        var lessons = await db.collection("lessons").find({}).toArray();
        response.json(lessons);
    } catch (err) {
        response.status(500).json({ error: "Could not load lessons" });
    }
});

app.post("/orders", async function (request, response) {
    try {
        var order = {
            name: request.body.name,
            phone: request.body.phone,
            items: request.body.items
        };
        var result = await db.collection("orders").insertOne(order);
        response.json({ message: "Order saved", orderId: result.insertedId });
    } catch (err) {
        response.status(500).json({ error: "Could not save order" });
    }
});

app.put("/lessons/:_id", async function (request, response) {
    try {
        var result = await db.collection("lessons").updateOne(
            { _id: new ObjectId(request.params._id) },
            { $set: { space: request.body.space } }
        );
        response.json({ message: "Lesson updated", modified: result.modifiedCount });
    } catch (err) {
        response.status(500).json({ error: "Could not update lesson" });
    }
});

// This route counts how many spaces were bought for a lesson. It reads from the orders collection, adds up the spaces from eachj order item for the lesson id in the URL, and sends back the lesson id adn totral spaces bought.

app.get("/enrolment/:lessonid", async function (request, response) {
    try {
        var lessonId = Number(request.params.lessonid);
        var orders = await db.collection("orders").find({ "items.lessonId": lessonId }).toArray();
        var total = 0;
        for (var i = 0; i < orders.length; i++) {
            for (var j = 0; j < orders[i].items.length; j++) {
                if (orders[i].items[j].lessonId === lessonId) {
                    total = total + orders[i].items[j].spaces;
                }
            }
        }
        response.json({ lessonId: lessonId, spacesPurchased: total });
    } catch (error) {
        response.status(500).json({ error: "Could not count enrolment" });
    }
});

app.get("/search", async function (request, response) {
    try {
        var query = (request.query.q || "").toLowerCase();
        var lessons = await db.collection("lessons").find({}).toArray();
        var results = lessons.filter(function (lesson) {
            return lesson.topic.toLowerCase().includes(query) ||
                lesson.location.toLowerCase().includes(query) ||
                String(lesson.price).includes(query) ||
                String(lesson.space).includes(query);
        });
        response.json(results);
    } catch (error) {
        response.status(500).json({ error: "Could not search lessons" });
    }
});

const port = process.env.PORT || 3000;

app.listen(port, function () {
    console.log("App started on port " + port);
});
// This route loads every teacher from the MongoDB teachers collection and sends back the list with each teacher's id, first name, last name and lesson ids.
app.get("/teachers", async function (request, response) {
    try {
        var teachers = await db.collection("teachers").find({}).toArray();
        response.json(teachers);
    } catch (error) {
        response.status(500).json({ error: "Could not load teachers" });
    }
});