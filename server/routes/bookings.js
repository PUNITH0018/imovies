const express = require("express");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const bookingsFile = path.join(
  __dirname,
  "../data/bookings.json"
);

const SECRET = "imovies_development_secret_change_this";

function readBookings() {
  return JSON.parse(
    fs.readFileSync(bookingsFile, "utf8")
  );
}

function saveBookings(bookings) {
  fs.writeFileSync(
    bookingsFile,
    JSON.stringify(bookings, null, 2)
  );
}

// VERIFY TOKEN
function verifyToken(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Please login first"
    });
  }

  try {
    const decoded = jwt.verify(token, SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
}

// CREATE BOOKING
router.post("/", verifyToken, (req, res) => {
  try {
    const { movie, tickets } = req.body;

    const ticketCount = Number(tickets);

    if (
      typeof movie !== "string" ||
      !movie.trim() ||
      !Number.isInteger(ticketCount) ||
      ticketCount < 1 ||
      ticketCount > 10
    ) {
      return res.status(400).json({
        message: "Invalid booking details"
      });
    }

    const bookings = readBookings();

    const newBooking = {
      id: Date.now().toString(),
      userId: req.userId,
      movie: movie.trim(),
      tickets: ticketCount,
      total: ticketCount * 150,
      date: new Date().toISOString()
    };

    bookings.push(newBooking);
    saveBookings(bookings);

    res.status(201).json({
      message: "Booking successful",
      booking: newBooking
    });

  } catch (error) {
    res.status(500).json({
      message: "Booking failed"
    });
  }
});

// GET USER BOOKINGS
router.get("/", verifyToken, (req, res) => {
  try {
    const bookings = readBookings();

    const userBookings = bookings.filter(
      booking => booking.userId === req.userId
    );

    res.json(userBookings);

  } catch (error) {
    res.status(500).json({
      message: "Unable to get bookings"
    });
  }
});

// CANCEL BOOKING
router.delete("/:id", verifyToken, (req, res) => {
  try {
    const bookings = readBookings();

    const booking = bookings.find(
      item =>
        item.id === req.params.id &&
        item.userId === req.userId
    );

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    const updatedBookings = bookings.filter(
      item => item.id !== req.params.id
    );

    saveBookings(updatedBookings);

    res.json({
      message: "Booking cancelled successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: "Cancellation failed"
    });
  }
});

module.exports = router;
