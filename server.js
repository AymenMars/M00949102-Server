var express = require("express");
var cors = require("cors");

var app = express();

app.use(cors());

app.use(function (request, response, next) {
    console.log(new Date().toISOString() + " " + request.method + " " + request.url);
    next();
});

app.get("/", function (request, response) {
    response.send("Server is running");
});

const port = process.env.PORT || 3000;

app.listen(port, function () {
    console.log("App started on port " + port);
});