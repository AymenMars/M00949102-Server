var express = require("express");
var cors = require("cors");
require("dotenv").config({ path: "./config.env" });
var MongoClient = require("mongodb").MongoClient;

var app = express();

app.use(cors());
app.use(express.json());

app.use(function (request, response, next) {
    console.log(new Date().toISOString() + " " + request.method + " " + request.url);
    next();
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

const port = process.env.PORT || 3000;

app.listen(port, function () {
    console.log("App started on port " + port);
});