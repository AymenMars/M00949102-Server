// Loads Express. Express is the tool that lets me build the server and its routes.
var express = require("express");
// Loads cors. It lets my front end on GitHub Pages talk to this server on Render.
var cors = require("cors");
// Loads dotenv and reads config.env. That file holds my MongoDB login details, so they stay out of the code.
require("dotenv").config({ path: "./config.env" });
// Loads the MongoDB tools. MongoClient connects to the database. ObjectId turns an id string into the form MongoDB uses.
var { MongoClient, ObjectId } = require("mongodb");
// Loads path. It helps me build the path to the images folder.
var path = require("path");
// Creates the app. Every middleware and route below attaches to it.
var app = express();

// Middleware: lets other websites, such as my front end, send requests to this server.
app.use(cors());
// Middleware: reads JSON sent in a request body, so request.body works in the POST and PUT routes.
app.use(express.json());

// Logger middleware. It runs on every request. It prints the time, the method and the url.
app.use(function (request, response, next) {
    console.log(new Date().toISOString() + " " + request.method + " " + request.url);
    // next() passes the request on to the next middleware or route. Without it the request would hang.
    next();
});

// Static file middleware. A request to /images/something looks for that file in my images folder.
app.use("/images", function (request, response) {
    // sendFile sends the file named in the url from the images folder.
    response.sendFile(request.path, { root: path.join(__dirname, "images") }, function (err) {
        // This runs when the file could not be sent, for example when it does not exist.
        if (err) {
            // Reply with status 404 and a short message.
            response.status(404).send("Image not found");
        }
    });
});

// Builds the MongoDB connection address from the four values in config.env.
var uri = process.env.MONGODB_PREFIX + process.env.MONGODB_USERNAME + ":" +
    process.env.MONGODB_PASSWORD + process.env.MONGODB_URL;
// Creates the database client with that address.
var client = new MongoClient(uri);
// Picks the AfterSchool database. Every route below reads and writes in it.
var db = client.db("AfterSchool");

// Test route. Opening the server address shows a message that proves the server runs.
app.get("/", function (request, response) {
    response.send("Server is running");
});

// GET /lessons. Loads every lesson from the lessons collection and sends them to the page as JSON.
app.get("/lessons", async function (request, response) {
    try {
        // find({}) with an empty filter matches every lesson. toArray turns the result into a list.
        var lessons = await db.collection("lessons").find({}).toArray();
        response.json(lessons);
    } catch (err) {
        // If anything fails, reply with status 500 and an error message.
        response.status(500).json({ error: "Could not load lessons" });
    }
});

// POST /orders. Saves a new order from the checkout. It replies with a message and the new order id.
app.post("/orders", async function (request, response) {
    try {
        // Builds the order from the name, phone and items the front end sent in the request body.
        var order = {
            name: request.body.name,
            phone: request.body.phone,
            items: request.body.items
        };
        // insertOne adds the order as a new document in the orders collection.
        var result = await db.collection("orders").insertOne(order);
        // insertedId is the _id that MongoDB gave to the new order.
        response.json({ message: "Order saved", orderId: result.insertedId });
    } catch (err) {
        response.status(500).json({ error: "Could not save order" });
    }
});

// PUT /lessons/:_id. Changes the fields sent in the request body on one lesson. The :_id in the url says which lesson.
app.put("/lessons/:_id", async function (request, response) {
    try {
        // updateOne finds the lesson whose _id matches the url. new ObjectId turns the url text into a real MongoDB id.
        var result = await db.collection("lessons").updateOne(
            { _id: new ObjectId(request.params._id) },
            // $set changes every field sent in the body, such as space or location, and leaves the other fields alone.
            { $set: request.body }
        );
        // modifiedCount says how many lessons changed. It is 0 when the new values match the old ones.
        response.json({ message: "Lesson updated", modified: result.modifiedCount });
    } catch (err) {
        response.status(500).json({ error: "Could not update lesson" });
    }
});

// This route counts how many spaces were bought for a lesson. It reads from the orders collection, adds up the spaces from each order item for the lesson id in the URL, and sends back the lesson id and total spaces bought.
app.get("/enrolment/:lessonid", async function (request, response) {
    try {
        // Turns the lesson id from the url into a number, because the orders store it as a number.
        var lessonId = Number(request.params.lessonid);
        // Finds every order that has at least one item for this lesson.
        var orders = await db.collection("orders").find({ "items.lessonId": lessonId }).toArray();
        // The running total of spaces bought.
        var total = 0;
        // Goes through each order, then through each item inside it.
        for (var i = 0; i < orders.length; i++) {
            for (var j = 0; j < orders[i].items.length; j++) {
                // Only adds the spaces when the item belongs to this lesson.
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

// GET /search?q=words. Searches every lesson attribute and sends back the lessons that match.
app.get("/search", async function (request, response) {
    try {
        // Takes the typed words from the url and makes them lower case. An empty search becomes an empty string.
        var query = (request.query.q || "").toLowerCase();
        // Loads every lesson, then filters them in the back end.
        var lessons = await db.collection("lessons").find({}).toArray();
        var results = lessons.filter(function (lesson) {
            // Keeps a lesson when the words appear in its topic, location, price or spaces.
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

// This route loads every teacher from the MongoDB teachers collection and sends back the list with each teacher's id, first name, last name and lesson ids.
app.get("/teachers", async function (request, response) {
    try {
        var teachers = await db.collection("teachers").find({}).toArray();
        response.json(teachers);
    } catch (error) {
        response.status(500).json({ error: "Could not load teachers" });
    }
});

// Uses the port that Render gives the server. On my own computer it falls back to 3000.
const port = process.env.PORT || 3000;

// Starts the server and prints a message when it is ready.
app.listen(port, function () {
    console.log("App started on port " + port);
});
