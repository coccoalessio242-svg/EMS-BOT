const mongoose = require("./db");

const userSchema = new mongoose.Schema({
    userId: String,
    totalTime: { type: Number, default: 0 },
    lastStart: { type: Number, default: null }
});

module.exports = mongoose.model("User", userSchema);