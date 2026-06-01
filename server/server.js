const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();

// Load movies data on startup
let movies = [];
try {
  const dataPath = path.join(__dirname, "movies_metadata.json");
  const rawData = fs.readFileSync(dataPath, "utf8");
  movies = JSON.parse(rawData);
  console.log(`❇️ Loaded ${movies.length} movies from movies_metadata.json`);
} catch (error) {
  console.error("❌ Failed to load movies metadata:", error);
}

// A test route to make sure the server is up.
app.get("/api/ping", (request, response) => {
  console.log("❇️ Received GET request to /api/ping");
  response.send("pong!");
});

// Route to return all movies (with optional search, sort, and pagination).
app.get("/api/movies", (request, response) => {
  console.log("❇️ Received GET request to /api/movies");
  
  let result = [...movies];
  
  // Search filter
  const search = request.query.search;
  if (search) {
    const q = search.toLowerCase();
    result = result.filter(m => 
      (m.title && m.title.toLowerCase().includes(q)) || 
      (m.tagline && m.tagline.toLowerCase().includes(q))
    );
  }
  
  // Sort filter
  const sortBy = request.query.sortBy;
  const order = request.query.order === 'asc' ? 1 : -1;
  if (sortBy) {
    result.sort((a, b) => {
      let valA = a[sortBy];
      let valB = b[sortBy];
      
      // Parse release_date for correct chronological sorting
      if (sortBy === 'release_date') {
        const parseDate = (dStr) => {
          if (!dStr) return 0;
          const parts = dStr.split('/');
          if (parts.length !== 3) return 0;
          const day = parseInt(parts[0], 10);
          const month = parseInt(parts[1], 10) - 1;
          let year = parseInt(parts[2], 10);
          if (year < 50) year += 2000;
          else if (year < 100) year += 1900;
          return new Date(year, month, day).getTime();
        };
        valA = parseDate(valA);
        valB = parseDate(valB);
      }
      
      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;
      
      if (typeof valA === 'string') {
        return valA.localeCompare(valB) * order;
      }
      return (valA - valB) * order;
    });
  }
  
  // Pagination
  const page = parseInt(request.query.page, 10);
  const limit = parseInt(request.query.limit, 10);
  let paginatedResult = result;
  let totalPages = 1;
  
  if (!isNaN(page) && !isNaN(limit)) {
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    paginatedResult = result.slice(startIndex, endIndex);
    totalPages = Math.ceil(result.length / limit);
  }
  
  response.json({ 
    data: paginatedResult,
    meta: {
      totalResults: result.length,
      page: page || 1,
      limit: limit || result.length,
      totalPages
    }
  });
});

// Route to return a single movie by ID.
app.get("/api/movies/:id", (request, response) => {
  const id = parseInt(request.params.id, 10);
  console.log(`❇️ Received GET request to /api/movies/${id}`);
  const movie = movies.find(m => m.id === id);
  if (movie) {
    response.json({ data: movie });
  } else {
    response.status(404).json({ error: "Movie not found" });
  }
});

// Express port-switching logic
let port;
console.log("❇️ NODE_ENV is", process.env.NODE_ENV);
if (process.env.NODE_ENV === "production") {
  port = process.env.PORT || 3000;
  app.use(express.static(path.join(__dirname, "../build")));
  app.get("*", (request, response) => {
    response.sendFile(path.join(__dirname, "../build", "index.html"));
  });
} else {
  port = 3001;
  console.log("⚠️ Not seeing your changes as you develop?");
  console.log(
    "⚠️ Do you need to set 'start': 'npm run development' in package.json?"
  );
}

// Start the listener!
const listener = app.listen(port, () => {
  console.log("❇️ Express server is running on port", listener.address().port);
});
